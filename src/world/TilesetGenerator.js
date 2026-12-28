/**
 * Generator tileset pixel-art 16x16 & tekstur objek lingkungan Desa Awal
 * dengan palet Tropis Cerah-Hangat & Kontras Mistis (Keputusan #19).
 */

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/**
 * Menghasilkan tileset 16 tile (256x16 px) yang cocok 1:1 dengan GID pada `desa-awal.json`.
 * @param {Phaser.Scene} scene
 */
export function ensureDesaAwalTileset(scene) {
  if (!scene.textures.exists('tileset_desa_awal')) {
    const tex = scene.textures.createCanvas('tileset_desa_awal', 256, 16);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 256, 16);

    // Tile 1 (x=0): grass_base
    px(ctx, 0, 0, 16, 16, '#4c8c53');
    px(ctx, 2, 3, 2, 2, '#5a9e5e');
    px(ctx, 11, 10, 2, 2, '#3f7847');
    px(ctx, 6, 12, 2, 1, '#5a9e5e');

    // Tile 2 (x=16): grass_sunlit
    px(ctx, 16, 0, 16, 16, '#569959');
    px(ctx, 19, 4, 3, 2, '#6cb064');
    px(ctx, 26, 11, 3, 2, '#6cb064');
    px(ctx, 22, 9, 2, 1, '#47824e');

    // Tile 3 (x=32): grass_tuft
    px(ctx, 32, 0, 16, 16, '#4c8c53');
    px(ctx, 36, 7, 1, 3, '#2f6139');
    px(ctx, 38, 6, 1, 4, '#6cb064');
    px(ctx, 40, 7, 1, 3, '#3b7345');
    px(ctx, 43, 11, 1, 2, '#2f6139');
    px(ctx, 45, 10, 1, 3, '#6cb064');

    // Tile 4 (x=48): dirt_path
    px(ctx, 48, 0, 16, 16, '#b58d5b');
    px(ctx, 50, 2, 3, 2, '#c9a06c');
    px(ctx, 58, 8, 3, 2, '#9c7547');
    px(ctx, 53, 12, 2, 2, '#c9a06c');
    px(ctx, 60, 3, 2, 1, '#8c663b');

    // Tile 5 (x=64): stone_plaza
    px(ctx, 64, 0, 16, 16, '#8c8a7e');
    px(ctx, 65, 1, 6, 6, '#a3a093');
    px(ctx, 73, 1, 6, 6, '#99968a');
    px(ctx, 65, 9, 6, 6, '#969487');
    px(ctx, 73, 9, 6, 6, '#a6a395');
    px(ctx, 64, 7, 16, 1, '#6b6a60');
    px(ctx, 71, 0, 1, 16, '#6b6a60');

    // Tile 6 (x=80): water_river
    px(ctx, 80, 0, 16, 16, '#2d7d96');
    px(ctx, 82, 4, 5, 1, '#58b4c9');
    px(ctx, 88, 11, 5, 1, '#58b4c9');
    px(ctx, 84, 13, 3, 1, '#23667d');

    // Tile 7 (x=96): water_edge_foam
    px(ctx, 96, 0, 16, 16, '#348ba6');
    px(ctx, 97, 2, 2, 12, '#8fdbe8');
    px(ctx, 109, 3, 2, 10, '#8fdbe8');
    px(ctx, 101, 7, 5, 1, '#68c3d6');

    // Tile 8 (x=112): bridge_bamboo
    px(ctx, 112, 0, 16, 16, '#876338');
    for (let bx = 113; bx < 128; bx += 4) {
      px(ctx, bx, 1, 3, 14, '#c29b57');
      px(ctx, bx, 1, 3, 2, '#d9b56c');
      px(ctx, bx, 7, 3, 1, '#9c753d');
    }
    px(ctx, 112, 0, 16, 2, '#5e4021');
    px(ctx, 112, 14, 16, 2, '#5e4021');

    // Tile 9 (x=128): sawah_water
    px(ctx, 128, 0, 16, 16, '#488c75');
    px(ctx, 130, 3, 5, 1, '#78baa0');
    px(ctx, 135, 11, 5, 1, '#78baa0');
    px(ctx, 128, 15, 16, 1, '#397360');

    // Tile 10 (x=144): sawah_rice (overlay padi hijau muda)
    px(ctx, 147, 8, 1, 5, '#72c458');
    px(ctx, 149, 6, 1, 7, '#99db69');
    px(ctx, 151, 8, 1, 5, '#5ba646');
    px(ctx, 154, 9, 1, 4, '#72c458');
    px(ctx, 156, 7, 1, 6, '#99db69');

    // Tile 11 (x=160): flower_yellow (bunga desa hangat)
    px(ctx, 164, 9, 1, 4, '#2f6e39');
    px(ctx, 163, 7, 3, 3, '#f4c96b');
    px(ctx, 164, 8, 1, 1, '#d97a41');
    px(ctx, 171, 10, 1, 3, '#2f6e39');
    px(ctx, 170, 8, 3, 3, '#fff0b3');
    px(ctx, 171, 9, 1, 1, '#e69945');

    // Tile 12 (x=176): flower_daya (flora bercahaya Daya Saniskara)
    px(ctx, 181, 9, 1, 4, '#256e5c');
    px(ctx, 179, 6, 5, 4, 'rgba(77, 225, 193, 0.35)');
    px(ctx, 180, 7, 3, 2, '#4de1c1');
    px(ctx, 181, 7, 1, 1, '#e3fff8');
    px(ctx, 187, 11, 2, 2, '#4de1c1');

    // Tile 13 (x=192): bush_small
    px(ctx, 194, 7, 12, 7, '#245231');
    px(ctx, 195, 5, 10, 7, '#347341');
    px(ctx, 197, 6, 5, 3, '#539954');
    px(ctx, 202, 9, 2, 2, '#f4c96b');

    // Tile 14 (x=208): fence_bamboo_h
    px(ctx, 208, 6, 16, 3, '#b89452');
    px(ctx, 208, 11, 16, 2, '#99773f');
    px(ctx, 210, 4, 2, 11, '#7a5c2d');
    px(ctx, 220, 4, 2, 11, '#7a5c2d');

    // Tile 15 (x=224): fence_bamboo_v
    px(ctx, 230, 0, 4, 16, '#b89452');
    px(ctx, 230, 6, 4, 2, '#7a5c2d');
    px(ctx, 230, 13, 4, 2, '#7a5c2d');

    // Tile 16 (x=240): collision_solid (merah transparan, layer collision disembunyikan)
    px(ctx, 240, 0, 16, 16, 'rgba(220, 50, 50, 0.45)');

    tex.refresh();
  }

  ensureHutanPurbaTileset(scene);
  ensureGuaTirtaTileset(scene);
  ensureEnvironmentTextures(scene);
}

