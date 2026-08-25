import { format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { getAllLadles } from '../../constants/ladleConfig'
import ilustrasi from '../../assets/ilustrasi-ladle.jpeg'
import {
  SISI,
  LEVELS,
  LEVEL_LABEL,
  STANDAR_KOLOM,
  evaluasiLadle,
  getNilai,
  punyaTanggul,
  SEL,
} from '../../constants/dimensiStandar'

// Lembar cetak "CKS Dimensi Ladle" - tiruan form kertas.
// Warna & border ditulis eksplisit (bukan token tema) supaya hasilnya sama
// di light mode, dark mode, maupun di atas kertas.

const WARNA = {
  headerItem: '#cfe2e3', // "Item Pengukuran"
  headerFC: '#dde0c8',
  headerFCD: '#f5d9a8',
  blokTerang: '#ffffff', // sisi a & c
  blokGelap: '#ede0c8', // sisi b & d
  blokTinggi: '#dde3ea',
  kuning: '#ffe600', // Judgement & Keterangan
  ng: '#ffd4d4',
  arsir: '#e5e5e5', // sel yang memang tidak berlaku
}

// File ilustrasi berbentuk persegi dengan ruang kosong besar di atas & bawah;
// gambarnya sendiri hanya sekitar sepertiga tengah. Angka ini memotongnya lewat
// CSS (persen terhadap LEBAR gambar, karena gambarnya persegi).
// Kalau file ilustrasi diganti, dua angka ini yang perlu disetel ulang.
// Diukur dari pikselnya: isi gambar ada di 29,1%-70,3%. Disisakan ~1% margin.
// `lebar` menyusutkan seluruh kotak crop, bukan gambarnya saja - `atas` dan
// `tinggi` dihitung terhadap lebar kontainer, jadi ketiganya harus menyusut
// bersama supaya potongannya tetap pas.
// `lebar: 48` dipilih supaya tinggi ilustrasi kira-kira sama dengan tabel
// Standar di sebelahnya - kalau lebih tinggi, dia yang menentukan tinggi blok
// bawah dan ruang itu dicuri dari tabel pengukuran.
const ILUSTRASI_CROP = { atas: 28, tinggi: 44, lebar: 48 }

const B = 'border border-black'
// Tabel pengukuran adalah isi utama lembar, jadi barisnya dibuat setinggi
// mungkin selama masih muat satu halaman A4 landscape (~718px).
const SEL_KECIL = `${B} text-center align-middle h-[25px] px-0.5 text-[12px]`

// "2026-08-23" -> "Minggu, 23 Agustus 2026".
// Dipecah manual, bukan new Date(str), supaya tidak bergeser sehari karena zona waktu.
const formatTanggal = (tanggal) => {
  if (!tanggal) return ''
  const [y, m, d] = tanggal.split('-').map(Number)
  return format(new Date(y, m - 1, d), 'EEEE, d MMMM yyyy', { locale: localeId })
}

const DimensiSheet = ({ session }) => {
  const ladles = getAllLadles()
  const fc = ladles.filter((l) => l.type === 'FC')
  const fcd = ladles.filter((l) => l.type === 'FCD')

  // Judgement dihitung sekali per ladle, dipakai untuk sel + baris Judgement.
  const hasil = Object.fromEntries(
    ladles.map((l) => [l.id, evaluasiLadle(l.number, session.data?.[l.id] ?? {})])
  )

  // Satu sel data: tampilkan angka, tebalkan merah kalau NG supaya tetap
  // terbaca walau dicetak hitam-putih.
  const SelData = ({ ladle, fieldKey, tersedia = true }) => {
    if (!tersedia) {
      return <td className={SEL_KECIL} style={{ background: WARNA.arsir }} />
    }
    const nilai = getNilai(session.data?.[ladle.id], fieldKey)
    const isNG = hasil[ladle.id].sel[fieldKey] === SEL.NG
    return (
      <td
        className={SEL_KECIL}
        style={isNG ? { background: WARNA.ng, color: '#b91c1c', fontWeight: 700 } : undefined}
      >
        {nilai === undefined || nilai === null || nilai === '' ? '' : nilai}
      </td>
    )
  }

  const barisDinding = () =>
    SISI.flatMap((sisi, iSisi) =>
      LEVELS.map((level, iLevel) => (
        <tr key={`${sisi}-${level}`}>
          {iSisi === 0 && iLevel === 0 && (
            <td className={`${B} px-1 text-center align-middle font-semibold`} rowSpan={12}>
              Dinding
            </td>
          )}
          {iLevel === 0 && (
            <td
              className={`${B} px-2 text-center align-middle font-semibold`}
              rowSpan={3}
              style={{ background: iSisi % 2 === 1 ? WARNA.blokGelap : WARNA.blokTerang }}
            >
              {sisi}
            </td>
          )}
          <td
            className={`${B} whitespace-nowrap px-1`}
            style={{ background: iSisi % 2 === 1 ? WARNA.blokGelap : WARNA.blokTerang }}
          >
            {LEVEL_LABEL[level]}
          </td>
          {ladles.map((l) => (
            <SelData key={l.id} ladle={l} fieldKey={`dinding.${sisi}.${level}`} />
          ))}
        </tr>
      ))
    )

  return (
    <div className="bg-white text-black" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
      {/* ---------- Kop ---------- */}
      <table className={`${B} w-full border-collapse text-[9px] leading-tight`}>
        <tbody>
          <tr>
            <td className={`${B} w-[22%] p-0 align-top`}>
              <div className="px-1.5 py-0.5 font-bold">PT. TMMIN</div>
              <div className="px-1.5 py-0.5">EPSD - Casting Production</div>
              <div className="px-1.5 py-0.5">Melpour Line</div>
            </td>
            <td className={`${B} text-center`}>
              <span className="text-[22px] font-extrabold tracking-tight">CKS Dimensi Ladle</span>
            </td>
            <td className={`${B} w-[26%] p-0 align-top`}>
              <div className="flex border-b border-black">
                <span className="w-[62px] px-1.5 py-0.5 font-semibold">Hari/Tgl</span>
                <span className="py-0.5">:</span>
                <span className="px-1 py-0.5 font-semibold">{formatTanggal(session.tanggal)}</span>
              </div>
              <div className="flex border-b border-black">
                <span className="w-[62px] px-1.5 py-0.5 font-semibold">Shift</span>
                <span className="py-0.5">:</span>
                <span className="px-1 py-0.5 font-bold">{session.shift}</span>
              </div>
              <div className="flex">
                <span className="w-[62px] px-1.5 py-0.5 font-semibold">Checker</span>
                <span className="py-0.5">:</span>
                <span className="px-1 py-0.5">{session.checker}</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* ---------- Tabel utama ---------- */}
      <table className={`${B} mt-1 w-full table-fixed border-collapse text-[9px] leading-tight`}>
        <colgroup>
          <col style={{ width: '5%' }} />
          <col style={{ width: '4%' }} />
          <col style={{ width: '6%' }} />
          {ladles.map((l) => (
            <col key={l.id} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th
              className={`${B} px-1 py-1`}
              colSpan={3}
              rowSpan={2}
              style={{ background: WARNA.headerItem }}
            >
              Item Pengukuran
            </th>
            <th
              className={`${B} px-1 py-1`}
              colSpan={fc.length}
              style={{ background: WARNA.headerFC }}
            >
              Ladle FC
            </th>
            <th
              className={`${B} px-1 py-1`}
              colSpan={fcd.length}
              style={{ background: WARNA.headerFCD }}
            >
              Ladle FCD
            </th>
          </tr>
          <tr>
            {ladles.map((l) => (
              <th
                key={l.id}
                className={`${B} px-1 py-1 text-[11px] font-bold`}
                style={{ background: l.type === 'FC' ? WARNA.headerFC : WARNA.headerFCD }}
              >
                {l.number}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {barisDinding()}

          {/* Tinggi */}
          <tr>
            <td className={`${B} px-1 text-center align-middle font-semibold`} rowSpan={3}>
              Tinggi
            </td>
            <td
              className={`${B} px-1 text-center font-semibold`}
              colSpan={2}
              style={{ background: WARNA.blokTinggi }}
            >
              Tinggi
            </td>
            {ladles.map((l) => (
              <SelData key={l.id} ladle={l} fieldKey="tinggi" />
            ))}
          </tr>

          {/* Tinggi Tanggul - hanya ladle 19-21, sisanya diarsir */}
          <tr>
            <td
              className={`${B} px-1 text-center align-middle font-semibold`}
              rowSpan={2}
              style={{ background: WARNA.blokTinggi }}
            >
              Tinggi
              <br />
              Tanggul
            </td>
            <td className={`${B} px-1`} style={{ background: WARNA.blokTinggi }}>
              a-b
            </td>
            {ladles.map((l) => (
              <SelData key={l.id} ladle={l} fieldKey="tanggul.ab" tersedia={punyaTanggul(l.number)} />
            ))}
          </tr>
          <tr>
            <td className={`${B} px-1`} style={{ background: WARNA.blokTinggi }}>
              c-d
            </td>
            {ladles.map((l) => (
              <SelData key={l.id} ladle={l} fieldKey="tanggul.cd" tersedia={punyaTanggul(l.number)} />
            ))}
          </tr>

          {/* Judgement */}
          <tr style={{ background: WARNA.kuning }}>
            <td className={`${B} px-1 text-center font-bold`} colSpan={3}>
              Judgement
            </td>
            {ladles.map((l) => (
              <td
                key={l.id}
                className={`${B} h-[27px] text-center align-middle text-[13px] font-bold`}
                style={hasil[l.id].judgement === 'NG' ? { color: '#b91c1c' } : undefined}
              >
                {hasil[l.id].judgement}
              </td>
            ))}
          </tr>

          {/* Keterangan */}
          <tr style={{ background: WARNA.kuning }}>
            <td className={`${B} px-1 text-center font-bold`} colSpan={3}>
              Keterangan
            </td>
            {ladles.map((l) => (
              <td key={l.id} className={`${B} h-[27px] px-0.5 text-center align-middle text-[8px]`}>
                {session.data?.[l.id]?.keterangan ?? ''}
              </td>
            ))}
          </tr>
        </tbody>
      </table>

      {/* ---------- Ilustrasi + Standar ---------- */}
      <div className="mt-1 flex gap-2 text-[9px] leading-tight">
        <div className="w-1/2">
          <div className="mb-0.5 font-semibold">Ilustrasi :</div>
          <div
            className={`${B} overflow-hidden`}
            style={{
              width: `${ILUSTRASI_CROP.lebar}%`,
              aspectRatio: `100 / ${ILUSTRASI_CROP.tinggi}`,
            }}
          >
            <img
              src={ilustrasi}
              alt="Potongan ladle dengan posisi ukur Atas/Tengah/Bawah dan tampak atas titik A, B, C, D"
              className="block w-full"
              style={{ marginTop: `-${ILUSTRASI_CROP.atas}%` }}
            />
          </div>
        </div>

        <div className="w-1/2">
          <div className="mb-0.5 font-semibold">Standar :</div>
          <table className={`${B} w-full border-collapse text-[9px]`}>
            <thead>
              <tr style={{ background: WARNA.headerItem }}>
                <th className={`${B} px-1 py-0.5`} colSpan={2}>
                  Item Standar
                </th>
                {STANDAR_KOLOM.map((k) => (
                  <th key={k.label} className={`${B} px-1 py-0.5`}>
                    {k.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LEVELS.map((level, i) => (
                <tr key={level}>
                  {i === 0 && (
                    <td className={`${B} px-1 text-center align-middle`} rowSpan={3}>
                      Dinding
                    </td>
                  )}
                  <td className={`${B} px-1`}>Standar {LEVEL_LABEL[level]}</td>
                  {STANDAR_KOLOM.map((k) => (
                    <td key={k.label} className={`${B} px-1 text-center`}>
                      ≤ {k.standar[level]}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className={`${B} px-1 text-center`} colSpan={2}>
                  Tinggi
                </td>
                {STANDAR_KOLOM.map((k) => (
                  <td key={k.label} className={`${B} px-1 text-center`}>
                    ≤ {k.standar.tinggi}
                  </td>
                ))}
              </tr>
              {['a-b', 'c-d'].map((label, i) => (
                <tr key={label}>
                  {i === 0 && (
                    <td className={`${B} px-1 text-center align-middle`} rowSpan={2}>
                      Tinggi Tanggul
                    </td>
                  )}
                  <td className={`${B} px-1 text-center`}>{label}</td>
                  {STANDAR_KOLOM.map((k) => (
                    <td
                      key={k.label}
                      className={`${B} px-1 text-center`}
                      style={k.standar.tanggul ? undefined : { background: WARNA.arsir }}
                    >
                      {k.standar.tanggul ? `${k.standar.tanggul[0]} ~ ${k.standar.tanggul[1]}` : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default DimensiSheet
