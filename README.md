# Game Sandy

Koleksi game HTML5 buat dimainin di HP. Tiap game ada di foldernya sendiri dan bisa di-install sebagai PWA (jalan offline).

| Game | Folder |
|---|---|
| Blok Ledak — arena bom ala Bomberman, landscape, 4 mode + perk + toko | `blok-ledak/` |
| Sudoku — 4 tingkat, tantangan harian, catatan, petunjuk | `sudoku/` |
| Catur — lawan komputer 5 level atau 2 pemain, jam catur | `catur/` |
| Jaga Benteng — tower defense, 4 dunia, 9 peta, 4 menara, 20 gelombang | `jaga-benteng/` |
| Istana Pasir — duel istana 2 pemain real-time, online pakai kode ruangan 4 angka atau lawan komputer | `istana-pasir/` |
| RACE AGAIN — balap kart 3D, 8 pembalap, 3 trek, drift turbo berantai, item, mode piala, main online sampai 4 orang | `race-again/` |
| Perang Balok — tembak-tembakan dunia balok 3D, 5 mode (termasuk misi dan bangun markas), 6 dunia, balok bisa dihancurkan dan dipasang, main online sampai 6 orang | `perang-balok/` |

Main online: aktifkan GitHub Pages (Settings → Pages → branch `main`, folder `/root`).

## Lisensi pihak ketiga (Catur)

- Mesin komputer: [Stockfish](https://stockfishchess.org) 19 versi lite (build WebAssembly dari paket npm `stockfish`), lisensi GPL-3.0 — lihat `catur/engine/COPYING.txt`.
- Aturan langkah: [chess.js](https://github.com/jhlywa/chess.js), lisensi BSD-2-Clause — lihat `catur/lib/LICENSE-chess.js.txt`.
- Gambar bidak: set "cburnett" karya Colin M.L. Burnett (diambil dari paket chessground), lisensi GPL / CC BY-SA.

## Lisensi pihak ketiga (RACE AGAIN)

- Mesin 3D: [Three.js](https://threejs.org) 0.187.0, lisensi MIT. Efek cahaya: [postprocessing](https://github.com/pmndrs/postprocessing) 6.39.6, lisensi Zlib. Efek suara: [ZzFX](https://github.com/KilledByAPixel/ZzFX) 1.4.0, lisensi MIT. Ketiganya dari paket npm resmi, dibundel jadi `race-again/lib/engine.min.js` (hanya bagian yang dipakai); teks lisensi ada di folder yang sama.
- Musik: lagu orisinal yang dimainkan dengan rekaman instrumen FluidR3 GM (Frank Wen dkk., MIT), lihat `race-again/music/LICENSE-FluidR3.txt`.
- Trek, pembalap, dan kart dibuat khusus untuk game ini lewat kode. Tidak ada aset dari game lain.

## RACE AGAIN: main online

Sampai 4 pemain, sisanya diisi komputer. Firestore proyek Daily Stars (`families/RACE-ROOM-<kode>/...`) hanya dipakai untuk mempertemukan perangkat; selama balapan data dikirim langsung antar perangkat lewat WebRTC, jadi tidak memakan kuota Firestore. Tidak ada server perantara (TURN), sehingga beberapa jaringan seluler atau kantor bisa gagal tersambung. Paling aman di WiFi yang sama.

## Perang Balok

- Main online memakai pola yang sama dengan RACE AGAIN: Firestore (`families/BLOK-ROOM-<kode>/...`) hanya untuk mempertemukan perangkat, lalu data dikirim langsung lewat WebRTC tanpa server TURN. Pemain bisa menyusul saat permainan sudah berjalan. Kalau pembuat ruangan keluar, permainan selesai.
- Tiap perangkat menggerakkan pemainnya sendiri. Perangkat pembuat ruangan menggerakkan bot dan monster, mencatat skor, dan menentukan urutan perubahan balok supaya dunia di semua perangkat tetap sama. Peta dibuat dari angka acak yang sama, jadi `world.js` bagian pembuat peta tidak boleh memakai `Math.sin` atau `Math.random`.
- Mesin 3D: [Three.js](https://threejs.org) 0.187.0 (MIT), dibundel jadi `perang-balok/lib/three.min.js` dan hanya berisi bagian yang dipakai. Kelas Three.js baru perlu dibundel ulang.
- Tekstur, jagoan, monster, dan peta dibuat lewat kode. Musiknya lagu orisinal dengan instrumen FluidR3 GM (MIT). Tidak ada aset Minecraft.
- Lokasi Perang Balok: Desa Hijau, Kuil Gurun, Benteng Salju, Pulau Bajak Laut, Gunung Berapi, dan Stasiun Bulan. Semua dibuat lewat kode di `perang-balok/world.js`, dan hasilnya harus sama di semua perangkat.
- Siang, malam, dan cuaca Perang Balok dihitung di `perang-balok/suasana.js` dari waktu permainan, jadi sama di semua perangkat.
- Kendaraan Perang Balok ada di `perang-balok/kendaraan.js` (bentuk, tenaga, kursi) dan jalur keretanya di `perang-balok/rel.js`. Geraknya dihitung di `game.js`, oleh perangkat sopirnya.
- Koleksi dan koin Perang Balok ada di `perang-balok/toko.js`, cerita dan bos misi ada di `perang-balok/misi.js`. Koin tersimpan di perangkat masing-masing dan tidak bisa dibeli.
- Ucapan musuh ada di `perang-balok/music/suara.mp3`, dibuat dengan ElevenLabs (elevenlabs.io, paket gratis, nonkomersial), satu suara untuk tiap tokoh. Potongan waktu dan kalimatnya ada di `perang-balok/talk.js`.

## Istana Pasir: main online

Ruangan online disimpan di Firestore proyek Daily Stars (`families/DUEL-ROOM-<kode>/...`), jadi tidak perlu akun atau pengaturan tambahan. Kedua HP menjalankan simulasi yang sama persis; yang dikirim cuma kartu yang ditaruh (dengan jeda 0,3 detik), dan HP pembuat ruangan mengirim cek keadaan tiap 5 detik buat jaga-jaga kalau sempat beda.
