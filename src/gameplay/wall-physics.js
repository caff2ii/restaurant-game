(function (root) {
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const smoothstep = (value) => {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  };

  function targetOpacity(mode, facing, height, pitch) {
    if (mode === "low") return 0;
    if (mode === "full" || facing <= 0) return 1;
    return 1 - smoothstep((facing * height / Math.tan(Math.max(0.15, pitch)) - 0.25) / 0.65);
  }

  function wallEdge(from, to, segments) {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const radius = 0.22;
    if (Math.abs(dx) + Math.abs(dz) !== 1) return false;

    return segments.some((segment) => {
      if (segment.axis === "x" && dz !== 0) {
        const fromZ = from[1] + 0.5;
        const toZ = to[1] + 0.5;
        const along = from[0] + 0.5;
        return (fromZ - segment.line) * (toZ - segment.line) <= 0
          && along >= segment.start - radius
          && along <= segment.end + radius;
      }

      if (segment.axis === "z" && dx !== 0) {
        const fromX = from[0] + 0.5;
        const toX = to[0] + 0.5;
        const along = from[1] + 0.5;
        return (fromX - segment.line) * (toX - segment.line) <= 0
          && along >= segment.start - radius
          && along <= segment.end + radius;
      }

      return false;
    });
  }

  function findPath(sx, sz, tx, tz, isBlocked, segments) {
    const key = (x, z) => `${x},${z}`;
    const queue = [[sx, sz]];
    const previous = { [key(sx, sz)]: null };
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    for (let head = 0; head < queue.length; head += 1) {
      const [x, z] = queue[head];
      if (x === tx && z === tz) {
        const path = [];
        let current = key(x, z);
        while (current !== null) {
          path.unshift(current.split(",").map(Number));
          current = previous[current];
        }
        return path;
      }

      for (const [dx, dz] of directions) {
        const nx = x + dx;
        const nz = z + dz;
        const next = key(nx, nz);
        if (next in previous || isBlocked(nx, nz) || wallEdge([x, z], [nx, nz], segments)) continue;
        previous[next] = key(x, z);
        queue.push([nx, nz]);
      }
    }

    return null;
  }

  function clampActor(x, z, segments, radius = 0.22) {
    for (const segment of segments) {
      const half = (segment.thickness || 0.3) / 2;
      const x0 = segment.axis === "x" ? segment.start : segment.line - half;
      const x1 = segment.axis === "x" ? segment.end : segment.line + half;
      const z0 = segment.axis === "x" ? segment.line - half : segment.start;
      const z1 = segment.axis === "x" ? segment.line + half : segment.end;
      const nearX = clamp(x, x0, x1);
      const nearZ = clamp(z, z0, z1);
      const dx = x - nearX;
      const dz = z - nearZ;
      const distance = Math.hypot(dx, dz);

      if (distance >= radius) continue;

      if (distance > 1e-8) {
        const push = (radius - distance) / distance;
        x += dx * push;
        z += dz * push;
        continue;
      }

      const exits = [
        { distance: x - x0, axis: "x", value: x0 - radius },
        { distance: x1 - x, axis: "x", value: x1 + radius },
        { distance: z - z0, axis: "z", value: z0 - radius },
        { distance: z1 - z, axis: "z", value: z1 + radius },
      ].sort((a, b) => a.distance - b.distance);
      if (exits[0].axis === "x") x = exits[0].value;
      else z = exits[0].value;
    }

    return { x, z };
  }

  const api = { clampActor, findPath, targetOpacity, wallEdge };
  root.RestaurantWallPhysics = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
