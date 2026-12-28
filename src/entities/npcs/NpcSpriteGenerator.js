/**
 * Generator sprite pixel-art 24x24 untuk 4 NPC Desa Awal bernuansa Nusantara:
 * - Ki Wira (Tetua Desa Awal)
 * - Mbah Darin (Penjaga Tradisi — inspirasi motif Saridin)
 * - Empu Bima (Pandai Besi)
 * - Nyi Sari (Pengembara Rimba)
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
  drawFn(ctx);
  tex.refresh();
}

function drawBaseHumanoid(ctx, opts) {
  // Bayangan kaki
  px(ctx, 5, 20, 14, 3, 'rgba(10, 18, 16, 0.38)');
  // Kaki & sandal
  px(ctx, 8, 18, 3, 4, opts.pants);
  px(ctx, 13, 18, 3, 4, opts.pants);
  // Tubuh / pakaian
  px(ctx, 6, 11, 12, 8, '#1a1414');
  px(ctx, 7, 12, 10, 6, opts.robe);
  px(ctx, 7, 15, 10, 2, opts.sash);
  px(ctx, 11, 12, 2, 5, opts.trim);
  // Lengan
  px(ctx, 5, 12, 2, 5, opts.robeShade);
  px(ctx, 17, 12, 2, 5, opts.robeShade);
  // Kepala
  px(ctx, 7, 3, 10, 9, '#1a1414');
  px(ctx, 8, 4, 8, 7, opts.skin);
  // Mata
  px(ctx, 9, 7, 2, 2, '#1d1924');
  px(ctx, 13, 7, 2, 2, '#1d1924');
  // Rambut / penutup kepala
  px(ctx, 6, 2, 12, 3, opts.hair);
}

export function ensureNpcTextures(scene) {
  // 1. Ki Wira — Tetua Desa (lurik cokelat hangat, rambut perak, blangkon emas)
  makeTex(scene, 'px_npc_wira', 24, 24, (ctx) => {
    drawBaseHumanoid(ctx, {
      skin: '#c98e62',
      hair: '#cfd6d4',
      robe: '#6e4528',
      robeShade: '#4f301b',
      trim: '#f4c96b',
      sash: '#b84a39',
      pants: '#3b271a',
    });
    // Blangkon / ikat kepala tetua
    px(ctx, 7, 2, 10, 3, '#5c3824');
    px(ctx, 11, 2, 2, 2, '#f4c96b');
    // Jenggot perak kecil
    px(ctx, 10, 10, 4, 2, '#cfd6d4');
  });

  // 2. Mbah Darin — Penjaga Tradisi (baju bersahaja, kalung cyan Daya, ikat kepala cerah)
  makeTex(scene, 'px_npc_darin', 24, 24, (ctx) => {
    drawBaseHumanoid(ctx, {
      skin: '#b87d52',
      hair: '#b7c7c4',
      robe: '#2d5c52',
      robeShade: '#1d3d36',
      trim: '#4de1c1',
      sash: '#c9a152',
      pants: '#2e2a35',
    });
    // Ikat kepala pengembara bersahaja & jimat Daya
    px(ctx, 6, 3, 12, 2, '#3b8c7c');
    px(ctx, 11, 13, 2, 2, '#4de1c1');
  });

  // 3. Empu Bima — Pandai Besi (celemek kulit, selempang bara, palu di pinggang)
  makeTex(scene, 'px_npc_bima', 24, 24, (ctx) => {
    drawBaseHumanoid(ctx, {
      skin: '#a66d46',
      hair: '#24222b',
      robe: '#4a3525',
      robeShade: '#332318',
      trim: '#f27d3b',
      sash: '#8c3b2b',
      pants: '#2b2421',
    });
    // Ikat kepala merah bara & palu tempa di samping
    px(ctx, 7, 3, 10, 2, '#b84a39');
    px(ctx, 18, 12, 3, 2, '#96a8ad');
    px(ctx, 19, 14, 1, 5, '#7d5432');
  });

  // 4. Nyi Sari — Pengembara Rimba (mantel hijau rimba, kuncir rambut, selendang emas)
  makeTex(scene, 'px_npc_sari', 24, 24, (ctx) => {
    drawBaseHumanoid(ctx, {
      skin: '#dfae7c',
      hair: '#3d2315',
      robe: '#3b7a57',
      robeShade: '#26543a',
      trim: '#f4c96b',
      sash: '#8a4f2d',
      pants: '#3b2e26',
    });
    // Sisi rambut panjang & ikat emas
    px(ctx, 6, 5, 2, 6, '#3d2315');
    px(ctx, 16, 5, 2, 6, '#3d2315');
    px(ctx, 8, 3, 8, 1, '#f4c96b');
  });

  // 5. Juragan Bahari — Nakhoda Pesisir Selatan (baju biru samudra, ikat kepala merah-emas)
  makeTex(scene, 'px_npc_bahari', 24, 24, (ctx) => {
    drawBaseHumanoid(ctx, {
      skin: '#b07448',
      hair: '#22262e',
      robe: '#1f5a78',
      robeShade: '#143c52',
      trim: '#f4c96b',
      sash: '#c94a38',
      pants: '#2e2b33',
    });
    // Ikat kepala pelaut Nusantara & aksen mutiara
    px(ctx, 6, 2, 12, 3, '#c94a38');
    px(ctx, 11, 2, 2, 2, '#e8fffb');
    px(ctx, 10, 10, 4, 1, '#22262e');
  });
}
