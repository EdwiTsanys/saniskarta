/**
 * Generator tekstur pixel-art untuk 4 tipe senjata awal & proyektil pertarungan.
 */

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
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

export function ensureCombatTextures(scene) {
  // 1. Pedang / Parang Besi (16x16)
  makeTex(scene, 'px_weapon_sword', 16, 16, (ctx) => {
    px(ctx, 7, 11, 2, 4, '#5e3920'); // gagang kayu
    px(ctx, 5, 10, 6, 2, '#d4a94a'); // pelindung emas
    px(ctx, 7, 2, 2, 8, '#c5d1d4'); // bilah besi
    px(ctx, 8, 1, 2, 8, '#eef7fa'); // sisi tajam
    px(ctx, 6, 3, 1, 6, '#7c8b8f');
  });

  // 2. Keris Pamor (16x16 — bilah berlekuk khas Nusantara)
  makeTex(scene, 'px_weapon_keris', 16, 16, (ctx) => {
    px(ctx, 7, 11, 3, 4, '#6b4226'); // hulu ukir
    px(ctx, 5, 10, 6, 2, '#f4c96b'); // ganja emas
    px(ctx, 7, 8, 2, 2, '#4de1c1');
    px(ctx, 8, 6, 2, 2, '#b8fff0');
    px(ctx, 6, 4, 2, 2, '#4de1c1');
    px(ctx, 7, 2, 2, 2, '#e3fff8');
    px(ctx, 8, 1, 1, 1, '#ffffff');
  });

  // 3. Tombak Rimba (16x22)
  makeTex(scene, 'px_weapon_spear', 16, 22, (ctx) => {
    px(ctx, 7, 7, 2, 14, '#7d5432'); // tangkai kayu
    px(ctx, 6, 6, 4, 2, '#c9a152'); // ikatan kuningan
    px(ctx, 6, 3, 4, 3, '#b8c7cc');
    px(ctx, 7, 1, 2, 3, '#eef7fa'); // ujung tombak
    px(ctx, 7, 6, 2, 2, '#b84a39'); // rumbai merah
  });

  // 4. Busur Bambu (16x16)
  makeTex(scene, 'px_weapon_bow', 16, 16, (ctx) => {
    px(ctx, 9, 2, 2, 3, '#b88f4a');
    px(ctx, 11, 5, 2, 6, '#d4aa5d');
    px(ctx, 9, 11, 2, 3, '#b88f4a');
    px(ctx, 8, 3, 1, 10, '#e8dec8'); // tali busur
    px(ctx, 4, 7, 8, 2, '#8c6239'); // anak panah
    px(ctx, 11, 6, 3, 4, '#dce8eb');
  });

  // Proyektil Anak Panah (12x6)
  makeTex(scene, 'px_proj_arrow', 12, 6, (ctx) => {
    px(ctx, 1, 2, 8, 2, '#c29b57');
    px(ctx, 0, 1, 2, 1, '#f3ead3');
    px(ctx, 0, 4, 2, 1, '#f3ead3');
    px(ctx, 8, 1, 3, 4, '#e6f2f5');
    px(ctx, 11, 2, 1, 2, '#ffffff');
  });

  // Proyektil Tebasan Daya (16x20 — sabit energi cyan)
  makeTex(scene, 'px_proj_daya_wave', 16, 20, (ctx) => {
    px(ctx, 6, 1, 5, 3, '#4de1c1');
    px(ctx, 9, 4, 5, 12, '#4de1c1');
    px(ctx, 6, 16, 5, 3, '#4de1c1');
    px(ctx, 10, 5, 3, 10, '#d8fff6');
    px(ctx, 3, 3, 4, 2, 'rgba(77, 225, 193, 0.5)');
    px(ctx, 3, 15, 4, 2, 'rgba(77, 225, 193, 0.5)');
  });

  // Proyektil Binar Rimba / Racun (8x8)
  makeTex(scene, 'px_proj_venom', 8, 8, (ctx) => {
    px(ctx, 1, 2, 6, 4, '#3fa342');
    px(ctx, 2, 1, 4, 6, '#67d156');
    px(ctx, 3, 3, 2, 2, '#e2ffd9');
  });

  // Proyektil Spora Musuh (8x8)
  makeTex(scene, 'px_proj_spore', 8, 8, (ctx) => {
    px(ctx, 1, 2, 6, 4, '#6d30a6');
    px(ctx, 2, 1, 4, 6, '#9b5de5');
    px(ctx, 3, 3, 2, 2, '#99f77e');
  });
}
