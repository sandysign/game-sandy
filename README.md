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

## Istana Pasir: main online

Ruangan online disimpan di Firestore proyek Daily Stars (`families/DUEL-ROOM-<kode>/...`), jadi tidak perlu akun atau pengaturan tambahan. Kedua HP menjalankan simulasi yang sama persis; yang dikirim cuma kartu yang ditaruh (dengan jeda 0,3 detik), dan HP pembuat ruangan mengirim cek keadaan tiap 5 detik buat jaga-jaga kalau sempat beda.
