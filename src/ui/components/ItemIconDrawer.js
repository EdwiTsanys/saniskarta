import { ITEM_CATEGORIES } from '../../config/constants.js';

/**
 * Menggambar ikon pixel-art bentuk asli untuk SELURUH item, equipment, ramuan,
 * hidangan, ikan, mineral, herbal, & relik Nusantara pada Phaser.Graphics di (cx, cy).
 */
export function drawItemIcon(g, cx, cy, def) {
  if (!g || !def) return;
  const col = def.iconColor ?? 0xf4c96b;
  const x = Math.round(cx);
  const y = Math.round(cy);
  const id = def.id || '';

  // Bayangan halus di bawah ikon
  g.fillStyle(0x091110, 0.5);
  g.fillRect(x - 7, y + 7, 14, 3);

  // ==================== 1. EQUIPMENT ====================
  if (def.category === ITEM_CATEGORIES.EQUIPMENT) {
    if (def.slot === 'weapon') {
      if (def.weaponType === 'bow') {
        // Busur melengkung + tali + panah terpasang
        g.fillStyle(0x5c381c, 1);
        g.fillRect(x - 6, y - 9, 3, 4);
        g.fillRect(x - 8, y - 5, 3, 10);
        g.fillRect(x - 6, y + 5, 3, 4);
        g.fillStyle(col, 1);
        g.fillRect(x - 4, y - 10, 5, 3);
        g.fillRect(x - 4, y + 7, 5, 3);
        g.fillRect(x - 6, y - 5, 2, 10);
        // Tali busur
        g.fillStyle(0xf3ead3, 0.9);
        g.fillRect(x + 1, y - 8, 1, 16);
        // Anak panah melintang
        g.fillStyle(0x9c6e3b, 1);
        g.fillRect(x - 5, y - 1, 12, 2);
        g.fillStyle(0xd8f3ff, 1);
        g.fillRect(x + 6, y - 2, 3, 4);
        return;
      }
      if (def.weaponType === 'spear') {
        // Tombak panjang berumbai merah + ujung besi runcing
        g.fillStyle(0x784e2e, 1);
        g.fillRect(x - 1, y - 3, 3, 13);
        g.fillStyle(0xc94a38, 1);
        g.fillRect(x - 4, y - 4, 3, 3);
        g.fillRect(x + 2, y - 4, 3, 3);
        g.fillStyle(col, 1);
        g.fillRect(x - 3, y - 9, 7, 6);
        g.fillStyle(0xf3ead3, 1);
        g.fillRect(x - 1, y - 12, 3, 5);
        return;
      }
      if (def.weaponType === 'keris') {
        // Keris Nusantara: gagang ukiran + ganja emas + bilah luk berlekuk
        g.fillStyle(0x5e3820, 1);
        g.fillRect(x - 2, y + 5, 5, 5);
        g.fillRect(x + 1, y + 7, 3, 3);
        g.fillStyle(0xc9a152, 1);
        g.fillRect(x - 6, y + 3, 12, 2);
        g.fillStyle(col, 1);
        g.fillRect(x - 2, y - 1, 4, 4);
        g.fillRect(x, y - 5, 4, 4);
        g.fillRect(x - 2, y - 9, 4, 4);
        g.fillStyle(0xe8fffb, 1);
        g.fillRect(x - 1, y - 11, 2, 3);
        return;
      }
      // Pedang / Parang Nusantara (bilah sedikit melengkung & kilau tajam)
      g.fillStyle(0x5e3820, 1);
      g.fillRect(x - 2, y + 5, 4, 5);
      g.fillStyle(0xc9a152, 1);
      g.fillRect(x - 6, y + 3, 12, 2);
      g.fillStyle(col, 1);
      g.fillRect(x - 3, y - 8, 6, 11);
      g.fillRect(x - 2, y - 11, 5, 4);
      g.fillStyle(0xffffff, 0.75);
      g.fillRect(x - 1, y - 10, 2, 11);
      return;
    }

    if (def.slot === 'head') {
      if (id.includes('tudung')) {
        // Tudung / Caping Rimba mengerucut
        g.fillStyle(0x1f2b26, 1);
        g.fillRect(x - 10, y + 1, 20, 4);
        g.fillStyle(col, 1);
        g.fillRect(x - 9, y - 1, 18, 4);
        g.fillRect(x - 6, y - 5, 12, 4);
        g.fillRect(x - 3, y - 8, 6, 3);
        g.fillStyle(0xf4c96b, 1);
        g.fillRect(x - 6, y - 1, 12, 2);
      } else {
        // Ikat Kepala / Udeng Nusantara bersimpul emas
        g.fillStyle(0x211815, 1);
        g.fillRect(x - 9, y - 3, 18, 9);
        g.fillStyle(col, 1);
        g.fillRect(x - 8, y - 5, 16, 9);
        g.fillRect(x - 6, y - 7, 12, 3);
        g.fillStyle(0xf4c96b, 1);
        g.fillRect(x - 3, y - 3, 6, 3);
        g.fillStyle(0xe8d5a3, 1);
        g.fillRect(x - 7, y + 1, 14, 1);
      }
      return;
    }

    if (def.slot === 'body') {
      // Zirah Tenun / Mantel Kulit Celeng (baju + bahu + sabuk + detail kerah)
      g.fillStyle(0x1a1513, 1);
      g.fillRect(x - 11, y - 8, 22, 10);
      g.fillRect(x - 9, y - 8, 18, 17);
      g.fillStyle(col, 1);
      g.fillRect(x - 8, y - 7, 16, 15);
      g.fillRect(x - 10, y - 7, 3, 8);
      g.fillRect(x + 7, y - 7, 3, 8);
      // Kerah V
      g.fillStyle(0x162220, 1);
      g.fillRect(x - 3, y - 7, 6, 3);
      g.fillRect(x - 1, y - 4, 2, 2);
      // Sabuk & ornamen bahu
      g.fillStyle(0xc9a152, 1);
      g.fillRect(x - 8, y + 2, 16, 2);
      if (id.includes('celeng')) {
        // Aksen bulu & taring mantel celeng
        g.fillStyle(0xf3ead3, 1);
        g.fillRect(x - 7, y - 7, 3, 2);
        g.fillRect(x + 4, y - 7, 3, 2);
      } else {
        g.fillStyle(0xf4c96b, 1);
        g.fillRect(x - 1, y - 2, 2, 8);
      }
      return;
    }

    if (def.slot === 'feet') {
      if (id.includes('sandal')) {
        // Sepasang Sandal Anyam Nusantara
        g.fillStyle(0x4a2e18, 1);
        g.fillRect(x - 8, y - 4, 6, 11);
        g.fillRect(x + 2, y - 4, 6, 11);
        g.fillStyle(col, 1);
        g.fillRect(x - 7, y - 3, 4, 9);
        g.fillRect(x + 3, y - 3, 4, 9);
        // Tali silang anyaman
        g.fillStyle(0xf4c96b, 1);
        g.fillRect(x - 8, y - 1, 6, 2);
        g.fillRect(x + 2, y - 1, 6, 2);
      } else {
        // Sepatu Rimba tinggi
        g.fillStyle(0x261a12, 1);
        g.fillRect(x - 9, y - 5, 7, 12);
        g.fillRect(x + 2, y - 5, 7, 12);
        g.fillStyle(col, 1);
        g.fillRect(x - 8, y - 4, 5, 10);
        g.fillRect(x + 3, y - 4, 5, 10);
        g.fillRect(x - 9, y + 3, 7, 3);
        g.fillRect(x + 2, y + 3, 7, 3);
        g.fillStyle(0xc9a152, 1);
        g.fillRect(x - 8, y - 4, 5, 2);
        g.fillRect(x + 3, y - 4, 5, 2);
      }
      return;
    }

    if (def.slot === 'accessory') {
      if (id.includes('gelang')) {
        // Gelang Akar Rimba melingkar + permata cyan
        g.lineStyle(3, col, 1);
        g.strokeCircle(x, y, 6);
        g.fillStyle(0x4de1c1, 1);
        g.fillRect(x - 2, y - 8, 4, 4);
        g.fillStyle(0xe8fffb, 1);
        g.fillRect(x - 1, y - 7, 2, 2);
      } else {
        // Kalung Taring Rimba: tali kalung + bandul taring melengkung
        g.lineStyle(2, 0xc9a152, 1);
        g.strokeCircle(x, y - 2, 6);
        g.fillStyle(0xf3ead3, 1);
        g.fillRect(x - 2, y + 2, 4, 5);
        g.fillRect(x, y + 6, 3, 3);
        g.fillStyle(col, 1);
        g.fillRect(x - 3, y + 1, 6, 2);
      }
      return;
    }

    // Relic unik per ID
    if (id === 'relik_angin') {
      // Lonceng Angin Kuno emas
      g.fillStyle(0xc9a152, 1);
      g.fillRect(x - 1, y - 10, 2, 3);
      g.fillStyle(col, 1);
      g.fillRect(x - 5, y - 7, 10, 8);
      g.fillRect(x - 7, y + 1, 14, 3);
      g.fillStyle(0xf4c96b, 1);
      g.fillRect(x - 2, y + 4, 4, 4);
      g.fillStyle(0xffffff, 0.7);
      g.fillRect(x - 3, y - 5, 2, 5);
      return;
    }
    if (id === 'relik_samudra') {
      // Kalung Ombak Samudra (medali gelombang biru + mutiara putih)
      g.fillStyle(0x164a63, 1);
      g.fillCircle(x, y, 8);
      g.fillStyle(col, 1);
      g.fillCircle(x, y, 6);
      g.fillStyle(0x4de1c1, 1);
      g.fillRect(x - 5, y - 1, 10, 2);
      g.fillStyle(0xe8fffb, 1);
      g.fillCircle(x, y, 3);
      return;
    }
    if (id === 'relik_watu_bobot') {
      // Inti Watu Penyeimbang (batu oktagonal + inti emas-cyan berpendar)
      g.fillStyle(0x3a4247, 1);
      g.fillRect(x - 7, y - 6, 14, 12);
      g.fillRect(x - 5, y - 8, 10, 16);
      g.fillStyle(col, 1);
      g.fillRect(x - 4, y - 5, 8, 10);
      g.fillStyle(0x4de1c1, 1);
      g.fillRect(x - 2, y - 2, 4, 4);
      g.fillStyle(0xffffff, 1);
      g.fillRect(x - 1, y - 1, 2, 2);
      return;
    }
    // Default Relic (relik_embun: Batu Embun tetes cahaya)
    g.fillStyle(0x1b4540, 1);
    g.fillRect(x - 6, y - 5, 12, 12);
    g.fillStyle(col, 1);
    g.fillRect(x - 2, y - 9, 4, 4);
    g.fillRect(x - 4, y - 5, 8, 5);
    g.fillRect(x - 6, y, 12, 6);
    g.fillStyle(0xe8fffb, 1);
    g.fillRect(x - 2, y - 2, 3, 4);
    return;
  }

  // ==================== 2. CONSUMABLES (JAMU, TEH, HIDANGAN) ====================
  if (def.category === ITEM_CATEGORIES.CONSUMABLE) {
    // Pepes daun pisang
    if (id === 'pepes_wader') {
      g.fillStyle(0x285c34, 1);
      g.fillRect(x - 9, y - 4, 18, 9);
      g.fillStyle(col, 1);
      g.fillRect(x - 7, y - 3, 14, 7);
      g.fillStyle(0xc9a152, 1);
      g.fillRect(x - 8, y - 2, 2, 5);
      g.fillRect(x + 6, y - 2, 2, 5);
      g.fillStyle(0xf3ead3, 0.6);
      g.fillRect(x - 3, y - 1, 6, 2);
      return;
    }
    // Hidangan Mangkuk / Piring (Nasi Liwet, Sup Baung, Gulai Kakap)
    if (id === 'nasi_liwet' || id === 'sup_baung_daya' || id === 'gulai_kakap') {
      // Uap hangat
      g.fillStyle(0xffffff, 0.6);
      g.fillRect(x - 4, y - 9, 2, 3);
      g.fillRect(x + 2, y - 10, 2, 4);
      // Isi makanan
      g.fillStyle(col, 1);
      g.fillRect(x - 7, y - 4, 14, 5);
      g.fillRect(x - 5, y - 6, 10, 3);
      // Mangkuk kayu/keramik Nusantara
      g.fillStyle(0x5e3820, 1);
      g.fillRect(x - 8, y, 16, 4);
      g.fillRect(x - 6, y + 4, 12, 3);
      g.fillStyle(0xc9a152, 1);
      g.fillRect(x - 7, y + 1, 14, 1);
      return;
    }
    // Cangkir hangat (Teh Jahe / Wedang Uwuh)
    if (id === 'teh_jahe' || id === 'wedang_uwuh') {
      g.fillStyle(0xffffff, 0.55);
      g.fillRect(x - 2, y - 10, 2, 3);
      g.fillRect(x + 2, y - 9, 2, 3);
      // Pegangan cangkir
      g.fillStyle(0x8c5a34, 1);
      g.fillRect(x + 5, y - 3, 4, 6);
      g.fillStyle(0x182624, 1);
      g.fillRect(x + 6, y - 2, 2, 4);
      // Badan cangkir + isi cairan
      g.fillStyle(0x734526, 1);
      g.fillRect(x - 6, y - 4, 12, 11);
      g.fillStyle(col, 1);
      g.fillRect(x - 5, y - 5, 10, 4);
      g.fillStyle(0xc9a152, 1);
      g.fillRect(x - 5, y + 2, 10, 2);
      return;
    }
    // Botol Jamu / Penawar Noda (botol kaca bertutup gabus + kilau)
    g.fillStyle(0x7a4b28, 1);
    g.fillRect(x - 3, y - 10, 6, 3);
    g.fillStyle(0xd4e6e3, 0.9);
    g.fillRect(x - 4, y - 7, 8, 3);
    g.fillStyle(0x1c2b29, 1);
    g.fillRect(x - 7, y - 4, 14, 11);
    g.fillStyle(col, 1);
    g.fillRect(x - 6, y - 3, 12, 9);
    g.fillStyle(0xffffff, 0.6);
    g.fillRect(x - 4, y - 1, 2, 5);
    return;
  }

  // ==================== 3. KEY ITEMS ====================
  if (def.category === ITEM_CATEGORIES.KEY_ITEM) {
    // Gulungan peta Nusantara
    g.fillStyle(0x7a4b28, 1);
    g.fillRect(x - 9, y - 6, 3, 12);
    g.fillRect(x + 6, y - 6, 3, 12);
    g.fillStyle(col, 1);
    g.fillRect(x - 6, y - 5, 12, 10);
    g.fillStyle(0x5e3820, 1);
    g.fillRect(x - 4, y - 2, 8, 1);
    g.fillRect(x - 4, y + 1, 6, 1);
    g.fillStyle(0xc94a38, 1);
    g.fillRect(x + 1, y - 1, 2, 2);
    return;
  }

  // ==================== 4. MATERIALS (BENTUK ASLI PER JENIS!) ====================
  // Ikan (Wader, Gabus, Baung Daya, Kakap Karang)
  if (id.startsWith('ikan_')) {
    // Ekor ikan
    g.fillStyle(col, 1);
    g.fillRect(x - 9, y - 3, 3, 7);
    g.fillRect(x - 7, y - 2, 2, 5);
    // Badan ikan ramping
    g.fillRect(x - 5, y - 4, 11, 9);
    g.fillRect(x + 6, y - 2, 3, 5);
    // Sirip punggung & perut
    g.fillStyle(0xffffff, 0.45);
    g.fillRect(x - 2, y - 6, 5, 2);
    g.fillRect(x - 2, y + 1, 6, 2);
    // Mata ikan
    g.fillStyle(0x101d1c, 1);
    g.fillRect(x + 4, y - 2, 2, 2);
    return;
  }

  // Kayu Jati (gelondongan kayu)
  if (id === 'kayu_jati') {
    g.fillStyle(0x5c361c, 1);
    g.fillRect(x - 9, y - 4, 18, 9);
    g.fillStyle(col, 1);
    g.fillRect(x - 8, y - 3, 13, 7);
    g.fillStyle(0xd9b578, 1);
    g.fillRect(x + 5, y - 3, 3, 7);
    g.fillStyle(0x7a4c28, 1);
    g.fillRect(x + 6, y - 1, 1, 3);
    return;
  }

  // Papan Jati (tumpukan papan kayu olahan rapi)
  if (id === 'papan_jati') {
    g.fillStyle(0x5e3820, 1);
    g.fillRect(x - 9, y - 6, 18, 5);
    g.fillRect(x - 9, y, 18, 5);
    g.fillStyle(col, 1);
    g.fillRect(x - 8, y - 5, 16, 3);
    g.fillRect(x - 8, y + 1, 16, 3);
    g.fillStyle(0xe6be83, 1);
    g.fillRect(x - 6, y - 4, 10, 1);
    g.fillRect(x - 4, y + 2, 10, 1);
    return;
  }

  // Bijih Besi (bongkahan batu bertabur urat bijih berkilau)
  if (id === 'bijih_besi') {
    g.fillStyle(0x3f4a4f, 1);
    g.fillRect(x - 8, y - 4, 16, 10);
    g.fillRect(x - 5, y - 7, 10, 4);
    g.fillStyle(col, 1);
    g.fillRect(x - 6, y - 4, 12, 8);
    g.fillStyle(0xf4c96b, 1);
    g.fillRect(x - 3, y - 2, 3, 3);
    g.fillRect(x + 2, y + 1, 3, 2);
    g.fillStyle(0xffffff, 0.8);
    g.fillRect(x - 2, y - 5, 2, 2);
    return;
  }

  // Ingot Besi (batang logam tempaan berkilau)
  if (id === 'ingot_besi') {
    g.fillStyle(0x56646b, 1);
    g.fillRect(x - 9, y - 2, 18, 7);
    g.fillStyle(col, 1);
    g.fillRect(x - 7, y - 5, 14, 7);
    g.fillStyle(0xffffff, 0.75);
    g.fillRect(x - 5, y - 4, 8, 2);
    return;
  }

  // Taring Celeng (taring melengkung gading)
  if (id === 'taring_celeng') {
    g.fillStyle(0x9e9078, 1);
    g.fillRect(x - 6, y + 1, 6, 5);
    g.fillStyle(col, 1);
    g.fillRect(x - 5, y - 1, 6, 5);
    g.fillRect(x - 2, y - 5, 5, 5);
    g.fillRect(x + 2, y - 8, 4, 4);
    g.fillStyle(0xffffff, 0.8);
    g.fillRect(x + 3, y - 7, 2, 2);
    return;
  }

  // Inti Noda (kristal ungu-cyan runcing)
  if (id === 'inti_noda') {
    g.fillStyle(0x4c207a, 1);
    g.fillRect(x - 5, y - 6, 10, 12);
    g.fillStyle(col, 1);
    g.fillRect(x - 3, y - 9, 6, 16);
    g.fillRect(x - 6, y - 3, 12, 6);
    g.fillStyle(0x4de1c1, 1);
    g.fillRect(x - 2, y - 3, 4, 6);
    g.fillStyle(0xe8fffb, 1);
    g.fillRect(x - 1, y - 5, 2, 3);
    return;
  }

  // Bunga Daya (kelopak bunga cyan bercahaya)
  if (id === 'bunga_daya') {
    g.fillStyle(0x286e49, 1);
    g.fillRect(x - 1, y + 1, 2, 7);
    g.fillStyle(col, 1);
    g.fillRect(x - 3, y - 8, 6, 5);
    g.fillRect(x - 8, y - 3, 16, 5);
    g.fillRect(x - 4, y + 1, 8, 4);
    g.fillStyle(0xe8fffb, 1);
    g.fillRect(x - 2, y - 3, 4, 4);
    return;
  }

  // Daun Sambiloto / Ranting Mistis (daun & ranting herbal)
  if (id === 'daun_sambiloto' || id === 'ranting_mistis') {
    g.fillStyle(0x5e3b22, 1);
    g.fillRect(x - 6, y + 3, 12, 2);
    g.fillRect(x - 1, y - 4, 2, 9);
    g.fillStyle(col, 1);
    g.fillRect(x - 7, y - 5, 6, 6);
    g.fillRect(x + 1, y - 7, 6, 6);
    g.fillStyle(0x99f77e, 0.8);
    g.fillRect(x - 5, y - 4, 3, 2);
    g.fillRect(x + 2, y - 6, 3, 2);
    return;
  }

  // Rimpang Kunyit / Jahe Merah (akar rimpang bercabang)
  if (id === 'rimpang_kunyit' || id === 'jahe_merah') {
    g.fillStyle(0x7a421e, 1);
    g.fillRect(x - 7, y - 2, 14, 7);
    g.fillStyle(col, 1);
    g.fillRect(x - 6, y - 3, 11, 7);
    g.fillRect(x + 3, y - 6, 4, 5);
    g.fillRect(x - 8, y, 4, 4);
    g.fillStyle(0x67d156, 1);
    g.fillRect(x + 4, y - 8, 2, 3);
    return;
  }

  // Karang Mutiara (cabang karang laut)
  if (id === 'karang_mutiara') {
    g.fillStyle(0x8f3a59, 1);
    g.fillRect(x - 2, y + 2, 4, 5);
    g.fillStyle(col, 1);
    g.fillRect(x - 7, y - 5, 3, 8);
    g.fillRect(x - 1, y - 8, 3, 11);
    g.fillRect(x + 4, y - 6, 3, 9);
    g.fillRect(x - 5, y, 10, 3);
    g.fillStyle(0xffd6e7, 1);
    g.fillRect(x - 1, y - 8, 2, 2);
    g.fillRect(x + 4, y - 6, 2, 2);
    return;
  }

  // Mutiara Pesisir (bulat berkilau mutiara)
  if (id === 'mutiara_pesisir') {
    g.fillStyle(0x4ca8b8, 1);
    g.fillCircle(x, y, 7);
    g.fillStyle(col, 1);
    g.fillCircle(x, y, 6);
    g.fillStyle(0xffffff, 1);
    g.fillRect(x - 3, y - 4, 3, 3);
    return;
  }

  // Fallback material generik (bongkahan kristal/kantong bahan)
  g.fillStyle(0x1d2b28, 1);
  g.fillRect(x - 6, y - 6, 12, 12);
  g.fillStyle(col, 1);
  g.fillRect(x - 5, y - 5, 10, 10);
  g.fillStyle(0xffffff, 0.45);
  g.fillRect(x - 3, y - 3, 3, 3);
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
