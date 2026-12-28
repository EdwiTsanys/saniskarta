import { DIRECTIONS } from '../../config/constants.js';
import {
  getHairColor,
  getHairStyle,
  getSkinTone,
  getStarterOutfit,
} from '../../data/characterCustomization.js';

export const PLAYER_FRAME_SIZE = 24;

const DIRECTION_ROWS = [
  DIRECTIONS.DOWN,
  DIRECTIONS.LEFT,
  DIRECTIONS.RIGHT,
  DIRECTIONS.UP,
];

const OUTLINE = '#1a1414';
const EYE_COLOR = '#1d1924';
const EYE_SHINE = '#f4f8ff';
const SANDAL_COLOR = '#593a24';

function px(ctx, ox, oy, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(ox + x, oy + y, w, h);
}

function createSheetTexture(scene, key, drawFrameFn) {
  if (scene.textures.exists(key)) return key;

  const cols = 4;
  const rows = 4;
  const width = cols * PLAYER_FRAME_SIZE;
  const height = rows * PLAYER_FRAME_SIZE;

  const canvasTex = scene.textures.createCanvas(key, width, height);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  for (let row = 0; row < rows; row += 1) {
    const dir = DIRECTION_ROWS[row];
    for (let col = 0; col < cols; col += 1) {
      const ox = col * PLAYER_FRAME_SIZE;
      const oy = row * PLAYER_FRAME_SIZE;
      // col 0: idle-A, col 1: walk stride left, col 2: idle-B (subtle breathe), col 3: walk stride right
      drawFrameFn(ctx, ox, oy, dir, col);
    }
  }

  canvasTex.refresh();

  // Daftarkan frame 0..15 sebagai spritesheet 24x24
  let frameIndex = 0;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      canvasTex.add(
        frameIndex,
        0,
        col * PLAYER_FRAME_SIZE,
        row * PLAYER_FRAME_SIZE,
        PLAYER_FRAME_SIZE,
        PLAYER_FRAME_SIZE,
      );
      frameIndex += 1;
    }
  }

  ensureLayerAnimations(scene, key);
  return key;
}

/**
 * Mendaftarkan animasi idle & walk 4 arah untuk sebuah texture key layer karakter.
 */
export function ensureLayerAnimations(scene, textureKey) {
  DIRECTION_ROWS.forEach((dir, row) => {
    const base = row * 4;
    const idleKey = `${textureKey}_idle_${dir}`;
    const walkKey = `${textureKey}_walk_${dir}`;

    if (!scene.anims.exists(idleKey)) {
      scene.anims.create({
        key: idleKey,
        frames: [
          { key: textureKey, frame: base },
          { key: textureKey, frame: base + 2 },
        ],
        frameRate: 2.2,
        repeat: -1,
      });
    }

    if (!scene.anims.exists(walkKey)) {
      scene.anims.create({
        key: walkKey,
        frames: [
          { key: textureKey, frame: base + 1 },
          { key: textureKey, frame: base },
          { key: textureKey, frame: base + 3 },
          { key: textureKey, frame: base },
        ],
        frameRate: 8,
        repeat: -1,
      });
    }
  });
}

function getFrameOffsets(col) {
  const bobY = col === 1 || col === 3 ? -1 : 0;
  const idleBreathe = col === 2 ? 1 : 0;
  const leftLegY = col === 1 ? -1 : 0;
  const rightLegY = col === 3 ? -1 : 0;
  const armSwing = col === 1 ? -1 : col === 3 ? 1 : 0;
  return { bobY, idleBreathe, leftLegY, rightLegY, armSwing };
}

