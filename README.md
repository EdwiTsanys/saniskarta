# SANISKARA

Game browser 2D Pixel-Art **Action-Adventure RPG** bernuansa fantasi Indonesia/Nusantara, dibangun dengan **Phaser 3**, **Vite**, dan **JavaScript ES Modules**.

## Dokumentasi
- Master GDD (Tahap 1–12, Keputusan #01–#20): `docs/SANISKARA_GDD.md`
- Roadmap Prompt Implementasi (Fase 1–8): `docs/IMPLEMENTATION_PROMPTS.md`

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

Untuk build produksi:
```bash
npm run build
```

## Status Pengembangan
- **Fase 1 (Selesai):** Fondasi Phaser 3 + Vite, rendering pixel-perfect, `EventBus`, `LocalizationManager` (ID/EN), `SaveManager` berversi + Export/Import JSON, `TimeManager`, `TitleScene`, `SettingsUI`.
- **Fase 2 (Selesai):** `CharacterCreateScene` (*Layered Pixel Art*), **Desa Awal** (Tiled JSON `16×16`), Movement 4 arah + diagonal ternormalisasi, Collision, Depth Sorting, & Kamera halus.
- **Fase 3 (Selesai):** Combat Core real-time, 3 Resource Bar (`HP`, `Stamina`, `Energi Daya`), 2 Slot Senjata (`Tab`) & 4 tipe senjata, Dodge & *Perfect Dodge*, 3 Skill Aktif (`Q/R/F`), 4 Efek Status (*Poison, Burn, Stagger, Noda*), & 3 Musuh Dasar + AI.
- **Fase 4 (Selesai):** Sistem Level & 5 Atribut (`VIT, STR, AGI, SPR, END`), *Weapon Mastery*, 7 Slot Equipment + refleksi visual, **Tempa `+1` s/d `+5` (100% berhasil)**, **Craft Tier**, Inventory 4 Tab (24–60 slot + *Pending Rewards*), Quick-Use `1`–`4`, *Hybrid Loot*, & Ekonomi (*Keping* & *Serpihan Daya*).
- **Fase 5 (Selesai):** `RegionDatabase` (6 wilayah Semi-Open World), wilayah ke-2 **Hutan Purba** (Tiled JSON `48×34`, Lv 3–8, *Penjaga Akar*, *Lonceng Angin Kuno*), `RegionTransitionSystem`, **Batu Prasasti Fast Travel**, **Peta Dunia (`M`)**, serta **Day/Night Cycle & Weather System** berbasis timestamp.
- **Fase 6 (Selesai):** 4 NPC Nusantara berjadwal (*Ki Wira, Mbah Darin Penjaga Tradisi, Empu Bima, Nyi Sari*), Dialog Bercabang (*typewriter*, tukar *Serpihan Daya*, & *Reset Atribut*), **Quest System** (2 Misi Utama + 2 Misi Sampingan + penanda Peta `[!]`), dan **Discovery Journal (`L`)** 16 entri terinspirasi motif folklor Eks-Karesidenan Pati (`docs/FOLKLORE_STORY_MAP.md`).
- **Fase 7 (Selesai):** Handcrafted Dungeon pertama **Gua Tirta Purba** (Tiled JSON `44×36`), puzzle lingkungan (*Saklar Rune `[E]`* + *Kristal Target* lintas air dengan Busur/Skill), jalur rahasia & peti tersembunyi, *Sendang Pemulihan*, *Tuas Pintasan Permanen*, **Boss Multi-Fase *Maheswara Watu*** (`BossController` + `BossBarUI`), Relik Legendaris *Inti Watu Penyeimbang*, serta integrasi Quest & Discovery (18 entri).
- **Fase 8 (Selesai):** **Rumah Pribadi (`HomeScene`)** lengkap (Tiled JSON `26×22`, interior + halaman, *Tempat Tidur* pulih & atur waktu, **Storage Chest**, **Dekorasi Furnitur Grid**, **Altar Pajangan Relik & Trofi Boss**), **Masak & Jamu Nusantara** dengan buff pertarungan (`PlayerStats.activeBuffs`), **Memancing Ringan** (*timing mini-game* di sungai Desa Awal & Hutan Purba), **Kebun Herbal (6 petak) & Meja Olah Material (2 slot) Berbasis Timestamp/Offline**, **AudioManager SFX** berbasis Web Audio API, serta total **21 entri Discovery Journal** & lokalisasi ID/EN 100%.
