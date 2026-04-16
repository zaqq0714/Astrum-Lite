import * as THREE from 'three';

export class PlaneController {
  constructor(state, bus, camera, controls) {
    this.state = state;
    this.camera = camera;
    this.controls = controls; // Ссылка на OrbitControls, чтобы отключать их
    this.bus = bus;
    
    this.active = false;
    this.origin = new THREE.Vector3(0, 0, 0);
    this.normal = new THREE.Vector3(0, 0, 1); // Изначально смотрит в камеру
    
    this.gridHelper = null;
    
    this.isDragging = false;
    this.lastMouse = { x: 0, y: 0 };
    this.clickTimer = null;
    this.clickThreshold = 250; 
    
    this._createGrid();
    this._bindEvents();
  }

  _createGrid() {
    const size = 30; // Чуть больше
    const divisions = 20;
    // Цвета сетки: центральный крест поярче
    this.gridHelper = new THREE.GridHelper(size, divisions, 0x4facfe, 0x2a3b55);
    this.gridHelper.position.copy(this.origin);
    this.gridHelper.visible = false;
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.4;
  }

  _bindEvents() {
    // Блокируем стандартное меню ПКМ
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    
    // Отслеживаем нажатие ПКМ
    window.addEventListener('pointerdown', (e) => {
      if (e.button === 2) { // 2 = Right Click
        this._handleRightClickStart(e);
      }
    });

    window.addEventListener('pointermove', (e) => this._onMouseMove(e));
    window.addEventListener('pointerup', (e) => {
      if (e.button === 2) this._handleRightClickEnd(e);
    });
  }

  _handleRightClickStart(e) {
    if (this.state.mode !== 'technician') return;

    // Запускаем таймер для различения клика и перетаскивания
    this.clickTimer = setTimeout(() => {
      this.isDragging = true;
      this.lastMouse = { x: e.clientX, y: e.clientY };
      // Отключаем вращение камеры, пока крутим плоскость
      if (this.controls) this.controls.enabled = false;
    }, this.clickThreshold);
  }

  _handleRightClickEnd(e) {
    if (this.clickTimer) {
      clearTimeout(this.clickTimer);
      this.clickTimer = null;
      
      // Если не перетаскивали (был короткий клик) -> Ставим Якорь
      if (!this.isDragging) {
        this._setAnchor(e);
      }
    }
    
    // Возвращаем управление камерой
    this.isDragging = false;
    if (this.controls) this.controls.enabled = true;
  }

  _onMouseMove(e) {
    if (!this.isDragging) return;
    
    const dx = e.clientX - this.lastMouse.x;
    const dy = e.clientY - this.lastMouse.y;

    // Получаем векторы камеры (Right и Up) в мировых координатах
    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();
    this.camera.matrixWorld.extractBasis(camRight, camUp, new THREE.Vector3());

    // Вращаем нормаль плоскости
    // Горизонтальное движение мыши (dx) -> вращение вокруг вертикальной оси камеры (Up)
    this.normal.applyAxisAngle(camUp, dx * 0.005);
    
    // Вертикальное движение мыши (dy) -> вращение вокруг горизонтальной оси камеры (Right)
    // Инвертируем dy, так как экранная Y идет вниз
    this.normal.applyAxisAngle(camRight, -dy * 0.005);

    this.normal.normalize();
    this._updateGrid();

    this.lastMouse = { x: e.clientX, y: e.clientY };
  }

  _setAnchor(e) {
    // Используем Raycaster чтобы найти точку в 3D, куда кликнули
    const mouse = new THREE.Vector2();
    const rect = document.getElementById('canvas-container').getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    
    // Плоскость, перпендикулярная взгляду камеры на текущей глубине
    const normal = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const distance = -this.camera.position.dot(normal) - this.state.currentDepth;
    const plane = new THREE.Plane(normal, distance);
    const target = new THREE.Vector3();
    
    if (raycaster.ray.intersectPlane(plane, target)) {
      this.origin.copy(target);
      this.active = true;
      this.gridHelper.visible = true;
      
      // Сбрасываем нормаль, чтобы она смотрела перпендикулярно камере (удобно для старта)
      this.normal.copy(normal).negate(); 
      
      this._updateGrid();
      this.bus.emit('plane:activated', { origin: this.origin, normal: this.normal });
    }
  }

  _updateGrid() {
    this.gridHelper.position.copy(this.origin);
    // GridHelper.lookAt работает так, что его локальная ось Y смотрит на цель.
    // Нам нужно, чтобы его локальная ось Y (верх сетки) совпадала с normal.
    // Но GridHelper ориентирован по Y. Поэтому мы "смотрим" точкой origin + normal
    this.gridHelper.lookAt(this.origin.clone().add(this.normal));
  }

  addToScene(scene) {
    scene.add(this.gridHelper);
  }

  removeFromScene(scene) {
    scene.remove(this.gridHelper);
  }
  
  // Метод для получения текущей плоскости рисования
  getPlane() {
    return { origin: this.origin, normal: this.normal };
  }
}