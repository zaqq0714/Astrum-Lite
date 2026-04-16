import * as THREE from 'three';

export class SparkEffect {
  constructor(scene, points) {
    this.scene = scene;
    this.isDead = false;
    
    const geo = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(p.x, p.y, p.z)));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x00f2fe) },
        uJitter: { value: 0.15 }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uJitter;
        varying vec3 vWorldPos;
        
        float hash(float n) { return fract(sin(n) * 43758.5453); }
        float noise(float x) {
          float i = floor(x); float f = fract(x);
          return mix(hash(i), hash(i + 1.0), smoothstep(0.0, 1.0, f));
        }
        
        void main() {
          vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
          vec3 pos = position;
          // Высокочастотное дрожание вершин
          pos.x += (noise(position.y * 10.0 + uTime * 8.0) - 0.5) * uJitter;
          pos.z += (noise(position.x * 10.0 + uTime * 8.0) - 0.5) * uJitter;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          float dist = length(vWorldPos);
          float depthFade = exp(-dist * 0.1);
          // Мерцание
          float flicker = 0.7 + 0.3 * sin(uTime * 20.0 + vWorldPos.y * 5.0);
          gl_FragColor = vec4(uColor, depthFade * flicker);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.mesh = new THREE.Line(geo, mat);
  }

  update(time) {
    this.mesh.material.uniforms.uTime.value = time;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}