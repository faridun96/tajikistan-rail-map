// 3D-поезда: тепловоз и вагоны в реальных размерах, окрашены в цвета флага Таджикистана, едут по рельсам.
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

// ---------- окраска по флагу Таджикистана: красная / белая / зелёная полосы (2:3:2), золотая корона и 7 звёзд ----------
const RED = '#c8102e', WHITE = '#f2f2ef', GREEN = '#0b7a3e', GOLD = '#f8c300';
// кузов в цветах флага: снизу зелёная, посередине белая, сверху красная
function flag(l, w, y0, y1, x = 0) {
  const h = y1 - y0, g = (h * 2) / 7, m = (h * 3) / 7;
  return [box(l, g, w, x, y0 + g / 2, 0, GREEN), box(l, m, w, x, y0 + g + m / 2, 0, WHITE), box(l, g, w, x, y1 - g / 2, 0, RED)];
}
// цилиндр (цистерна) в цветах флага — по высоте
function flagCylX(r, l, x, y, z) {
  const geo = new THREE.CylinderGeometry(r, r, l, 72); geo.rotateZ(Math.PI / 2); geo.translate(x, y, z);
  const pos = geo.attributes.position, a = new Float32Array(pos.count * 3), cr = new THREE.Color(RED), cw = new THREE.Color(WHITE), cg = new THREE.Color(GREEN), lim = (r * 3) / 7;
  for (let i = 0; i < pos.count; i++) { const dy = pos.getY(i) - y, c = dy > lim ? cr : dy < -lim ? cg : cw; a.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo.toNonIndexed();
}
// плоская деталь из контура (корона, звезда) на борту вагона
function flat(shape, x, y, side, color, zs) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
  if (side < 0) g.rotateY(Math.PI);
  return paint(g, color, x, y, side * zs);
}
function star(r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return s;
}
const CROWN = (() => {
  const s = new THREE.Shape(), P = [[-0.42, 0], [0.42, 0], [0.42, 0.2], [0.3, 0.38], [0.18, 0.22], [0, 0.42], [-0.18, 0.22], [-0.3, 0.38], [-0.42, 0.2]];
  P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
})();
// увеличить деталь в k раз по X/Y (z — у борта — не трогаем) и поставить в точку (x, y)
function scaled(g, k, x, y) { g.scale(k, k, 1); g.translate(x, y, 0); return g; }
// герб флага: корона и дуга из семи звёзд над ней (на обоих бортах)
function emblem(x, y, zs, k = 1.45) { // zs — половина ширины кузова (герб чуть снаружи борта), k — размер
  const parts = [];
  for (const side of [1, -1]) {
    // при взгляде с борта z<0 ось X идёт в другую сторону — центр тот же, фигуры симметричны
    parts.push(scaled(flat(CROWN, 0, 0, side, GOLD, zs), k, x, y));
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.86 - (i * 0.72) / 6); parts.push(scaled(flat(star(0.075), Math.cos(a) * 0.55, 0.12 + Math.sin(a) * 0.55, side, GOLD, zs), k, x, y)); }
  }
  return parts;
}

