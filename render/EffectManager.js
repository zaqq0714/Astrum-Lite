import * as THREE from 'three';
import { FluxEffect } from './effects/FluxEffect.js';
import { SparkEffect } from './effects/SparkEffect.js';
import { FireEffect } from './effects/FireEffect.js';
import { IceEffect } from './effects/IceEffect.js';
import { LightningEffect } from './effects/LightningEffect.js';

export class EffectManager {
  constructor(scene) {
    this.scene = scene;
    this.lines = [];
    this.activeType = 'flux';
    this.registry = {
      'flux': FluxEffect,
      'spark': SparkEffect,
      'fire': FireEffect,
      'ice': IceEffect,
      'lightning': LightningEffect
    };
  }

  setType(type) {
    if (this.registry[type]) {
      this.activeType = type;
      console.log(`✨ Effect switched to: ${type}`);
    }
  }

  addLine(points) {
    if (points.length < 2) return null;
    const EffectClass = this.registry[this.activeType];
    if (!EffectClass) return null;
    
    const effect = new EffectClass(this.scene, points);
    this.scene.add(effect.mesh);
    this.lines.push(effect);
    return effect;
  }

  update(time) {
    for (let i = this.lines.length - 1; i >= 0; i--) {
      this.lines[i].update(time);
      if (this.lines[i].isDead) {
        this.scene.remove(this.lines[i].mesh);
        this.lines[i].dispose();
        this.lines.splice(i, 1);
      }
    }
  }

  clear() {
    this.lines.forEach(l => {
      this.scene.remove(l.mesh);
      l.dispose();
    });
    this.lines = [];
  }

  getCount() {
    return this.lines.length;
  }
}