// Unified, Lightweight 3D Collision & Spatial Mechanics System
// Supports Circle (cylinder) & AABB (box) colliders with:
//  - Multi-pass smooth sliding resolution (no corner snagging!)
//  - 3D top-landing support heights (jump onto crates, pedestals, low props!)
//  - Dynamic removal/tag clearing (e.g. smashing the sandcastle removes its collider!)
//  - Third-person camera occlusion pull-in (camera never clips inside buildings!)
//  - Soft entity-vs-entity push-out (no ghosting through NPCs!)

export class CollisionWorld {
  constructor() {
    this.colliders = [];
  }

  clear() {
    this.colliders.length = 0;
  }

  clearByTag(tag) {
    this.colliders = this.colliders.filter((c) => c.tag !== tag);
  }

  removeById(id) {
    this.colliders = this.colliders.filter((c) => c.id !== id);
  }

  removeNear(x, z, radius) {
    const rSq = radius * radius;
    this.colliders = this.colliders.filter((c) => {
      const cx = c.type === 'circle' ? c.x : c.cx;
      const cz = c.type === 'circle' ? c.z : c.cz;
      const dx = cx - x, dz = cz - z;
      return dx * dx + dz * dz > rSq;
    });
  }

  snapshot() {
    return this.colliders.map((c) => ({ ...c }));
  }

  restore(snap) {
    this.colliders = snap.map((c) => ({ ...c }));
  }

  addCircle(x, z, r, topY = 10, id = '', tag = 'world') {
    this.colliders.push({ type: 'circle', x, z, r, topY, id, tag });
  }

  addBox(cx, cz, hw, hd, topY = 10, id = '', tag = 'world') {
    this.colliders.push({ type: 'box', cx, cz, hw, hd, topY, id, tag });
  }

  get count() {
    return this.colliders.length;
  }

  // Returns highest walkable prop surface directly underneath an entity at (x, z, y)
  getSupportHeight(x, z, y, baseGroundY, entityRadius = 0.45, stepTol = 0.55) {
    let best = baseGroundY;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (c.topY <= best || c.topY > y + stepTol) continue;
      if (c.type === 'circle') {
        const dx = x - c.x, dz = z - c.z;
        const rr = c.r + entityRadius * 0.65;
        if (dx * dx + dz * dz <= rr * rr) best = c.topY;
      } else {
        if (
          Math.abs(x - c.cx) <= c.hw + entityRadius * 0.55 &&
          Math.abs(z - c.cz) <= c.hd + entityRadius * 0.55
        ) {
          best = c.topY;
        }
      }
    }
    return best;
  }

  // Smooth multi-pass sliding resolution against all solid world colliders
  resolveXZ(x, z, y, entityRadius = 0.48, stepTol = 0.42) {
    let px = x, pz = z;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.colliders.length; i++) {
        const c = this.colliders[i];
        // Standing or jumping cleanly above the collider top!
        if (y >= c.topY - stepTol) continue;

        if (c.type === 'circle') {
          const dx = px - c.x;
          const dz = pz - c.z;
          const minDist = c.r + entityRadius;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const push = minDist - dist;
              px += (dx / dist) * push;
              pz += (dz / dist) * push;
            } else {
              px += minDist;
            }
          }
        } else {
          // Exact circle-vs-AABB closest-point separation
          const nearX = Math.max(c.cx - c.hw, Math.min(px, c.cx + c.hw));
          const nearZ = Math.max(c.cz - c.hd, Math.min(pz, c.cz + c.hd));
          const dx = px - nearX;
          const dz = pz - nearZ;
          const distSq = dx * dx + dz * dz;
          if (distSq < entityRadius * entityRadius) {
            if (distSq > 0.00001) {
              const dist = Math.sqrt(distSq);
              const push = entityRadius - dist;
              px += (dx / dist) * push;
              pz += (dz / dist) * push;
            } else {
              // Center is inside box — push out nearest face!
              const leftPen = (px - (c.cx - c.hw)) + entityRadius;
              const rightPen = ((c.cx + c.hw) - px) + entityRadius;
              const topPen = (pz - (c.cz - c.hd)) + entityRadius;
              const botPen = ((c.cz + c.hd) - pz) + entityRadius;
              const m = Math.min(leftPen, rightPen, topPen, botPen);
              if (m === leftPen) px = c.cx - c.hw - entityRadius;
              else if (m === rightPen) px = c.cx + c.hw + entityRadius;
              else if (m === topPen) pz = c.cz - c.hd - entityRadius;
              else pz = c.cz + c.hd + entityRadius;
            }
          }
        }
      }
    }
    return { x: px, z: pz };
  }

  // Soft entity-vs-NPC push-out so humans feel solid without hard-blocking corridors
  resolveSoftEntities(x, z, y, npcs, playerR = 0.45, npcR = 0.4) {
    let px = x, pz = z;
    const minD = playerR + npcR;
    const minDSq = minD * minD;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (!n || !n.root) continue;
      if (Math.abs(y - n.root.position.y) > 1.7) continue;
      const dx = px - n.root.position.x;
      const dz = pz - n.root.position.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDSq && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = (minD - d) * 0.72;
        px += (dx / d) * push;
        pz += (dz / d) * push;
      }
    }
    return { x: px, z: pz };
  }

  // Ray-stepped camera pull-in so 3rd-person camera never sits inside a wall/booth!
  clampCamera(lx, ly, lz, cx, cy, cz) {
    const steps = 8;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const rx = lx + (cx - lx) * t;
      const ry = ly + (cy - ly) * t;
      const rz = lz + (cz - lz) * t;
      for (let i = 0; i < this.colliders.length; i++) {
        const c = this.colliders[i];
        if (c.topY < ry + 0.1 || c.topY < 2.2) continue;
        let inside = false;
        if (c.type === 'circle') {
          const dx = rx - c.x, dz = rz - c.z;
          inside = dx * dx + dz * dz < (c.r + 0.25) * (c.r + 0.25);
        } else {
          inside = Math.abs(rx - c.cx) < c.hw + 0.25 && Math.abs(rz - c.cz) < c.hd + 0.25;
        }
        if (inside) {
          const safe = Math.max(0.28, (s - 1) / steps);
          return {
            x: lx + (cx - lx) * safe,
            y: ly + (cy - ly) * safe,
            z: lz + (cz - lz) * safe,
          };
        }
      }
    }
    return { x: cx, y: cy, z: cz };
  }
}