/**
 * Menghasilkan tileset Dungeon Gua Tirta Purba (256x16 px) dengan nuansa batu gelap,
 * air bawah tanah bercahaya Daya, & aksen ungu-teal Noda Saniskara.
 */
export function ensureGuaTirtaTileset(scene) {
  if (!scene.textures.exists('tileset_gua_tirta')) {
    const tex = scene.textures.createCanvas('tileset_gua_tirta', 256, 16);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 256, 16);

    // Tile 1 (0): cavern_wall_rock
    px(ctx, 0, 0, 16, 16, '#1a2026');
    px(ctx, 1, 1, 14, 6, '#273038');
    px(ctx, 2, 9, 12, 5, '#212930');

    // Tile 2 (16): cavern_wall_moss
    px(ctx, 16, 0, 16, 16, '#1a2026');
    px(ctx, 17, 1, 14, 6, '#273038');
    px(ctx, 18, 2, 6, 4, '#24523b');
    px(ctx, 26, 9, 4, 4, '#462666');

    // Tile 3 (32): cavern_floor_stone
    px(ctx, 32, 0, 16, 16, '#363f45');
    px(ctx, 33, 1, 6, 6, '#424d54');
    px(ctx, 41, 9, 6, 6, '#3d474d');

    // Tile 4 (48): cavern_floor_cracked
    px(ctx, 48, 0, 16, 16, '#333b40');
    px(ctx, 51, 3, 5, 1, '#20262b');
    px(ctx, 55, 4, 1, 5, '#20262b');
    px(ctx, 56, 8, 4, 1, '#20262b');

    // Tile 5 (64): altar_stone_tile
    px(ctx, 64, 0, 16, 16, '#485257');
    px(ctx, 65, 1, 14, 14, '#566268');
    px(ctx, 66, 2, 12, 12, '#4d585e');
    px(ctx, 71, 7, 2, 2, '#4de1c1');

    // Tile 6 (80): tirta_water_deep
    px(ctx, 80, 0, 16, 16, '#143b4d');
    px(ctx, 83, 5, 5, 1, '#2d7d96');
    px(ctx, 88, 11, 5, 1, '#4de1c1');

    // Tile 7 (96): tirta_water_glow
    px(ctx, 96, 0, 16, 16, '#194d61');
    px(ctx, 99, 3, 10, 2, '#4de1c1');
    px(ctx, 101, 10, 6, 2, '#8cf5de');

    // Tile 8 (112): stone_stairs
    px(ctx, 112, 0, 16, 16, '#4a5559');
    for (let y = 1; y < 16; y += 4) {
      px(ctx, 113, y, 14, 2, '#6c7a80');
      px(ctx, 113, y + 2, 14, 1, '#31393d');
    }

    // Tile 9 (128): noda_crystal_floor
    px(ctx, 130, 3, 12, 10, 'rgba(139, 75, 201, 0.35)');
    px(ctx, 134, 5, 4, 6, '#8b4bc9');
    px(ctx, 135, 6, 2, 3, '#d4a6ff');

    // Tile 11 (160): glowing_rune_floor
    px(ctx, 164, 4, 8, 8, 'rgba(77, 225, 193, 0.25)');
    px(ctx, 167, 4, 2, 8, '#4de1c1');
    px(ctx, 164, 7, 8, 2, '#4de1c1');

    // Tile 16 (240): collision_solid
    px(ctx, 240, 0, 16, 16, 'rgba(220, 50, 50, 0.45)');
    tex.refresh();
  }

  // Tekstur mekanisme Dungeon (Saklar, Kristal Target, Tuas Shortcut, Sendang, Gerbang Segel)
  makeTex(scene, 'px_rune_switch_off', 20, 20, (ctx) => {
    px(ctx, 2, 4, 16, 14, '#363f45');
    px(ctx, 4, 6, 12, 10, '#525f66');
    px(ctx, 8, 9, 4, 4, '#242b30');
  });
  makeTex(scene, 'px_rune_switch_on', 20, 20, (ctx) => {
    px(ctx, 2, 4, 16, 14, '#244d47');
    px(ctx, 4, 6, 12, 10, '#366e64');
    px(ctx, 7, 8, 6, 6, '#4de1c1');
    px(ctx, 9, 10, 2, 2, '#e3fff8');
  });
  makeTex(scene, 'px_crystal_off', 20, 28, (ctx) => {
    px(ctx, 4, 20, 12, 6, '#3c454a');
    px(ctx, 7, 6, 6, 16, '#5c4b75');
    px(ctx, 8, 4, 4, 14, '#8b4bc9');
    px(ctx, 9, 8, 2, 6, '#c299f0');
  });
  makeTex(scene, 'px_crystal_on', 20, 28, (ctx) => {
    px(ctx, 4, 20, 12, 6, '#3c454a');
    px(ctx, 6, 5, 8, 17, '#2db39b');
    px(ctx, 8, 3, 4, 16, '#4de1c1');
    px(ctx, 9, 6, 2, 8, '#e3fff8');
  });
  makeTex(scene, 'px_lever_off', 16, 20, (ctx) => {
    px(ctx, 3, 13, 10, 5, '#4c575c');
    px(ctx, 5, 5, 2, 10, '#96653d');
    px(ctx, 4, 4, 4, 3, '#d94e4e');
  });
  makeTex(scene, 'px_lever_on', 16, 20, (ctx) => {
    px(ctx, 3, 13, 10, 5, '#4c575c');
    px(ctx, 9, 5, 2, 10, '#96653d');
    px(ctx, 8, 4, 4, 3, '#4de1c1');
  });
  makeTex(scene, 'px_sendang_spring', 32, 24, (ctx) => {
    px(ctx, 2, 4, 28, 18, '#4e5959');
    px(ctx, 4, 6, 24, 14, '#1f6e80');
    px(ctx, 6, 8, 20, 10, '#4de1c1');
    px(ctx, 10, 10, 12, 5, '#c9fff4');
  });
  makeTex(scene, 'px_seal_gate', 64, 22, (ctx) => {
    px(ctx, 0, 2, 64, 18, '#261a33');
    px(ctx, 2, 4, 60, 14, '#4c2673');
    for (let gx = 6; gx < 60; gx += 12) {
      px(ctx, gx, 3, 4, 16, '#8b4bc9');
    }
    px(ctx, 28, 7, 8, 8, '#f4c96b');
  });
}

