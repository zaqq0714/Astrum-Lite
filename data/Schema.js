export const Schema = {
  validate(json) {
    if (!json.geometry || !Array.isArray(json.geometry)) return "Error: No geometry array";
    for (let line of json.geometry) {
      if (!line.points || line.points.length < 2) return "Error: Line has < 2 points";
      for (let p of line.points) {
        if (p.x === undefined || p.y === undefined) return "Error: Point missing coords";
      }
    }
    return null; // OK
  }
};