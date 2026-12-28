import Phaser from 'phaser';
import { EVENTS, PALETTE, SCENES, VIEWPORT } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { gameState } from '../core/GameState.js';
import { BossBarUI } from '../ui/hud/BossBarUI.js';
import { CombatHUD } from '../ui/hud/CombatHUD.js';
import { TouchControlsHUD } from '../ui/hud/TouchControlsHUD.js';
import { WorldInfoHUD } from '../ui/hud/WorldInfoHUD.js';
import { CharacterMenuUI } from '../ui/menus/CharacterMenuUI.js';
import { CraftForgeUI } from '../ui/menus/CraftForgeUI.js';
import { DialogueUI } from '../ui/menus/DialogueUI.js';
import { FishingMiniGameUI } from '../ui/menus/FishingMiniGameUI.js';
import { HomeActivityUI } from '../ui/menus/HomeActivityUI.js';
import { InventoryUI } from '../ui/menus/InventoryUI.js';
import { JournalUI } from '../ui/menus/JournalUI.js';
import { SettingsUI } from '../ui/menus/SettingsUI.js';
import { ShopUI } from '../ui/menus/ShopUI.js';
import { WorldMapUI } from '../ui/menus/WorldMapUI.js';

/**
 * UIScene: overlay persisten untuk HUD, Settings [ESC], Karakter [C], Tas [I], Tempa [K],
 * Peta [M], Jurnal & Penemuan [L], serta Dialog NPC.
 */