/**
 * Menghasilkan tileset Hutan Purba (256x16 px) bernuansa hijau zamrud dalam & mistis Nusantara.
 */
export function ensureHutanPurbaTileset(scene) {
  if (scene.textures.exists('tileset_hutan_purba')) return;
  const tex = scene.textures.createCanvas('tileset_hutan_purba', 256, 16);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 256, 16);

  // Tile 1 (0): forest_moss_base
  px(ctx, 0, 0, 16, 16, '#28523c');
  px(ctx, 3, 4, 2, 2, '#33694a');
  px(ctx, 11, 10, 3, 2, '#1e402f');

  // Tile 2 (16): forest_fern_floor
  px(ctx, 16, 0, 16, 16, '#2d5c42');
  px(ctx, 19, 3, 3, 2, '#3f7d55');
  px(ctx, 25, 11, 3, 2, '#214533');

  // Tile 3 (32): forest_shadow_grass
  px(ctx, 32, 0, 16, 16, '#214533');
  px(ctx, 35, 8, 2, 2, '#2d5c42');
  px(ctx, 43, 5, 2, 2, '#173326');

  // Tile 4 (48): ancient_dirt_trail
  px(ctx, 48, 0, 16, 16, '#785e43');
  px(ctx, 51, 3, 3, 2, '#8f7254');
  px(ctx, 58, 10, 3, 2, '#5e4933');
  px(ctx, 53, 12, 2, 1, '#3b6b49'); // lumut tipis di pinggir jalan

  // Tile 5 (64): ruined_stone_floor
  px(ctx, 64, 0, 16, 16, '#5c6664');
  px(ctx, 65, 1, 6, 6, '#707d7a');
  px(ctx, 73, 1, 6, 6, '#65706e');
  px(ctx, 65, 9, 6, 6, '#687370');
  px(ctx, 73, 9, 6, 6, '#75827f');
  px(ctx, 66, 2, 2, 2, '#3b7a57'); // lumut purba

  // Tile 6 (80): misty_stream
  px(ctx, 80, 0, 16, 16, '#1f596e');
  px(ctx, 82, 4, 5, 1, '#4de1c1');
  px(ctx, 88, 11, 5, 1, '#58a8bf');

  // Tile 7 (96): misty_stream_edge
  px(ctx, 96, 0, 16, 16, '#24667d');
  px(ctx, 98, 2, 12, 2, '#7fd6e0');
  px(ctx, 98, 12, 12, 2, '#7fd6e0');

  // Tile 8 (112): timber_bridge
  px(ctx, 112, 0, 16, 16, '#5c3f24');
  for (let by = 1; by < 16; by += 4) {
    px(ctx, 113, by, 14, 3, '#8c6239');
    px(ctx, 113, by, 14, 1, '#a67749');
  }
  px(ctx, 112, 0, 2, 16, '#3d2815');
  px(ctx, 126, 0, 2, 16, '#3d2815');

  // Tile 9 (128): noda_moss_patch (kontras mistis ungu-teal Noda Saniskara)
  px(ctx, 128, 0, 16, 16, '#26473a');
  px(ctx, 130, 3, 11, 10, '#462666');
  px(ctx, 132, 5, 7, 6, '#6c389e');
  px(ctx, 134, 7, 3, 2, '#4de1c1');

  // Tile 10 (144): tall_fern_decor
  px(ctx, 147, 7, 2, 6, '#255c39');
  px(ctx, 145, 5, 4, 3, '#3c8c53');
  px(ctx, 151, 6, 4, 4, '#3c8c53');
  px(ctx, 149, 4, 3, 4, '#56b368');

  // Tile 11 (160): mushroom_glow (jamur bercahaya lembut)
  px(ctx, 165, 10, 2, 4, '#d9d0b8');
  px(ctx, 163, 7, 6, 3, '#4de1c1');
  px(ctx, 165, 8, 2, 1, '#e3fff8');
  px(ctx, 171, 11, 2, 3, '#d9d0b8');
  px(ctx, 170, 9, 4, 2, '#9b5de5');

  // Tile 12 (176): flower_daya
  px(ctx, 181, 9, 1, 4, '#256e5c');
  px(ctx, 179, 6, 5, 4, 'rgba(77, 225, 193, 0.38)');
  px(ctx, 180, 7, 3, 2, '#4de1c1');
  px(ctx, 181, 7, 1, 1, '#e3fff8');

  // Tile 13 (192): thicket_bush
  px(ctx, 194, 6, 12, 8, '#173826');
  px(ctx, 195, 4, 10, 7, '#26593b');
  px(ctx, 197, 5, 5, 3, '#3c8054');

  // Tile 14..15 reserved
  px(ctx, 208, 4, 16, 10, '#5a6363');
  px(ctx, 224, 2, 16, 12, '#727d7a');

  // Tile 16 (240): collision_solid
  px(ctx, 240, 0, 16, 16, 'rgba(220, 50, 50, 0.45)');
  tex.refresh();
}

function makeTex(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  drawFn(ctx, w, h);
  tex.refresh();
}

