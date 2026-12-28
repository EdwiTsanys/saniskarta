import { EVENTS, PALETTE, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getRegionDef, REGION_DATABASE, REGION_ORDER } from '../../data/regions.js';
import { regionTransitionSystem } from '../../systems/RegionTransitionSystem.js';
import { PixelButton } from '../components/PixelButton.js';

/**
 * WorldMapUI [M]: Peta Dunia SANISKARA menampilkan seluruh 6 wilayah Semi-Open World,
 * status terbuka/terkunci/segera hadir, lokasi pemain, dan Fast Travel antar Batu Prasasti.
 */
export class WorldMapUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.selectedRegionId = 'desa_awal';

    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const w = 740;
    const h = 446;
    const left = cx - w / 2;
    const top = cy - h / 2;

    this.root = scene.add.container(0, 0).setDepth(225).setVisible(false);

    this.backdrop = scene.add
      .rectangle(cx, cy, VIEWPORT.WIDTH, VIEWPORT.HEIGHT, 0x060c0b, 0.75)
      .setInteractive();

    this.panelBg = scene.add.graphics();
    this.panelBg.fillStyle(0x091110, 0.96);
    this.panelBg.fillRect(left + 4, top + 4, w, h);
    this.panelBg.fillStyle(PALETTE.WOOD_DARK, 1);
    this.panelBg.fillRect(left, top, w, h);
    this.panelBg.lineStyle(3, PALETTE.WOOD_BORDER, 1);
    this.panelBg.strokeRect(left + 1, top + 1, w - 2, h - 2);
    this.panelBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.45);
    this.panelBg.lineBetween(left + 18, top + 44, left + w - 18, top + 44);

    // Kanvas peta Nusantara di sisi kiri (465x345)
    this.mapOriginX = left + 20;
    this.mapOriginY = top + 56;
    this.mapW = 468;
    this.mapH = 342;

    this.mapCanvas = scene.add.graphics();
    this.nodeGraphics = scene.add.graphics();

    this.titleText = scene.add.text(left + 22, top + 14, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    // Interaktif node untuk 6 wilayah
    this.nodeViews = REGION_ORDER.map((regionId) => {
      const def = REGION_DATABASE[regionId];
      // Peta koordinat relatif ke kanvas peta
      const nx = this.mapOriginX + Math.round(((def.mapCoords.x - 95) / 500) * this.mapW);
      const ny = this.mapOriginY + Math.round(((def.mapCoords.y - 75) / 315) * this.mapH);

      const label = scene.add
        .text(nx, ny + 18, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#f3ead3',
          backgroundColor: 'rgba(16, 29, 28, 0.85)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5, 0);

      const hit = scene.add
        .rectangle(nx, ny, 78, 42, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        this.selectedRegionId = regionId;
        this.refresh();
      });

      return { regionId, nx, ny, label, hit };
    });

    // Panel detail wilayah di kanan
    const dx = this.mapOriginX + this.mapW + 16;
    const dw = left + w - dx - 18;

    this.detailName = scene.add.text(dx, top + 62, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f4c96b',
      wordWrap: { width: dw },
    });

    this.detailLevelStatus = scene.add.text(dx, top + 90, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#4de1c1',
      wordWrap: { width: dw },
    });

    this.detailDesc = scene.add.text(dx, top + 124, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#f3ead3',
      wordWrap: { width: dw },
      lineSpacing: 4,
    });

    this.detailHint = scene.add.text(dx, top + 228, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      color: '#c9be9f',
      wordWrap: { width: dw },
      lineSpacing: 4,
    });

    this.btnFastTravel = new PixelButton(scene, {
      x: dx + dw / 2,
      y: top + 318,
      width: dw,
      height: 36,
      label: '',
      fontSize: '11px',
      variant: 'primary',
      onClick: () => this._handleFastTravel(),
    });

    this.btnClose = new PixelButton(scene, {
      x: dx + dw / 2,
      y: top + 382,
      width: dw,
      height: 32,
      label: '',
      fontSize: '12px',
      onClick: () => this.close(),
    });

    this.root.add([
      this.backdrop,
      this.panelBg,
      this.mapCanvas,
      this.nodeGraphics,
      this.titleText,
      ...this.nodeViews.flatMap((v) => [v.label, v.hit]),
      this.detailName,
      this.detailLevelStatus,
      this.detailDesc,
      this.detailHint,
      this.btnFastTravel.container,
      this.btnClose.container,
    ]);

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.REGION_ENTERED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.PRASASTI_ACTIVATED, () => {
        if (this.isOpen) this.refresh();
      }),
    ];
  }

  open() {
    this.isOpen = true;
    this.selectedRegionId = gameState.saveData?.world?.currentRegionId || 'desa_awal';
    gameState.setActiveModal('worldMap');
    this.refresh();
    this.root.setVisible(true);
  }

  close() {
    this.isOpen = false;
    if (gameState.activeModal === 'worldMap') {
      gameState.setActiveModal(null);
    }
    this.root.setVisible(false);
  }

  refresh() {
    const save = gameState.saveData;
    if (!save) return;

    const currentRegionId = save.world?.currentRegionId || 'desa_awal';
    this.titleText.setText(i18n.t('worldMap.title'));
    this.btnClose.setLabel(i18n.t('common.close'));

    this._drawMapTerrain();
    this._drawConnectionsAndNodes(save, currentRegionId);

    const def = getRegionDef(this.selectedRegionId);
    const isCurrent = def.id === currentRegionId;
    const isUnlocked = regionTransitionSystem.isRegionUnlocked(def.id, save);
    const fastCheck = regionTransitionSystem.canFastTravelTo(def.id, save);

    this.detailName.setText(i18n.t(def.nameKey));

    let statusText = i18n.t('worldMap.statusUpcoming');
    let statusColor = '#8f9e9b';
    if (isCurrent) {
      statusText = i18n.t('worldMap.statusCurrent');
      statusColor = '#4de1c1';
    } else if (def.playable && isUnlocked) {
      statusText = i18n.t('worldMap.statusUnlocked');
      statusColor = '#8fd14f';
    } else if (def.playable) {
      statusText = i18n.t('worldMap.statusLocked');
      statusColor = '#f4c96b';
    }

    this.detailLevelStatus.setText(`${def.levelRange}  •  ${statusText}`).setColor(statusColor);
    this.detailDesc.setText(i18n.t(def.descKey));

    if (!def.playable) {
      this.detailHint.setText(i18n.t('worldMap.upcomingHint'));
      this.btnFastTravel.setLabel(i18n.t('worldMap.statusUpcoming')).setDisabled(true);
    } else if (isCurrent) {
      this.detailHint.setText(i18n.t('worldMap.fastTravelHere'));
      this.btnFastTravel.setLabel(i18n.t('worldMap.statusCurrent')).setDisabled(true);
    } else if (!isUnlocked) {
      this.detailHint.setText(
        def.unlockCondition?.hintKey ? i18n.t(def.unlockCondition.hintKey) : '',
      );
      this.btnFastTravel.setLabel(i18n.t('worldMap.statusLocked')).setDisabled(true);
    } else if (!fastCheck.ok) {
      this.detailHint.setText(i18n.t('worldMap.fastTravelLocked'));
      this.btnFastTravel.setLabel(i18n.t('worldMap.fastTravelBtn')).setDisabled(true);
    } else {
      this.detailHint.setText('');
      this.btnFastTravel.setLabel(i18n.t('worldMap.fastTravelBtn')).setDisabled(false);
    }
  }

  _drawMapTerrain() {
    const g = this.mapCanvas;
    const x = this.mapOriginX;
    const y = this.mapOriginY;
    const w = this.mapW;
    const h = this.mapH;

    g.clear();
    // Lautan Nusantara latar peta
    g.fillStyle(0x16333d, 1);
    g.fillRect(x, y, w, h);
    g.lineStyle(2, PALETTE.WOOD_BORDER, 0.85);
    g.strokeRect(x, y, w, h);

    // Siluet pulau-pulau hijau hangat & tanah mistis
    g.fillStyle(0x28543d, 1);
    g.fillRoundedRect(x + 28, y + 40, 398, 250, 42);
    g.fillStyle(0x346e48, 0.8);
    g.fillEllipse(x + 150, y + 190, 210, 150);
    g.fillStyle(0x1f4739, 0.9);
    g.fillEllipse(x + 255, y + 125, 195, 125);
    g.fillStyle(0x3a2452, 0.72);
    g.fillEllipse(x + 382, y + 235, 120, 95);
  }

  _drawConnectionsAndNodes(save, currentRegionId) {
    const g = this.nodeGraphics;
    g.clear();

    const posMap = Object.fromEntries(this.nodeViews.map((v) => [v.regionId, v]));

    // Garis penghubung antar wilayah
    g.lineStyle(2, 0xe8dec8, 0.45);
    const drawn = new Set();
    for (const regionId of REGION_ORDER) {
      const def = REGION_DATABASE[regionId];
      const a = posMap[regionId];
      for (const targetId of def.connections || []) {
        const pairKey = [regionId, targetId].sort().join(':');
        if (drawn.has(pairKey) || !posMap[targetId]) continue;
        drawn.add(pairKey);
        const b = posMap[targetId];
        g.lineBetween(a.nx, a.ny, b.nx, b.ny);
      }
    }

    // Gambar node wilayah
    for (const view of this.nodeViews) {
      const def = REGION_DATABASE[view.regionId];
      const isCurrent = view.regionId === currentRegionId;
      const isSelected = view.regionId === this.selectedRegionId;
      const isUnlocked = regionTransitionSystem.isRegionUnlocked(view.regionId, save);

      let fillColor = 0x4f5c5a;
      if (isCurrent) fillColor = PALETTE.DAYA_CYAN;
      else if (def.playable && isUnlocked) fillColor = PALETTE.STAMINA_GREEN;
      else if (def.playable) fillColor = PALETTE.TROPICAL_SUN;

      if (isSelected) {
        g.lineStyle(2, 0xffffff, 1);
        g.strokeCircle(view.nx, view.ny, 14);
      }
      if (isCurrent) {
        g.fillStyle(PALETTE.DAYA_CYAN, 0.25);
        g.fillCircle(view.nx, view.ny, 17);
      }

      g.fillStyle(0x0a1211, 1);
      g.fillCircle(view.nx, view.ny, 10);
      g.fillStyle(fillColor, 1);
      g.fillCircle(view.nx, view.ny, 8);

      // Penanda prasasti aktif (titik emas tengah)
      if (regionTransitionSystem.isPrasastiUnlocked(view.regionId, save)) {
        g.fillStyle(0xfff5c2, 1);
        g.fillCircle(view.nx, view.ny, 3);
      }

      // Penanda Main Quest jelas di Peta Dunia (Keputusan #14 — Panduan Seimbang)
      const mainQuestRegionId = gameState.runtime.questSystem?.getMainQuestMarkerRegionId();
      const mqTag = mainQuestRegionId === view.regionId ? ' [!]' : '';

      view.label
        .setText(`${i18n.t(def.nameKey)}${mqTag}`)
        .setColor(isCurrent ? '#4de1c1' : mqTag ? '#f4c96b' : isUnlocked ? '#f3ead3' : '#9aa8a6');
    }
  }

  _handleFastTravel() {
    const save = gameState.saveData;
    const check = regionTransitionSystem.canFastTravelTo(this.selectedRegionId, save);
    if (!check.ok) return;

    const targetRegionId = this.selectedRegionId;
    this.close();
    eventBus.emit(EVENTS.FAST_TRAVEL_REQUEST, {
      regionId: targetRegionId,
      spawnKey: 'prasasti',
    });
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
