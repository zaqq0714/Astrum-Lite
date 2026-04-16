import * as THREE from 'three';

export class FireEffect {
  constructor(scene, points) {
    this.scene = scene;
    this.isDead = false;
    
    const geo = this._createRibbon(points, 0.1);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor1: { value: new THREE.Color(0xff4500) },
        uColor2: { value: new THREE.Color(0xffd700) }
      },
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 pos = position;
          pos += normal * sin(uv.y * 10.0 + uTime * 3.0) * 0.03;
          pos.y += sin(uTime * 2.0 + uv.x * 5.0) * 0.02;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor1;
        uniform vec3 uColor2;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float t = vUv.x + sin(uTime * 2.0 + vUv.y * 8.0) * 0.2;
          vec3 col = mix(uColor1, uColor2, smoothstep(0.0, 1.0, t));
          float alpha = 0.9 - vUv.x * 0.4;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    
    this.mesh = new THREE.Mesh(geo, mat);
  }

  _createRibbon(points, width) {
    const positions = [], normals = [], uvs = [], indices = [];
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