// Тепловоз (секция): кабина спереди (+X), длина ~18 м
function locomotive() {
  const L = 17.5, p = [...underframe(L), ...bogie(-5.6, 3), ...bogie(5.6, 3)];
  p.push(box(7, 0.9, 2.2, 0, 0.95, 0, '#1e2024'));                     // топливный бак
  p.push(...flag(15.9, 3.05, 1.425, 4.275, -0.2));                      // кузов в цветах флага
  p.push(box(2.2, 0.9, 3.0, 6.95, 3.95, 0, RED));                       // кабина (выше кузова) — красная, как верх флага
  p.push(box(0.06, 0.8, 2.5, 8.06, 3.75, 0, GLASS));                   // лобовое стекло
  for (const z of [-1.54, 1.54]) p.push(box(1.3, 0.62, 0.03, 7.0, 3.75, z, GLASS)); // боковые окна кабины
  for (const x of [-6, -3.6, 1.6, 4.0]) for (const z of [-1.54, 1.54]) p.push(box(1.6, 0.4, 0.03, x, 3.85, z, '#8f0a1f')); // жалюзи в красной полосе
  p.push(...emblem(-1.0, 2.36, 1.535));                                        // корона и 7 звёзд в белой полосе
  p.push(box(13.4, 0.35, 2.5, -1.4, 4.45, 0, '#7b8590'));              // крыша
  for (const x of [-6.2, -4.3]) p.push(cylY(0.62, 0.25, x, 4.72, 0, '#1b1d20'));   // вентиляторы
  p.push(cylY(0.22, 0.6, -2.4, 4.85, 0, '#1b1d20'));                   // выхлоп
  p.push(box(0.4, 0.3, 2.6, 8.15, 1.45, 0, '#1b1d20'));                // буфер/путеочиститель
  return { geo: merge(p), length: L, bogies: 5.6, head: new THREE.Vector3(8.12, 4.2, 0) };
}
// Пассажирский вагон ~24,5 м
function passenger() {
  const L = 24.5, p = [...underframe(L), ...bogie(-8.8), ...bogie(8.8)];
  p.push(...flag(23.8, 3.05, 1.3, 4.2));                                // кузов в цветах флага
  p.push(box(21.4, 0.62, 3.07, 0, 3.0, 0, '#141b23'));                 // полоса окон (в белой полосе)
  for (const x of [-11.35, 11.35]) for (const z of [-1.54, 1.54]) p.push(box(0.75, 0.55, 0.03, x, 3.05, z, '#141b23')); // окна дверей
  p.push(cylX(1.52, 23.8, 0, 3.95, 0, '#9aa3ad', 20, 0.42));          // крыша-арка
  return { geo: merge(p), length: L, bogies: 8.8 };
}
// Крытый вагон ~15 м
function boxcar() {
  const L = 14.7, p = [...underframe(L), ...bogie(-5), ...bogie(5)];
  p.push(...flag(13.9, 3.1, 1.45, 4.45));
  for (const z of [-1.565, 1.565]) for (const x of [-1.5, 1.5]) p.push(box(0.1, 2.6, 0.03, x, 2.85, z, '#3a3d42')); // края двери
  p.push(...emblem(-4.2, 2.5, 1.56));
  p.push(box(14.0, 0.18, 3.16, 0, 4.52, 0, '#5d5f63'));
  return { geo: merge(p), length: L, bogies: 5 };
}
// Цистерна ~12 м
function tank() {
  const L = 12.0, p = [...underframe(L), ...bogie(-3.9), ...bogie(3.9)];
  p.push(flagCylX(1.45, 10.6, 0, 3.0, 0));                              // котёл в цветах флага
  p.push(cylY(0.5, 0.55, 0, 4.6, 0, RED));                              // горловина
  return { geo: merge(p), length: L, bogies: 3.9 };
}
// Полувагон с углём ~14 м
function gondola() {
  const L = 13.9, p = [...underframe(L), ...bogie(-4.4), ...bogie(4.4)];
  p.push(...flag(13.3, 3.1, 1.45, 3.45));
  p.push(box(12.9, 0.3, 2.9, 0, 3.4, 0, '#141414'));                  // уголь
  return { geo: merge(p), length: L, bogies: 4.4 };
}
// все детали — к одному виду (без индексов), иначе их нельзя склеить с выдавленными фигурами
const merge = (parts) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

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
  const ZERO = new THREE.Vector3();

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
    /**
     * dt — секунды реального времени, rate — во сколько раз ускорено время,
     * origin — точка рядом с камерой: матрицы вагонов хранятся относительно неё. Координаты карты — сотни км,
     * а детали — сантиметры; в float32 видеокарты это давало дрожание моделей вблизи.
     */
    update(dt, rate, origin = ZERO) {
      simTime += dt * rate;
      for (const k in meshes) meshes[k].position.copy(origin);
      lamps.position.copy(origin);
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
          if (k === 0) { lampLocal.copy(T.loco.head).applyMatrix4(mm); t.pos = (t.pos || new THREE.Vector3()).copy(lampLocal); t.fwd = (t.fwd || new THREE.Vector3()).copy(fwd); }
          mm.elements[12] -= origin.x; mm.elements[13] -= origin.y; mm.elements[14] -= origin.z;
          meshes[c].setMatrixAt(i, mm);
          if (k === 0) { lampLocal.sub(origin); m4.makeTranslation(lampLocal.x, lampLocal.y, lampLocal.z); m4.scale(sc); lamps.setMatrixAt(ti, m4); }
        });
      });
      for (const k in meshes) meshes[k].instanceMatrix.needsUpdate = true;
      lamps.instanceMatrix.needsUpdate = true;
    },
    setVisible(v) { for (const k in meshes) meshes[k].visible = v; lamps.visible = v; },
  };
}
