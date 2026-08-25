import { useParams, useNavigate, Link } from 'react-router-dom'
import { Printer, ArrowLeft } from 'lucide-react'
import { Card, CardContent } from '../components/ui/Card'
import Button from '../components/ui/Button'
import DimensiSheet from '../components/Dimensi/DimensiSheet'
import useDimensiStore from '../store/useDimensiStore'

// Pratinjau cetak. Tidak ada library PDF: tombol Cetak memanggil dialog cetak
// browser, dari situ user bisa pilih printer atau "Save as PDF".
// Orientasi & margin diatur lewat @page di index.css.

const DimensiPrintPage = () => {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const session = useDimensiStore((s) => s.sessions.find((x) => x.id === sessionId))

  if (!session) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
          <p className="font-medium">Sesi tidak ditemukan</p>
          <Link to="/dimensi">
            <Button variant="outline">Kembali ke daftar</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Toolbar - tidak ikut tercetak */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="ghost" size="sm" onClick={() => navigate(`/dimensi/${session.id}`)}>
          <ArrowLeft size={17} className="mr-1.5" />
          Kembali ke Sesi
        </Button>
        <div className="flex items-center gap-3">
          <p className="hidden text-xs text-muted-foreground sm:block">
            Di dialog cetak: pilih <strong>Landscape</strong>, lalu &ldquo;Save as PDF&rdquo; untuk
            menyimpan.
          </p>
          <Button onClick={() => window.print()}>
            <Printer size={17} className="mr-1.5" />
            Cetak
          </Button>
        </div>
      </div>

      {/* Pratinjau: lebar tetap seukuran A4 landscape supaya yang di layar
          sama dengan yang keluar di kertas. Di layar sempit bisa digeser. */}
      <div className="overflow-x-auto print:overflow-visible">
        <div
          id="lembar-cetak"
          className="mx-auto w-[1040px] bg-white p-3 shadow-xl print:w-full print:p-0 print:shadow-none"
        >
          <DimensiSheet session={session} />
        </div>
      </div>
    </div>
  )
}

export default DimensiPrintPage