function ensureEnvironmentTextures(scene) {
  // Rumah Pemain (80x72) — rumah kayu tropis beratap pelana melengkung Nusantara-fantasi
  makeTex(scene, 'px_house_player', 80, 72, (ctx) => {
    // Bayangan tanah
    px(ctx, 6, 62, 68, 8, 'rgba(10, 18, 16, 0.38)');
    // Pondasi batu / panggung rendah
    px(ctx, 10, 56, 60, 10, '#6e6a5f');
    px(ctx, 12, 58, 56, 6, '#878275');
    // Dinding kayu hangat
    px(ctx, 12, 34, 56, 24, '#6e4528');
    px(ctx, 14, 36, 52, 20, '#8c5a34');
    for (let x = 18; x < 64; x += 8) {
      px(ctx, x, 36, 1, 20, '#633d22');
    }
    // Pintu & jendela hangat bercahaya
    px(ctx, 34, 42, 12, 16, '#422716');
    px(ctx, 36, 44, 8, 14, '#5e3820');
    px(ctx, 42, 50, 2, 2, '#f4c96b');
    // Jendela kiri & kanan
    px(ctx, 18, 42, 10, 9, '#3d2415');
    px(ctx, 20, 44, 6, 5, '#f7d581');
    px(ctx, 52, 42, 10, 9, '#3d2415');
    px(ctx, 54, 44, 6, 5, '#f7d581');
    // Tangga kecil
    px(ctx, 34, 60, 12, 6, '#9c7547');
    px(ctx, 34, 63, 12, 2, '#73532e');
    // Atap tropis Nusantara berundak dengan bubungan emas
    px(ctx, 4, 24, 72, 14, '#59291e');
    px(ctx, 8, 16, 64, 14, '#7a3826');
    px(ctx, 14, 10, 52, 10, '#96462e');
    px(ctx, 22, 6, 36, 6, '#b05638');
    px(ctx, 20, 5, 40, 2, '#e2b857'); // hiasan bubungan emas
    px(ctx, 16, 3, 4, 4, '#e2b857');
    px(ctx, 60, 3, 4, 4, '#e2b857');
  });

  // Rumah Warga (72x64)
  makeTex(scene, 'px_house_villager', 72, 64, (ctx) => {
    px(ctx, 6, 54, 60, 8, 'rgba(10, 18, 16, 0.36)');
    px(ctx, 10, 49, 52, 9, '#69665c');
    px(ctx, 12, 30, 48, 21, '#7a5233');
    px(ctx, 14, 32, 44, 17, '#966843');
    px(ctx, 30, 38, 10, 13, '#472c1a');
    px(ctx, 18, 37, 8, 7, '#f2cc79');
    px(ctx, 46, 37, 8, 7, '#f2cc79');
    // Atap ijuk/daun gelap hangat
    px(ctx, 4, 22, 64, 12, '#3d342b');
    px(ctx, 8, 14, 56, 12, '#54483a');
    px(ctx, 16, 8, 40, 8, '#6b5d4b');
    px(ctx, 18, 7, 36, 2, '#c9a152');
  });

  // Pendopo Desa (88x68) — paviliun kayu terbuka khas Nusantara
  makeTex(scene, 'px_pendopo', 88, 68, (ctx) => {
    px(ctx, 6, 58, 76, 8, 'rgba(10, 18, 16, 0.34)');
    // Lantai batur batu
    px(ctx, 8, 48, 72, 14, '#7d7a6e');
    px(ctx, 12, 50, 64, 10, '#9e9a8c');
    // 4 tiang soko kayu ukir
    px(ctx, 16, 32, 5, 22, '#5c361e');
    px(ctx, 67, 32, 5, 22, '#5c361e');
    px(ctx, 32, 32, 4, 18, '#4a2b17');
    px(ctx, 52, 32, 4, 18, '#4a2b17');
    // Atap joglo/tajug berundak
    px(ctx, 4, 24, 80, 11, '#5e2c1f');
    px(ctx, 10, 16, 68, 10, '#7d3a27');
    px(ctx, 20, 9, 48, 9, '#994a30');
    px(ctx, 32, 4, 24, 6, '#b35b3c');
    px(ctx, 42, 1, 4, 4, '#f4c96b'); // mustaka emas
  });

  // Batu Prasasti Awal (32x44) — monumen kuno berpendar Daya Saniskara
  makeTex(scene, 'px_prasasti', 32, 44, (ctx) => {
    px(ctx, 4, 36, 24, 6, 'rgba(10, 18, 16, 0.42)');
    // Alas batu
    px(ctx, 5, 32, 22, 8, '#545b5c');
    px(ctx, 7, 30, 18, 4, '#6e7678');
    // Monolit prasasti
    px(ctx, 9, 10, 14, 22, '#474f52');
    px(ctx, 11, 6, 10, 6, '#586366');
    px(ctx, 13, 4, 6, 3, '#6e7c80');
    px(ctx, 11, 11, 10, 19, '#5e6a6e');
    // Ukiran berpendar cyan Daya Saniskara
    px(ctx, 15, 11, 2, 12, '#4de1c1');
    px(ctx, 13, 15, 6, 2, '#4de1c1');
    px(ctx, 14, 14, 4, 4, '#b8fff0');
    px(ctx, 13, 25, 6, 2, '#4de1c1');
  });

  // Gerbang Hutan Purba (72x56) — gapura kayu berlumut dengan lentera
  makeTex(scene, 'px_gate_forest', 72, 56, (ctx) => {
    px(ctx, 6, 48, 14, 6, 'rgba(10, 18, 16, 0.35)');
    px(ctx, 52, 48, 14, 6, 'rgba(10, 18, 16, 0.35)');
    // Tiang kiri & kanan
    px(ctx, 10, 14, 8, 38, '#52341e');
    px(ctx, 12, 16, 4, 34, '#6e472a');
    px(ctx, 54, 14, 8, 38, '#52341e');
    px(ctx, 56, 16, 4, 34, '#6e472a');
    // Palang atas melengkung & atap kecil
    px(ctx, 4, 10, 64, 7, '#3d2514');
    px(ctx, 8, 6, 56, 6, '#6e3a26');
    px(ctx, 12, 4, 48, 3, '#c9a152');
    // Lumut hijau & kristal kecil penanda batas hutan
    px(ctx, 10, 18, 4, 6, '#3f8a4b');
    px(ctx, 58, 22, 4, 6, '#3f8a4b');
    px(ctx, 34, 11, 4, 4, '#4de1c1');
  });

  // Pohon Tropis Rimbun (40x52)
  makeTex(scene, 'px_tree_tropical', 40, 52, (ctx) => {
    px(ctx, 8, 43, 24, 7, 'rgba(10, 18, 16, 0.36)');
    // Batang & akar
    px(ctx, 16, 28, 8, 18, '#57361f');
    px(ctx, 18, 29, 4, 16, '#754b2c');
    px(ctx, 14, 43, 12, 3, '#4a2d19');
    // Kanopi berlapis
    px(ctx, 4, 14, 32, 18, '#1e4a2b');
    px(ctx, 6, 8, 28, 20, '#2d6b3b');
    px(ctx, 10, 4, 20, 16, '#3f8a4b');
    px(ctx, 13, 6, 12, 8, '#62b05c');
    px(ctx, 8, 15, 6, 5, '#4e9c52');
  });

  // Rumpun Bambu Nusantara (28x44)
  makeTex(scene, 'px_bamboo_cluster', 28, 44, (ctx) => {
    px(ctx, 4, 37, 20, 5, 'rgba(10, 18, 16, 0.32)');
    const stalks = [8, 14, 19];
    for (const sx of stalks) {
      px(ctx, sx, 10, 3, 30, '#4f8c46');
      px(ctx, sx + 1, 10, 1, 30, '#7cc45e');
      px(ctx, sx, 18, 3, 1, '#2f5c2d');
      px(ctx, sx, 28, 3, 1, '#2f5c2d');
    }
    // Daun bambu ramping
    px(ctx, 3, 6, 10, 5, '#3b7d42');
    px(ctx, 12, 3, 12, 6, '#58a852');
    px(ctx, 16, 12, 9, 4, '#478f48');
  });

  // Batu Berlumut (24x20)
  makeTex(scene, 'px_rock_moss', 24, 20, (ctx) => {
    px(ctx, 2, 14, 20, 5, 'rgba(10, 18, 16, 0.32)');
    px(ctx, 3, 7, 18, 10, '#5a6363');
    px(ctx, 5, 4, 14, 11, '#758080');
    px(ctx, 7, 5, 8, 4, '#929e9e');
    // Lumut tropis
    px(ctx, 5, 4, 7, 3, '#4c9451');
    px(ctx, 14, 7, 4, 3, '#3b7a44');
  });

  // Tiang Lentera Desa (16x32)
  makeTex(scene, 'px_lantern_post', 16, 32, (ctx) => {
    px(ctx, 4, 27, 8, 4, 'rgba(10, 18, 16, 0.32)');
    px(ctx, 7, 10, 2, 19, '#593922');
    px(ctx, 5, 6, 6, 2, '#3d2515');
    px(ctx, 6, 8, 4, 5, '#f4c96b');
    px(ctx, 7, 9, 2, 3, '#fff6cc');
  });

  // Pohon Purba Raksasa Hutan Purba (44x58)
  makeTex(scene, 'px_tree_ancient', 44, 58, (ctx) => {
    px(ctx, 6, 48, 32, 8, 'rgba(8, 16, 14, 0.42)');
    px(ctx, 16, 30, 12, 22, '#3d2719');
    px(ctx, 18, 31, 6, 20, '#593b27');
    px(ctx, 13, 47, 18, 4, '#2e1d13');
    // Akar berlumut & kanopi zamrud dalam
    px(ctx, 17, 36, 4, 8, '#3b7a57');
    px(ctx, 3, 14, 38, 20, '#133322');
    px(ctx, 6, 8, 32, 20, '#1c4d32');
    px(ctx, 10, 3, 24, 16, '#2b6e46');
    px(ctx, 14, 5, 14, 8, '#3e915c');
    // Titik cahaya spora Daya di kanopi
    px(ctx, 12, 18, 2, 2, '#4de1c1');
    px(ctx, 30, 15, 2, 2, '#4de1c1');
  });

  // Pilar Reruntuhan Kuno Berlumut (24x44)
  makeTex(scene, 'px_ruin_pillar', 24, 44, (ctx) => {
    px(ctx, 3, 37, 18, 5, 'rgba(8, 16, 14, 0.4)');
    px(ctx, 4, 32, 16, 8, '#4e5959');
    px(ctx, 6, 10, 12, 24, '#5e6b6b');
    px(ctx, 8, 11, 6, 22, '#788787');
    px(ctx, 5, 6, 14, 5, '#4e5959');
    // Lumut & rune samar
    px(ctx, 6, 12, 5, 5, '#3b7a57');
    px(ctx, 11, 20, 2, 6, '#4de1c1');
  });

  // Gerbang Gua Dungeon Hutan Purba (72x62)
  makeTex(scene, 'px_dungeon_gate', 72, 62, (ctx) => {
    px(ctx, 4, 52, 64, 8, 'rgba(8, 14, 14, 0.45)');
    // Batu candi gua
    px(ctx, 6, 14, 60, 42, '#394245');
    px(ctx, 10, 10, 52, 12, '#4b5759');
    px(ctx, 18, 4, 36, 10, '#5a686b');
    // Mulut gua gelap & segel ungu-cyan misterius
    px(ctx, 20, 22, 32, 34, '#0c1214');
    px(ctx, 24, 24, 24, 30, '#171124');
    // Segel energi kuno
    px(ctx, 34, 28, 4, 16, '#8b4bc9');
    px(ctx, 28, 34, 16, 4, '#4de1c1');
    px(ctx, 34, 34, 4, 4, '#e3fff8');
    // Ukiran lumut
    px(ctx, 10, 16, 8, 12, '#2d6b3b');
    px(ctx, 54, 20, 8, 14, '#2d6b3b');
  });

  // Spot Memancing (riak air berkilau + patok bambu, 22x18)
  makeTex(scene, 'px_fishing_spot', 22, 18, (ctx) => {
    px(ctx, 2, 10, 18, 6, 'rgba(77, 225, 193, 0.32)');
    px(ctx, 5, 11, 12, 2, '#9ef5e6');
    px(ctx, 8, 14, 6, 1, '#e3fff8');
    // Patok bambu & pelampung
    px(ctx, 3, 2, 2, 12, '#8c6239');
    px(ctx, 5, 3, 7, 1, '#c9a152');
    px(ctx, 11, 4, 1, 7, '#f3ead3');
    px(ctx, 10, 9, 3, 3, '#d94e4e');
  });
}

