import * as THREE from 'three';

export class Optimizer {
  static createInstancedLines(maxCount = 1000) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(maxCount * 2 * 3);
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const material = new THREE.LineBasicMaterial({ 
      color: 0xffffff,
      blending: THREE.AdditiveBlending,
      transparent: true
    });
    
    return new THREE.InstancedMesh(geometry, material, maxCount);
  }

  static getLODDistance(z, maxDistance = 30) {
    const t = Math.abs(z) / maxDistance;
    return THREE.MathUtils.lerp(1, 0.3, Math.min(1, t));
  }

  static debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  static throttle(func, limit) {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }
}