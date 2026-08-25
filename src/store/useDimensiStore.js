import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

// Store dimensi ladle - sengaja terpisah penuh dari useLadleStore (tonase/relining).
// Persist key sendiri supaya perubahan skema di sini tidak pernah ikut me-reset data tonase.
//
// Aturan inti: satu sesi = satu lembar = satu kombinasi (tanggal + shift), UNIK.
// Judgement tidak pernah disimpan - dihitung dari data + standar (lihat dimensiStandar.js).

const sama = (s, tanggal, shift) => s.tanggal === tanggal && s.shift === shift

const pesanBentrok = (tanggal, shift) =>
  `Sesi tanggal ${tanggal} shift ${shift} sudah ada. Buka sesi itu, atau ganti tanggal/shift.`

const useDimensiStore = create(
  persist(
    (set, get) => ({
      sessions: [],

      getSession: (id) => get().sessions.find((s) => s.id === id),

      findByKey: (tanggal, shift) => get().sessions.find((s) => sama(s, tanggal, shift)),

      // -> { ok: true, id } | { ok: false, error }
      createSession: (tanggal, shift, checker = '') => {
        if (get().findByKey(tanggal, shift)) {
          return { ok: false, error: pesanBentrok(tanggal, shift) }
        }
        const now = new Date().toISOString()
        const session = {
          id: `dim-${Date.now()}`,
          tanggal,
          shift,
          checker,
          data: {},
          createdAt: now,
          updatedAt: now,
        }
        set((state) => ({ sessions: [session, ...state.sessions] }))
        return { ok: true, id: session.id }
      },

      // -> { ok: true } | { ok: false, error }
      updateHeader: (id, { tanggal, shift, checker }) => {
        const bentrok = get().sessions.find((s) => s.id !== id && sama(s, tanggal, shift))
        if (bentrok) return { ok: false, error: pesanBentrok(tanggal, shift) }

        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === id
              ? { ...s, tanggal, shift, checker, updatedAt: new Date().toISOString() }
              : s
          ),
        }))
        return { ok: true }
      },

      // Simpan satu ladle. Dipanggil tiap kali checker selesai satu ladle,
      // jadi tidak ada data yang hilang kalau browser ditutup di tengah shift.
      saveLadle: (id, ladleId, entry) => {
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === id
              ? {
                  ...s,
                  data: { ...s.data, [ladleId]: entry },
                  updatedAt: new Date().toISOString(),
                }
              : s
          ),
        }))
      },

      deleteSession: (id) => {
        set((state) => ({ sessions: state.sessions.filter((s) => s.id !== id) }))
      },
    }),
    {
      name: 'ladle-dimensi-v1',
      storage: createJSONStorage(() => localStorage),
    }
  )
)

export default useDimensiStore
