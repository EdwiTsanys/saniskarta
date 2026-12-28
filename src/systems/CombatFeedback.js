/**
 * CombatFeedback: efek visual pertarungan ringan bergaya pixel-art
 * (angka damage melayang, efek tebasan, cincin energi, dan Perfect Dodge callout).
 */
export class CombatFeedback {
  /**
   * @param {Phaser.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
  }

  showFloatingText(x, y, text, { color = '#f3ead3', fontSize = '10px', rise = 18 } = {}) {
    if (!this.scene?.add) return;
    const label = this.scene.add
      .text(Math.round(x), Math.round(y), text, {
        fontFamily: 'Courier New, monospace',
        fontSize,
        fontStyle: 'bold',
        color,
        stroke: '#0a1211',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(960);

    this.scene.tweens.add({
      targets: label,
      y: Math.round(y - rise),
      alpha: 0,
      duration: 680,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (label && label.scene) label.destroy();
      },
    });
  }

  showSlashEffect(x, y, width, height, color = 0xf4c96b, isCharged = false) {
    if (!this.scene?.add) return;
    const rect = this.scene.add
      .ellipse(Math.round(x), Math.round(y), width, height, color, isCharged ? 0.55 : 0.38)
      .setStrokeStyle(1, 0xffffff, 0.85)
      .setDepth(920);

    this.scene.tweens.add({
      targets: rect,
      scaleX: isCharged ? 1.35 : 1.15,
      scaleY: isCharged ? 1.35 : 1.15,
      alpha: 0,
      duration: isCharged ? 190 : 130,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (rect && rect.scene) rect.destroy();
      },
    });
  }

  showRingBurst(x, y, radius, color = 0x4de1c1, duration = 280) {
    if (!this.scene?.add) return;
    const ring = this.scene.add
      .circle(Math.round(x), Math.round(y), Math.max(6, radius * 0.35), color, 0.25)
      .setStrokeStyle(2, color, 0.95)
      .setDepth(925);

    this.scene.tweens.add({
      targets: ring,
      radius,
      scale: 2.6,
      alpha: 0,
      duration,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (ring && ring.scene) ring.destroy();
      },
    });
  }
}
