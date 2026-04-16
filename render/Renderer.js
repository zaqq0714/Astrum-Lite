import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { EffectManager } from './EffectManager.js';

export class Renderer {
  constructor(state, bus) {
    this.state = state;
    this.bus = bus;
    this.container = document.getElementById('canvas-container');

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x02050a, 0.04);
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 0, 14);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x02050a, 1);
    this.container.appendChild(this.renderer.domElement);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.4, 0.5, 0.85));
    this.composer.addPass(new OutputPass());

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minPolarAngle = 0.3;
    this.controls.maxPolarAngle = Math.PI - 0.3;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.4;

    this.effectManager = new EffectManager(this.scene);
    this.previewLine = null;

    this._setupDrawing(); // 🔑 Ключевое исправление

    window.addEventListener('resize', () => this._onResize());
  }

  _setupDrawing() {
    this.bus.on('input:drawingStart', (pos) => {
      this.state.isDrawing = true;
      this.state.currentLinePoints = [pos];
      this.controls.autoRotate = false;
    });

    this.bus.on('input:drawingMove', (pos) => {
      if (this.state.isDrawing) {
        this.state.currentLinePoints.push(pos);
        this._updatePreview();
        this.controls.target.lerp(pos, 0.15);
      }
    });

    this.bus.on('input:drawingEnd', () => {
      this.state.isDrawing = false;
      if (this.state.currentLinePoints.length > 1) {
        this.effectManager.addLine(this.state.currentLinePoints);
        this.state.addLine(this.state.currentLinePoints);
      }
      this.state.currentLinePoints = [];
      this._clearPreview();
      this.controls.autoRotate = true;
    });
  }

  _updatePreview() {
    this._clearPreview();
    if (this.state.currentLinePoints.length > 1) {
      const points = this.state.currentLinePoints.map(p => new THREE.Vector3(p.x, p.y, p.z));
      this.previewLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending })
      );
      this.scene.add(this.previewLine);
    }
  }

  _clearPreview() {
    if (this.previewLine) {
      this.scene.remove(this.previewLine);
      this.previewLine.geometry.dispose();
      this.previewLine = null;
    }
  }

  update(time) {
    this.controls.update();
    this.state.updateDepth();
    this.effectManager.update(time);
    this.composer.render();
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
  }
}