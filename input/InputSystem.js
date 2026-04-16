import * as THREE from 'three';

export class InputSystem {
  constructor(state, bus, camera, controls, domElement) {
    this.state = state;
    this.bus = bus;
    this.camera = camera;
    this.controls = controls;
    this.domElement = domElement;
    
    // Настройки мишени
    this.targetRadius = 60; // радиус в пикселях (половина от 120px)
    this.currentMode = null; // 'draw' | 'orbit' | 'pan'
    
    this.isDrawing = false;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.intersection = new THREE.Vector3();
    
    this.depthSensitivity = 0.5;
    this.baseDrawDistance = 15;
    
    // Для панорамирования
    this.panStart = { x: 0, y: 0 };
    this.panTarget = new THREE.Vector3();

    this._bindEvents();
  }

  _bindEvents() {
    this.domElement.addEventListener('contextmenu', e => e.preventDefault());
    this.domElement.addEventListener('pointerdown', e => this._onDown(e));
    this.domElement.addEventListener('pointermove', e => this._onMove(e));
    this.domElement.addEventListener('pointerup', e => this._onUp(e));
    this.domElement.addEventListener('wheel', e => this._onWheel(e), { passive: false });
  }

  _getDistanceFromCenter(clientX, clientY) {
    const rect = this.domElement.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = clientX - centerX;
    const dy = clientY - centerY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  _getWorldPos(clientX, clientY) {
    const rect = this.domElement.getBoundingClientRect();
    this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const dist = this.baseDrawDistance + this.state.currentDepth;
    const pos = new THREE.Vector3().copy(this.camera.position).add(dir.multiplyScalar(dist));
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(dir.clone().normalize(), pos);
    
    this.raycaster.ray.intersectPlane(plane, this.intersection);
    return this.intersection.clone();
  }

  _onDown(e) {
    const dist = this._getDistanceFromCenter(e.clientX, e.clientY);
    
    if (e.button === 0) { // ЛКМ
      if (dist < this.targetRadius) {
        // 🎯 В центре мишени = Вращение камеры
        this.currentMode = 'orbit';
        this.controls.enabled = true;
        this.state.isIdle = false;
      } else {
        // ✏️ Снаружи мишени = Рисование
        this.currentMode = 'draw';
        this.isDrawing = true;
        this.controls.enabled = false;
        this.state.isIdle = false;
        const pos = this._getWorldPos(e.clientX, e.clientY);
        this.bus.emit('input:drawingStart', pos);
      }
    } 
    else if (e.button === 2) { // ПКМ = Панорамирование
      this.currentMode = 'pan';
      this.panStart = { x: e.clientX, y: e.clientY };
      this.controls.enabled = false;
    }
  }

  _onMove(e) {
    if (this.currentMode === 'draw' && this.isDrawing) {
      const pos = this._getWorldPos(e.clientX, e.clientY);
      this.bus.emit('input:drawingMove', pos);
    }
    else if (this.currentMode === 'pan') {
      // Ручное панорамирование (сдвиг сцены)
      const dx = e.clientX - this.panStart.x;
      const dy = e.clientY - this.panStart.y;
      
      const moveSpeed = 0.01;
      const right = new THREE.Vector3();
      const up = new THREE.Vector3();
      this.camera.matrixWorld.extractBasis(right, up, new THREE.Vector3());
      
      const offset = right.multiplyScalar(-dx * moveSpeed).add(up.multiplyScalar(dy * moveSpeed));
      this.camera.position.add(offset);
      this.controls.target.add(offset);
      
      this.panStart = { x: e.clientX, y: e.clientY };
    }
  }

  _onUp(e) {
    if (this.currentMode === 'draw') {
      this.isDrawing = false;
      this.state.isIdle = true;
      this.bus.emit('input:drawingEnd');
    }
    
    this.currentMode = null;
    this.controls.enabled = true;
  }

  _onWheel(e) {
    if (!this.isDrawing) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -1 : 1;
    this.state.targetDepth += delta * this.depthSensitivity;
    this.state.targetDepth = Math.max(-10, Math.min(20, this.state.targetDepth));
  }
}