function drawBodyFrame(ctx, ox, oy, dir, col, skin) {
  const { bobY, idleBreathe, leftLegY, rightLegY, armSwing } = getFrameOffsets(col);
  const headY = 3 + bobY + (col === 2 ? 0 : 0);
  const torsoY = 12 + bobY + (idleBreathe > 0 ? 0 : 0);

  // Kaki & sandal
  if (dir === DIRECTIONS.LEFT || dir === DIRECTIONS.RIGHT) {
    const stride = col === 1 ? -2 : col === 3 ? 2 : 0;
    px(ctx, ox, oy, 10 + stride, 18, 4, 3, skin.shade);
    px(ctx, ox, oy, 10 + stride, 21, 4, 2, SANDAL_COLOR);
    px(ctx, ox, oy, 10 - Math.sign(stride), 18, 4, 3, skin.base);
    px(ctx, ox, oy, 10 - Math.sign(stride), 21, 4, 2, SANDAL_COLOR);
  } else {
    // Kaki kiri & kanan
    px(ctx, ox, oy, 8, 18 + leftLegY, 3, 3, skin.base);
    px(ctx, ox, oy, 8, 21 + leftLegY, 3, 2, SANDAL_COLOR);
    px(ctx, ox, oy, 13, 18 + rightLegY, 3, 3, skin.base);
    px(ctx, ox, oy, 13, 21 + rightLegY, 3, 2, SANDAL_COLOR);
  }

  // Lengan
  if (dir === DIRECTIONS.DOWN || dir === DIRECTIONS.UP) {
    px(ctx, ox, oy, 5, torsoY + 1 + armSwing, 2, 5, skin.shade);
    px(ctx, ox, oy, 17, torsoY + 1 - armSwing, 2, 5, skin.base);
  } else if (dir === DIRECTIONS.LEFT) {
    px(ctx, ox, oy, 10 + armSwing, torsoY + 2, 3, 5, skin.base);
  } else {
    px(ctx, ox, oy, 11 - armSwing, torsoY + 2, 3, 5, skin.base);
  }

  // Outline & bentuk kepala
  px(ctx, ox, oy, 7, headY, 10, 9, OUTLINE);
  px(ctx, ox, oy, 8, headY + 1, 8, 7, skin.base);
  px(ctx, ox, oy, 8, headY + 1, 8, 1, skin.highlight);
  px(ctx, ox, oy, 8, headY + 7, 8, 1, skin.shade);

  // Leher
  px(ctx, ox, oy, 10, headY + 8, 4, 2, skin.shade);

  // Mata sesuai arah hadap
  if (dir === DIRECTIONS.DOWN) {
    px(ctx, ox, oy, 9, headY + 4, 2, 2, EYE_COLOR);
    px(ctx, ox, oy, 13, headY + 4, 2, 2, EYE_COLOR);
    px(ctx, ox, oy, 9, headY + 4, 1, 1, EYE_SHINE);
    px(ctx, ox, oy, 13, headY + 4, 1, 1, EYE_SHINE);
  } else if (dir === DIRECTIONS.LEFT) {
    px(ctx, ox, oy, 9, headY + 4, 2, 2, EYE_COLOR);
    px(ctx, ox, oy, 9, headY + 4, 1, 1, EYE_SHINE);
  } else if (dir === DIRECTIONS.RIGHT) {
    px(ctx, ox, oy, 13, headY + 4, 2, 2, EYE_COLOR);
    px(ctx, ox, oy, 14, headY + 4, 1, 1, EYE_SHINE);
  }
}

function drawOutfitFrame(ctx, ox, oy, dir, col, outfit) {
  const { bobY, leftLegY, rightLegY, armSwing } = getFrameOffsets(col);
  const torsoY = 12 + bobY;

  // Outline tubuh pakaian
  px(ctx, ox, oy, 6, torsoY, 12, 7, OUTLINE);
  px(ctx, ox, oy, 7, torsoY + 1, 10, 5, outfit.tunic);
  px(ctx, ox, oy, 7, torsoY + 5, 10, 1, outfit.tunicShade);

  // Aksen trim tenun/emas di dada atau punggung
  if (dir === DIRECTIONS.DOWN) {
    px(ctx, ox, oy, 11, torsoY + 1, 2, 4, outfit.trim);
  } else if (dir === DIRECTIONS.UP) {
    px(ctx, ox, oy, 9, torsoY + 2, 6, 1, outfit.trim);
  } else if (dir === DIRECTIONS.LEFT) {
    px(ctx, ox, oy, 8, torsoY + 1, 2, 4, outfit.trim);
  } else {
    px(ctx, ox, oy, 14, torsoY + 1, 2, 4, outfit.trim);
  }

  // Sabuk/selendang pinggang khas Nusantara
  px(ctx, ox, oy, 7, torsoY + 4, 10, 2, outfit.sash);

  // Lengan baju
  if (dir === DIRECTIONS.DOWN || dir === DIRECTIONS.UP) {
    px(ctx, ox, oy, 5, torsoY + 1 + Math.min(0, armSwing), 2, 3, outfit.tunicShade);
    px(ctx, ox, oy, 17, torsoY + 1 + Math.min(0, -armSwing), 2, 3, outfit.tunic);
  } else {
    px(ctx, ox, oy, 10, torsoY + 1, 4, 3, outfit.tunicShade);
  }

  // Celana / bawahan
  if (dir === DIRECTIONS.LEFT || dir === DIRECTIONS.RIGHT) {
    px(ctx, ox, oy, 9, torsoY + 6, 6, 3, outfit.pants);
  } else {
    px(ctx, ox, oy, 8, torsoY + 6 + leftLegY, 3, 2, outfit.pants);
    px(ctx, ox, oy, 13, torsoY + 6 + rightLegY, 3, 2, outfit.pants);
    px(ctx, ox, oy, 10, torsoY + 6, 4, 2, outfit.pants);
  }
}

