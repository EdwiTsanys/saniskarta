# SANISKARA — Master Game Design Document (GDD)

> **Status Dokumen:** Finalisasi Desain Awal (Tahap 1–12, Keputusan #01–#20 Terkunci)  
> **Versi:** 1.0  
> **Bahasa Default Game:** Bahasa Indonesia (Bahasa Inggris sebagai alternatif)  
> **Target Platform Awal:** Browser Desktop (dijalankan secara lokal)

---

## Ringkasan Keputusan Desain (#01–#20)

| # | Aspek | Keputusan Terkunci |
|---|---|---|
| **#01** | Struktur Dunia | **Semi-Open World** — 6 wilayah besar saling terhubung yang terbuka bertahap |
| **#02** | Sejarah Kuno | **Awalnya Harmonis, Lalu Terpecah** — Harmoni lewat *Daya Saniskara* retak akibat ambisi manusia |
| **#03** | Konflik Utama | **Keserakahan Manusia & Kekuatan Misterius** — Misteri dua lapis dengan fenomena *Noda Saniskara* |
| **#04** | Identitas Protagonis | **Penduduk Biasa yang Menjadi Petualang** — Tanpa garis keturunan spesial di awal |
| **#05** | Visual Karakter | **Kustomisasi Layered Pixel Art** — Nama, warna kulit, gaya/warna rambut, pakaian awal + refleksi visual *equipment* |
| **#06** | Sistem Build | **Build Fleksibel** — Tanpa kelas terkunci; 5 atribut inti, *Weapon Mastery*, 3 slot skill aktif + 3 pasif, *reset stat* mid-game |
| **#07** | Rasa Pertarungan | **Seimbang & Responsif** — Ramah saat eksplorasi, menantang melawan Elite & Boss; 2 slot senjata (`Tab`) |
| **#08** | Resource Bar | **3 Bar (HP + Stamina + Energi Daya)** — + 4 efek status ringan (*Poison, Burn, Stagger, Noda*) |
| **#09** | Upgrade Equipment | **Craft Tier + Tempa Ringan (`+1` s/d `+5`)** — 100% berhasil, tanpa RNG hancur |
| **#10** | Durability | **Tanpa Durability** — Senjata dan armor tidak pernah rusak atau tumpul |
| **#11** | Kapasitas Inventory | **Slot-Based Terkategori yang Bisa Diperluas** — 4 tab, mulai 24 slot hingga 48–60 + *Storage Chest* |
| **#12** | Pengambilan Loot | **Hybrid** — Magnet *auto-pickup* untuk drop/koin pertarungan; `E` manual untuk peti, flora langka, dan rahasia |
| **#13** | Desain Dungeon | **Handcrafted Terkurasi** — Lore-driven, teka-teki lingkungan, jalur rahasia, jalan pintas, Boss multi-fase |
| **#14** | Panduan Eksplorasi | **Seimbang** — Penanda peta jelas untuk *Main Quest*; petunjuk naratif/lingkungan untuk rahasia + *Fast Travel* Prasasti |
| **#15** | Aktivitas Sampingan | **Ringan & Mendukung Petualangan** — Memancing singkat, Masak/Jamu *buff*, Kebun Herbal & *Processing* berbasis timestamp |
| **#16** | Markas Pemain | **Rumah Pribadi Fungsional + Dekorasi Ringan** — Istirahat, *Storage Chest*, stasiun crafting/kebun, pajangan trofi/relik |
| **#17** | Ekonomi & Mata Uang | **Dua Mata Uang (*Keping* & *Serpihan Daya*)** — Nol monetisasi, nol *daily login/gacha* |
| **#18** | Kurva Kesulitan | **Level Wilayah Tetap (*Zone-Based*)** — Level 1–30 lintas 6 wilayah; EXP dari pertarungan & eksplorasi |
| **#19** | Arah Visual & Palet | **Tropis Cerah-Hangat dengan Kontras Mistis** — Desa/pesisir hangat vs reruntuhan/tanah terkutuk mistis |
| **#20** | Fondasi Teknis | **Project Baru Bersih** — Phaser 3 + Vite + JavaScript ES Modules + LocalStorage + Tiled JSON |

---

## Tahap 1 — Fondasi & Visi Permainan

### 1.1 Identitas Proyek
- **Nama:** SANISKARA
- **Genre:** Action-Adventure RPG
- **Gaya Visual:** Top-Down 2D Pixel Art
- **Tema:** Fantasy, Nature, Mystery, Exploration
- **Identitas Budaya:** Terinspirasi alam, arsitektur, tradisi, dan cerita rakyat Indonesia/Nusantara secara orisinal (bukan salinan mentah lokasi atau tokoh legenda nyata).
- **Mode:** Single-player
- **Bahasa:** Bahasa Indonesia (default), Bahasa Inggris (alternatif via Settings)

### 1.2 Visi Utama
Menghadirkan dunia fantasi Nusantara yang terasa hidup, hangat, dan penuh misteri—mendorong pemain untuk menjelajah, bertarung secara responsif, mengungkap sejarah kuno, membangun karakter sesuai gaya bermain, sekaligus menikmati aktivitas santai tanpa paksaan *grinding* harian.

### 1.3 Enam Pilar Gameplay
1. **Exploration** — Menjelajahi desa, hutan purba, pegunungan berkabut, pesisir, reruntuhan kuno, dan wilayah terkutuk.
2. **Combat** — Pertarungan real-time melawan monster, elite, dan boss dengan kombinasi senjata, *dodge*, dan *Daya Saniskara*.
3. **Character Progression** — Perkembangan level, 5 atribut, *Weapon Mastery*, skill aktif/pasif, serta penempaan perlengkapan.
4. **Mystery & Discovery** — Mengungkap sejarah *Daya Saniskara*, artefak kuno, teka-teki lingkungan, dan catatan rahasia.
5. **Life & Collection** — Memancing, memasak/meramu jamu, berkebun herbal, crafting, serta menata rumah dan pajangan koleksi.
6. **Story & Quest** — Berinteraksi dengan penduduk, menjalankan misi utama & sampingan, serta memahami kisah tiap wilayah.

### 1.4 Gameplay Loop Utama
`Jelajah Wilayah & Kumpulkan Bahan` → `Bertarung / Selesaikan Puzzle & Dungeon` → `Peroleh EXP, Keping, Serpihan Daya, Loot & Penemuan` → `Kembali ke Desa/Rumah untuk Craft, Tempa, Masak & Atur Build` → `Buka Wilayah, Rahasia & Tantangan Lebih Dalam`.

---

## Tahap 2 — World Building

### 2.1 Struktur Dunia (Keputusan #01: Semi-Open World)
Dunia Saniskara terdiri dari **6 wilayah besar** yang saling terhubung dan dibuka secara bertahap seiring progres cerita dan eksplorasi:

| No | Wilayah | Rentang Level | Karakteristik Lingkungan | Aktivitas Utama |
|---|---|---|---|---|
| 1 | **Desa Awal** | Lv 1–3 | Desa tropis hangat, sawah terasering, sungai jernih, rumah kayu & pendopo | Markas pemain, NPC, crafting, tempa, kebun, tutorial |
| 2 | **Hutan Purba** | Lv 3–8 | Kanopi lebat, pohon raksasa, flora bercahaya, reruntuhan kecil & sendang | Eksplorasi, berburu, bahan alam, dungeon pertama |
| 3 | **Pesisir Selatan** | Lv 8–14 | Pantai tropis, dermaga kayu, gua karang, pulau kecil misterius | Memancing, misteri pesisir, dungeon gua laut |
| 4 | **Pegunungan Kabut** | Lv 10–17 | Tebing berkabut, jalur batu, gua tambang, candi kecil di puncak | Tambang bijih langka, elite enemy, dungeon tambang/candi |
| 5 | **Reruntuhan Kuno** | Lv 17–23 | Kompleks batu purba, prasasti, mekanisme kuno, penjaga batu | Puzzle lingkungan, artefak, lore inti, dungeon besar |
| 6 | **Tanah Terkutuk** | Lv 23–30 | Wilayah terdampak berat *Noda Saniskara*, langit temaram, aura ungu-teal | Tantangan endgame, boss akhir, penyingkapan konflik utama |

*(Catatan: rentang level Pesisir Selatan dan Pegunungan Kabut sengaja sedikit tumpang-tindih agar pemain tetap merasakan kebebasan rute pada fase tengah permainan.)*

### 2.2 Inspirasi Folklor Nusantara
Buku *Cerita Rakyat di Jawa Tengah: Pemetaan Sastra di Eks-Karesidenan Pati* dijadikan referensi inspirasi kreatif (dengan tetap memverifikasi cakupan wilayah asal cerita antara Pati, Rembang, dan Blora serta mengolahnya menjadi karakter, lokasi, dan legenda **orisinal** dunia Saniskara):
- **Saridin Adum Waris** → inspirasi tokoh pengembara/penjaga misterius berkemampuan tak terduga.
- **Maling Kopo dan Kentiri** → inspirasi misi penyelamatan, pengejaran, dan konflik antarfaksi.
- **Legenda Batu Kebo Tapaan** → inspirasi penjaga batu kuno atau boss guardian di reruntuhan.
- **Legenda Sendang Bulus Duda Brubulan** → inspirasi mata air sakral (*Sendang*) sebagai titik *checkpoint* & penjaga perairan.
- **Dampo Awang** → inspirasi misteri pesisir, kapal tua, dan peninggalan pelayaran masa lampau.

---

## Tahap 3 — Story & Lore

### 3.1 Sejarah Kuno (Keputusan #02: Harmonis Lalu Terpecah)
Pada masa silam, manusia dan entitas alam hidup berdampingan melalui aliran energi keseimbangan bernama **Daya Saniskara**, yang dijaga lewat jaringan *Batu Prasasti* dan *Sendang* di seluruh penjuru negeri. Keseimbangan itu retak ketika sebagian manusia terdorong ambisi untuk memonopoli dan memaksa *Daya Saniskara*, memicu perpecahan serta melahirkan penyimpangan energi bernama **Noda Saniskara**.

### 3.2 Konflik Utama (Keputusan #03: Dua Lapis)
- **Lapisan Permukaan (Keserakahan Manusia):** Muncul pihak/faksi yang memanfaatkan kekacauan dan artefak kuno demi kekuasaan serta kepentingan pribadi.
- **Lapisan Dalam (Kekuatan Misterius):** Di balik kerakusan manusia, *Noda Saniskara* mulai bertindak seakan memiliki kehendak sendiri—mengubah makhluk liar menjadi agresif dan membangkitkan penjaga kuno yang tertidur.

### 3.3 Protagonis (Keputusan #04: Penduduk Biasa)
Pemain memulai sebagai penduduk biasa di *Desa Awal* tanpa garis keturunan legendaris atau takdir khusus sejak lahir. Kepekaan terhadap *Daya Saniskara* dan reputasi sebagai petualang tumbuh murni lewat perjalanan, pilihan, latihan, dan relasi dengan dunia.

---

## Tahap 4 — Player Character

### 4.1 Kustomisasi Karakter (Keputusan #05: Layered Pixel Art)
Di awal permainan (`CharacterCreateScene`), pemain dapat mengatur:
- Nama karakter
- Warna kulit
- Gaya & warna rambut
- Pakaian awal bernuansa penduduk/petualang Nusantara

Sprite menggunakan sistem **lapisan (*layered sprite*)** sehingga perubahan senjata, pelindung tubuh, dan pelindung kepala yang dipakai langsung terlihat di atas kanvas.

### 4.2 Sistem Build Fleksibel (Keputusan #06)
Tidak ada pembatasan kelas permanen. Pemain bebas membangun gaya main jarak dekat, lincah, jarak jauh, atau berbasis *Daya*:

- **5 Atribut Inti** (+3 poin atribut setiap naik level):
  1. **Raga (VIT)** — Maksimum HP & ketahanan status.
  2. **Tenaga (STR)** — Kerusakan serangan fisik berat & *stagger*.
  3. **Ketangkasan (AGI)** — Kecepatan gerak, kecepatan serang, *critical*, & efisiensi *dodge*.
  4. **Daya (SPR)** — Maksimum *Energi Daya*, regenerasi, & kekuatan *skill* mistis.
  5. **Stamina (END)** — Maksimum Stamina & kecepatan pulih Stamina.
- **Reset Atribut:** Tersedia pada fase mid-game melalui NPC khusus (*Penjaga Tradisi*) menggunakan *Serpihan Daya*.
- **Weapon Mastery & Skill:** Penggunaan tiap jenis senjata menaikkan kemahiran senjata tersebut. Pemain memasang hingga **3 Skill Aktif** dan **3 Skill Pasif** sekaligus.

---

## Tahap 5 — Combat System

### 5.1 Rasa Pertarungan (Keputusan #07: Seimbang & Responsif)
- Pertarungan **real-time top-down** dengan *hitbox* jelas, *hitstop* ringan, dan *telegraph* serangan musuh yang terbaca.
- Eksplorasi umum terasa luwes dan tidak melelahkan; pertarungan melawan **Elite Enemy** dan **Boss** menuntut pembacaan pola, *timing dodge*, dan pengelolaan sumber daya.
- **2 Slot Senjata Aktif:** Dapat ditukar seketika dengan tombol `Tab` untuk kombinasi jarak dekat + jarak jauh atau elemen berbeda.
- **Konsekuensi Kekalahan Non-Punitif:** Jika HP habis, pemain kembali ke *Batu Prasasti / Sendang* terakhir atau rumah di desa **tanpa kehilangan item maupun perlengkapan**.

### 5.2 Resource Bar & Efek Status (Keputusan #08: 3 Bar)
1. **HP** — Kesehatan karakter; pulih lewat istirahat, makanan/jamu, dan *Sendang*.
2. **Stamina** — Dipakai untuk *Dodge Roll* (dengan *i-frame* singkat), *Sprint*, dan *Charged Attack*; pulih cepat saat tidak digunakan.
3. **Energi Daya** — Dipakai untuk *Skill Aktif* dan teknik *Daya Saniskara*; pulih lewat regenerasi pasif pelan, serangan dasar yang mengenai musuh, bonus **Perfect Dodge**, serta ramuan/jamu.

**4 Efek Status Ringan:**
- **Poison (Racun):** Pengurangan HP berkala.
- **Burn (Terbakar):** Kerusakan api berkala dan sedikit menurunkan pertahanan.
- **Stagger (Goyah):** Menghentikan aksi musuh/boss sesaat dan membuka celah *damage* ekstra.
- **Noda (Tainted):** Menurunkan efisiensi pemulihan *Energi Daya* sementara (khas musuh terkontaminasi *Noda Saniskara*).

---

## Tahap 6 — Weapon & Equipment

### 6.1 Jenis Senjata Awal (4 Tipe)
1. **Keris** — Cepat, lincah, *critical* tinggi, cocok untuk *hit-and-run* & *Perfect Dodge*.
2. **Tombak** — Jangkauan menengah, serangan tusuk & sapuan yang aman menjaga jarak.
3. **Pedang / Parang Fantasi** — Seimbang antara kecepatan, sudut tebasan, dan *stagger*.
4. **Busur** — Jarak jauh, tembakan *charged* presisi, memicu titik lemah musuh & puzzle lingkungan.

### 6.2 Slot Perlengkapan (7 Slot) & Rarity
- **7 Slot:** Senjata Utama, Senjata Cadangan, Pelindung Kepala, Zirah/Pakaian, Alas Kaki, Aksesori, dan **Relic** (artefak kuno pemberi efek pasif unik).
- **5 Tingkat Rarity:** `Common` → `Uncommon` → `Rare` → `Epic` → `Legendary`.

### 6.3 Upgrade & Durability (Keputusan #09 & #10)
- **Craft Tier + Tempa Ringan (`+1` s/d `+5`):** Pemain membuat tier perlengkapan baru dari bahan wilayah, lalu menempanya hingga `+5` dengan **tingkat keberhasilan 100%** (tanpa peluang gagal atau hancur).
- **Tanpa Durability:** Senjata dan armor tidak pernah patah atau membutuhkan biaya perbaikan rutin.

---

## Tahap 7 — Item & Inventory

### 7.1 Kapasitas & Kategori (Keputusan #11)
Inventory berbasis slot yang dapat diperluas dari **24 slot awal** hingga **48–60 slot** melalui peningkatan tas, ditambah **Storage Chest** di rumah:

| Tab | Stack Limit | Contoh Isi |
|---|---|---|
| **Equipment** | `1` | Senjata, armor, aksesori, relic |
| **Consumable** | `20` | Jamu, makanan *buff*, ramuan pemulih HP/Daya |
| **Material** | `99` | Kayu, bijih, taring monster, herbal, serpihan bahan |
| **Key Item & Lore** | Terpisah (tanpa beban slot tas) | Kunci dungeon, artefak misi, catatan kuno |

- **Quick-Use HUD:** 3–4 slot pintas (`1`–`4`) untuk memakai *consumable* langsung saat bertarung.

### 7.2 Mekanisme Pengambilan Loot (Keputusan #12: Hybrid)
- **Auto-Pickup Magnet:** Drop monster dan *Keping* otomatis tertarik ketika pemain mendekat.
- **Interaksi Manual (`E`):** Peti harta, flora/herbal langka, prasasti, dan objek rahasia.
- **Proteksi Tas Penuh:** Jika tas penuh saat menerima hadiah misi/boss/peti, item tidak hilang melainkan masuk ke antrean *Pending Rewards* atau otomatis ditawarkan kirim ke *Storage Chest*.

---

## Tahap 8 — Quest & Exploration

### 8.1 Dungeon Handcrafted (Keputusan #13)
Setiap wilayah memiliki dungeon yang dirancang manual (*handcrafted*) dan menyatu dengan lore wilayah tersebut:
- Teka-teki lingkungan (saklar tekanan, pantulan cahaya, target panah, aliran air).
- Jalur cabang rahasia berisi material langka atau relik.
- Jalan pintas (*shortcut*) sebelum ruang Boss.
- Pertarungan Boss multi-fase dengan pola serangan unik.

### 8.2 Panduan Eksplorasi & Fast Travel (Keputusan #14: Seimbang)
- **Main Quest:** Penanda arah/lokasi jelas pada Peta Dunia (`M`) dan jurnal.
- **Rahasia & Side Exploration:** Tidak langsung diberi koordinat; pemain memandu diri lewat petunjuk NPC, catatan *Discovery Journal*, dan tanda visual di lingkungan.
- **Batu Prasasti / Sendang:** Berfungsi ganda sebagai titik simpan/pemulihan (*checkpoint*) dan jaringan **Fast Travel** antarwilayah yang sudah diaktifkan.

---

## Tahap 9 — Life Activities & Home

### 9.1 Aktivitas Santai Pendukung Petualangan (Keputusan #15)
Seluruh aktivitas sampingan bersifat **opsional** namun memberi keuntungan nyata untuk petualangan:
- **Memancing Ringan:** Mini-game *timing* singkat di sungai & pesisir untuk bahan masakan dan penemuan *Aquatic*.
- **Masak & Herbalisme Nusantara:** Mengolah bahan lokal menjadi makanan & jamu pemberi *buff* (HP, Stamina, regenerasi *Energi Daya*, ketahanan *Noda*).
- **Kebun Herbal & Processing (Berbasis Timestamp):** 4–8 petak tanam herbal dan stasiun pengolahan material yang tetap berjalan berdasarkan timestamp (dengan batas akumulasi offline aman).

### 9.2 Rumah Pribadi (Keputusan #16)
Berlokasi di *Desa Awal*, mencakup interior & halaman kecil:
- **Fungsional:** Tempat tidur (pulih penuh & atur waktu hari), *Storage Chest*, dapur/stasiun jamu, meja crafting, dan petak kebun herbal.
- **Dekorasi Ringan:** Penempatan furnitur berbasis grid serta area pajangan **Relic & Trofi Boss** sebagai catatan visual perjalanan pemain.

---

## Tahap 10 — Progression & Economy

### 10.1 Sistem Ekonomi Dua Mata Uang (Keputusan #17)
1. **Keping:** Mata uang harian dari drop musuh, jual bahan, dan misi umum; dipakai untuk belanja bahan dasar, layanan tempa, masakan, serta perluasan tas.
2. **Serpihan Daya:** Mata uang khusus dari mengalahkan Elite, Boss, menuntaskan Dungeon, atau menemukan rahasia; ditukarkan pada **Penjaga Tradisi** untuk *Relic*, cetak biru *Epic*, *Skill Daya*, atau *reset* atribut.
- **Prinsip Bersih:** Tidak ada monetisasi, tidak ada *gacha*, tidak ada *daily login* atau kewajiban harian.

### 10.2 Kurva Kesulitan & EXP (Keputusan #18)
- **Zone-Based Difficulty:** Setiap wilayah memiliki rentang level musuh tetap (total progres Lv 1–30). Kembali ke wilayah lama membuat perkembangan kekuatan karakter benar-benar terasa.
- **Sumber EXP Ganda:** EXP diperoleh dari mengalahkan musuh **maupun** dari eksplorasi (membuka wilayah baru, menemukan *Discovery*, menyelesaikan teka-teki, dan menuntaskan quest).

---

## Tahap 11 — UI/UX & Visual Direction

### 11.1 Arah Visual (Keputusan #19: Tropis Cerah-Hangat dengan Kontras Mistis)
- Pixel-perfect rendering (`pixelArt: true`, `antialias: false`, `roundPixels: true`), tile `16×16 px`, sprite karakter `24×24`/`32×32 px` *layered*.
- Kontras warna kuat antara wilayah damai (hangat, tropis, jernih) dan wilayah tercemar *Noda Saniskara* (batu gelap, aura ungu-teal) versus cahaya emas-putih *Daya Saniskara*.
- Pencahayaan *Day/Night* & cuaca bekerja pada layer dunia; **UI dan telegraph serangan selalu terbaca jelas**.

### 11.2 HUD & Menu
- **HUD:** Kiri atas (Potret + HP/Stamina/Energi Daya + Status), Kanan atas (Wilayah, Jam, Cuaca, Peta), Bawah tengah (2 Senjata `Tab` + 3 Skill Aktif + 3–4 Quick-Use `1`–`4`), Atas tengah (Boss Bar kontekstual).
- **Menu:** `C` Karakter & Build, `I` Tas (4 tab), `J` Jurnal & Discovery, `M` Peta Dunia & Fast Travel, `Esc` Pengaturan (ID/EN, Audio, Save).
- **Audio:** BGM akustik/pentatonik Nusantara bergaya 16-bit cozy di area aman; ritmis & tegang di dungeon/boss; SFX tegas untuk aksi pertarungan dan *ambient* alam.

---

## Tahap 12 — Technical Design

### 12.1 Stack & Arsitektur (Keputusan #20)
- **Phaser 3 (Arcade Physics) + Vite + JavaScript ES Modules + LocalStorage + Tiled JSON**.
- **Pemisahan Tanggung Jawab:** `config/`, `core/`, `data/`, `locales/`, `scenes/`, `entities/`, `systems/`, `world/`, `ui/`, `assets/`.
- **Keandalan:**
  - *Event-driven* lewat `EventBus` untuk mencegah dependensi kusut.
  - Cleanup defensif pada setiap `SHUTDOWN` scene agar aman terhadap teardown Phaser 3.90+.
  - *Save Schema* terpusat & berversi (`schemaVersion`) dengan validasi kerusakan data dan *Export/Import JSON*.
  - Perhitungan waktu terpusat lewat `TimeManager` berbasis timestamp.

---

*Dokumen ini menjadi acuan tunggal pengembangan SANISKARA untuk Fase 1 hingga Fase 8.*
