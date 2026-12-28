import { EVENTS, PALETTE, RARITY_COLORS, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { DISCOVERY_CATEGORIES } from '../../data/discoveries.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';
import { getNpcDef } from '../../data/npcs.js';
import { getQuestDef } from '../../data/quests.js';
import { PixelButton } from '../components/PixelButton.js';

const ROWS_PER_PAGE = 7;

/**
 * JournalUI [L]:
 * - Tab 1: Daftar Misi (Main Quest & Side Quest aktif + selesai)
 * - Tab 2: Jurnal Penemuan (Discovery Journal lintas 5 kategori dengan siluet ??? & petunjuk naratif)
 */
export class JournalUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.activeTab = 'quests'; // 'quests' | 'discovery'
    this.discoveryCategory = 'all';
    this.page = 0;
    this.selectedIdx = 0;
    this._currentList = [];

    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const w = 730;
    const h = 450;
    const left = cx - w / 2;
    const top = cy - h / 2;

    this.root = scene.add.container(0, 0).setDepth(222).setVisible(false);

    this.backdrop = scene.add
      .rectangle(cx, cy, VIEWPORT.WIDTH, VIEWPORT.HEIGHT, 0x060c0b, 0.74)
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
    this.panelBg.lineBetween(left + 352, top + 124, left + 352, top + h - 52);

    this.titleText = scene.add.text(left + 22, top + 14, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.progressHeader = scene.add
      .text(left + w - 22, top + 16, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#4de1c1',
      })
      .setOrigin(1, 0);

    // 3 Tab Utama: Misi | Penemuan | Pencapaian & Gelar
    this.btnTabQuests = new PixelButton(scene, {
      x: left + 132,
      y: top + 66,
      width: 222,
      height: 28,
      label: '',
      fontSize: '11px',
      onClick: () => {
        this.activeTab = 'quests';
        this.page = 0;
        this.selectedIdx = 0;
        this.refresh();
      },
    });

    this.btnTabDiscovery = new PixelButton(scene, {
      x: left + 365,
      y: top + 66,
      width: 222,
      height: 28,
      label: '',
      fontSize: '11px',
      onClick: () => {
        this.activeTab = 'discovery';
        this.page = 0;
        this.selectedIdx = 0;
        this.refresh();
      },
    });

    this.btnTabAchievements = new PixelButton(scene, {
      x: left + 598,
      y: top + 66,
      width: 222,
      height: 28,
      label: '',
      fontSize: '11px',
      onClick: () => {
        this.activeTab = 'achievements';
        this.page = 0;
        this.selectedIdx = 0;
        this.refresh();
      },
    });

    // Tombol filter kategori Discovery (6 pill)
    this.categoryBtns = DISCOVERY_CATEGORIES.map((cat, idx) => {
      const btn = new PixelButton(scene, {
        x: left + 74 + idx * 116,
        y: top + 102,
        width: 108,
        height: 24,
        label: '',
        fontSize: '10px',
        onClick: () => {
          this.discoveryCategory = cat;
          this.page = 0;
          this.selectedIdx = 0;
          this.refresh();
        },
      });
      return { cat, btn };
    });

    // Baris daftar kiri (7 baris)
    this.rowViews = [];
    for (let i = 0; i < ROWS_PER_PAGE; i += 1) {
      const ry = top + 132 + i * 32;
      const bg = scene.add.graphics();
      const label = scene.add.text(left + 30, ry + 7, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f3ead3',
      });
      const tag = scene.add
        .text(left + 336, ry + 7, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '10px',
          color: '#9db3ae',
        })
        .setOrigin(1, 0);
      const hit = scene.add
        .rectangle(left + 180, ry + 13, 322, 28, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        const globalIdx = this.page * ROWS_PER_PAGE + i;
        if (globalIdx < this._currentList.length) {
          this.selectedIdx = globalIdx;
          this.refresh();
        }
      });

      this.rowViews.push({ ry, left, bg, label, tag, hit });
    }

    this.btnPrev = new PixelButton(scene, {
      x: left + 134,
      y: top + 372,
      width: 78,
      height: 26,
      label: '◀',
      fontSize: '11px',
      onClick: () => {
        if (this.page > 0) {
          this.page -= 1;
          this.refresh();
        }
      },
    });
    this.btnNext = new PixelButton(scene, {
      x: left + 226,
      y: top + 372,
      width: 78,
      height: 26,
      label: '▶',
      fontSize: '11px',
      onClick: () => {
        this.page += 1;
        this.refresh();
      },
    });

    // Panel detail kanan
    const dx = left + 370;
    const dw = w - 392;
    this.detailTitle = scene.add.text(dx, top + 132, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f4c96b',
      wordWrap: { width: dw },
    });
    this.detailMeta = scene.add.text(dx, top + 158, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#4de1c1',
      wordWrap: { width: dw },
    });
    this.detailBody = scene.add.text(dx, top + 184, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#f3ead3',
      wordWrap: { width: dw },
      lineSpacing: 5,
    });
    this.detailExtra = scene.add.text(dx, top + 266, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#c9be9f',
      wordWrap: { width: dw },
      lineSpacing: 5,
    });

    // Tombol Aksi Tab Pencapaian (Klaim Hadiah & Pasang/Lepas Gelar)
    this.btnClaimAch = new PixelButton(scene, {
      x: dx + 82,
      y: top + 368,
      width: 156,
      height: 28,
      label: '',
      fontSize: '10px',
      variant: 'primary',
      onClick: () => this._handleClaimAchievement(),
    });
    this.btnClaimAch.setVisible(false);

    this.btnEquipTitle = new PixelButton(scene, {
      x: dx + 250,
      y: top + 368,
      width: 156,
      height: 28,
      label: '',
      fontSize: '10px',
      variant: 'secondary',
      onClick: () => this._handleEquipTitle(),
    });
    this.btnEquipTitle.setVisible(false);

    this.btnClose = new PixelButton(scene, {
      x: cx,
      y: top + h - 26,
      width: 220,
      height: 32,
      label: '',
      fontSize: '12px',
      variant: 'primary',
      onClick: () => this.close(),
    });

    this.root.add([
      this.backdrop,
      this.panelBg,
      this.titleText,
      this.progressHeader,
      this.btnTabQuests.container,
      this.btnTabDiscovery.container,
      this.btnTabAchievements.container,
      ...this.categoryBtns.map((c) => c.btn.container),
      ...this.rowViews.flatMap((r) => [r.bg, r.label, r.tag, r.hit]),
      this.btnPrev.container,
      this.btnNext.container,
      this.detailTitle,
      this.detailMeta,
      this.detailBody,
      this.detailExtra,
      this.btnClaimAch.container,
      this.btnEquipTitle.container,
      this.btnClose.container,
    ]);

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.QUEST_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.DISCOVERY_UNLOCKED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.ACHIEVEMENT_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
    ];
  }

  open() {
    this.isOpen = true;
    gameState.setActiveModal('journal');
    this.refresh();
    this.root.setVisible(true);
  }

  close() {
    this.isOpen = false;
    if (gameState.activeModal === 'journal') {
      gameState.setActiveModal(null);
    }
    this.root.setVisible(false);
  }

  refresh() {
    const { questSystem, discoverySystem, achievementSystem } = gameState.runtime;
    if (!questSystem || !discoverySystem) return;

    this.titleText.setText(i18n.t('journal.title'));
    this.btnTabQuests
      .setLabel(i18n.t('journal.tabQuests'))
      .setVariant(this.activeTab === 'quests' ? 'primary' : 'secondary');
    this.btnTabDiscovery
      .setLabel(i18n.t('journal.tabDiscovery'))
      .setVariant(this.activeTab === 'discovery' ? 'primary' : 'secondary');
    this.btnTabAchievements
      .setLabel(i18n.t('journal.tabAchievements'))
      .setVariant(this.activeTab === 'achievements' ? 'primary' : 'secondary');
    this.btnClose.setLabel(i18n.t('common.close'));

    const isDisc = this.activeTab === 'discovery';
    const isAch = this.activeTab === 'achievements';

    if (isAch && achievementSystem) {
      const s = achievementSystem.getSummary();
      this.progressHeader.setText(
        i18n.t('achievements.progressHeader', { unlocked: s.unlocked, total: s.total }),
      );
    } else {
      const discProg = discoverySystem.getProgress('all');
      this.progressHeader.setText(
        i18n.t('journal.progressLabel', { found: discProg.found, total: discProg.total }),
      );
    }

    for (const c of this.categoryBtns) {
      c.btn.setVisible(isDisc);
      if (isDisc) {
        const p = discoverySystem.getProgress(c.cat);
        c.btn
          .setLabel(`${i18n.t(`journal.categories.${c.cat}`)} ${p.found}/${p.total}`)
          .setVariant(this.discoveryCategory === c.cat ? 'primary' : 'secondary');
      }
    }

    if (isDisc) {
      this._currentList = discoverySystem.getEntries(this.discoveryCategory);
    } else if (isAch && achievementSystem) {
      this._currentList = achievementSystem.getEntries();
    } else {
      this._currentList = [
        ...questSystem.active.map((q) => ({ kind: 'active', questId: q.questId, def: getQuestDef(q.questId) })),
        ...questSystem.completed.map((id) => ({ kind: 'completed', questId: id, def: getQuestDef(id) })),
      ].filter((q) => q.def);
    }

    const maxPage = Math.max(0, Math.ceil(this._currentList.length / ROWS_PER_PAGE) - 1);
    if (this.page > maxPage) this.page = maxPage;
    if (this.selectedIdx >= this._currentList.length) {
      this.selectedIdx = Math.max(0, this._currentList.length - 1);
    }

    const slice = this._currentList.slice(
      this.page * ROWS_PER_PAGE,
      (this.page + 1) * ROWS_PER_PAGE,
    );

    this.rowViews.forEach((row, i) => {
      const item = slice[i];
      const globalIdx = this.page * ROWS_PER_PAGE + i;
      row.bg.clear();

      if (!item) {
        row.label.setVisible(false);
        row.tag.setVisible(false);
        return;
      }

      const selected = globalIdx === this.selectedIdx;
      row.bg.fillStyle(selected ? 0x224a40 : 0x162220, 1);
      row.bg.fillRect(row.left + 20, row.ry, 322, 28);
      row.bg.lineStyle(1, selected ? PALETTE.DAYA_CYAN : PALETTE.WOOD_BORDER, selected ? 1 : 0.45);
      row.bg.strokeRect(row.left + 20, row.ry, 322, 28);

      if (isDisc) {
        if (item.unlocked) {
          row.label
            .setText(i18n.t(item.nameKey))
            .setColor(RARITY_COLORS[item.rarity] || '#f3ead3')
            .setVisible(true);
          row.tag
            .setText(i18n.t(`rarities.${item.rarity}`))
            .setColor('#4de1c1')
            .setVisible(true);
        } else {
          row.label
            .setText(i18n.t('journal.undiscoveredName'))
            .setColor('#7a8784')
            .setVisible(true);
          row.tag.setText('???').setColor('#64706e').setVisible(true);
        }
      } else if (isAch) {
        row.label
          .setText(i18n.t(item.nameKey))
          .setColor(item.unlocked ? RARITY_COLORS[item.rarity] || '#f4c96b' : '#8c9996')
          .setVisible(true);
        const tagStr = item.unlocked
          ? item.claimed
            ? item.equippedTitle
              ? '★'
              : '✓'
            : '[!]'
          : `${item.current}/${item.target}`;
        row.tag
          .setText(tagStr)
          .setColor(item.unlocked && !item.claimed ? '#f4c96b' : item.unlocked ? '#8fd14f' : '#9db3ae')
          .setVisible(true);
      } else {
        const isMain = item.def.kind === 'main';
        row.label
          .setText(i18n.t(item.def.titleKey))
          .setColor(item.kind === 'completed' ? '#8fd14f' : isMain ? '#f4c96b' : '#f3ead3')
          .setVisible(true);
        const tagText =
          item.kind === 'completed'
            ? '✓'
            : questSystem.isReadyToTurnIn(item.questId)
              ? '[?]'
              : isMain
                ? '[!]'
                : '•';
        row.tag
          .setText(tagText)
          .setColor(item.kind === 'completed' ? '#8fd14f' : '#4de1c1')
          .setVisible(true);
      }
    });

    this.btnPrev.setDisabled(this.page <= 0);
    this.btnNext.setDisabled(this.page >= maxPage);

    this._refreshDetail(questSystem);
  }

  _refreshDetail(questSystem) {
    this.btnClaimAch.setVisible(false);
    this.btnEquipTitle.setVisible(false);

    const selected = this._currentList[this.selectedIdx];
    if (!selected) {
      this.detailTitle.setText('');
      this.detailMeta.setText('');
      this.detailBody.setText(i18n.t('journal.noQuests'));
      this.detailExtra.setText('');
      return;
    }

    if (this.activeTab === 'achievements') {
      this.detailTitle
        .setText(i18n.t(selected.nameKey))
        .setColor(selected.unlocked ? RARITY_COLORS[selected.rarity] || '#f4c96b' : '#9db3ae');
      this.detailMeta.setText(
        `${i18n.t(`rarities.${selected.rarity}`)}  •  ${selected.current}/${selected.target}  •  ${
          selected.unlocked ? i18n.t('achievements.statusUnlocked') : i18n.t('achievements.statusLocked')
        }`,
      );
      this.detailBody.setText(i18n.t(selected.descKey));

      const rewardParts = [];
      if (selected.reward?.keping) rewardParts.push(`${selected.reward.keping} ${i18n.t('currencies.keping')}`);
      if (selected.reward?.serpihanDaya) {
        rewardParts.push(`${selected.reward.serpihanDaya} ${i18n.t('currencies.serpihan_daya')}`);
      }
      const titleName = i18n.t(selected.titleKey);
      this.detailExtra.setText(
        [
          `${i18n.t('achievements.rewardLabel')}: ${rewardParts.join(' • ')}`,
          `${i18n.t('achievements.titleRewardLabel')}: «${titleName}»`,
        ].join('\n'),
      );

      if (selected.unlocked) {
        this.btnClaimAch
          .setLabel(
            selected.claimed ? i18n.t('achievements.claimedBtn') : i18n.t('achievements.claimBtn'),
          )
          .setDisabled(selected.claimed)
          .setVisible(true);
        this.btnEquipTitle
          .setLabel(
            selected.equippedTitle
              ? i18n.t('achievements.unequipTitleBtn')
              : i18n.t('achievements.equipTitleBtn'),
          )
          .setVariant(selected.equippedTitle ? 'primary' : 'secondary')
          .setVisible(true);
      }
      return;
    }

    if (this.activeTab === 'discovery') {
      if (selected.unlocked) {
        this.detailTitle
          .setText(i18n.t(selected.nameKey))
          .setColor(RARITY_COLORS[selected.rarity] || '#f4c96b');
        this.detailMeta.setText(
          `${i18n.t(`journal.categories.${selected.category}`)}  •  ${i18n.t(`rarities.${selected.rarity}`)}`,
        );
        this.detailBody.setText(i18n.t(selected.descKey));
        this.detailExtra.setText(`${i18n.t('journal.cluePrefix')}${i18n.t(selected.clueKey)}`);
      } else {
        this.detailTitle.setText(i18n.t('journal.undiscoveredName')).setColor('#8c9996');
        this.detailMeta.setText(i18n.t(`journal.categories.${selected.category}`));
        this.detailBody.setText(`${i18n.t('journal.cluePrefix')}${i18n.t(selected.clueKey)}`);
        this.detailExtra.setText('');
      }
      return;
    }

    // Detail Quest
    const def = selected.def;
    const isCompleted = selected.kind === 'completed';
    this.detailTitle
      .setText(i18n.t(def.titleKey))
      .setColor(def.kind === 'main' ? '#f4c96b' : '#4de1c1');
    this.detailMeta.setText(
      `${i18n.t(def.kind === 'main' ? 'quests.mainTag' : 'quests.sideTag')}  •  ${
        isCompleted ? i18n.t('journal.completedQuests') : i18n.t('journal.activeQuests')
      }`,
    );
    this.detailBody.setText(i18n.t(def.descKey));

    const lines = def.objectives.map((obj) => {
      const curr = isCompleted ? obj.required : questSystem.getObjectiveProgress(def.id, obj.id);
      const done = curr >= obj.required;
      return `${done ? '[✓]' : '[ ]'} ${i18n.t(obj.labelKey)} (${curr}/${obj.required})`;
    });

    if (!isCompleted && questSystem.isReadyToTurnIn(def.id)) {
      const npc = getNpcDef(def.turnInNpcId);
      lines.push(
        `→ ${i18n.t('quests.readyToTurnIn', { npc: npc ? i18n.t(npc.nameKey) : def.turnInNpcId })}`,
      );
    }

    // Ringkasan Hadiah
    const rw = def.rewards || {};
    const rewardParts = [];
    if (rw.exp) rewardParts.push(`${rw.exp} EXP`);
    if (rw.keping) rewardParts.push(`${rw.keping} ${i18n.t('currencies.keping')}`);
    if (rw.serpihanDaya) rewardParts.push(`${rw.serpihanDaya} ${i18n.t('currencies.serpihan_daya')}`);
    for (const it of rw.items || []) {
      const itDef = getAnyItemDef(it.itemId);
      rewardParts.push(`${it.qty > 1 ? `${it.qty}× ` : ''}${itDef ? i18n.t(itDef.nameKey) : it.itemId}`);
    }
    if (rewardParts.length > 0) {
      lines.push('', `★ ${rewardParts.join(' • ')}`);
    }

    this.detailExtra.setText(lines.join('\n'));
  }

  _handleClaimAchievement() {
    const selected = this._currentList[this.selectedIdx];
    const { achievementSystem, economy } = gameState.runtime;
    if (!selected || !achievementSystem || !economy) return;
    const res = achievementSystem.claimReward(selected.id, economy);
    if (res.ok) {
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('achievements.claimedToast', { name: i18n.t(selected.nameKey) }),
        duration: 2400,
      });
      this.refresh();
    }
  }

  _handleEquipTitle() {
    const selected = this._currentList[this.selectedIdx];
    const { achievementSystem } = gameState.runtime;
    if (!selected || !achievementSystem) return;
    if (achievementSystem.equipTitle(selected.id)) {
      gameState.persistRuntime();
      const label = achievementSystem.getEquippedTitleLabel();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: label
          ? i18n.t('achievements.titleEquippedToast', { title: label })
          : i18n.t('achievements.titleRemovedToast'),
        duration: 2000,
      });
      this.refresh();
    }
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