export class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.UI });
    this._unsubs = [];
    this._toastTimer = null;
    this._keys = {};
  }

  create() {
    this.touchControlsHUD = new TouchControlsHUD(this);
    this.worldInfoHUD = new WorldInfoHUD(this, () => this.touchControlsHUD?.refreshVisibility());
    this.combatHUD = new CombatHUD(this);
    this.bossBarUI = new BossBarUI(this);
    this.settingsUI = new SettingsUI(this);
    this.characterMenuUI = new CharacterMenuUI(this);
    this.inventoryUI = new InventoryUI(this);
    this.craftForgeUI = new CraftForgeUI(this);
    this.worldMapUI = new WorldMapUI(this);
    this.journalUI = new JournalUI(this);
    this.dialogueUI = new DialogueUI(this);
    this.homeActivityUI = new HomeActivityUI(this);
    this.shopUI = new ShopUI(this);
    this.fishingUI = new FishingMiniGameUI(this);
    this._createToastBanner();

    this._keys = {
      esc: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      char: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C),
      inv: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I),
      craft: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      map: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M),
      journal: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L),
    };

    this._keys.esc.on('down', () => {
      if (gameState.activeModal && gameState.activeModal !== 'settings') {
        this._closeAllModals();
        return;
      }
      this.settingsUI.toggle();
    });

    this._keys.char.on('down', () => this._toggleWorldModal('character'));
    this._keys.inv.on('down', () => this._toggleWorldModal('inventory'));
    this._keys.craft.on('down', () => this._toggleWorldModal('craft'));
    this._keys.map.on('down', () => this._toggleWorldModal('worldMap'));
    this._keys.journal.on('down', () => this._toggleWorldModal('journal'));

    this._unsubs = [
      eventBus.on(EVENTS.UI_OPEN_SETTINGS, () => {
        this._closeAllModals();
        this.settingsUI.open();
      }),
      eventBus.on(EVENTS.UI_OPEN_MODAL, ({ modal }) => {
        if (modal) this._openModal(modal);
      }),
      eventBus.on(EVENTS.DIALOGUE_OPEN, ({ npcId }) => {
        this._closeAllModals();
        this.dialogueUI.openForNpc(npcId);
      }),
      eventBus.on(EVENTS.UI_TOAST, (payload) => this._showToast(payload)),
      eventBus.on(EVENTS.SCENE_CHANGED, () => this._closeAllModals()),
    ];

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this._cleanup());
  }

  update(_time, delta) {
    this.worldInfoHUD?.update(delta);
    if (this.dialogueUI?.isOpen) {
      this.dialogueUI.update(delta);
    }
    if (this.homeActivityUI?.isOpen) {
      this.homeActivityUI.update(delta);
    }
    if (this.fishingUI?.isOpen) {
      this.fishingUI.update(delta);
    }
  }

  _toggleWorldModal(modalName) {
    const inPlay =
      gameState.activeSceneKey === SCENES.WORLD ||
      gameState.activeSceneKey === SCENES.DUNGEON ||
      gameState.activeSceneKey === SCENES.HOME;
    if (!inPlay) return;
    if (modalName === 'worldMap' && gameState.activeSceneKey === SCENES.DUNGEON) return;
    if (gameState.activeModal === 'dialogue' || gameState.activeModal === 'fishing') return;
    if (gameState.activeModal === modalName) {
      this._closeAllModals();
      return;
    }
    this._openModal(modalName);
  }

  _openModal(modalName) {
    this._closeAllModals();
    if (modalName === 'character') this.characterMenuUI.open();
    else if (modalName === 'inventory') this.inventoryUI.open();
    else if (modalName === 'craft') this.craftForgeUI.open();
    else if (modalName === 'worldMap') this.worldMapUI.open();
    else if (modalName === 'journal') this.journalUI.open();
    else if (modalName === 'settings') this.settingsUI.open();
  }

  _closeAllModals() {
    if (this.settingsUI?.isOpen) this.settingsUI.close();
    if (this.characterMenuUI?.isOpen) this.characterMenuUI.close();
    if (this.inventoryUI?.isOpen) this.inventoryUI.close();
    if (this.craftForgeUI?.isOpen) this.craftForgeUI.close();
    if (this.worldMapUI?.isOpen) this.worldMapUI.close();
    if (this.journalUI?.isOpen) this.journalUI.close();
    if (this.dialogueUI?.isOpen) this.dialogueUI.close();
    if (this.homeActivityUI?.isOpen) this.homeActivityUI.close();
    if (this.shopUI?.isOpen) this.shopUI.close();
    if (this.fishingUI?.isOpen) this.fishingUI.close();
    gameState.setActiveModal(null);
  }

  _createToastBanner() {
    this.toastContainer = this.add
      .container(VIEWPORT.WIDTH / 2, 34)
      .setDepth(300)
      .setVisible(false);

    this.toastBg = this.add.graphics();
    this.toastText = this.add
      .text(0, 0, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f3ead3',
      })
      .setOrigin(0.5);

    this.toastContainer.add([this.toastBg, this.toastText]);
  }

  _showToast({ message = '', tone = 'default', duration = 3000 } = {}) {
    if (!message || !this.toastContainer || !this.toastContainer.scene) return;

    this.toastText.setText(message);
    const padX = 18;
    const w = Math.max(220, Math.ceil(this.toastText.width) + padX * 2);
    const h = 32;
    const borderColor = tone === 'danger' ? PALETTE.DANGER_RED : PALETTE.DAYA_CYAN;

    this.toastBg.clear();
    this.toastBg.fillStyle(PALETTE.WOOD_DARK, 0.96);
    this.toastBg.fillRect(-w / 2, -h / 2, w, h);
    this.toastBg.lineStyle(2, borderColor, 1);
    this.toastBg.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);

    this.toastContainer.setVisible(true).setAlpha(1);

    if (this._toastTimer) {
      this._toastTimer.remove(false);
    }
    this._toastTimer = this.time.delayedCall(duration, () => {
      if (this.toastContainer && this.toastContainer.scene) {
        this.toastContainer.setVisible(false);
      }
    });
  }

  _cleanup() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this._toastTimer) {
      this._toastTimer.remove(false);
      this._toastTimer = null;
    }
    for (const key of Object.values(this._keys)) {
      if (key) key.removeAllListeners();
    }
    this._keys = {};

    this.bossBarUI?.destroy();
    this.combatHUD?.destroy();
    this.worldInfoHUD?.destroy();
    this.touchControlsHUD?.destroy();
    this.settingsUI?.destroy();
    this.characterMenuUI?.destroy();
    this.inventoryUI?.destroy();
    this.craftForgeUI?.destroy();
    this.worldMapUI?.destroy();
    this.journalUI?.destroy();
    this.dialogueUI?.destroy();
    this.homeActivityUI?.destroy();
    this.shopUI?.destroy();
    this.fishingUI?.destroy();
    this.bossBarUI = null;
    this.combatHUD = null;
    this.worldInfoHUD = null;
    this.touchControlsHUD = null;
    this.settingsUI = null;
    this.characterMenuUI = null;
    this.inventoryUI = null;
    this.craftForgeUI = null;
    this.worldMapUI = null;
    this.journalUI = null;
    this.dialogueUI = null;
    this.homeActivityUI = null;
    this.shopUI = null;
    this.fishingUI = null;
  }
}
