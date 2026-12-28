# SANISKARA — Roadmap Prompt Implementasi (Fase 1–8)

Gunakan daftar prompt berikut secara berurutan agar pengembangan **SANISKARA** tetap modular, teruji di setiap fase, dan selalu selaras dengan `docs/SANISKARA_GDD.md`.

---

## Fase 1 — Fondasi Project, Localization, EventBus & Save System *(Dikerjakan Pertama)*

> **Tujuan:** Menyiapkan fondasi project bersih Phaser 3 + Vite + JavaScript ES Modules, konfigurasi pixel art, sistem localization ID (default) & EN, `EventBus`, `SaveManager` berversi, `TimeManager`, `TitleScene`, dan `SettingsUI`.
>
> **Kriteria Selesai:**
> - `npm run dev` dan `npm run build` berjalan bersih tanpa error console.
> - Layar judul **SANISKARA** tampil tajam (pixel-perfect).
> - Pengaturan bahasa Indonesia ↔ Inggris langsung memperbarui seluruh UI dan tersimpan di LocalStorage.
> - Save/Load/Reset/Export/Import JSON teruji.

---

## Fase 2 — Character Creation (Layered Sprite), Desa Awal & Movement

> **Prompt Siap Pakai:**
> Lanjutkan pengembangan proyek **SANISKARA** (baca `docs/SANISKARA_GDD.md` terlebih dahulu) pada **Fase 2**.
>
> Implementasikan:
> 1. **CharacterCreateScene** dengan kustomisasi *layered pixel-art sprite* (nama, warna kulit, gaya & warna rambut, pakaian awal bernuansa Nusantara) yang disimpan ke `SaveManager`.
> 2. **Desa Awal** berbasis tilemap Tiled JSON (`16×16 px`) bernuansa tropis Indonesia (rumah pemain, pendopo, sawah, sungai, jembatan bambu, gerbang menuju Hutan Purba, dan satu *Batu Prasasti* awal).
> 3. **Player & Movement System**: kontrol WASD/Arrow 4 arah + diagonal ternormalisasi, animasi idle/jalan 4 arah pada *layered sprite*, bayangan karakter, *depth sorting*, collision terstruktur, dan kamera halus terkunci di batas map.
> 4. Integrasikan transisi `TitleScene` → `CharacterCreateScene` (permainan baru) atau langsung `WorldScene` (lanjutkan permainan).
>
> Jangan dulu membuat sistem pertarungan, inventory, atau quest. Pastikan `npm run dev` dan `npm run build` bebas error.

---

## Fase 3 — Combat Core, 3 Resource Bar & Musuh Dasar

> **Prompt Siap Pakai:**
> Lanjutkan pengembangan **SANISKARA** pada **Fase 3 — Combat Core** mengacu pada `docs/SANISKARA_GDD.md`.
>
> Implementasikan:
> 1. **3 Resource Bar** (`HP`, `Stamina`, `Energi Daya`) pada `PlayerStats` & `CombatHUD` di `UIScene`.
> 2. **Sistem Pertarungan Real-Time (`CombatSystem`)**: serangan dasar, *charged attack*, *Dodge Roll* dengan *i-frame* & deteksi **Perfect Dodge** (memulihkan *Energi Daya*), *hitstop* ringan, *knockback*, angka *damage*, dan *telegraph* serangan.
> 3. **2 Slot Senjata (`Tab`)** dengan 4 tipe senjata dasar (*Keris, Tombak, Pedang, Busur*) yang memiliki pola *hitbox* dan kecepatan berbeda serta terlihat pada *layered sprite*.
> 4. **3 Slot Skill Aktif** berbasis *Energi Daya* + **4 Efek Status Ringan** (*Poison, Burn, Stagger, Noda*).
> 5. **Musuh & AI Dasar (`EnemyBase`, `EnemyAI`)** di zona pinggir hutan/latihan (idle, patrol, chase, telegraph, attack, stagger, defeat) + *respawn* non-punitif ke *Batu Prasasti* saat HP pemain habis.
>
> Pastikan seluruh teks lewat `LocalizationManager` (ID/EN) dan seluruh event dikirim melalui `EventBus`.

---

## Fase 4 — Stats, Equipment (7 Slot & Tempa), Inventory (4 Tab) & Ekonomi

> **Prompt Siap Pakai:**
> Lanjutkan pengembangan **SANISKARA** pada **Fase 4 — Progression, Equipment, Inventory & Economy** mengacu pada `docs/SANISKARA_GDD.md`.
>
> Implementasikan:
> 1. **Sistem Level & 5 Atribut Inti** (*Raga/VIT, Tenaga/STR, Ketangkasan/AGI, Daya/SPR, Stamina/END*) dengan +3 poin/level + **Weapon Mastery** + **CharacterMenuUI (`C`)**.
> 2. **Database Item & Equipment (`src/data/items.js`, `equipment.js`)** dengan 5 rarity (`Common`–`Legendary`), 7 slot perlengkapan termasuk *Relic*, tanpa *durability*, serta refleksi visual *equipment* pada *layered sprite*.
> 3. **InventorySystem & InventoryUI (`I`)**: 4 tab (*Equipment, Consumable, Material, Key Item & Lore*), 24 slot awal dapat diperluas hingga 48–60, 3–4 **Quick-Use HUD (`1`–`4`)**, loot **Hybrid** (*auto-pickup* magnet untuk drop/koin & `E` untuk peti/flora), serta proteksi tas penuh (*Pending Rewards*).
> 4. **EconomySystem** (*Keping* & *Serpihan Daya*) + **CraftingForgeSystem** (*Craft Tier* & **Tempa `+1` s/d `+5`** 100% berhasil).
> 5. Integrasi penuh dengan `SaveManager`.

