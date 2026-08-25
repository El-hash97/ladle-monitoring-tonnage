// Cek logika judgement dimensi ladle. Jalankan:
//   node src/constants/dimensiStandar.check.js
// Tidak ada test runner di project ini, jadi assert polos.

import assert from 'node:assert/strict'
import {
  getStandar,
  getFields,
  punyaTanggul,
  evaluasiLadle,
  getNilai,
  setNilai,
} from './dimensiStandar.js'

// Bangun entry lengkap dengan semua dinding di nilai yang sama per level.
const entry = ({ atas, tengah, bawah, tinggi, ab, cd }) => ({
  dinding: Object.fromEntries(
    ['a', 'b', 'c', 'd'].map((s) => [s, { atas, tengah, bawah }])
  ),
  tinggi,
  ...(ab === undefined ? {} : { tanggul: { ab, cd } }),
})

// --- grup standar ---------------------------------------------------------
assert.equal(getStandar(10).tengah, 380, 'ladle 10 punya standar sendiri')
assert.equal(getStandar(11).tengah, 355, 'ladle 11 masuk grup 11-18')
assert.equal(getStandar(18).tengah, 355, 'ladle 18 masih grup 11-18')
assert.equal(getStandar(19).tengah, 335, 'ladle 19 masuk grup 19-21')
assert.equal(getStandar(22), null, 'ladle 22 tidak dipakai')
assert.equal(getStandar(9), null, 'nomor di luar rentang ditolak')

// --- jumlah field ---------------------------------------------------------
assert.equal(getFields(10).length, 13, 'FC = 12 dinding + tinggi')
assert.equal(getFields(19).length, 15, 'FCD = 13 + 2 tanggul')
assert.equal(punyaTanggul(15), false, 'FC tidak punya tanggul')
assert.equal(punyaTanggul(21), true, 'ladle 21 punya tanggul')
assert.ok(
  !getFields(15).some((f) => f.key.startsWith('tanggul')),
  'field tanggul tidak boleh muncul untuk FC'
)

// --- batas persis ---------------------------------------------------------
assert.equal(
  evaluasiLadle(10, entry({ atas: 390, tengah: 380, bawah: 355, tinggi: 830 })).judgement,
  'OK',
  'nilai tepat di batas masih OK'
)
assert.equal(
  evaluasiLadle(10, entry({ atas: 391, tengah: 380, bawah: 355, tinggi: 830 })).judgement,
  'NG',
  'lewat 1 mm sudah NG'
)

// Ladle 10 vs 11 memang beda: tengah 380 vs 355.
const t370 = { atas: 380, tengah: 370, bawah: 340, tinggi: 800 }
assert.equal(evaluasiLadle(10, entry(t370)).judgement, 'OK', 'tengah 370 lolos di ladle 10')
assert.equal(evaluasiLadle(11, entry(t370)).judgement, 'NG', 'tengah 370 gagal di ladle 11')

// --- tanggul: rentang dua arah -------------------------------------------
const fcd = (ab, cd) => entry({ atas: 350, tengah: 330, bawah: 320, tinggi: 790, ab, cd })
assert.equal(evaluasiLadle(19, fcd(110, 220)).judgement, 'OK', 'kedua ujung rentang lolos')
assert.equal(evaluasiLadle(19, fcd(109, 220)).judgement, 'NG', 'di bawah 110 gagal')
assert.equal(evaluasiLadle(19, fcd(110, 221)).judgement, 'NG', 'di atas 220 gagal')
// c-d dikoreksi jadi 110 (form aslinya salah ketik 111).
assert.equal(evaluasiLadle(19, fcd(110, 110)).judgement, 'OK', 'c-d batas bawah = 110, bukan 111')

// Entry FCD tanpa tanggul = belum lengkap, bukan OK.
assert.equal(
  evaluasiLadle(19, entry({ atas: 350, tengah: 330, bawah: 320, tinggi: 790 })).judgement,
  '-',
  'FCD tanpa tanggul belum selesai'
)

// --- sel kosong -----------------------------------------------------------
const sebagian = entry({ atas: 380, tengah: 370, bawah: 340, tinggi: 800 })
delete sebagian.dinding.c.bawah
assert.equal(evaluasiLadle(10, sebagian).judgement, '-', 'ada sel kosong -> belum bisa dinilai')
assert.equal(evaluasiLadle(10, sebagian).terisi, 12, 'terisi dihitung benar')
assert.equal(evaluasiLadle(10, {}).judgement, '-', 'entry kosong -> "-"')
assert.equal(evaluasiLadle(10, {}).terisi, 0, 'entry kosong -> 0 terisi')

// String kosong dari <input> diperlakukan sebagai kosong, bukan 0.
const stringKosong = entry({ atas: '', tengah: 370, bawah: 340, tinggi: 800 })
assert.equal(evaluasiLadle(10, stringKosong).judgement, '-', 'string kosong = belum diisi')

// NG menang atas kosong: kegagalan yang sudah pasti tidak boleh tersembunyi.
const ngDanKosong = entry({ atas: 999, tengah: 370, bawah: 340, tinggi: 800 })
delete ngDanKosong.dinding.d.atas
assert.equal(evaluasiLadle(10, ngDanKosong).judgement, 'NG', 'NG mengalahkan sel kosong')

// --- peringatan salah ketik ----------------------------------------------
// 39 bukannya 390: lolos "<=390" tapi mustahil secara fisik.
const typo = entry({ atas: 39, tengah: 370, bawah: 340, tinggi: 800 })
const hasilTypo = evaluasiLadle(10, typo)
assert.equal(hasilTypo.judgement, 'OK', 'tanpa penjaga, salah ketik nol lolos jadi OK')
assert.ok(hasilTypo.ragu.includes('dinding.a.atas'), 'salah ketik nol harus masuk daftar ragu')
assert.equal(
  evaluasiLadle(10, entry({ atas: 390, tengah: 380, bawah: 355, tinggi: 830 })).ragu.length,
  0,
  'nilai normal tidak boleh ditandai ragu'
)

// --- get/set bersarang ----------------------------------------------------
const kosong = {}
const diisi = setNilai(setNilai(kosong, 'dinding.a.atas', 380), 'tanggul.ab', 150)
assert.equal(getNilai(diisi, 'dinding.a.atas'), 380)
assert.equal(getNilai(diisi, 'tanggul.ab'), 150)
assert.equal(getNilai(diisi, 'dinding.z.atas'), undefined, 'key tidak ada -> undefined, bukan error')
assert.deepEqual(kosong, {}, 'setNilai tidak boleh mengubah objek asal')

console.log('OK - semua cek dimensiStandar lolos')
