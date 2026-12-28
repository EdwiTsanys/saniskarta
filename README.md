# SANISKARA

**Mainkan Langsung (Desktop & Mobile):** https://saniskarta.vercel.app

**SANISKARA** adalah game browser 2D Pixel-Art **Action-Adventure RPG** bernuansa fantasi Indonesia/Nusantara yang dapat dimainkan di **Desktop** maupun **Perangkat Mobile (Touch & Virtual Analog)**.

Jelajahi desa tropis dan hutan purba yang hidup dengan siklus siang-malam serta cuaca dinamis, lawan makhluk yang terseret *Noda*, taklukkan dungeon *handcrafted* & Boss multi-fase, racik jamu Nusantara, memancing di tepi sungai, dan bangun rumah pribadimu.

## Fitur Utama
- **Kustomisasi Karakter (*Layered Pixel Art*):** Pilih warna kulit, gaya & warna rambut, serta pakaian Nusantara; perlengkapan kepala dan senjata tampil langsung di karakter.
- **Pertarungan Real-Time Responsif:** 4 tipe senjata (*Parang/Pedang, Keris, Tombak, Busur*) dengan 2 slot senjata cepat, *Dodge* & *Perfect Dodge*, 3 *Skill Aktif* berbasis **Energi Daya**, serta 4 efek status (*Racun, Terbakar, Goyah, Noda*).
- **Progresi, Perlengkapan, & Tempa:** Sistem Level & 5 Atribut (*VIT, STR, AGI, SPR, END*), *Weapon Mastery*, Tas & Perlengkapan bergaya *paper-doll* (7 slot equipment + popup detail), Kerajinan, dan Tempa `+1` s/d `+5` (100% berhasil).
- **Eksplorasi Dunia, NPC, Quest, & Jurnal Penemuan:** Wilayah **Desa Awal** & **Hutan Purba** dengan *Batu Prasasti Fast Travel*, siklus Pagi–Malam & 4 kondisi cuaca, NPC berjadwal, dialog bercabang, misi utama/sampingan, dan **Jurnal Penemuan** bernuansa folklor Nusantara.
- **Dungeon Handcrafted & Boss Multi-Fase:** Jelajahi **Gua Tirta Purba** lengkap dengan puzzle lingkungan, jalur rahasia, jalan pintas permanen, dan pertempuran melawan Boss **Maheswara Watu**.
- **Rumah Pribadi & Aktivitas Santai:** Interior & halaman rumah (*Tempat Tidur*, *Peti Simpan*, *Dekorasi Grid*, *Pajangan Relik & Trofi Boss*), *Masak & Jamu* pemberi buff, *Memancing Ringan*, serta *Kebun Herbal* & *Meja Olah Material* berbasis waktu nyata (*offline-safe*).
- **Dukungan Desktop & Mobile + Dual Bahasa:** Kontrol keyboard/mouse sekaligus *Virtual Analog* multi-touch & tombol ikon ber-badge hotkey, penyimpanan `LocalStorage` (+ Export/Import JSON), serta dukungan **Bahasa Indonesia** & **English**.

## Kontrol Permainan
| Aksi | Desktop | Mobile / Touch |
|---|---|---|
| Bergerak | `W A S D` / Tombol Panah | Virtual Analog (kiri bawah) |
| Serang / Serang Berat | `Klik` / `J` (tahan untuk berat) | Tombol Serang `J` (kanan bawah) |
| Dodge / Menghindar | `Spasi` / `Shift` | Tombol `SPC` |
| Ganti Senjata | `Tab` | Tombol `TAB` / Tap slot senjata |
| Skill Aktif (1–3) | `Q`, `R`, `F` | Tap slot skill di dock bawah |
| Interaksi | `E` | Tombol `E` |
| Quick-Use Jamu/Makanan | `1` – `4` | Tap slot cepat `1–4` |
| Menu (Karakter, Tas, Tempa, Jurnal, Peta, Settings) | `C`, `I`, `K`, `L`, `M`, `ESC` | Tap ikon menu di pojok atas |

## Teknologi
- [Phaser 3](https://phaser.io/) (2D Game Engine & Arcade Physics)
- [Vite](https://vite.dev/) (Dev Server & Production Bundler)
- JavaScript ES Modules (tanpa framework tambahan & tanpa backend)
- HTML5, CSS3, Web Audio API (SFX prosedural), & LocalStorage

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

Build produksi:
```bash
npm run build
```

## Deployment
Proyek ini di-deploy di **Vercel** dan dapat dimainkan langsung di https://saniskarta.vercel.app (konfigurasi tersedia pada `vercel.json`).
