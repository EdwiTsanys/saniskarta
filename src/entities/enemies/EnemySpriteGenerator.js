/**
 * Generator sprite pixel-art untuk 3 jenis musuh dasar Fase 3:
 * - Celeng Rimba (wild_boar)
 * - Lendir Noda (tainted_slime)
 * - Arwah Ranting (bramble_wisp)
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

export function ensureEnemyTextures(scene) {
  // 1. Celeng Rimba (24x20)
  makeTex(scene, 'px_enemy_boar', 24, 20, (ctx) => {
    // Bayangan
    px(ctx, 3, 15, 18, 4, 'rgba(10, 18, 16, 0.36)');
    // Kaki
    px(ctx, 6, 13, 3, 4, '#2b1b14');
    px(ctx, 15, 13, 3, 4, '#2b1b14');
    // Badan kekar
    px(ctx, 3, 5, 18, 10, '#211510');
    px(ctx, 4, 6, 16, 8, '#593727');
    px(ctx, 5, 6, 12, 3, '#784c36');
    // Surai punggung gelap
    px(ctx, 7, 3, 10, 3, '#2e1d16');
    px(ctx, 9, 2, 6, 2, '#3d281f');
    // Moncong & taring putih
    px(ctx, 2, 9, 4, 4, '#8c614c');
    px(ctx, 1, 10, 2, 2, '#f3ead3'); // taring
    px(ctx, 4, 11, 2, 2, '#f3ead3');
    // Mata merah menyala
    px(ctx, 6, 8, 2, 2, '#ff5959');
  });

  // 2. Lendir Noda (20x18 — aura ungu-teal Noda Saniskara)
  makeTex(scene, 'px_enemy_slime', 20, 18, (ctx) => {
    px(ctx, 3, 13, 14, 4, 'rgba(10, 18, 16, 0.36)');
    px(ctx, 2, 7, 16, 8, '#361a54');
    px(ctx, 3, 5, 14, 9, '#6a35a3');
    px(ctx, 5, 3, 10, 8, '#8b4bc9');
    px(ctx, 6, 4, 5, 3, '#b885f0');
    // Inti Noda berpendar teal-ungu
    px(ctx, 8, 9, 4, 3, '#4de1c1');
    // Mata
    px(ctx, 6, 8, 2, 2, '#fff5b8');
    px(ctx, 12, 8, 2, 2, '#fff5b8');
  });

  // 3. Arwah Ranting (20x24 — roh hutan bertopeng kayu & rune racun)
  makeTex(scene, 'px_enemy_wisp', 20, 24, (ctx) => {
    px(ctx, 5, 20, 10, 3, 'rgba(10, 18, 16, 0.3)');
    // Ekor kabut melayang
    px(ctx, 7, 15, 6, 4, '#244f38');
    px(ctx, 8, 17, 4, 3, '#3b7a57');
    // Ranting tanduk
    px(ctx, 3, 2, 2, 5, '#593b24');
    px(ctx, 15, 2, 2, 5, '#593b24');
    px(ctx, 2, 1, 2, 2, '#67d156');
    px(ctx, 16, 1, 2, 2, '#67d156');
    // Topeng kayu kuno
    px(ctx, 4, 5, 12, 11, '#2b1c12');
    px(ctx, 5, 6, 10, 9, '#6b472b');
    px(ctx, 6, 6, 8, 2, '#8c613b');
    // Mata hijau racun berpendar
    px(ctx, 6, 9, 2, 2, '#99f77e');
    px(ctx, 12, 9, 2, 2, '#99f77e');
    px(ctx, 9, 12, 2, 2, '#4de1c1');
  });

  // 4. Penjaga Akar (28x30 — Elite Hutan Purba bertubuh batu & akar Noda)
  makeTex(scene, 'px_enemy_root_guardian', 28, 30, (ctx) => {
    px(ctx, 4, 24, 20, 5, 'rgba(8, 14, 14, 0.45)');
    // Kaki akar kokoh
    px(ctx, 6, 20, 5, 7, '#3d2719');
    px(ctx, 17, 20, 5, 7, '#3d2719');
    // Tubuh batu & kulit kayu
    px(ctx, 5, 7, 18, 15, '#261b14');
    px(ctx, 6, 8, 16, 13, '#4e5959');
    px(ctx, 8, 9, 12, 10, '#647373');
    // Bahu berlumut & lengan raksasa
    px(ctx, 2, 10, 4, 10, '#3d2719');
    px(ctx, 22, 10, 4, 10, '#3d2719');
    px(ctx, 6, 5, 16, 4, '#2d6b3b');
    // Inti Noda ungu-cyan di dada & mata menyala
    px(ctx, 11, 13, 6, 5, '#8b4bc9');
    px(ctx, 13, 14, 2, 3, '#4de1c1');
    px(ctx, 9, 10, 2, 2, '#f4c96b');
    px(ctx, 17, 10, 2, 2, '#f4c96b');
  });

  // 5. Boss Pertama: MAHESWARA WATU (44x44 — Penjaga Bertanduk Batu-Akar Noda)
  makeTex(scene, 'px_boss_maheswara', 44, 44, (ctx) => {
    px(ctx, 6, 36, 32, 6, 'rgba(8, 12, 16, 0.5)');
    // Kaki batu kolosal
    px(ctx, 9, 30, 8, 10, '#3a4247');
    px(ctx, 27, 30, 8, 10, '#3a4247');
    px(ctx, 10, 31, 5, 8, '#525d63');
    px(ctx, 28, 31, 5, 8, '#525d63');
    // Badan raksasa batu & akar
    px(ctx, 7, 12, 30, 21, '#23282e');
    px(ctx, 9, 13, 26, 18, '#4a5459');
    px(ctx, 11, 14, 22, 14, '#5e6b70');
    // Lengan batu besar berlumut
    px(ctx, 2, 16, 6, 15, '#3b271b');
    px(ctx, 36, 16, 6, 15, '#3b271b');
    px(ctx, 3, 17, 4, 10, '#5a666b');
    px(ctx, 37, 17, 4, 10, '#5a666b');
    // Tanduk kerbau batu raksasa (inspirasi Batu Kebo Tapaan)
    px(ctx, 4, 5, 6, 4, '#d9cfb8');
    px(ctx, 8, 7, 6, 4, '#b8ae97');
    px(ctx, 34, 5, 6, 4, '#d9cfb8');
    px(ctx, 30, 7, 6, 4, '#b8ae97');
    px(ctx, 3, 3, 3, 3, '#fff6db');
    px(ctx, 38, 3, 3, 3, '#fff6db');
    // Mahkota lumut & kepala
    px(ctx, 13, 6, 18, 10, '#323a40');
    px(ctx, 15, 4, 14, 4, '#2d6b3b');
    // Mata emas menyala
    px(ctx, 16, 10, 3, 2, '#f4c96b');
    px(ctx, 25, 10, 3, 2, '#f4c96b');
    // Inti Noda Saniskara raksasa di dada (ungu-teal berpendar)
    px(ctx, 17, 18, 10, 9, '#4c207a');
    px(ctx, 18, 19, 8, 7, '#8b4bc9');
    px(ctx, 20, 20, 4, 5, '#4de1c1');
    px(ctx, 21, 21, 2, 3, '#e3fff8');
  });

  // 6. Kepiting Karang (24x20 — cangkang koral merah-oranye lapis batu laut)
  makeTex(scene, 'px_enemy_crab', 24, 20, (ctx) => {
    px(ctx, 3, 15, 18, 4, 'rgba(10, 20, 22, 0.36)');
    px(ctx, 2, 13, 3, 3, '#963426');
    px(ctx, 19, 13, 3, 3, '#963426');
    px(ctx, 4, 15, 2, 3, '#732419');
    px(ctx, 18, 15, 2, 3, '#732419');
    px(ctx, 1, 7, 5, 5, '#c94a38');
    px(ctx, 18, 7, 5, 5, '#c94a38');
    px(ctx, 2, 6, 3, 2, '#f27d3b');
    px(ctx, 19, 6, 3, 2, '#f27d3b');
    px(ctx, 5, 5, 14, 10, '#6e231a');
    px(ctx, 6, 6, 12, 8, '#c94a38');
    px(ctx, 8, 4, 8, 4, '#e67349');
    px(ctx, 9, 5, 4, 2, '#f4c96b');
    px(ctx, 8, 9, 2, 2, '#fff5b8');
    px(ctx, 14, 9, 2, 2, '#fff5b8');
  });

  // 7. Ubur-Ubur Noda (20x24 — melayang berpendar ungu-cyan di pantai)
  makeTex(scene, 'px_enemy_jelly', 20, 24, (ctx) => {
    px(ctx, 5, 20, 10, 3, 'rgba(10, 20, 24, 0.28)');
    px(ctx, 6, 13, 2, 7, '#6a35a3');
    px(ctx, 9, 14, 2, 8, '#4de1c1');
    px(ctx, 12, 13, 2, 7, '#6a35a3');
    px(ctx, 4, 5, 12, 9, '#3e1e66');
    px(ctx, 5, 4, 10, 8, '#8b4bc9');
    px(ctx, 7, 3, 6, 5, '#b885f0');
    px(ctx, 8, 6, 4, 3, '#4de1c1');
    px(ctx, 6, 9, 2, 2, '#e8fffb');
    px(ctx, 12, 9, 2, 2, '#e8fffb');
  });

  // 8. Penjaga Watu Layar (30x34 — Elite Karang-Layar Pesisir Selatan)
  makeTex(scene, 'px_enemy_watu_sentinel', 30, 34, (ctx) => {
    px(ctx, 4, 28, 22, 5, 'rgba(8, 16, 20, 0.48)');
    px(ctx, 7, 23, 5, 7, '#3f4e54');
    px(ctx, 18, 23, 5, 7, '#3f4e54');
    px(ctx, 5, 9, 20, 16, '#293438');
    px(ctx, 6, 10, 18, 14, '#566870');
    px(ctx, 8, 11, 14, 10, '#728791');
    px(ctx, 11, 2, 8, 9, '#627680');
    px(ctx, 13, 1, 4, 4, '#96aeb8');
    px(ctx, 2, 12, 4, 11, '#47575e');
    px(ctx, 24, 12, 4, 11, '#47575e');
    px(ctx, 2, 11, 4, 3, '#e87ca8');
    px(ctx, 24, 11, 4, 3, '#e87ca8');
    px(ctx, 12, 15, 6, 5, '#1a7396');
    px(ctx, 14, 16, 2, 3, '#4de1c1');
    px(ctx, 10, 11, 2, 2, '#f4c96b');
    px(ctx, 18, 11, 2, 2, '#f4c96b');
  });
}
