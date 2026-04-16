export class State {
  constructor() {
    this.lines = [];
    this.isDrawing = false;
    this.currentLinePoints = [];
    this.targetDepth = 0;
    this.currentDepth = 0;
    this.depthSpeed = 0.08;
    this.qa = { wireframe: false, freeze: false };
    this.camera = { pos: {x:0, y:0, z:14}, target: {x:0, y:0, z:0} };
    this.isIdle = true;
    this.mode = 'artist'; // 'artist' | 'technician'
    this.performance = {
      maxLines: 1000,
      lodDistance: 20,
      useInstancing: true
    };
  }

  addLine(points) {
    if (this.lines.length >= this.performance.maxLines) {
      this.lines.shift();
    }
    this.lines.push({ id: Date.now(), points, avgZ: this.currentDepth });
  }

  clear() {
    this.lines = [];
    this.currentLinePoints = [];
    this.targetDepth = 0;
    this.currentDepth = 0;
  }

  updateDepth() {
    this.currentDepth += (this.targetDepth - this.currentDepth) * this.depthSpeed;
  }

  setMode(mode) {
    this.mode = mode;
  }
}