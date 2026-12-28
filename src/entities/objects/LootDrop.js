import Phaser from 'phaser';
import { EVENTS } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';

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

export function ensureLootTextures(scene) {
  makeTex(scene, 'px_loot_keping', 8, 8, (ctx) => {
    px(ctx, 2, 1, 4, 6, '#b8862d');
    px(ctx, 1, 2, 6, 4, '#f4c96b');
    px(ctx, 3, 2, 2, 4, '#fff2b3');
  });

  makeTex(scene, 'px_loot_serpihan', 8, 10, (ctx) => {
    px(ctx, 3, 0, 2, 10, '#4de1c1');
    px(ctx, 1, 3, 6, 4, '#2db39b');
    px(ctx, 2, 3, 4, 4, '#4de1c1');
    px(ctx, 3, 4, 2, 2, '#e3fff8');
  });

  makeTex(scene, 'px_loot_pouch', 10, 10, (ctx) => {
    px(ctx, 2, 3, 6, 6, '#6e4528');
    px(ctx, 3, 4, 4, 4, '#a66d3f');
    px(ctx, 3, 2, 4, 2, '#d4a94a');
    px(ctx, 4, 5, 2, 2, '#f4c96b');
  });
}

/**
 * LootDropManager (Keputusan #12 — Auto-Pickup Magnet untuk drop pertarungan & koin).
 */
export class LootDropManager {
  constructor(scene, inventory, economy, feedback) {
    this.scene = scene;
    this.inventory = inventory;
    this.economy = economy;
    this.feedback = feedback;
    this.drops = [];

    ensureLootTextures(scene);
  }

  spawnDrop({ x, y, kind, itemId = null, qty = 1 }) {
    const texKey =
      kind === 'keping'
        ? 'px_loot_keping'
        : kind === 'serpihan_daya'
          ? 'px_loot_serpihan'
          : 'px_loot_pouch';

    const offsetX = Phaser.Math.Between(-12, 12);
    const offsetY = Phaser.Math.Between(-10, 10);
    const sprite = this.scene.add.image(x + offsetX, y + offsetY, texKey).setDepth(840);

    // Pantulan kecil saat jatuh
    this.scene.tweens.add({
      targets: sprite,
      y: sprite.y - 6,
      duration: 180,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    this.drops.push({
      sprite,
      kind,
      itemId,
      qty,
      ageMs: 0,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  update(deltaMs, player) {
    const dt = deltaMs / 1000;

    for (let i = this.drops.length - 1; i >= 0; i -= 1) {
      const drop = this.drops[i];
      drop.ageMs += deltaMs;
      drop.bobPhase += dt * 4.5;

      const dist = Phaser.Math.Distance.Between(drop.sprite.x, drop.sprite.y, player.x, player.y);

      // Magnet mulai menarik setelah 260ms ketika pemain dalam radius 52px
      if (drop.ageMs > 260 && dist <= 52) {
        const angle = Math.atan2(player.y - drop.sprite.y, player.x - drop.sprite.x);
        const pullSpeed = 165;
        drop.sprite.x += Math.cos(angle) * pullSpeed * dt;
        drop.sprite.y += Math.sin(angle) * pullSpeed * dt;
      }

      if (drop.ageMs > 260 && dist <= 13) {
        this._collect(drop, player);
        if (drop.sprite && drop.sprite.scene) drop.sprite.destroy();
        this.drops.splice(i, 1);
      }
    }
  }

  _collect(drop, player) {
    if (drop.kind === 'keping') {
      this.economy.addKeping(drop.qty);
      this.feedback.showFloatingText(player.x, player.y - 20, `+${drop.qty} ${i18n.t('currencies.keping')}`, {
        color: '#f4c96b',
        fontSize: '9px',
      });
    } else if (drop.kind === 'serpihan_daya') {
      this.economy.addSerpihanDaya(drop.qty);
      this.feedback.showFloatingText(player.x, player.y - 24, `+${drop.qty} ${i18n.t('currencies.serpihan_daya')}`, {
        color: '#4de1c1',
        fontSize: '9px',
      });
    } else if (drop.itemId) {
      const res = this.inventory.addItem(drop.itemId, drop.qty, { allowPending: true });
      const def = getAnyItemDef(drop.itemId);
      const name = def ? i18n.t(def.nameKey) : drop.itemId;
      this.feedback.showFloatingText(player.x, player.y - 22, `+${drop.qty} ${name}`, {
        color: '#f3ead3',
        fontSize: '9px',
      });
      if (res.pending > 0) {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('menus.inventory.sentToPending', { item: name }),
          duration: 2400,
        });
      }
    }
  }

  destroy() {
    for (const d of this.drops) {
      if (d.sprite && d.sprite.scene) d.sprite.destroy();
    }
    this.drops = [];
  }
}
