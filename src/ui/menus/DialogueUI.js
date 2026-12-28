import Phaser from 'phaser';
import { EVENTS, PALETTE, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { buildDialogueForNpc } from '../../data/dialogues.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';
import { getNpcDef } from '../../data/npcs.js';
import { getQuestDef } from '../../data/quests.js';
import { ensureNpcTextures } from '../../entities/npcs/NpcSpriteGenerator.js';
import { PixelButton } from '../components/PixelButton.js';

/**
 * DialogueUI (Fase 6):
 * Panel dialog bawah bergaya pixel-art Nusantara dengan potret NPC, efek typewriter bertahap
 * (klik/Spasi/E mempercepat tanpa melewati teks secara tidak sengaja), dan pilihan respons bercabang.
 */
export class DialogueUI {
  constructor(scene) {
    this.scene = scene;
    ensureNpcTextures(scene);

    this.isOpen = false;
    this.currentNpcId = null;
    this.lines = [];
    this.lineIdx = 0;
    this.choices = [];
    this.fullLine = '';
    this.shownChars = 0;
    this._charAccumMs = 0;
    this._choiceButtons = [];

    const w = 780;
    const h = 156;
    const left = (VIEWPORT.WIDTH - w) / 2;
    const top = VIEWPORT.HEIGHT - h - 18;
    this.boxLeft = left;
    this.boxTop = top;
    this.boxW = w;
    this.boxH = h;

    this.root = scene.add.container(0, 0).setDepth(240).setVisible(false);

    // Latar transparan ringan agar pemain tetap melihat NPC & desa saat berbicara
    this.backdrop = scene.add
      .rectangle(VIEWPORT.WIDTH / 2, VIEWPORT.HEIGHT / 2, VIEWPORT.WIDTH, VIEWPORT.HEIGHT, 0x060c0b, 0.28)
      .setInteractive();
    this.backdrop.on('pointerdown', () => this._advanceOrFinishTyping());

    this.panelBg = scene.add.graphics();
    this.panelBg.fillStyle(0x091110, 0.96);
    this.panelBg.fillRect(left + 4, top + 4, w, h);
    this.panelBg.fillStyle(PALETTE.WOOD_DARK, 0.98);
    this.panelBg.fillRect(left, top, w, h);
    this.panelBg.lineStyle(3, PALETTE.WOOD_BORDER, 1);
    this.panelBg.strokeRect(left + 1, top + 1, w - 2, h - 2);

    // Bingkai potret NPC di kiri kotak dialog
    this.panelBg.fillStyle(0x162926, 1);
    this.panelBg.fillRect(left + 16, top + 20, 96, 114);
    this.panelBg.lineStyle(2, PALETTE.WOOD_BORDER, 0.85);
    this.panelBg.strokeRect(left + 16, top + 20, 96, 114);

    this.portraitSprite = scene.add.image(left + 64, top + 82, 'px_npc_wira').setScale(3.2);

    this.speakerName = scene.add.text(left + 128, top + 16, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.speakerRole = scene.add.text(left + 128, top + 36, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      color: '#4de1c1',
    });

    this.bodyText = scene.add.text(left + 128, top + 58, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '13px',
      color: '#f3ead3',
      wordWrap: { width: w - 150 },
      lineSpacing: 5,
    });

    this.continueHint = scene.add
      .text(left + w - 18, top + h - 14, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#c9be9f',
      })
      .setOrigin(1, 1);

    this.choicesContainer = scene.add.container(0, 0);

    this.root.add([
      this.backdrop,
      this.panelBg,
      this.portraitSprite,
      this.speakerName,
      this.speakerRole,
      this.bodyText,
      this.continueHint,
      this.choicesContainer,
    ]);

    this._spaceKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this._eKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this._spaceKey.on('down', () => {
      if (this.isOpen) this._advanceOrFinishTyping();
    });
    this._eKey.on('down', () => {
      if (this.isOpen) this._advanceOrFinishTyping();
    });
  }

  openForNpc(npcId) {
    const npcDef = getNpcDef(npcId);
    const { questSystem } = gameState.runtime;
    if (!npcDef || !questSystem) return;

    this.currentNpcId = npcId;
    this.isOpen = true;
    gameState.setActiveModal('dialogue');

    this.portraitSprite.setTexture(npcDef.textureKey);
    this.speakerName.setText(i18n.t(npcDef.nameKey)).setColor(npcDef.accentColor || '#f4c96b');
    this.speakerRole.setText(i18n.t(npcDef.roleKey));

    const tree = buildDialogueForNpc(npcId, { questSystem });
    this._startSpeech(tree.lines, tree.choices);
    this.root.setVisible(true);
  }

  _startSpeech(lineKeys, choices) {
    const playerName = gameState.saveData?.player?.name || 'Raka';
    this.lines = (lineKeys || []).map((key) => i18n.t(key, { name: playerName }));
    this.lineIdx = 0;
    this.choices = choices || [];
    this._clearChoiceButtons();
    this._beginCurrentLine();
  }

  _beginCurrentLine() {
    this.fullLine = this.lines[this.lineIdx] || '';
    this.shownChars = 0;
    this._charAccumMs = 0;
    this.bodyText.setText('');
    this.continueHint.setText(i18n.t('dialogue.continueHint')).setVisible(true);
  }

  update(deltaMs) {
    if (!this.isOpen) return;
    if (this.shownChars < this.fullLine.length) {
      this._charAccumMs += deltaMs;
      const step = Math.floor(this._charAccumMs / 16);
      if (step > 0) {
        this._charAccumMs -= step * 16;
        this.shownChars = Math.min(this.fullLine.length, this.shownChars + step);
        this.bodyText.setText(this.fullLine.slice(0, this.shownChars));
        if (this.shownChars >= this.fullLine.length && this.lineIdx === this.lines.length - 1) {
          this._renderChoices();
        }
      }
    }
  }

  _advanceOrFinishTyping() {
    if (!this.isOpen) return;

    // Jika efek ketik belum selesai, tampilkan kalimat penuh tanpa melompat ke baris berikut
    if (this.shownChars < this.fullLine.length) {
      this.shownChars = this.fullLine.length;
      this.bodyText.setText(this.fullLine);
      if (this.lineIdx === this.lines.length - 1) {
        this._renderChoices();
      }
      return;
    }

    // Jika masih ada baris berikutnya, lanjutkan
    if (this.lineIdx < this.lines.length - 1) {
      this.lineIdx += 1;
      this._beginCurrentLine();
      return;
    }

    // Jika tidak ada pilihan tersisa (misal setelah balasan akhir), tutup dialog
    if (this.choices.length === 0) {
      this.close();
    }
  }

  _renderChoices() {
    this._clearChoiceButtons();
    if (!this.choices || this.choices.length === 0) return;

    this.continueHint.setVisible(false);
    const startY = this.boxTop - 22 - (this.choices.length - 1) * 34;

    this.choices.forEach((choice, idx) => {
      const isClose = choice.action?.type === 'close';
      const btn = new PixelButton(this.scene, {
        x: this.boxLeft + this.boxW - 220,
        y: startY + idx * 34,
        width: 430,
        height: 30,
        label: i18n.t(choice.labelKey),
        fontSize: '11px',
        variant: isClose ? 'secondary' : 'primary',
        onClick: () => this._handleChoice(choice),
      });
      this._choiceButtons.push(btn);
      this.choicesContainer.add(btn.container);
    });
  }

  _clearChoiceButtons() {
    for (const btn of this._choiceButtons) {
      btn.destroy();
    }
    this._choiceButtons = [];
    this.choicesContainer.removeAll(false);
  }

  _handleChoice(choice) {
    const action = choice.action || {};
    const { player, inventory, economy, questSystem, discoverySystem } = gameState.runtime;

    if (action.type === 'close') {
      this.close();
      return;
    }

    if (action.type === 'open_modal' && action.modal) {
      this.close();
      eventBus.emit(EVENTS.UI_OPEN_MODAL, { modal: action.modal });
      return;
    }

    if (action.type === 'accept_quest' && questSystem) {
      if (questSystem.acceptQuest(action.questId, gameState.saveData)) {
        const qDef = getQuestDef(action.questId);
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('quests.acceptedToast', { title: i18n.t(qDef.titleKey) }),
          duration: 2800,
        });
      }
      if (action.unlockDiscovery && discoverySystem) {
        discoverySystem.unlock(action.unlockDiscovery);
      }
      gameState.persistRuntime();
    } else if (action.type === 'complete_quest' && questSystem) {
      const res = questSystem.completeQuest(
        action.questId,
        {
          playerStats: player?.stats,
          inventory,
          economy,
          saveData: gameState.saveData,
        },
        Boolean(action.autoAcceptNext),
      );
      if (res.ok) {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('quests.completedToast', { title: i18n.t(res.def.titleKey) }),
          duration: 3200,
        });
      }
      gameState.persistRuntime();
    } else if (action.type === 'unlock_discoveries' && discoverySystem) {
      for (const id of action.ids || []) {
        discoverySystem.unlock(id);
      }
      gameState.persistRuntime();
    } else if (action.type === 'trade_serpihan' && economy && inventory) {
      if (!economy.hasSerpihanDaya(action.cost)) {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('dialogue.notEnoughSerpihan', { need: action.cost }),
          tone: 'danger',
        });
        return;
      }
      economy.spendSerpihanDaya(action.cost);
      inventory.addItem(action.itemId, action.qty, { allowPending: true });
      const def = getAnyItemDef(action.itemId);
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('dialogue.tradeSuccess', {
          item: `${action.qty > 1 ? `${action.qty}× ` : ''}${def ? i18n.t(def.nameKey) : action.itemId}`,
        }),
        duration: 2400,
      });
      gameState.persistRuntime();
      return;
    } else if (action.type === 'reset_stats' && economy && player) {
      if (!economy.hasSerpihanDaya(action.cost)) {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('dialogue.notEnoughSerpihan', { need: action.cost }),
          tone: 'danger',
        });
        return;
      }
      const refunded = player.stats.resetAllocatedStats();
      if (refunded <= 0) {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('dialogue.statResetNone'),
          tone: 'danger',
        });
        return;
      }
      economy.spendSerpihanDaya(action.cost);
      player.syncEquipmentVisuals();
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('dialogue.statResetDone', { points: refunded }),
        duration: 2800,
      });
      return;
    }

    // Jika pilihan memiliki kalimat balasan, tampilkan balasan lalu tutup setelah dibaca
    if (choice.replyLines && choice.replyLines.length > 0) {
      this._startSpeech(choice.replyLines, []);
    } else {
      this.close();
    }
  }

  close() {
    this.isOpen = false;
    this._clearChoiceButtons();
    if (gameState.activeModal === 'dialogue') {
      gameState.setActiveModal(null);
    }
    this.root.setVisible(false);
    eventBus.emit(EVENTS.DIALOGUE_CLOSED, { npcId: this.currentNpcId });
  }

  destroy() {
    this._clearChoiceButtons();
    if (this._spaceKey) this._spaceKey.removeAllListeners();
    if (this._eKey) this._eKey.removeAllListeners();
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
