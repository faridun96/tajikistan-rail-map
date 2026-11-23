// 3D-поезда: тепловоз и вагоны в реальных размерах, едут по рельсам.
// Модели собраны из простых форм (без внешних файлов), каждый тип вагона — один InstancedMesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const KM = 0.001; // модели строятся в метрах, карта — в километрах

// ---------- детали ----------
function paint(g, color, x, y, z) {
  g.translate(x, y, z);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const box = (l, h, w, x, y, z, c) => paint(new THREE.BoxGeometry(l, h, w), c, x, y, z);
const cylX = (r, l, x, y, z, c, seg = 18, sy = 1) => { const g = new THREE.CylinderGeometry(r, r, l, seg); g.rotateZ(Math.PI / 2); g.scale(1, sy, 1); return paint(g, c, x, y, z); };
const cylY = (r, h, x, y, z, c, seg = 14) => paint(new THREE.CylinderGeometry(r, r, h, seg), c, x, y, z);
const wheel = (x, z) => { const g = new THREE.CylinderGeometry(0.48, 0.48, 0.14, 16); g.rotateX(Math.PI / 2); return paint(g, '#34373c', x, 0.48, z); };

const DARK = '#25282d', GLASS = '#0d1218';
function bogie(x, axles = 2) {
  const parts = [box(axles === 3 ? 4.4 : 2.7, 0.5, 2.5, x, 0.78, 0, DARK)];
  const offs = axles === 3 ? [-1.85, 0, 1.85] : [-0.95, 0.95];
  for (const o of offs) for (const z of [-0.76, 0.76]) parts.push(wheel(x + o, z));
  return parts;
}
function underframe(L) { return [box(L, 0.36, 2.95, 0, 1.24, 0, '#2c2f34'), box(0.5, 0.25, 0.4, L / 2 + 0.2, 1.1, 0, '#1b1d20'), box(0.5, 0.25, 0.4, -L / 2 - 0.2, 1.1, 0, '#1b1d20')]; }

// Тепловоз (секция): кабина спереди (+X), длина ~18 м
function locomotive() {
  const L = 17.5, p = [...underframe(L), ...bogie(-5.6, 3), ...bogie(5.6, 3)];
  p.push(box(7, 0.9, 2.2, 0, 0.95, 0, '#1e2024'));                     // топливный бак
  p.push(box(15.9, 2.85, 3.05, -0.2, 2.85, 0, '#2f6b45'));             // кузов
  p.push(box(15.92, 0.26, 3.07, -0.2, 2.0, 0, '#d9b44a'));             // жёлтая полоса
  p.push(box(15.92, 0.1, 3.07, -0.2, 2.4, 0, '#b8352c'));              // красная полоса
  p.push(box(2.2, 0.9, 3.0, 6.95, 3.95, 0, '#2f6b45'));                // кабина (выше кузова)
  p.push(box(0.06, 0.8, 2.5, 8.06, 3.75, 0, GLASS));                   // лобовое стекло
  for (const z of [-1.54, 1.54]) p.push(box(1.3, 0.62, 0.03, 7.0, 3.75, z, GLASS)); // боковые окна кабины
  for (const x of [-6, -3.6, -1.2, 1.2, 3.6]) for (const z of [-1.54, 1.54]) p.push(box(1.6, 0.45, 0.03, x, 3.55, z, '#264f37')); // жалюзи
  p.push(box(13.4, 0.35, 2.5, -1.4, 4.45, 0, '#7b8590'));              // крыша
  for (const x of [-6.2, -4.3]) p.push(cylY(0.62, 0.25, x, 4.72, 0, '#1b1d20'));   // вентиляторы
  p.push(cylY(0.22, 0.6, -2.4, 4.85, 0, '#1b1d20'));                   // выхлоп
  p.push(box(0.4, 0.3, 2.6, 8.15, 1.45, 0, '#1b1d20'));                // буфер/путеочиститель
  return { geo: mergeGeometries(p), length: L, bogies: 5.6, head: new THREE.Vector3(8.12, 4.2, 0) };
}
// Пассажирский вагон ~24,5 м
function passenger() {
  const L = 24.5, p = [...underframe(L), ...bogie(-8.8), ...bogie(8.8)];
  p.push(box(23.8, 2.9, 3.05, 0, 2.75, 0, '#22627a'));                 // кузов
  p.push(box(21.4, 0.8, 3.07, 0, 3.15, 0, '#141b23'));                 // полоса окон
  p.push(box(23.82, 0.12, 3.07, 0, 2.55, 0, '#e8e3d6'));               // светлая полоса
  for (const x of [-11.2, 11.2]) for (const z of [-1.54, 1.54]) p.push(box(0.9, 2.0, 0.03, x, 2.6, z, '#173f4f')); // двери
  p.push(cylX(1.52, 23.8, 0, 3.95, 0, '#9aa3ad', 20, 0.42));          // крыша-арка
  return { geo: mergeGeometries(p), length: L, bogies: 8.8 };
}
// Крытый вагон ~15 м
function boxcar() {
  const L = 14.7, p = [...underframe(L), ...bogie(-5), ...bogie(5)];
  p.push(box(13.9, 3.0, 3.1, 0, 2.95, 0, '#7a3b1f'));
  for (let x = -6.3; x <= 6.3; x += 1.4) for (const z of [-1.56, 1.56]) p.push(box(0.12, 2.9, 0.04, x, 2.95, z, '#62301a')); // рёбра
  for (const z of [-1.57, 1.57]) p.push(box(2.9, 2.5, 0.04, 0, 2.85, z, '#5a2a14')); // двери
  p.push(box(14.0, 0.18, 3.16, 0, 4.52, 0, '#5d5f63'));
  return { geo: mergeGeometries(p), length: L, bogies: 5 };
}
// Цистерна ~12 м
function tank() {
  const L = 12.0, p = [...underframe(L), ...bogie(-3.9), ...bogie(3.9)];
  p.push(cylX(1.45, 10.6, 0, 3.0, 0, '#23262b', 24));
  p.push(cylY(0.5, 0.55, 0, 4.6, 0, '#23262b'));
  p.push(box(10.62, 0.12, 0.05, 0, 3.0, 1.46, '#c9a227'));             // полоса на боку
  return { geo: mergeGeometries(p), length: L, bogies: 3.9 };
}
// Полувагон с углём ~14 м
function gondola() {
  const L = 13.9, p = [...underframe(L), ...bogie(-4.4), ...bogie(4.4)];
  p.push(box(13.3, 2.0, 3.1, 0, 2.45, 0, '#4f3527'));
  for (let x = -6; x <= 6; x += 1.5) for (const z of [-1.56, 1.56]) p.push(box(0.14, 2.0, 0.04, x, 2.45, z, '#3c271c'));
  p.push(box(12.9, 0.3, 2.9, 0, 3.4, 0, '#141414'));                  // уголь
  return { geo: mergeGeometries(p), length: L, bogies: 4.4 };
}

// детерминированный «случай», чтобы составы были одинаковыми при каждом открытии
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

/**
 * @param scene     сцена three.js
 * @param branches  [{ path:{v,cum,total}, name, sec:{name} }] — линии с 3D-точками пути
 * @param pointAt   (path, d, out) => Vector3 — точка на пути по расстоянию
 */
export function createTrains(scene, branches, pointAt) {
  const T = { loco: locomotive(), pass: passenger(), box: boxcar(), tank: tank(), gond: gondola() };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  const rand = rng(7);
  const trains = [];
  let bi = 0;
  for (const b of branches) {
    const n = Math.max(1, Math.round(b.path.total / 45));
    for (let i = 0; i < n; i++) {
      const freight = (i + bi) % 2 === 0;
      const cars = freight ? ['loco', 'loco'] : ['loco'];
      if (freight) { // грузовой: блоки однотипных вагонов
        let left = 16 + Math.floor(rand() * 10);
        while (left > 0) { const t = ['box', 'tank', 'gond'][Math.floor(rand() * 3)], k = Math.min(left, 3 + Math.floor(rand() * 6)); for (let j = 0; j < k; j++) cars.push(t); left -= k; }
      } else for (let j = 0; j < 7 + Math.floor(rand() * 4); j++) cars.push('pass');
      // смещение центра каждого вагона от головы состава
      const offs = []; let o = 0;
      for (const c of cars) { const L = T[c].length; offs.push((o + L / 2) * KM); o += L + 1.2; }
      const length = o * KM, speed = (freight ? 50 : 70) / 3600; // км/с
      trains.push({ b, cars, offs, length, speed, freight, phase: rand() * 2 * Math.max(0.1, b.path.total - length), name: freight ? 'Грузовой поезд' : 'Пассажирский поезд' });
    }
    bi++;
  }
  // InstancedMesh на каждый тип
  const meshes = {}, count = {};
  for (const t of trains) for (const c of t.cars) count[c] = (count[c] || 0) + 1;
  for (const k in T) {
    if (!count[k]) continue;
    const m = new THREE.InstancedMesh(T[k].geo, mat, count[k]);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
    scene.add(m); meshes[k] = m;
  }
  // фары головных тепловозов
  const lampGeo = new THREE.SphereGeometry(0.32, 10, 8);
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.7, 1.9), toneMapped: false });
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, trains.length); lamps.frustumCulled = false; scene.add(lamps);

  const m4 = new THREE.Matrix4(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), fwd = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), ctr = new THREE.Vector3(), WUP = new THREE.Vector3(0, 1, 0);
  const sc = new THREE.Vector3(KM, KM, KM), q = new THREE.Quaternion(), basis = new THREE.Matrix4(), lampLocal = new THREE.Vector3();
  let simTime = 0;

  function place(path, arcC, bog, dir) {
    pointAt(path, arcC + dir * bog, p1); pointAt(path, arcC - dir * bog, p2);
    fwd.subVectors(p1, p2); if (fwd.lengthSq() < 1e-12) fwd.set(dir, 0, 0); fwd.normalize();
    side.crossVectors(fwd, WUP).normalize(); up.crossVectors(side, fwd).normalize();
    basis.makeBasis(fwd, up, side); q.setFromRotationMatrix(basis);
    ctr.addVectors(p1, p2).multiplyScalar(0.5);
    m4.compose(ctr, q, sc);
    return m4;
  }

  return {
    trains,
    /** dt — секунды реального времени, rate — во сколько раз ускорено время */
    update(dt, rate) {
      simTime += dt * rate;
      const idx = {};
      trains.forEach((t, ti) => {
        const P = t.b.path, R = Math.max(0.05, P.total - t.length);
        const u = (t.phase + simTime * t.speed) % (2 * R);
        // туда-обратно: голова движется по [length, total] в прямом направлении, по [0, R] — в обратном
        const dir = u < R ? 1 : -1, head = dir > 0 ? t.length + u : 2 * R - u;
        t.dir = dir; t.headArc = head;
        t.cars.forEach((c, k) => {
          const arcC = head - dir * t.offs[k];
          const mm = place(P, arcC, T[c].bogies * KM, dir);
          const i = (idx[c] = (idx[c] || 0) + 1) - 1;
          meshes[c].setMatrixAt(i, mm);
          if (k === 0) { lampLocal.copy(T.loco.head).applyMatrix4(mm); m4.makeTranslation(lampLocal.x, lampLocal.y, lampLocal.z); m4.scale(sc); lamps.setMatrixAt(ti, m4); t.pos = (t.pos || new THREE.Vector3()).copy(lampLocal); t.fwd = (t.fwd || new THREE.Vector3()).copy(fwd); }
        });
      });
      for (const k in meshes) meshes[k].instanceMatrix.needsUpdate = true;
      lamps.instanceMatrix.needsUpdate = true;
    },
    setVisible(v) { for (const k in meshes) meshes[k].visible = v; lamps.visible = v; },
  };
}
