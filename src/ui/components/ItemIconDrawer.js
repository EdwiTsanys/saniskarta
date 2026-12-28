import { ITEM_CATEGORIES } from '../../config/constants.js';

/**
 * Menggambar ikon pixel-art ringan untuk item/equipment/consumable/material
 * pada Phaser.Graphics di titik pusat (cx, cy).
 */
export function drawItemIcon(g, cx, cy, def) {
  if (!g || !def) return;
  const col = def.iconColor ?? 0xf4c96b;
  const x = Math.round(cx);
  const y = Math.round(cy);

  // Bayangan halus di bawah ikon
  g.fillStyle(0x091110, 0.55);
  g.fillRect(x - 8, y + 7, 16, 3);

  if (def.category === ITEM_CATEGORIES.EQUIPMENT) {
    if (def.slot === 'weapon') {
      if (def.weaponType === 'bow') {
        g.fillStyle(0x6b4324, 1);
        g.fillRect(x - 6, y - 9, 3, 18);
        g.fillStyle(col, 1);
        g.fillRect(x - 4, y - 10, 5, 3);
        g.fillRect(x - 4, y + 7, 5, 3);
        g.fillRect(x + 1, y - 8, 2, 16);
        g.fillStyle(0xf3ead3, 0.85);
        g.fillRect(x - 5, y - 7, 1, 14);
        return;
      }
      if (def.weaponType === 'spear') {
        g.fillStyle(0x784e2e, 1);
        g.fillRect(x - 1, y - 4, 3, 14);
        g.fillStyle(col, 1);
        g.fillRect(x - 3, y - 10, 7, 6);
        g.fillStyle(0xf3ead3, 1);
        g.fillRect(x - 1, y - 12, 3, 4);
        return;
      }
      if (def.weaponType === 'keris') {
        g.fillStyle(0x5e3820, 1);
        g.fillRect(x - 2, y + 5, 5, 5);
        g.fillStyle(0xc9a152, 1);
        g.fillRect(x - 5, y + 3, 11, 2);
        // Bilah berlekuk khas keris
        g.fillStyle(col, 1);
        g.fillRect(x - 2, y - 1, 4, 4);
        g.fillRect(x, y - 5, 4, 4);
        g.fillRect(x - 2, y - 9, 4, 4);
        g.fillStyle(0xe3fff8, 1);
        g.fillRect(x - 1, y - 11, 2, 3);
        return;
      }
      // Pedang / Parang
      g.fillStyle(0x5e3820, 1);
      g.fillRect(x - 2, y + 5, 4, 5);
      g.fillStyle(0xc9a152, 1);
      g.fillRect(x - 6, y + 3, 12, 2);
      g.fillStyle(col, 1);
      g.fillRect(x - 2, y - 9, 5, 12);
      g.fillStyle(0xf3ead3, 1);
      g.fillRect(x - 1, y - 11, 3, 10);
      return;
    }

    if (def.slot === 'head') {
      g.fillStyle(0x1f1916, 1);
      g.fillRect(x - 9, y - 4, 18, 10);
      g.fillStyle(col, 1);
      g.fillRect(x - 8, y - 6, 16, 10);
      g.fillStyle(0xf4c96b, 1);
      g.fillRect(x - 2, y - 4, 4, 4);
      return;
    }

    if (def.slot === 'body') {
      g.fillStyle(col, 1);
      g.fillRect(x - 8, y - 8, 16, 16);
      g.fillRect(x - 11, y - 7, 4, 8);
      g.fillRect(x + 7, y - 7, 4, 8);
      g.fillStyle(0x1a2624, 1);
      g.fillRect(x - 3, y - 8, 6, 3);
      g.fillStyle(0xc9a152, 1);
      g.fillRect(x - 7, y + 2, 14, 2);
      return;
    }

    if (def.slot === 'feet') {
      g.fillStyle(col, 1);
      g.fillRect(x - 8, y - 5, 6, 11);
      g.fillRect(x + 2, y - 5, 6, 11);
      g.fillRect(x - 9, y + 3, 8, 4);
      g.fillRect(x + 1, y + 3, 8, 4);
      g.fillStyle(0xc9a152, 1);
      g.fillRect(x - 8, y - 5, 6, 2);
      g.fillRect(x + 2, y - 5, 6, 2);
      return;
    }

    if (def.slot === 'accessory') {
      g.lineStyle(2, 0xc9a152, 1);
      g.strokeCircle(x, y - 1, 7);
      g.fillStyle(col, 1);
      g.fillRect(x - 3, y + 3, 6, 6);
      g.fillStyle(0xf3ead3, 1);
      g.fillRect(x - 1, y + 4, 2, 2);
      return;
    }

    // Relic
    g.fillStyle(0x1d2b28, 1);
    g.fillRect(x - 7, y - 7, 14, 14);
    g.fillStyle(col, 1);
    g.fillRect(x - 5, y - 9, 10, 18);
    g.fillRect(x - 9, y - 5, 18, 10);
    g.fillStyle(0xf3ead3, 1);
    g.fillRect(x - 2, y - 2, 4, 4);
    return;
  }

  if (def.category === ITEM_CATEGORIES.CONSUMABLE) {
    // Botol Jamu / Hidangan Nusantara
    g.fillStyle(0x5e3b22, 1);
    g.fillRect(x - 3, y - 10, 6, 3);
    g.fillStyle(0xdfe8e6, 0.9);
    g.fillRect(x - 4, y - 7, 8, 4);
    g.fillStyle(col, 1);
    g.fillRect(x - 7, y - 3, 14, 10);
    g.fillStyle(0xffffff, 0.55);
    g.fillRect(x - 5, y - 1, 3, 5);
    return;
  }

  if (def.category === ITEM_CATEGORIES.KEY_ITEM) {
    // Gulungan peta / artefak kunci
    g.fillStyle(0x8c5a34, 1);
    g.fillRect(x - 9, y - 6, 18, 12);
    g.fillStyle(col, 1);
    g.fillRect(x - 7, y - 5, 14, 10);
    g.fillStyle(0x4a2c18, 1);
    g.fillRect(x - 4, y - 2, 8, 2);
    g.fillRect(x - 4, y + 1, 6, 2);
    return;
  }

  // Material (herbal, ikan, kayu, bijih)
  g.fillStyle(0x1d2b28, 1);
  g.fillRect(x - 7, y - 6, 14, 12);
  g.fillStyle(col, 1);
  g.fillRect(x - 6, y - 5, 12, 10);
  g.fillStyle(0xffffff, 0.4);
  g.fillRect(x - 4, y - 3, 4, 3);
}

/**
 * Menggambar siluet slot kosong redup untuk 7 slot equipment.
 */
export function drawEmptySlotGlyph(g, cx, cy, slotName) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  g.lineStyle(1, 0x4b5e5a, 0.75);
  if (slotName === 'weaponPrimary' || slotName === 'weaponSecondary') {
    g.lineBetween(x - 6, y + 6, x + 6, y - 6);
    g.lineBetween(x - 3, y + 1, x + 1, y + 5);
  } else if (slotName === 'head') {
    g.strokeRect(x - 6, y - 4, 12, 8);
  } else if (slotName === 'body') {
    g.strokeRect(x - 6, y - 6, 12, 12);
  } else if (slotName === 'feet') {
    g.strokeRect(x - 6, y - 2, 5, 8);
    g.strokeRect(x + 1, y - 2, 5, 8);
  } else if (slotName === 'accessory') {
    g.strokeCircle(x, y, 6);
  } else {
    g.strokeRect(x - 5, y - 5, 10, 10);
  }
}
