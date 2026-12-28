import { EVENTS } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getNpcsForRegion } from '../../data/npcs.js';
import { ensureNpcTextures } from './NpcSpriteGenerator.js';

/**
 * NpcManager (Fase 6):
 * Merender NPC di wilayah aktif sesuai jadwal 4 periode hari (Pagi/Siang/Sore/Malam),
 * menampilkan badge Quest ([!] / [?]) di atas kepala NPC, dan mendaftarkan NPC
 * ke WorldInteractableManager agar memakai sistem interaksi E yang seragam.
 */
export class NpcManager {
  constructor(scene, collisionManager, depthSortManager, questSystem) {
    this.scene = scene;
    this.collisionManager = collisionManager;
    this.depthSortManager = depthSortManager;
    this.questSystem = questSystem;
    this.entities = [];
    this._lastPeriod = null;

    ensureNpcTextures(scene);

    this._unsubs = [
      eventBus.on(EVENTS.QUEST_UPDATED, () => this.refreshBadges()),
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this.refreshLabels()),
    ];
  }

  populateRegion(regionId, currentPeriod = 'morning') {
    this._lastPeriod = currentPeriod;
    const defs = getNpcsForRegion(regionId);

    for (const def of defs) {
      const pos = def.schedule[currentPeriod] || def.schedule.morning;
      const container = this.scene.add.container(pos.x, pos.y);
      const sprite = this.scene.add.image(0, 0, def.textureKey).setOrigin(0.5, 0.96);

      const nameTag = this.scene.add
        .text(0, -26, i18n.t(def.nameKey), {
          fontFamily: 'Courier New, monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: def.accentColor || '#f3ead3',
          backgroundColor: 'rgba(16, 29, 28, 0.78)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5, 1);

      const badgeText = this.scene.add
        .text(0, -37, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#f4c96b',
          stroke: '#0a1211',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 1)
        .setVisible(false);

      container.add([sprite, nameTag, badgeText]);

      const collider = this.collisionManager.addStaticBox(pos.x, pos.y - 4, 12, 8);

      const entity = {
        def,
        x: pos.x,
        y: pos.y,
        container,
        sprite,
        nameTag,
        badgeText,
        collider,
        bobPhase: Math.random() * Math.PI * 2,
      };

      this.depthSortManager.register({
        getFootY: () => entity.y,
        setDepth: (d) => {
          if (entity.container && entity.container.scene) entity.container.setDepth(d);
        },
      });

      this.entities.push(entity);
    }

    this.refreshBadges();
    return this.entities;
  }

  update(deltaMs, currentPeriod) {
    const dt = deltaMs / 1000;

    // Jadwal sederhana berpindah ke titik aman saat periode hari berubah
    if (currentPeriod && currentPeriod !== this._lastPeriod) {
      this._lastPeriod = currentPeriod;
      for (const ent of this.entities) {
        const nextPos = ent.def.schedule[currentPeriod] || ent.def.schedule.morning;
        ent.x = nextPos.x;
        ent.y = nextPos.y;
        ent.container.setPosition(ent.x, ent.y);
        if (ent.collider && ent.collider.body) {
          ent.collider.setPosition(ent.x, ent.y - 4);
          ent.collider.body.updateFromGameObject();
        }
      }
    }

    // Animasi idle lembut (napas halus) & ayunan badge quest
    for (const ent of this.entities) {
      ent.bobPhase += dt * 3;
      ent.sprite.y = Math.sin(ent.bobPhase) > 0.65 ? -1 : 0;
      if (ent.badgeText.visible) {
        ent.badgeText.y = -37 + Math.sin(ent.bobPhase * 1.4) * 2;
      }
    }
  }

  facePlayer(npcId, playerX) {
    const ent = this.entities.find((e) => e.def.id === npcId);
    if (!ent) return;
    ent.sprite.setFlipX(playerX < ent.x);
  }

  refreshBadges() {
    if (!this.questSystem) return;
    for (const ent of this.entities) {
      const status = this.questSystem.getNpcBadgeStatus(ent.def.id);
      if (status === 'turn_in') {
        ent.badgeText.setText('[?]').setColor('#4de1c1').setVisible(true);
      } else if (status === 'available') {
        ent.badgeText.setText('[!]').setColor('#f4c96b').setVisible(true);
      } else {
        ent.badgeText.setVisible(false);
      }
    }
  }

  refreshLabels() {
    for (const ent of this.entities) {
      if (ent.nameTag && ent.nameTag.scene) {
        ent.nameTag.setText(i18n.t(ent.def.nameKey));
      }
    }
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    for (const ent of this.entities) {
      if (ent.container && ent.container.scene) ent.container.destroy(true);
    }
    this.entities = [];
  }
}