---

## Fase 5 — Semi-Open World, Hutan Purba, Prasasti Fast Travel, Peta & Day/Night Weather

> **Prompt Siap Pakai:**
> Lanjutkan pengembangan **SANISKARA** pada **Fase 5 — World Expansion & Environment** mengacu pada `docs/SANISKARA_GDD.md`.
>
> Implementasikan:
> 1. **RegionDatabase** untuk seluruh 6 wilayah (2 wilayah awal dapat dimainkan: **Desa Awal** & **Hutan Purba** Lv 3–8; 4 wilayah lain terdaftar rapi untuk ekspansi berikutnya).
> 2. **RegionTransitionSystem**: perpindahan mulus *fade-out/fade-in* antarwilayah dengan *spawn point* aman dan *cleanup* scene defensif (Phaser 3.90+ safe).
> 3. **Batu Prasasti / Sendang**: aktivasi checkpoint, pemulihan, simpan progres, dan **Fast Travel** via **WorldMapUI (`M`)**.
> 4. **DayNightWeatherSystem**: 4 periode hari (Pagi, Siang, Sore, Malam) dan 4 cuaca (Cerah, Berawan, Hujan Ringan, Hujan Deras) dengan kontras palet tropis hangat vs mistis tanpa menggelapkan UI, tersimpan lewat `TimeManager`.

---

## Fase 6 — NPC, Dialogue Bercabang, Quest & Discovery Journal

> **Prompt Siap Pakai:**
> Lanjutkan pengembangan **SANISKARA** pada **Fase 6 — NPC, Quest & Discovery** mengacu pada `docs/SANISKARA_GDD.md`.
>
> Implementasikan:
> 1. **NPC & DialogueSystem**: penduduk awal di *Desa Awal* (termasuk *Penjaga Tradisi* untuk penukaran *Serpihan Daya* & *reset stat* mid-game, Pandai Besi, dan Tetua Desa) dengan dialog bercabang & jadwal sederhana berbasis periode hari.
> 2. **QuestSystem**: *Main Quest* (penanda jelas di peta) dan *Side Quest*, pelacakan progres berbasis event (`EventBus`), serta pemberian hadiah EXP/*Keping*/*Serpihan Daya*/item.
> 3. **DiscoverySystem & JournalUI (`J`)**: mencatat flora, fauna, monster, artefak, lokasi, dan rahasia dengan tampilan siluet untuk entri yang belum ditemukan serta petunjuk naratif (tanpa membocorkan koordinat rahasia).

---

## Fase 7 — Handcrafted Dungeon Pertama & Boss Multi-Fase

> **Prompt Siap Pakai:**
> Lanjutkan pengembangan **SANISKARA** pada **Fase 7 — Handcrafted Dungeon & Boss** mengacu pada `docs/SANISKARA_GDD.md`.
>
> Implementasikan:
> 1. **DungeonScene** untuk dungeon pertama di *Hutan Purba* (map Tiled JSON *handcrafted*).
> 2. **Mekanisme Puzzle Lingkungan** (saklar/prasasti, target panah, gerbang terkunci), jalur rahasia berisi *Relic* atau material langka, serta **shortcut** menuju arena Boss.
> 3. **BossController & BossBarUI**: Boss pertama multi-fase dengan pola *telegraph* jelas, mekanik *Stagger Gauge*, perubahan serangan di fase 2, hadiah *Serpihan Daya*, *Relic* pertama, dan trofi Boss.
> 4. Pembaruan status penyelesaian dungeon & *Main Quest* di `SaveManager`.

---

## Fase 8 — Rumah Pribadi, Aktivitas Santai (Masak, Memancing, Kebun) & Polish

> **Prompt Siap Pakai:**
> Lanjutkan pengembangan **SANISKARA** pada **Fase 8 — Home & Life Activities** mengacu pada `docs/SANISKARA_GDD.md`.
>
> Implementasikan:
> 1. **HomeScene**: interior & halaman rumah pemain di *Desa Awal* terhubung mulus ke `WorldScene`, dilengkapi tempat tidur (pulih + atur waktu), **Storage Chest**, penempatan furnitur berbasis grid ringan, dan area pajangan **Relic & Trofi Boss**.
> 2. **Masak & Herbalisme Nusantara**: resep makanan dan jamu pemberi *buff* pertarungan.
> 3. **Memancing Ringan**: mini-game *timing* singkat di sungai desa & hutan, terhubung ke Inventory & Discovery.
> 4. **Kebun Herbal & Processing Berbasis Timestamp**: 4–8 petak tanam herbal dan pengolahan material yang progresnya tetap dihitung saat offline lewat `TimeManager`.
> 5. Polish menyeluruh: audio/SFX placeholder, cek lokalisasi ID/EN 100%, uji transisi seluruh scene, dan verifikasi `npm run build`.
