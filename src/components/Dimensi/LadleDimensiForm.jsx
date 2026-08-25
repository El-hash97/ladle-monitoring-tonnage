import { useState } from 'react'
import { clsx } from 'clsx'
import { AlertTriangle, Check, X } from 'lucide-react'
import Button from '../ui/Button'
import {
  SISI,
  LEVELS,
  LEVEL_LABEL,
  getFields,
  getNilai,
  setNilai,
  evaluasiLadle,
  punyaTanggul,
  SEL,
} from '../../constants/dimensiStandar'

// Form satu ladle: 13 field (FC) atau 15 field (FCD).
// State lokal, baru masuk store saat "Simpan" - tapi hanya untuk ladle ini,
// jadi ladle lain yang sudah disimpan tidak terpengaruh.

const DimensiInput = ({ label, hint, nilai, status, ragu, onChange }) => (
  <div className="space-y-1">
    <label className="flex items-baseline justify-between text-xs">
      <span className="font-medium">{label}</span>
      <span className="font-mono text-[10px] text-muted-foreground">{hint}</span>
    </label>
    <input
      type="number"
      step="1"
      inputMode="numeric"
      value={nilai ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className={clsx(
        'w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm transition-colors focus:outline-none',
        status === SEL.NG
          ? 'border-red-500 bg-red-500/10 text-red-500'
          : ragu
            ? 'border-yellow-500 bg-yellow-500/10'
            : 'border-border focus:border-red-500/50'
      )}
      placeholder="—"
    />
    {ragu && (
      <p className="flex items-start gap-1 text-[10px] text-yellow-600 dark:text-yellow-400">
        <AlertTriangle size={11} className="mt-px shrink-0" />
        Angka di luar kewajaran, mohon cek ulang
      </p>
    )}
  </div>
)

const LadleDimensiForm = ({ ladle, entry, onSave, onClose }) => {
  const [nilai, setNilaiState] = useState(entry ?? {})

  const hasil = evaluasiLadle(ladle.number, nilai)
  const batas = Object.fromEntries(getFields(ladle.number).map((f) => [f.key, f]))
  const ragu = new Set(hasil.ragu)

  // Angka disimpan sebagai number; string kosong disimpan apa adanya supaya
  // dianggap "belum diisi", bukan 0.
  const ubah = (key, raw) =>
    setNilaiState((prev) => setNilai(prev, key, raw === '' ? '' : Number(raw)))

  const hintUntuk = (key) => {
    const f = batas[key]
    if (!f) return ''
    return f.min === null ? `≤ ${f.max}` : `${f.min}~${f.max}`
  }

  // Sengaja fungsi pembuat props, BUKAN komponen yang didefinisikan di dalam
  // render. Komponen begitu identitasnya berubah tiap render, jadi React
  // melepas & memasang ulang <input>-nya dan fokus hilang tiap satu ketikan.
  const propsField = (fieldKey, label) => ({
    label,
    hint: hintUntuk(fieldKey),
    nilai: getNilai(nilai, fieldKey),
    status: hasil.sel[fieldKey],
    ragu: ragu.has(fieldKey),
    onChange: (v) => ubah(fieldKey, v),
  })

  const judgementStyle = {
    OK: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/40',
    NG: 'bg-red-500/15 text-red-500 border-red-500/40',
    '-': 'bg-muted text-muted-foreground border-border',
  }[hasil.judgement]

  return (
    <div className="space-y-5">
      {/* Judul + judgement langsung */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold">
            Ladle {ladle.type}-{ladle.number}
          </h3>
          <p className="text-xs text-muted-foreground">
            {hasil.terisi}/{hasil.total} field terisi · satuan mm
          </p>
        </div>
        <span
          className={clsx(
            'rounded-lg border px-3 py-1.5 font-mono text-lg font-bold',
            judgementStyle
          )}
        >
          {hasil.judgement}
        </span>
      </div>

      {/* Dinding */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Dinding
        </h4>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {SISI.map((sisi) => (
            <div key={sisi} className="space-y-2 rounded-xl border border-border p-3">
              <p className="text-center font-mono text-sm font-bold uppercase">{sisi}</p>
              {LEVELS.map((level) => (
                <DimensiInput
                  key={`${sisi}.${level}`}
                  {...propsField(`dinding.${sisi}.${level}`, LEVEL_LABEL[level])}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Tinggi & tanggul */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Tinggi
        </h4>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <DimensiInput {...propsField('tinggi', 'Tinggi')} />
          {punyaTanggul(ladle.number) && (
            <>
              <DimensiInput {...propsField('tanggul.ab', 'Tinggi Tanggul a-b')} />
              <DimensiInput {...propsField('tanggul.cd', 'Tinggi Tanggul c-d')} />
            </>
          )}
        </div>
        {!punyaTanggul(ladle.number) && (
          <p className="text-xs text-muted-foreground">
            Ladle {ladle.number} tidak punya tinggi tanggul.
          </p>
        )}
      </div>

      {/* Keterangan */}
      <div className="space-y-1">
        <label className="text-sm font-medium">Keterangan</label>
        <textarea
          rows={2}
          value={nilai.keterangan ?? ''}
          onChange={(e) => setNilaiState((prev) => ({ ...prev, keterangan: e.target.value }))}
          className="w-full resize-none rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-red-500/50 focus:outline-none"
          placeholder="Catatan untuk ladle ini (opsional)"
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          <X size={16} className="mr-1.5" />
          Tutup
        </Button>
        <Button type="button" onClick={() => onSave(nilai)}>
          <Check size={16} className="mr-1.5" />
          Simpan Ladle {ladle.number}
        </Button>
      </div>
    </div>
  )
}

export default LadleDimensiForm
