import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { Plus, Printer, Trash2, ChevronRight, Ruler } from 'lucide-react'
import { clsx } from 'clsx'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card'
import Button from '../components/ui/Button'
import useDimensiStore from '../store/useDimensiStore'
import { SHIFTS, ringkasSesi } from '../constants/dimensiStandar'
import { getAllLadles } from '../constants/ladleConfig'

const hariIni = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// "2026-08-23" -> "Minggu, 23 Agu 2026". Dipecah manual supaya tidak geser zona waktu.
const formatTanggal = (tanggal) => {
  const [y, m, d] = tanggal.split('-').map(Number)
  return format(new Date(y, m - 1, d), 'EEEE, d MMM yyyy', { locale: localeId })
}

const DimensiListPage = () => {
  const navigate = useNavigate()
  const sessions = useDimensiStore((s) => s.sessions)
  const createSession = useDimensiStore((s) => s.createSession)
  const deleteSession = useDimensiStore((s) => s.deleteSession)

  const [bukaForm, setBukaForm] = useState(false)
  const [baru, setBaru] = useState({ tanggal: hariIni(), shift: SHIFTS[0], checker: '' })
  const [error, setError] = useState('')

  const ladles = getAllLadles()
  const urut = [...sessions].sort((a, b) => b.tanggal.localeCompare(a.tanggal))

  const buat = () => {
    const hasil = createSession(baru.tanggal, baru.shift, baru.checker.trim())
    if (!hasil.ok) return setError(hasil.error)
    navigate(`/dimensi/${hasil.id}`)
  }

  const hapus = (session) => {
    const { terisi, total } = ringkasSesi(session, ladles)
    const pesan =
      terisi === 0
        ? `Hapus sesi ${formatTanggal(session.tanggal)} shift ${session.shift}?`
        : `Sesi ${formatTanggal(session.tanggal)} shift ${session.shift} berisi ${terisi} dari ${total} ladle.\n\nHapus permanen?`
    if (window.confirm(pesan)) deleteSession(session.id)
  }

  return (
    <div className="animate-fade-in mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-red-400">
            PT TMMIN
          </p>
          <h1 className="mb-2 text-3xl font-bold tracking-tight">Dimensi Ladle</h1>
          <p className="text-muted-foreground">
            Pencatatan CKS Dimensi Ladle — satu lembar per tanggal &amp; shift
          </p>
        </div>
        <Button onClick={() => setBukaForm((v) => !v)}>
          <Plus size={18} className="mr-1.5" />
          Sesi Baru
        </Button>
      </div>

      {bukaForm && (
        <Card className="animate-fade-in">
          <CardHeader>
            <CardTitle className="text-xl">Sesi Baru</CardTitle>
            <CardDescription>
              Satu kombinasi tanggal + shift hanya boleh punya satu lembar.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Tanggal</label>
                <input
                  type="date"
                  value={baru.tanggal}
                  onChange={(e) => {
                    setError('')
                    setBaru({ ...baru, tanggal: e.target.value })
                  }}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 focus:border-red-500/50 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Shift</label>
                <select
                  value={baru.shift}
                  onChange={(e) => {
                    setError('')
                    setBaru({ ...baru, shift: e.target.value })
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
                  value={baru.checker}
                  onChange={(e) => setBaru({ ...baru, checker: e.target.value })}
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

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setBukaForm(false)}>
                Batal
              </Button>
              <Button onClick={buat}>Buat &amp; Mulai Isi</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {urut.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <Ruler size={40} className="text-muted-foreground/50" />
            <p className="font-medium">Belum ada sesi pengukuran</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Klik &ldquo;Sesi Baru&rdquo; untuk membuat lembar dimensi pertama.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {urut.map((s) => {
            const { terisi, total, ng } = ringkasSesi(s, ladles)
            return (
              <Card key={s.id} className="p-4" hover>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => navigate(`/dimensi/${s.id}`)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate font-semibold">
                      {formatTanggal(s.tanggal)}
                      <span className="ml-2 rounded bg-muted px-2 py-0.5 font-mono text-xs">
                        {s.shift}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      Checker: {s.checker || '—'}
                    </p>
                  </button>

                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={clsx(
                        'rounded-md px-2 py-1 font-mono',
                        terisi === total
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {terisi}/{total} ladle
                    </span>
                    {ng > 0 && (
                      <span className="rounded-md bg-red-500/15 px-2 py-1 font-mono font-bold text-red-500">
                        {ng} NG
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Cetak"
                      onClick={() => navigate(`/dimensi/${s.id}/cetak`)}
                    >
                      <Printer size={17} />
                    </Button>
                    <Button variant="ghost" size="icon" title="Hapus" onClick={() => hapus(s)}>
                      <Trash2 size={17} className="text-destructive" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Buka"
                      onClick={() => navigate(`/dimensi/${s.id}`)}
                    >
                      <ChevronRight size={17} />
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default DimensiListPage