/**
 * Menghasilkan tileset Rumah Pribadi (256x16 px) & seluruh sprite stasiun/furnitur/kebun (Fase 8).
 */
export function ensureHomeTileset(scene) {
  if (!scene.textures.exists('tileset_rumah_pemain')) {
    const tex = scene.textures.createCanvas('tileset_rumah_pemain', 256, 16);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 256, 16);

    // 1 (0): wood_floor_a
    px(ctx, 0, 0, 16, 16, '#6e472b');
    px(ctx, 0, 4, 16, 1, '#54341e');
    px(ctx, 0, 11, 16, 1, '#54341e');
    px(ctx, 7, 0, 1, 4, '#54341e');
    px(ctx, 3, 5, 1, 6, '#54341e');

    // 2 (16): wood_floor_b
    px(ctx, 16, 0, 16, 16, '#784e30');
    px(ctx, 16, 4, 16, 1, '#5a3820');
    px(ctx, 16, 11, 16, 1, '#5a3820');
    px(ctx, 27, 5, 1, 6, '#5a3820');

    // 3 (32): pandan_rug
    px(ctx, 32, 0, 16, 16, '#c7a45b');
    px(ctx, 33, 1, 14, 14, '#d9b973');
    px(ctx, 35, 3, 10, 10, '#8c4b32');
    px(ctx, 37, 5, 6, 6, '#e6c985');

    // 4 (48): grass_yard_a
    px(ctx, 48, 0, 16, 16, '#4c8c4a');
    px(ctx, 51, 4, 2, 2, '#5da657');
    px(ctx, 59, 11, 2, 2, '#3d733c');

    // 5 (64): grass_yard_b
    px(ctx, 64, 0, 16, 16, '#52964f');
    px(ctx, 68, 5, 2, 2, '#f4c96b');
    px(ctx, 75, 10, 2, 2, '#62b05b');

    // 6 (80): dirt_path
    px(ctx, 80, 0, 16, 16, '#9e7850');
    px(ctx, 83, 3, 3, 2, '#b58d62');
    px(ctx, 90, 11, 3, 2, '#85623f');

    // 7 (96): garden_soil
    px(ctx, 96, 0, 16, 16, '#52341e');
    px(ctx, 97, 2, 14, 2, '#6b4528');
    px(ctx, 97, 7, 14, 2, '#6b4528');
    px(ctx, 97, 12, 14, 2, '#6b4528');

    // 8 (112): wood_wall_top
    px(ctx, 112, 0, 16, 16, '#382114');
    px(ctx, 112, 12, 16, 4, '#4d2e1b');
    px(ctx, 116, 4, 8, 4, '#c9a152');

    // 9 (128): wood_wall_front
    px(ctx, 128, 0, 16, 16, '#4a2d1b');
    px(ctx, 128, 0, 16, 2, '#663f26');
    px(ctx, 130, 5, 12, 6, '#382114');
    px(ctx, 132, 7, 8, 2, '#c9a152');

    // 10 (144): stone_porch
    px(ctx, 144, 0, 16, 16, '#878c8a');
    px(ctx, 145, 1, 6, 6, '#9ca3a0');
    px(ctx, 153, 9, 6, 6, '#9ca3a0');

    // 11 (160): bamboo_fence
    px(ctx, 160, 0, 16, 16, '#4c8c4a');
    px(ctx, 162, 2, 3, 13, '#8c723b');
    px(ctx, 171, 2, 3, 13, '#8c723b');
    px(ctx, 160, 5, 16, 2, '#b0934f');
    px(ctx, 160, 10, 16, 2, '#b0934f');

    // 12 (176): flower_decor
    px(ctx, 176, 0, 16, 16, '#4c8c4a');
    px(ctx, 180, 6, 3, 3, '#f4c96b');
    px(ctx, 185, 9, 3, 3, '#4de1c1');
    px(ctx, 182, 11, 2, 2, '#d94e4e');

    // 13 (192): dark_void
    px(ctx, 192, 0, 16, 16, '#101d1c');

    tex.refresh();
  }

  // Sprite Stasiun Rumah
  makeTex(scene, 'px_home_bed', 28, 22, (ctx) => {
    px(ctx, 2, 4, 24, 16, '#4a2c18');
    px(ctx, 4, 6, 20, 12, '#e6dcc5');
    px(ctx, 4, 6, 6, 10, '#f3ead3');
    px(ctx, 10, 6, 14, 12, '#3b7a57');
    px(ctx, 12, 8, 10, 8, '#c9a152');
  });
  makeTex(scene, 'px_home_cooking', 24, 22, (ctx) => {
    px(ctx, 3, 6, 18, 14, '#4e5959');
    px(ctx, 6, 12, 12, 6, '#f27d3b');
    px(ctx, 8, 13, 8, 4, '#f4c96b');
    px(ctx, 6, 4, 12, 8, '#262b2e');
    px(ctx, 8, 5, 8, 4, '#4de1c1');
  });
  makeTex(scene, 'px_home_chest', 22, 18, (ctx) => {
    px(ctx, 2, 4, 18, 12, '#59361c');
    px(ctx, 4, 6, 14, 8, '#8a572c');
    px(ctx, 2, 9, 18, 2, '#c9a152');
    px(ctx, 9, 8, 4, 4, '#f4c96b');
  });
  makeTex(scene, 'px_home_showcase', 36, 20, (ctx) => {
    px(ctx, 2, 5, 32, 13, '#3b2416');
    px(ctx, 4, 7, 28, 9, '#5e3c24');
    px(ctx, 4, 7, 28, 2, '#c9a152');
    px(ctx, 8, 4, 4, 4, '#4de1c1');
    px(ctx, 16, 3, 4, 5, '#f4c96b');
    px(ctx, 24, 4, 4, 4, '#b67cff');
  });
  makeTex(scene, 'px_home_processing', 28, 20, (ctx) => {
    px(ctx, 2, 6, 24, 12, '#4a301d');
    px(ctx, 4, 4, 20, 8, '#785032');
    px(ctx, 6, 5, 6, 5, '#96a8ad');
    px(ctx, 15, 5, 7, 5, '#b87a4b');
  });
  makeTex(scene, 'px_home_decor_board', 18, 22, (ctx) => {
    px(ctx, 3, 3, 12, 14, '#5e3b22');
    px(ctx, 5, 5, 8, 10, '#f3ead3');
    px(ctx, 6, 7, 6, 2, '#c9a152');
    px(ctx, 6, 11, 5, 2, '#3b7a57');
    px(ctx, 8, 17, 2, 4, '#4a2c18');
  });

  // Tahap Tanaman Kebun Herbal
  makeTex(scene, 'px_garden_sprout', 14, 14, (ctx) => {
    px(ctx, 6, 8, 2, 4, '#3b7a57');
    px(ctx, 4, 6, 3, 2, '#67d156');
    px(ctx, 7, 6, 3, 2, '#67d156');
  });
  makeTex(scene, 'px_garden_ready', 16, 16, (ctx) => {
    px(ctx, 6, 9, 4, 5, '#2f6e3f');
    px(ctx, 3, 6, 10, 5, '#4ca657');
    px(ctx, 5, 3, 6, 5, '#f4c96b');
    px(ctx, 7, 4, 2, 2, '#fff6cc');
  });

  // 6 Sprite Furnitur Grid Nusantara
  makeTex(scene, 'px_furn_meja_jati', 16, 16, (ctx) => {
    px(ctx, 2, 4, 12, 8, '#7a4b28');
    px(ctx, 3, 5, 10, 6, '#9c6238');
    px(ctx, 3, 12, 2, 3, '#4a2c18');
    px(ctx, 11, 12, 2, 3, '#4a2c18');
  });
  makeTex(scene, 'px_furn_kursi_rotan', 16, 16, (ctx) => {
    px(ctx, 4, 3, 8, 5, '#b88c4b');
    px(ctx, 4, 8, 8, 4, '#d4a962');
    px(ctx, 4, 12, 2, 3, '#6e4c23');
    px(ctx, 10, 12, 2, 3, '#6e4c23');
  });
  makeTex(scene, 'px_furn_lentera_minyak', 16, 16, (ctx) => {
    px(ctx, 6, 11, 4, 3, '#4d3a28');
    px(ctx, 5, 5, 6, 6, '#f4c96b');
    px(ctx, 7, 7, 2, 2, '#fff8d6');
    px(ctx, 6, 3, 4, 2, '#6e4b2a');
  });
  makeTex(scene, 'px_furn_tikar_pandan', 16, 16, (ctx) => {
    px(ctx, 1, 2, 14, 12, '#c9a152');
    px(ctx, 3, 4, 10, 8, '#8c4b32');
    px(ctx, 5, 6, 6, 4, '#e6c985');
  });
  makeTex(scene, 'px_furn_pot_daya', 16, 16, (ctx) => {
    px(ctx, 4, 9, 8, 6, '#8c4e32');
    px(ctx, 5, 5, 6, 5, '#3b7a57');
    px(ctx, 6, 2, 4, 4, '#4de1c1');
  });
  makeTex(scene, 'px_furn_rak_kitab', 16, 16, (ctx) => {
    px(ctx, 2, 2, 12, 13, '#4d2e1b');
    px(ctx, 4, 4, 8, 3, '#c94a38');
    px(ctx, 4, 8, 8, 3, '#3b7a57');
    px(ctx, 4, 12, 8, 2, '#c9a152');
  });
}