function drawHairFrame(ctx, ox, oy, dir, col, styleId, hair) {
  const { bobY } = getFrameOffsets(col);
  const hy = 2 + bobY;

  // Mahkota rambut dasar (semua gaya)
  px(ctx, ox, oy, 6, hy, 12, 4, OUTLINE);
  px(ctx, ox, oy, 7, hy + 1, 10, 3, hair.base);
  px(ctx, ox, oy, 8, hy + 1, 7, 1, hair.highlight);

  // Penutup belakang kepala saat menghadap atas
  if (dir === DIRECTIONS.UP) {
    px(ctx, ox, oy, 7, hy + 3, 10, 6, hair.base);
    px(ctx, ox, oy, 7, hy + 7, 10, 2, hair.shade);
  } else if (dir === DIRECTIONS.LEFT) {
    px(ctx, ox, oy, 13, hy + 3, 4, 5, hair.base);
    px(ctx, ox, oy, 15, hy + 4, 2, 4, hair.shade);
  } else if (dir === DIRECTIONS.RIGHT) {
    px(ctx, ox, oy, 7, hy + 3, 4, 5, hair.base);
    px(ctx, ox, oy, 7, hy + 4, 2, 4, hair.shade);
  } else {
    // Sisi poni saat menghadap depan
    px(ctx, ox, oy, 7, hy + 3, 2, 3, hair.shade);
    px(ctx, ox, oy, 15, hy + 3, 2, 3, hair.shade);
  }

  // Ciri khas tiap gaya rambut
  if (styleId === 'short_wave') {
    if (dir === DIRECTIONS.DOWN) {
      px(ctx, ox, oy, 9, hy + 3, 4, 2, hair.base);
      px(ctx, ox, oy, 13, hy + 3, 2, 1, hair.highlight);
    }
  } else if (styleId === 'ponytail') {
    if (dir === DIRECTIONS.UP) {
      px(ctx, ox, oy, 10, hy + 7, 4, 5, hair.shade);
      px(ctx, ox, oy, 11, hy + 7, 2, 4, hair.base);
      px(ctx, ox, oy, 10, hy + 6, 4, 1, '#e2b857'); // ikat rambut emas
    } else if (dir === DIRECTIONS.LEFT) {
      px(ctx, ox, oy, 17, hy + 5, 3, 6, hair.shade);
      px(ctx, ox, oy, 17, hy + 6, 2, 4, hair.base);
      px(ctx, ox, oy, 16, hy + 5, 1, 2, '#e2b857');
    } else if (dir === DIRECTIONS.RIGHT) {
      px(ctx, ox, oy, 4, hy + 5, 3, 6, hair.shade);
      px(ctx, ox, oy, 5, hy + 6, 2, 4, hair.base);
      px(ctx, ox, oy, 7, hy + 5, 1, 2, '#e2b857');
    } else {
      px(ctx, ox, oy, 10, hy + 3, 4, 1, hair.base);
    }
  } else if (styleId === 'bob_cut') {
    px(ctx, ox, oy, 6, hy + 3, 2, 6, hair.base);
    px(ctx, ox, oy, 16, hy + 3, 2, 6, hair.base);
    if (dir === DIRECTIONS.UP) {
      px(ctx, ox, oy, 7, hy + 8, 10, 2, hair.shade);
    }
  } else if (styleId === 'spiky_wanderer') {
    px(ctx, ox, oy, 7, hy - 1, 2, 2, hair.base);
    px(ctx, ox, oy, 11, hy - 2, 3, 3, hair.highlight);
    px(ctx, ox, oy, 15, hy - 1, 2, 2, hair.base);
    if (dir === DIRECTIONS.DOWN) {
      px(ctx, ox, oy, 9, hy + 3, 2, 2, hair.base);
      px(ctx, ox, oy, 12, hy + 3, 3, 2, hair.shade);
    }
  }
}

/**
 * Memastikan seluruh tekstur layer (body, outfit, hair) untuk penampilan tertentu telah tersedia.
 * @param {Phaser.Scene} scene
 * @param {{ skinTone: string, hairStyle: string, hairColor: string, outfit: string }} appearance
 */
export function ensureLayeredPlayerTextures(scene, appearance) {
  const skin = getSkinTone(appearance?.skinTone);
  const hairStyle = getHairStyle(appearance?.hairStyle);
  const hairColor = getHairColor(appearance?.hairColor);
  const outfit = getStarterOutfit(appearance?.outfit);

  const bodyKey = `px_player_body_${skin.id}`;
  const outfitKey = `px_player_outfit_${outfit.id}`;
  const hairKey = `px_player_hair_${hairStyle.id}_${hairColor.id}`;

  createSheetTexture(scene, bodyKey, (ctx, ox, oy, dir, col) =>
    drawBodyFrame(ctx, ox, oy, dir, col, skin),
  );
  createSheetTexture(scene, outfitKey, (ctx, ox, oy, dir, col) =>
    drawOutfitFrame(ctx, ox, oy, dir, col, outfit),
  );
  createSheetTexture(scene, hairKey, (ctx, ox, oy, dir, col) =>
    drawHairFrame(ctx, ox, oy, dir, col, hairStyle.id, hairColor),
  );

  // Tekstur bayangan oval pixel-art
  if (!scene.textures.exists('px_char_shadow')) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x091210, 0.42);
    g.fillRect(2, 1, 10, 4);
    g.fillRect(1, 2, 12, 2);
    g.generateTexture('px_char_shadow', 14, 6);
    g.destroy();
  }

  return { bodyKey, outfitKey, hairKey };
}
