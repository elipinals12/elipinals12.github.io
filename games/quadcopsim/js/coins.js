// spinning gold. each one pays, and bumps the multiplier for the rest of the run
import * as THREE from 'three';
const V = THREE.Vector3, MAX = 150, BACK = 25;
export function makeCoins(scene, world) {
  const face = new THREE.MeshLambertMaterial({ color: 0xffd23c, emissive: 0xc88a00, emissiveIntensity: .75 }), rim = new THREE.MeshLambertMaterial({ color: 0xd99a10, emissive: 0x8a5a00, emissiveIntensity: .6 });
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.75, .75, .16, 22).rotateX(Math.PI / 2), [rim, face, face], MAX), o = new THREE.Object3D; mesh.frustumCulled = false; mesh.castShadow = true; scene.add(mesh);
  const C = { list: [] }; let spin = 0, back = 0;
  const put = p => { if (C.list.length >= MAX || Math.hypot(p.x, p.z) > 440) return; const l = world.nearOf(p); if (!world.blocked(p, l, 1.1)) C.list.push({ p: p.clone(), off: 0 }); };
  C.build = mode => {
    C.list = []; back = mode === 'race' ? 0 : BACK; if (mode === 'learn') { mesh.count = 0; return; }
    const p = new V;
    if (mode === 'race') world.gates.forEach((g, i) => { if (!i) return; const a = world.gates[i - 1].c; for (const t of [.35, .5, .65]) { p.lerpVectors(a, g.c, t); p.y = Math.max(p.y, world.ground(p.x, p.z) + 3); put(p); } });
    else for (let i = 0; i < 28; i++) { // little arcs to swoop through
      const a = Math.random() * 6.283, r = 30 + Math.random() * 350, h = Math.random() * 6.283, x = world.start.x * (i < 5 ? 1 : 0) + Math.cos(a) * (i < 5 ? 25 + i * 9 : r), z = world.start.z * (i < 5 ? 1 : 0) + Math.sin(a) * (i < 5 ? 25 + i * 9 : r), city = world.map.route, up = 3 + Math.random() * 9, X = city ? Math.round(x / 64) * 64 : x, dir = city ? Math.PI / 2 : h;
      for (let k = 0; k < 5; k++) { p.set(X + Math.cos(dir) * k * 4.5, 0, z + Math.sin(dir) * k * 4.5); p.y = Math.max(world.ground(p.x, p.z), world.map.water ? 0 : -99) + up + Math.sin(k / 4 * Math.PI) * 2.5; put(p); }
    }
    C.update(0, null, 0);
  };
  C.reset = () => C.list.forEach(c => { c.off = 0; });
  C.update = (dt, pos, r) => {
    let got = 0; spin += dt * 3; mesh.count = C.list.length;
    C.list.forEach((c, i) => { if (c.off > 0 && c.off !== Infinity) c.off = Math.max(0, c.off - dt); if (pos && !c.off && c.p.distanceTo(pos) < r) { c.off = back || Infinity; got++; } o.position.copy(c.p); o.rotation.y = spin + i * .5; o.scale.setScalar(c.off ? 0 : 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
    mesh.instanceMatrix.needsUpdate = true; return got;
  };
  return C;
}
