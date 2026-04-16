import * as THREE from 'three';

export class LightningEffect {
  constructor(scene, points) {
    this.scene = scene;
    this.isDead = false;
    
    const jaggedPoints = this._createJaggedLine(points);
    const geo = new THREE.BufferGeometry().setFromPoints(jaggedPoints);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xff00ff) }
      },
      vertexShader: `
        uniform float uTime;
        void main() {
          vec3 pos = position;
          pos.x += sin(uTime * 10.0 + position.y * 5.0) * 0.02;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        void main() {
          gl_FragColor = vec4(uColor, 0.9);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    this.mesh = new THREE.Line(geo, mat);
  }

  _createJaggedLine(points, amplitude = 0.1) {
    const jagged = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = new THREE.Vector3(points[i].x, points[i].y, points[i].z);
      const p2 = new THREE.Vector3(points[i+1].x, points[i+1].y, points[i+1].z);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      mid.x += (Math.random() - 0.5) * amplitude;
      mid.y += (Math.random() - 0.5) * amplitude;
      jagged.push(p1, mid);
    }
    jagged.push(new THREE.Vector3(points[points.length-1].x, points[points.length-1].y, points[points.length-1].z));
    return jagged;
  }

  update(time) {
    this.mesh.material.uniforms.uTime.value = time;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}