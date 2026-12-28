import Phaser from 'phaser';
import { EVENTS, PALETTE, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';
import { rollFishCatch } from '../../data/lifeActivities.js';
import { PixelButton } from '../components/PixelButton.js';

/**
 * FishingMiniGameUI (Fase 8):
 * Mini-game memancing timing singkat & santai di tepi sungai Desa Awal & Hutan Purba.
 * Tekan [Spasi], [E], atau klik tombol Tarik saat penanda berada di zona hijau/emas!
 */
export class FishingMiniGameUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.regionId = 'desa_awal';
    this.cursorPos = 0; // 0..1
    this.cursorDir = 1;
    this.cursorSpeed = 1.15; // siklus per detik
    this.targetCenter = 0.5;
    this.targetHalfWidth = 0.14;
    this.resolved = false;

    this.root = scene.add.container(0, 0).setDepth(1190).setVisible(false);
    this._build();

    this._spaceKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this._eKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

    this._unsubs = [
      eventBus.on(EVENTS.FISHING_START, ({ regionId }) => this.open(regionId || 'desa_awal')),
    ];
  }

  _build() {
    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;

    const backdrop = this.scene.add
      .rectangle(cx, cy, VIEWPORT.WIDTH, VIEWPORT.HEIGHT, 0x07100f, 0.55)
      .setInteractive();
    const panel = this.scene.add.rectangle(cx, cy, 460, 210, PALETTE.WOOD_DARK, 0.96);
    panel.setStrokeStyle(3, PALETTE.DAYA_CYAN);

    this.titleText = this.scene.add
      .text(cx, cy - 76, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#4de1c1',
      })
      .setOrigin(0.5);

    this.hintText = this.scene.add
      .text(cx, cy - 50, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        color: '#f3ead3',
      })
      .setOrigin(0.5);

    this.barX = cx - 175;
    this.barW = 350;
    this.barY = cy - 4;

    this.barBg = this.scene.add.rectangle(cx, this.barY, this.barW, 24, 0x101d1c);
    this.barBg.setStrokeStyle(2, 0x526b66);

    this.zoneRect = this.scene.add.rectangle(cx, this.barY, 98, 20, PALETTE.TROPICAL_LEAF, 0.85);
    this.perfectRect = this.scene.add.rectangle(cx, this.barY, 26, 20, PALETTE.TROPICAL_SUN, 0.95);
    this.cursorRect = this.scene.add.rectangle(this.barX, this.barY, 8, 30, 0xf3ead3);

    this.resultText = this.scene.add
      .text(cx, cy + 32, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    this.pullBtn = new PixelButton(this.scene, {
      x: cx - 72,
      y: cy + 72,
      width: 132,
      height: 30,
      label: 'Tarik [Spasi]',
      fontSize: '11px',
      onClick: () => this._attemptPull(),
    });
    this.cancelBtn = new PixelButton(this.scene, {
      x: cx + 72,
      y: cy + 72,
      width: 118,
      height: 30,
      label: 'Tutup [ESC]',
      fontSize: '11px',
      onClick: () => this.close(),
    });

    this.root.add([
      backdrop,
      panel,
      this.titleText,
      this.hintText,
      this.barBg,
      this.zoneRect,
      this.perfectRect,
      this.cursorRect,
      this.resultText,
      this.pullBtn.container,
      this.cancelBtn.container,
    ]);
  }

  open(regionId) {
    this.regionId = regionId;
    this.isOpen = true;
    this.resolved = false;
    this.cursorPos = 0.05;
    this.cursorDir = 1;
    this.targetCenter = 0.3 + Math.random() * 0.4;
    this.targetHalfWidth = regionId === 'hutan_purba' ? 0.12 : 0.15;
    this.cursorSpeed = regionId === 'hutan_purba' ? 1.35 : 1.05;

    const zoneCenterX = this.barX + this.targetCenter * this.barW;
    this.zoneRect.setPosition(zoneCenterX, this.barY).setSize(this.targetHalfWidth * 2 * this.barW, 20);
    this.perfectRect.setPosition(zoneCenterX, this.barY).setSize(24, 20);

    this.titleText.setText(i18n.t('home.fishingTitle'));
    this.hintText.setText(i18n.t('home.fishingHint'));
    this.resultText.setText('');
    this.pullBtn.setLabel(i18n.t('home.fishingPullBtn'));
    this.cancelBtn.setLabel(i18n.t('home.fishingCloseBtn'));

    gameState.setActiveModal('fishing');
    this.root.setVisible(true);
    // Konsumsi tombol E pemicu agar tidak langsung menarik di frame pertama
    Phaser.Input.Keyboard.JustDown(this._eKey);
    Phaser.Input.Keyboard.JustDown(this._spaceKey);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.setVisible(false);
    if (gameState.activeModal === 'fishing') {
      gameState.setActiveModal(null);
    }
  }

  _attemptPull() {
    if (!this.isOpen || this.resolved) return;
    this.resolved = true;

    const dist = Math.abs(this.cursorPos - this.targetCenter);
    const success = dist <= this.targetHalfWidth;
    const isPerfect = dist <= 0.04;

    if (success) {
      const rt = gameState.runtime;
      const weather = rt.dayNightWeather?.weather || 'clear';
      const catchDef = rollFishCatch(this.regionId, weather);
      const qty = isPerfect ? 2 : 1;

      rt.inventory?.addItem(catchDef.itemId, qty, { allowPending: true });
      rt.player?.stats?.gainExp(catchDef.exp || 12);
      gameState.persistRuntime();

      const itemDef = getAnyItemDef(catchDef.itemId);
      const itemName = itemDef ? i18n.t(itemDef.nameKey) : catchDef.itemId;
      this.resultText
        .setColor(isPerfect ? '#f4c96b' : '#8fd14f')
        .setText(
          i18n.t(isPerfect ? 'home.fishingPerfect' : 'home.fishingSuccess', {
            qty,
            item: itemName,
          }),
        );

      eventBus.emit(EVENTS.FISH_CAUGHT, {
        itemId: catchDef.itemId,
        qty,
        regionId: this.regionId,
        perfect: isPerfect,
      });
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('home.fishingSuccess', { qty, item: itemName }),
        duration: 2400,
      });
    } else {
      this.resultText.setColor('#e08989').setText(i18n.t('home.fishingMiss'));
      eventBus.emit(EVENTS.SFX_PLAY, { type: 'ui_click' });
    }

    this.scene.time.delayedCall(900, () => {
      if (this.isOpen) this.close();
    });
  }

  update(deltaMs) {
    if (!this.isOpen || this.resolved) return;

    this.cursorPos += (deltaMs / 1000) * this.cursorSpeed * this.cursorDir;
    if (this.cursorPos >= 1) {
      this.cursorPos = 1;
      this.cursorDir = -1;
    } else if (this.cursorPos <= 0) {
      this.cursorPos = 0;
      this.cursorDir = 1;
    }
    this.cursorRect.setPosition(this.barX + this.cursorPos * this.barW, this.barY);

    if (
      Phaser.Input.Keyboard.JustDown(this._spaceKey) ||
      Phaser.Input.Keyboard.JustDown(this._eKey)
    ) {
      this._attemptPull();
    }
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy();
  }
}
