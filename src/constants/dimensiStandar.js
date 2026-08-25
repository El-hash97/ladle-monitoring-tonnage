// Standar & logika judgement untuk form "CKS Dimensi Ladle"
// PT TMMIN - EPSD Casting Production - Melpour Line
//
// Satuan: mm, bilangan bulat.
// File ini sengaja tidak mengimpor apa pun supaya bisa diuji langsung:
//   node src/constants/dimensiStandar.check.js

export const SHIFTS = ['Red', 'White']
export const SISI = ['a', 'b', 'c', 'd']
export const LEVELS = ['atas', 'tengah', 'bawah']
export const LEVEL_LABEL = { atas: 'Atas', tengah: 'Tengah', bawah: 'Bawah' }

// Ambang "angka di luar kewajaran" - untuk menangkap salah ketik nol (39 vs 390).
// Bukan penolakan, hanya peringatan.
export const RAGU_MIN_RASIO = 0.5
export const RAGU_MAX_RASIO = 1.2

// dinding (atas/tengah/bawah) & tinggi = batas ATAS, nilai harus <= angka ini.
// tanggul = rentang [min, max]. null berarti ladle ini tidak punya tanggul.
// Standar dinding berlaku sama untuk keempat sisi a/b/c/d.
const STANDAR = {
  '10': { atas: 390, tengah: 380, bawah: 355, tinggi: 830, tanggul: null },
  '11-18': { atas: 390, tengah: 355, bawah: 330, tinggi: 900, tanggul: null },
  '19-21': { atas: 354, tengah: 335, bawah: 326, tinggi: 798, tanggul: [110, 220] },
}

// Untuk tabel "Standar" di lembar cetak.
export const STANDAR_KOLOM = [
  { label: 'Ladle 10', standar: STANDAR['10'] },
  { label: 'Ladle 11~18', standar: STANDAR['11-18'] },
  { label: 'Ladle 19~21', standar: STANDAR['19-21'] },
]

export const getStandar = (number) => {
  if (number === 10) return STANDAR['10']
  if (number >= 11 && number <= 18) return STANDAR['11-18']
  if (number >= 19 && number <= 21) return STANDAR['19-21']
  return null
}

export const punyaTanggul = (number) => Boolean(getStandar(number)?.tanggul)

/**
 * Daftar field terukur untuk satu ladle, lengkap dengan batasnya.
 * FC (10-18) = 13 field, FCD (19-21) = 15 field.
 * `min: null` berarti tidak ada batas bawah (standar dinding & tinggi hanya "<=").
 */
export const getFields = (number) => {
  const s = getStandar(number)
  if (!s) return []

  const fields = []
  for (const sisi of SISI) {
    for (const level of LEVELS) {
      fields.push({
        key: `dinding.${sisi}.${level}`,
        label: `${sisi} - ${LEVEL_LABEL[level]}`,
        min: null,
        max: s[level],
      })
    }
  }
  fields.push({ key: 'tinggi', label: 'Tinggi', min: null, max: s.tinggi })
  if (s.tanggul) {
    const [min, max] = s.tanggul
    fields.push({ key: 'tanggul.ab', label: 'Tinggi Tanggul a-b', min, max })
    fields.push({ key: 'tanggul.cd', label: 'Tinggi Tanggul c-d', min, max })
  }
  return fields
}

// Baca nilai dari entry bersarang lewat key "dinding.a.atas" / "tinggi" / "tanggul.ab"
export const getNilai = (entry, key) =>
  key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), entry)

// Tulis nilai ke entry bersarang, mengembalikan objek baru.
export const setNilai = (entry, key, nilai) => {
  const [kepala, ...sisa] = key.split('.')
  if (sisa.length === 0) return { ...entry, [kepala]: nilai }
  return { ...entry, [kepala]: setNilai(entry?.[kepala] ?? {}, sisa.join('.'), nilai) }
}

export const SEL = { OK: 'ok', NG: 'ng', KOSONG: 'kosong' }

/**
 * Judgement satu ladle. Tidak pernah disimpan - selalu dihitung dari data + standar.
 *
 * Aturan:
 *   ada satu NG          -> 'NG'   (kegagalan pasti menang atas data yang belum lengkap)
 *   semua terisi & lolos -> 'OK'
 *   sisanya              -> '-'    (belum selesai diukur)
 *
 * `ragu` = field yang angkanya di luar kewajaran, kemungkinan salah ketik.
 */
export const evaluasiLadle = (number, entry) => {
  const fields = getFields(number)
  const sel = {}
  const ragu = []
  let adaNG = false
  let adaKosong = false

  for (const f of fields) {
    const mentah = getNilai(entry, f.key)
    const n = mentah === '' || mentah === null || mentah === undefined ? NaN : Number(mentah)

    if (!Number.isFinite(n)) {
      sel[f.key] = SEL.KOSONG
      adaKosong = true
      continue
    }

    const lolos = (f.min === null || n >= f.min) && n <= f.max
    sel[f.key] = lolos ? SEL.OK : SEL.NG
    if (!lolos) adaNG = true

    // Batas bawah kewajaran dihitung dari min kalau ada, kalau tidak dari max.
    const dasarBawah = f.min === null ? f.max : f.min
    if (n < dasarBawah * RAGU_MIN_RASIO || n > f.max * RAGU_MAX_RASIO) ragu.push(f.key)
  }

  const kosong = Object.values(sel).filter((v) => v === SEL.KOSONG).length

  return {
    sel,
    ragu,
    terisi: fields.length - kosong,
    total: fields.length,
    judgement: adaNG ? 'NG' : adaKosong ? '-' : 'OK',
  }
}

// Ringkasan satu sesi untuk halaman daftar.
export const ringkasSesi = (session, ladles) => {
  let terisi = 0
  let ng = 0
  for (const ladle of ladles) {
    const hasil = evaluasiLadle(ladle.number, session.data?.[ladle.id] ?? {})
    if (hasil.terisi > 0) terisi += 1
    if (hasil.judgement === 'NG') ng += 1
  }
  return { terisi, total: ladles.length, ng }
}
