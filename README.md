# Game Sandy

Koleksi game HTML5 buat dimainin di HP. Tiap game ada di foldernya sendiri dan bisa di-install sebagai PWA (jalan offline).

| Game | Folder |
|---|---|
| Blok Ledak — arena bom ala Bomberman, landscape, 4 mode + perk + toko | `blok-ledak/` |
| Sudoku — 4 tingkat, tantangan harian, catatan, petunjuk | `sudoku/` |
| Catur — lawan komputer 5 level atau 2 pemain, jam catur | `catur/` |
| Jaga Benteng — tower defense, 4 dunia, 9 peta, 4 menara, 20 gelombang | `jaga-benteng/` |
| Istana Pasir — duel istana 2 pemain real-time, online pakai kode ruangan 4 angka atau lawan komputer | `istana-pasir/` |
| RACE AGAIN — balap kart 3D, 8 pembalap, 3 trek, drift turbo berantai, item, mode piala | `race-again/` |

Main online: aktifkan GitHub Pages (Settings → Pages → branch `main`, folder `/root`).

## Lisensi pihak ketiga (Catur)

- Mesin komputer: [Stockfish](https://stockfishchess.org) 19 versi lite (build WebAssembly dari paket npm `stockfish`), lisensi GPL-3.0 — lihat `catur/engine/COPYING.txt`.
- Aturan langkah: [chess.js](https://github.com/jhlywa/chess.js), lisensi BSD-2-Clause — lihat `catur/lib/LICENSE-chess.js.txt`.
- Gambar bidak: set "cburnett" karya Colin M.L. Burnett (diambil dari paket chessground), lisensi GPL / CC BY-SA.

## Lisensi pihak ketiga (RACE AGAIN)

- Mesin 3D: [Three.js](https://threejs.org) 0.188.0, lisensi MIT, lihat `race-again/lib/LICENSE-three.txt`. Berkasnya dibundel dari paket npm resmi (hanya bagian yang dipakai) dengan esbuild.
- Trek, pembalap, kart, suara, dan musik dibuat khusus untuk game ini lewat kode. Tidak ada aset dari game lain.

## Istana Pasir: main online

Ruangan online disimpan di Firestore proyek Daily Stars (`families/DUEL-ROOM-<kode>/...`), jadi tidak perlu akun atau pengaturan tambahan. Kedua HP menjalankan simulasi yang sama persis; yang dikirim cuma kartu yang ditaruh (dengan jeda 0,3 detik), dan HP pembuat ruangan mengirim cek keadaan tiap 5 detik buat jaga-jaga kalau sempat beda.
