import * as THREE from 'three';

export class FluxEffect {
  constructor(scene, points) {
    this.scene = scene;
    this.isDead = false;
    
    // Генерация ленты (Ribbon)
    const geo = this._createRibbon(points);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x4facfe) },
        uFalloff: { value: 0.4 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        uniform float uTime;
        void main() {
          vUv = uv;
          vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
          // Лёгкое «дыхание» по ширине
          vec3 pos = position + normal * sin(uv.y * 8.0 + uTime * 1.5) * 0.02;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uFalloff;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          // Градиент от центра к краям
          float core = 1.0 - smoothstep(uFalloff, 0.0, abs(vUv.x - 0.5) * 2.0);
          // Затухание по дальности (туман)
          float dist = length(vWorldPos);
          float depthFade = exp(-dist * 0.08);
          
          vec3 finalColor = mix(uColor * 0.3, vec3(1.0), core);
          gl_FragColor = vec4(finalColor, depthFade * (0.8 + 0.2 * sin(uTime * 2.0 + vUv.y * 4.0)));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
  }

  _createRibbon(points) {
    const positions = [], normals = [], uvs = [], indices = [];
    const width = 0.08;
    
    for (let i = 0; i < points.length; i++) {
      const curr = new THREE.Vector3(points[i].x, points[i].y, points[i].z);
      const prev = new THREE.Vector3(points[Math.max(0, i-1)].x, points[Math.max(0, i-1)].y, points[Math.max(0, i-1)].z);
      const next = new THREE.Vector3(points[Math.min(points.length-1, i+1)].x, points[Math.min(points.length-1, i+1)].y, points[Math.min(points.length-1, i+1)].z);
      
      const dir = new THREE.Vector3().subVectors(next, prev).normalize();
      const normal = new THREE.Vector3(-dir.y, dir.x, 0).normalize();
      
      const left = curr.clone().add(normal.clone().multiplyScalar(width));
      const right = curr.clone().sub(normal.clone().multiplyScalar(width));
      
      positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
      normals.push(normal.x, normal.y, normal.z, -normal.x, -normal.y, -normal.z);
      uvs.push(0, i/(points.length-1), 1, i/(points.length-1));
      
      if (i > 0) {
        const idx = i * 2;
        indices.push(idx-2, idx-1, idx, idx-1, idx+1, idx);
      }
    }
    
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  update(time) {
    this.mesh.material.uniforms.uTime.value = time;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}