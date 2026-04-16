import { EventBus } from './core/EventBus.js';
import { State } from './core/State.js';
import { InputSystem } from './input/InputSystem.js';
import { Renderer } from './render/Renderer.js';
import { Loader } from './data/Loader.js';

const bus = new EventBus();
const state = new State();

// 1. Инициализация ядра
const renderer = new Renderer(state, bus);
const input = new InputSystem(state, bus, renderer.camera, renderer.controls, renderer.renderer.domElement);
const loader = new Loader(state, bus, renderer.camera, renderer.controls);

// 2. Связка загрузчика с эффектами
bus.on('loader:lineLoaded', (points) => {
  renderer.effectManager.addLine(points);
  state.addLine(points);
});

// 3. Горячая клавиша сброса (Ctrl+R)
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.code === 'KeyR') {
    e.preventDefault();
    state.clear();
    renderer.effectManager.clear();
  }
});

// 4. Цикл
function animate(time = 0) {
  requestAnimationFrame(animate);
  renderer.update(time);
}
animate(0);

console.log('✨ Astrum Lite v1.0 | Drawing Fixed');