/**
 * Menghasilkan tileset Pesisir Selatan (256x16 px) + objek pantai Nusantara
 * (Pohon Kelapa, Monolit Watu Layar, Perahu Nelayan, & Batu Karang).
 */
export function ensurePesisirSelatanTileset(scene) {
  if (!scene.textures.exists('tileset_pesisir_selatan')) {
    const tex = scene.textures.createCanvas('tileset_pesisir_selatan', 256, 16);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 256, 16);

    // Tile 1 (0): coastal_grass_base
    px(ctx, 0, 0, 16, 16, '#5c9c56');
    px(ctx, 3, 3, 2, 2, '#72b565');
    px(ctx, 11, 10, 2, 2, '#498247');

    // Tile 2 (16): coastal_grass_sunlit
    px(ctx, 16, 0, 16, 16, '#6aad5e');
    px(ctx, 19, 4, 3, 2, '#85c470');
    px(ctx, 26, 11, 2, 2, '#54914e');

    // Tile 3 (32): coastal_grass_tuft
    px(ctx, 32, 0, 16, 16, '#5c9c56');
    px(ctx, 36, 7, 1, 3, '#3d7340');
    px(ctx, 38, 6, 1, 4, '#85c470');
    px(ctx, 43, 10, 1, 3, '#3d7340');

    // Tile 4 (48): sandy_dirt_path
    px(ctx, 48, 0, 16, 16, '#cfa972');
    px(ctx, 51, 3, 3, 2, '#e3be86');
    px(ctx, 58, 9, 3, 2, '#b38c56');
    px(ctx, 53, 12, 2, 1, '#e3be86');

    // Tile 5 (64): coral_stone_plaza
    px(ctx, 64, 0, 16, 16, '#9e9c8c');
    px(ctx, 65, 1, 6, 6, '#b5b2a0');
    px(ctx, 73, 1, 6, 6, '#aba896');
    px(ctx, 65, 9, 6, 6, '#a6a392');
    px(ctx, 73, 9, 6, 6, '#b8b5a4');
    px(ctx, 64, 7, 16, 1, '#7a786b');
    px(ctx, 71, 0, 1, 16, '#7a786b');

    // Tile 6 (80): deep_ocean_wave
    px(ctx, 80, 0, 16, 16, '#1a7396');
    px(ctx, 82, 4, 6, 1, '#4dc4d9');
    px(ctx, 88, 11, 5, 1, '#3aa8c4');
    px(ctx, 83, 13, 4, 1, '#125a78');

    // Tile 7 (96): surf_foam_edge
    px(ctx, 96, 0, 16, 16, '#2694b5');
    px(ctx, 96, 0, 16, 3, '#d9f8ff');
    px(ctx, 98, 4, 5, 1, '#9be8f5');
    px(ctx, 105, 8, 6, 1, '#68d0e3');

    // Tile 8 (112): wooden_pier_planks
    px(ctx, 112, 0, 16, 16, '#6e4a29');
    for (let py = 1; py < 16; py += 4) {
      px(ctx, 113, py, 14, 3, '#a67442');
      px(ctx, 113, py, 14, 1, '#c4915a');
    }
    px(ctx, 112, 0, 2, 16, '#4d311a');
    px(ctx, 126, 0, 2, 16, '#4d311a');

    // Tile 9 (128): golden_beach_sand
    px(ctx, 128, 0, 16, 16, '#e3c386');
    px(ctx, 131, 4, 3, 2, '#f0d59c');
    px(ctx, 139, 10, 2, 2, '#c9a66b');

    // Tile 10 (144): sand_with_shells
    px(ctx, 144, 0, 16, 16, '#e3c386');
    px(ctx, 148, 5, 3, 2, '#f5eee0');
    px(ctx, 149, 6, 1, 1, '#d98a73');
    px(ctx, 154, 11, 2, 2, '#c9a66b');

    // Tile 11 (160): beach_morning_glory
    px(ctx, 164, 9, 1, 4, '#367a42');
    px(ctx, 163, 7, 3, 3, '#e87ca8');
    px(ctx, 164, 8, 1, 1, '#fff0b3');
    px(ctx, 171, 10, 2, 2, '#f5eee0');

    // Tile 12 (176): sea_daya_blossom
    px(ctx, 181, 9, 1, 4, '#1e6e63');
    px(ctx, 179, 6, 5, 4, 'rgba(77, 225, 193, 0.4)');
    px(ctx, 180, 7, 3, 2, '#4de1c1');
    px(ctx, 181, 7, 1, 1, '#e8fffb');

    // Tile 16 (240): collision_solid
    px(ctx, 240, 0, 16, 16, 'rgba(220, 50, 50, 0.45)');
    tex.refresh();
  }

  // Pohon Kelapa Pesisir (32x46)
  makeTex(scene, 'px_palm_tree', 32, 46, (ctx) => {
    px(ctx, 8, 39, 16, 5, 'rgba(10, 20, 20, 0.3)');
    // Batang melengkung khas kelapa Nusantara
    px(ctx, 14, 34, 4, 8, '#7a5230');
    px(ctx, 13, 27, 4, 8, '#8c6139');
    px(ctx, 14, 20, 4, 8, '#7a5230');
    px(ctx, 15, 14, 4, 7, '#8c6139');
    // Kelapa di bawah pelepah
    px(ctx, 13, 14, 3, 3, '#5c3c1e');
    px(ctx, 17, 15, 3, 3, '#6e4926');
    // Pelepah daun menjuntai 5 arah
    px(ctx, 2, 10, 14, 4, '#2d7a42');
    px(ctx, 4, 8, 11, 3, '#46a358');
    px(ctx, 16, 9, 14, 4, '#2d7a42');
    px(ctx, 17, 7, 11, 3, '#46a358');
    px(ctx, 7, 4, 18, 4, '#398f4d');
    px(ctx, 10, 2, 12, 3, '#67c46a');
    px(ctx, 3, 14, 8, 3, '#246336');
    px(ctx, 21, 13, 8, 3, '#246336');
  });

  // Monolit Watu Layar (48x58 — karang purba berbentuk layar kapal Dampo Awang dengan rune Daya)
  makeTex(scene, 'px_watu_layar', 48, 58, (ctx) => {
    px(ctx, 4, 48, 40, 8, 'rgba(10, 20, 22, 0.42)');
    // Alas karang kokoh
    px(ctx, 6, 40, 36, 12, '#4a5559');
    px(ctx, 8, 38, 32, 10, '#627075');
    // Bentuk layar batu menjulang ke langit
    px(ctx, 12, 24, 26, 16, '#58666b');
    px(ctx, 15, 14, 20, 12, '#6d7c82');
    px(ctx, 19, 6, 12, 10, '#7d8e94');
    px(ctx, 22, 2, 6, 6, '#96a8ad');
    // Sisi bayangan & lumut laut
    px(ctx, 12, 26, 6, 14, '#3e494d');
    px(ctx, 30, 36, 8, 5, '#2f7a5c');
    // Ukiran rune Daya Saniskara bercahaya di tengah layar batu
    px(ctx, 22, 14, 4, 20, '#4de1c1');
    px(ctx, 18, 22, 12, 4, '#4de1c1');
    px(ctx, 23, 21, 2, 6, '#e8fffb');
    px(ctx, 23, 10, 2, 2, '#f4c96b');
  });

  // Perahu Nelayan Nusantara tertambat di dermaga (42x26)
  makeTex(scene, 'px_fishing_boat', 42, 26, (ctx) => {
    px(ctx, 3, 18, 36, 6, 'rgba(12, 45, 64, 0.45)');
    // Lambung perahu kayu bercadik
    px(ctx, 4, 11, 34, 9, '#5e3820');
    px(ctx, 6, 10, 30, 8, '#8f5a34');
    px(ctx, 8, 12, 26, 4, '#b87c4b');
    // Haluan melengkung khas perahu Nusantara
    px(ctx, 2, 9, 4, 6, '#c9a152');
    px(ctx, 36, 9, 4, 6, '#c9a152');
    // Tiang & layar terlipat
    px(ctx, 20, 2, 2, 12, '#6e4726');
    px(ctx, 14, 4, 14, 5, '#f3ead3');
    px(ctx, 16, 6, 10, 2, '#c94a38');
  });

  // Batu Karang Pesisir berkerang (20x18)
  makeTex(scene, 'px_coral_rock', 20, 18, (ctx) => {
    px(ctx, 2, 12, 16, 4, 'rgba(10, 20, 22, 0.32)');
    px(ctx, 2, 6, 16, 8, '#5a686e');
    px(ctx, 4, 4, 12, 7, '#798991');
    px(ctx, 6, 5, 4, 3, '#97a9b0');
    // Aksen koral merah muda & lumut laut
    px(ctx, 12, 6, 3, 3, '#e87ca8');
    px(ctx, 4, 10, 4, 2, '#3b8c7c');
  });
}
