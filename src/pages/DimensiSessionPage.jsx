import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Printer, ArrowLeft, Save } from 'lucide-react'
import { clsx } from 'clsx'
import { Card, CardContent } from '../components/ui/Card'
import Button from '../components/ui/Button'
import LadleDimensiForm from '../components/Dimensi/LadleDimensiForm'
import useDimensiStore from '../store/useDimensiStore'
import { SHIFTS, evaluasiLadle } from '../constants/dimensiStandar'
import { getAllLadles } from '../constants/ladleConfig'

// Kartu status satu ladle. Sengaja bukan LadleSelectCard dari InputPage:
// kartu itu memvisualkan persen tonase, bukan judgement.
const LadleStatusCard = ({ ladle, hasil, dipilih, onClick }) => {
  const gaya =
    hasil.judgement === 'NG'
      ? 'border-red-500 bg-red-500/10 text-red-500'
      : hasil.judgement === 'OK'
        ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-500'
        : hasil.terisi > 0
          ? 'border-yellow-500/60 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400'
          : 'border-border text-muted-foreground'

  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'flex flex-col items-center rounded-xl border-2 px-2 py-3 transition-all active:scale-95',
        gaya,
        dipilih && 'ring-2 ring-red-500 ring-offset-2 ring-offset-background'
      )}
    >
      <span className="font-mono text-2xl font-black">{ladle.number}</span>
      <span className="text-[10px] uppercase tracking-widest opacity-70">{ladle.type}</span>
      <span className="mt-1 font-mono text-xs font-bold">
        {hasil.judgement === '-' ? `${hasil.terisi}/${hasil.total}` : hasil.judgement}
      </span>
    </button>
  )
}

const DimensiSessionPage = () => {
  const { sessionId } = useParams()
  const navigate = useNavigate()

  const session = useDimensiStore((s) => s.sessions.find((x) => x.id === sessionId))
  const updateHeader = useDimensiStore((s) => s.updateHeader)
  const saveLadle = useDimensiStore((s) => s.saveLadle)

  const [dipilih, setDipilih] = useState(null)
  const [error, setError] = useState('')
  const [header, setHeader] = useState(() =>
    session
      ? { tanggal: session.tanggal, shift: session.shift, checker: session.checker }
      : { tanggal: '', shift: SHIFTS[0], checker: '' }
  )

  if (!session) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
          <p className="font-medium">Sesi tidak ditemukan</p>
          <p className="text-sm text-muted-foreground">
            Sesi ini mungkin sudah dihapus dari perangkat ini.
          </p>
          <Link to="/dimensi">
            <Button variant="outline">Kembali ke daftar</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const ladles = getAllLadles()
  const hasil = Object.fromEntries(
    ladles.map((l) => [l.id, evaluasiLadle(l.number, session.data?.[l.id] ?? {})])
  )
  const ladleDipilih = ladles.find((l) => l.id === dipilih)

  const headerBerubah =
    header.tanggal !== session.tanggal ||
    header.shift !== session.shift ||
    header.checker !== session.checker

  const simpanHeader = () => {
    const r = updateHeader(session.id, { ...header, checker: header.checker.trim() })
    setError(r.ok ? '' : r.error)
  }

  return (
    <div className="animate-fade-in mx-auto max-w-5xl space-y-6">
      {/* Navigasi + cetak */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/dimensi')}>
          <ArrowLeft size={17} className="mr-1.5" />
          Daftar Sesi
        </Button>
        <Button onClick={() => navigate(`/dimensi/${session.id}/cetak`)}>
          <Printer size={17} className="mr-1.5" />
          Cetak
        </Button>
      </div>

      {/* Header sesi */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tanggal</label>
              <input
                type="date"
                value={header.tanggal}
                onChange={(e) => {
                  setError('')
                  setHeader({ ...header, tanggal: e.target.value })
                }}
                className="w-full rounded-md border border-border bg-background px-3 py-2 focus:border-red-500/50 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Shift</label>
              <select
                value={header.shift}
                onChange={(e) => {
                  setError('')
                  setHeader({ ...header, shift: e.target.value })
                }}
                className="w-full rounded-md border border-border bg-background px-3 py-2 focus:border-red-500/50 focus:outline-none"
              >
                {SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Checker</label>
              <input
                type="text"
                value={header.checker}
                onChange={(e) => setHeader({ ...header, checker: e.target.value })}
                placeholder="Nama checker"
                className="w-full rounded-md border border-border bg-background px-3 py-2 focus:border-red-500/50 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {headerBerubah && (
            <div className="flex justify-end">
              <Button size="sm" onClick={simpanHeader}>
                <Save size={15} className="mr-1.5" />
                Simpan Header
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Grid ladle */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold">Pilih Ladle</h2>
          <p className="text-sm text-muted-foreground">
            {Object.values(hasil).filter((h) => h.terisi > 0).length}/{ladles.length} ladle terisi
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {ladles.map((l) => (
            <LadleStatusCard
              key={l.id}
              ladle={l}
              hasil={hasil[l.id]}
              dipilih={dipilih === l.id}
              onClick={() => setDipilih(dipilih === l.id ? null : l.id)}
            />
          ))}
        </div>
      </div>

      {/* Form ladle terpilih */}
      {ladleDipilih && (
        <Card className="animate-fade-in">
          <CardContent className="p-5">
            <LadleDimensiForm
              // key: paksa form dibuat ulang saat ganti ladle, supaya state lokalnya bersih
              key={ladleDipilih.id}
              ladle={ladleDipilih}
              entry={session.data?.[ladleDipilih.id]}
              onSave={(entry) => {
                saveLadle(session.id, ladleDipilih.id, entry)
                setDipilih(null)
              }}
              onClose={() => setDipilih(null)}
            />
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default DimensiSessionPage
