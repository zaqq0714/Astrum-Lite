import * as THREE from 'three';
import { Schema } from './Schema.js';

export class Loader {
  constructor(state, bus, camera, controls) {
    this.state = state;
    this.bus = bus;
    this.camera = camera;
    this.controls = controls;
  }

  async loadFile(file) {
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      
      const error = Schema.validate(json);
      if (error) { 
        alert(error); 
        return; 
      }

      this.processData(json);
    } catch (e) {
      alert("Invalid JSON file: " + e.message);
    }
  }

  processData(data) {
    this.state.clear();
    
    // Загружаем геометрию
    if (data.geometry) {
      data.geometry.forEach(line => {
        this.state.addLine(line.points);
        // Передаем линии в EffectManager через событие
        this.bus.emit('loader:lineLoaded', line.points);
      });
    }

    // Применяем настройки камеры из файла
    if (data.viewport && data.viewport.camera) {
      this.camera.position.set(
        data.viewport.camera.x,
        data.viewport.camera.y,
        data.viewport.camera.z
      );
      
      if (data.viewport.target) {
        this.controls.target.set(
          data.viewport.target.x,
          data.viewport.target.y,
          data.viewport.target.z
        );
      }
    } else {
      this.fitCameraToContent();
    }

    this.bus.emit('state:updated', this.state);
    console.log('✅ File loaded:', data.metadata?.name || 'unnamed');
  }

  fitCameraToContent() {
    if (this.state.lines.length === 0) return;
    
    const box = new THREE.Box3();
    this.state.lines.forEach(line => {
      line.points.forEach(p => box.expandByPoint(new THREE.Vector3(p.x, p.y, p.z)));
    });

    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();

    this.controls.target.copy(center);
    this.camera.position.set(
      center.x, 
      center.y, 
      center.z + size * 1.5
    );
  }
}