import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createCanvasSignTexture,
  createContactShadow,
  createFacetedMesh,
  createTileGridTexture,
  roundRect,
  seededRandom,
} from './lowPolyUtils.js';

/**
 * Reusable Detailed Indonesian School Architectural Components & Campus Props
 * ---------------------------------------------------------------------------
 * Strictly flat-shaded faceted low-poly cozy diorama style (no photographic textures),
 * composite multi-part THREE.Group silhouettes with grounded bottom-center pivots.
 */

/**
 * Authentic Indonesian hip roof (atap limasan) with stepped terracotta tile courses (barisan genteng),
 * stepped white fascia (lisplang), rain gutters (talang), angled hip rafters (jurai),
 * sculpted ridge beam (nok), and decorative end finials (mahkota atap).
 */
export function createHipRoof(width, height, depth, colorHex, seed = 500, ridgeColorHex = null) {
  const g = new THREE.Group();
  const swapped = width > depth;
  const w = swapped ? depth : width;
  const d = swapped ? width : depth;
  const hw = w / 2;
  const hd = d / 2;
  const hr = Math.max(0.25, hd - hw * 0.72);
  const ridgeCol = ridgeColorHex ?? colorHex;

  const inner = new THREE.Group();
  if (swapped) inner.rotation.y = Math.PI / 2;
  g.add(inner);

  // Two-tier stepped white fascia molding (lisplang bertingkat) + rain gutter rim
  const fasciaMain = createFacetedMesh(
    new THREE.BoxGeometry(w + 0.16, 0.24, d + 0.16),
    0xF8FAFC,
    { variance: 0.015, seed: seed + 1, roughness: 0.85 },
  );
  fasciaMain.position.y = -0.10;
  const fasciaUnder = createFacetedMesh(
    new THREE.BoxGeometry(w - 0.12, 0.14, d - 0.12),
    0xE2E8F0,
    { variance: 0.015, seed: seed + 2, roughness: 0.88 },
  );
  fasciaUnder.position.y = -0.26;
  inner.add(fasciaMain, fasciaUnder);

  // Metallic rain gutters along long eaves
  [-hw - 0.11, hw + 0.11].forEach((gx, idx) => {
    const gutter = createFacetedMesh(new THREE.BoxGeometry(0.10, 0.11, d + 0.18), 0x94A3B8, {
      variance: 0.02,
      seed: seed + 18 + idx,
      metalness: 0.35,
      roughness: 0.5,
    });
    gutter.position.set(gx, -0.06, 0);
    inner.add(gutter);
  });

  const A = [-hw, 0, -hd];
  const B = [hw, 0, -hd];
  const C = [hw, 0, hd];
  const D = [-hw, 0, hd];
  const R1 = [0, height, -hr];
  const R2 = [0, height, hr];

  const positions = new Float32Array([
    ...B, ...A, ...R1,
    ...D, ...C, ...R2,
    ...C, ...B, ...R1,
    ...C, ...R1, ...R2,
    ...A, ...D, ...R2,
    ...A, ...R2, ...R1,
  ]);
  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  roofGeo.computeVertexNormals();

  const roofMesh = createFacetedMesh(roofGeo, colorHex, {
    variance: 0.045,
    seed: seed + 3,
    roughness: 0.84,
  });
  inner.add(roofMesh);

  // Overlapping horizontal clay-tile course ribs (barisan genteng bertingkat) along all 4 slopes
  const courseCount = Math.max(2, Math.min(5, Math.round(height * 1.9)));
  const tileRibCol = new THREE.Color(colorHex).multiplyScalar(0.91).getHex();
  for (let c = 1; c <= courseCount; c++) {
    const frac = c / (courseCount + 0.5);
    const cy = frac * height;
    const cw = hw * (1 - frac);
    const cl = hd - (hd - hr) * frac;
    if (cw < 0.25 || cl < 0.25) continue;

    // Left & right long slope horizontal tile ledges
    [-cw, cw].forEach((sx, sIdx) => {
      const rib = createFacetedMesh(
        new THREE.BoxGeometry(0.11, 0.075, cl * 2),
        tileRibCol,
        { variance: 0.03, seed: seed + 30 + c * 5 + sIdx, castShadow: false },
      );
      rib.position.set(sx, cy + 0.02, 0);
      inner.add(rib);
    });
    // Front & back hip slope horizontal tile ledges
    [-cl, cl].forEach((sz, sIdx) => {
      const rib = createFacetedMesh(
        new THREE.BoxGeometry(cw * 2, 0.075, 0.11),
        tileRibCol,
        { variance: 0.03, seed: seed + 60 + c * 5 + sIdx, castShadow: false },
      );
      rib.position.set(0, cy + 0.02, sz);
      inner.add(rib);
    });
  }

  // Sculpted ridge beam (nok / bubungan) + 2 decorative end finials (mahkota atap)
  const ridgeCap = createFacetedMesh(
    new THREE.BoxGeometry(0.30, 0.22, hr * 2 + 0.28),
    ridgeCol,
    { variance: 0.025, seed: seed + 4, roughness: 0.78 },
  );
  ridgeCap.position.set(0, height + 0.05, 0);
  inner.add(ridgeCap);

  [-hr, hr].forEach((rz, idx) => {
    const finialBase = createFacetedMesh(new THREE.CylinderGeometry(0.12, 0.17, 0.14, 6), ridgeCol, {
      seed: seed + 5 + idx,
    });
    finialBase.position.set(0, height + 0.16, rz);
    const finial = createFacetedMesh(new THREE.OctahedronGeometry(0.18, 0), 0xF8FAFC, {
      variance: 0.02,
      seed: seed + 7 + idx,
    });
    finial.position.set(0, height + 0.30, rz);
    inner.add(finialBase, finial);
  });

  // 4 Diagonal hip tile ridges (jurai atap) from each corner to the ridge ends
  const hipPairs = [
    [A, R1],
    [B, R1],
    [C, R2],
    [D, R2],
  ];
  const up = new THREE.Vector3(0, 1, 0);
  hipPairs.forEach(([p0, p1], idx) => {
    const v0 = new THREE.Vector3(p0[0], p0[1], p0[2]);
    const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
    const dir = new THREE.Vector3().subVectors(v1, v0);
    const len = dir.length();
    const hip = createFacetedMesh(new THREE.BoxGeometry(0.18, len, 0.18), ridgeCol, {
      variance: 0.02,
      seed: seed + 10 + idx,
    });
    hip.position.copy(v0).addScaledVector(dir, 0.5);
    hip.position.y += 0.04;
    hip.quaternion.setFromUnitVectors(up, dir.normalize());
    inner.add(hip);
  });

  return g;
}

/**
 * Authentic multi-pane Indonesian school window with concrete rain hood canopy (topi-topi),
 * bracket corbels, window sill, upper ventilation louvers (bovenlicht/jalusi), dark frame & mullions.
 * Local orientation: window sits in YZ plane facing +X/-X (rotate Y by PI/2 for front/back walls).
 */
export function createSchoolWindow(width, height, seed = 600, withCanopy = true) {
  const g = new THREE.Group();

  // Outer dark aluminum/timber frame
  const frame = createFacetedMesh(new THREE.BoxGeometry(0.18, height, width), 0x334155, {
    variance: 0.02,
    seed,
  });
  g.add(frame);

  // Sky-tinted reflective glass pane + subtle warm inner sky glint band
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, height - 0.18, width - 0.18),
    new THREE.MeshStandardMaterial({
      color: 0xA8DCF8,
      roughness: 0.16,
      metalness: 0.22,
      flatShading: true,
    }),
  );
  glass.receiveShadow = true;
  g.add(glass);

  const glint = new THREE.Mesh(
    new THREE.BoxGeometry(0.195, (height - 0.24) * 0.28, width - 0.24),
    new THREE.MeshBasicMaterial({ color: 0xE0F2FE, transparent: true, opacity: 0.45 }),
  );
  glint.position.y = height * 0.12;
  g.add(glint);

  // Upper ventilation transom bar (bovenlicht) + dual louver slats
  const mullionMat = new THREE.MeshStandardMaterial({ color: 0xF8FAFC, flatShading: true });
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.08, width - 0.12), mullionMat);
  hBar.position.y = height * 0.20;
  g.add(hBar);

  [0.31, 0.39].forEach((ly) => {
    const louver = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.036, width - 0.18),
      new THREE.MeshStandardMaterial({ color: 0x64748B, flatShading: true }),
    );
    louver.position.y = height * ly;
    g.add(louver);
  });

  const panes = Math.max(2, Math.round(width / 1.0));
  for (let i = 1; i < panes; i++) {
    const vz = -width / 2 + (i / panes) * width;
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.21, height - 0.14, 0.075), mullionMat);
    vBar.position.z = vz;
    g.add(vBar);
  }

  // Concrete bottom window sill (ambang jendela)
  const sill = createFacetedMesh(new THREE.BoxGeometry(0.34, 0.11, width + 0.20), 0xE2E8F0, {
    variance: 0.015,
    seed: seed + 1,
  });
  sill.position.set(0.06, -height / 2 - 0.04, 0);
  g.add(sill);

  // Concrete rain hood canopy (topi-topi jendela) + side corbel brackets
  if (withCanopy) {
    const hood = createFacetedMesh(new THREE.BoxGeometry(0.50, 0.12, width + 0.28), 0xE2E8F0, {
      variance: 0.02,
      seed: seed + 2,
    });
    hood.position.set(0.16, height / 2 + 0.09, 0);
    hood.rotation.z = -0.09;
    g.add(hood);

    [-width / 2 - 0.04, width / 2 + 0.04].forEach((bz, bIdx) => {
      const corbel = createFacetedMesh(new THREE.BoxGeometry(0.32, 0.18, 0.09), 0xCBD5E1, {
        seed: seed + 4 + bIdx,
      });
      corbel.position.set(0.10, height / 2 - 0.03, bz);
      g.add(corbel);
    });
  }

  return g;
}

/**
 * Framed Indonesian wooden school door with inset panels, kickplate, brass handle, transom & room plaque.
 */
export function createSchoolDoor(seed = 650, roomLabel = null) {
  const g = new THREE.Group();

  const frame = createFacetedMesh(new THREE.BoxGeometry(0.20, 2.78, 1.54), 0x475569, {
    variance: 0.02,
    seed,
  });
  frame.position.y = 1.39;
  g.add(frame);

  // Main timber leaf
  const leaf = createFacetedMesh(new THREE.BoxGeometry(0.21, 2.18, 1.28), 0x8D6346, {
    variance: 0.03,
    seed: seed + 1,
  });
  leaf.position.y = 1.12;
  g.add(leaf);

  // Inset carved panels + metallic bottom kickplate
  const panelTop = createFacetedMesh(new THREE.BoxGeometry(0.23, 0.72, 0.88), 0x7A5339, {
    variance: 0.025,
    seed: seed + 2,
  });
  panelTop.position.y = 1.62;
  const panelBot = createFacetedMesh(new THREE.BoxGeometry(0.23, 0.68, 0.88), 0x7A5339, {
    variance: 0.025,
    seed: seed + 3,
  });
  panelBot.position.y = 0.72;
  const kick = createFacetedMesh(new THREE.BoxGeometry(0.23, 0.16, 1.24), 0x94A3B8, {
    seed: seed + 8,
    metalness: 0.4,
    roughness: 0.45,
  });
  kick.position.y = 0.12;
  g.add(panelTop, panelBot, kick);

  // Upper glass transom above door with center mullion
  const transom = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.34, 1.26),
    new THREE.MeshStandardMaterial({ color: 0xBAE6FD, roughness: 0.2, flatShading: true }),
  );
  transom.position.y = 2.48;
  const transomBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.23, 0.36, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xF8FAFC, flatShading: true }),
  );
  transomBar.position.y = 2.48;
  g.add(transom, transomBar);

  // Brass lever handle
  const handle = createFacetedMesh(new THREE.BoxGeometry(0.29, 0.06, 0.17), 0xF59E0B, {
    seed: seed + 4,
    metalness: 0.5,
    roughness: 0.3,
  });
  handle.position.set(0, 1.06, 0.44);
  g.add(handle);

  // Optional classroom number plaque above the door (e.g. X-A, XI-B)
  if (roomLabel) {
    const plaqueTex = createCanvasSignTexture(160, 72, (ctx, w, h) => {
      ctx.fillStyle = '#0F2044';
      roundRect(ctx, 4, 4, w - 8, h - 8, 12);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 36px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(roomLabel, w / 2, h / 2 + 2);
    });
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.36, 0.82),
      [
        new THREE.MeshBasicMaterial({ map: plaqueTex }),
        new THREE.MeshBasicMaterial({ map: plaqueTex }),
        new THREE.MeshStandardMaterial({ color: 0x0F2044, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x0F2044, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x0F2044, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x0F2044, flatShading: true }),
      ],
    );
    plaque.position.set(0.05, 3.00, 0);
    g.add(plaque);
  }

  return g;
}

/**
 * Outdoor wall-mounted AC condenser box with fan grill, protective louver bars & brackets.
 */
export function createAcOutdoorUnit(seed = 680) {
  const g = new THREE.Group();
  const box = createFacetedMesh(createBeveledBoxGeometry(0.44, 0.64, 0.86, 0.02), 0xF1F5F9, {
    variance: 0.02,
    seed,
  });
  g.add(box);

  const fanGrill = createFacetedMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10), 0x334155, {
    seed: seed + 1,
  });
  fanGrill.rotation.z = Math.PI / 2;
  fanGrill.position.set(0.21, 0, -0.10);
  g.add(fanGrill);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.08, 6),
    new THREE.MeshStandardMaterial({ color: 0x94A3B8, flatShading: true }),
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.set(0.21, 0, -0.10);
  g.add(hub);

  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.14, 0.18),
    new THREE.MeshBasicMaterial({ color: 0x64748B }),
  );
  badge.position.set(0.22, 0.12, 0.24);
  g.add(badge);

  // Metal mounting L-brackets + insulated pipe conduit
  [-0.32, 0.32].forEach((bz) => {
    const br = createFacetedMesh(new THREE.BoxGeometry(0.48, 0.06, 0.06), 0x64748B, {
      seed: seed + 2,
    });
    br.position.set(-0.02, -0.35, bz);
    g.add(br);
  });

  return g;
}

/**
 * School corridor wall bulletin board (MADING) with header bar & colorful pinned posters.
 */
export function createWallNoticeBoard(seed = 690) {
  const g = new THREE.Group();
  const frame = createFacetedMesh(new THREE.BoxGeometry(0.10, 1.08, 1.60), 0x8B5A3C, {
    variance: 0.025,
    seed,
  });
  const cork = createFacetedMesh(new THREE.BoxGeometry(0.11, 0.90, 1.42), 0xDFC498, {
    variance: 0.02,
    seed: seed + 1,
  });
  const header = new THREE.Mesh(
    new THREE.BoxGeometry(0.125, 0.16, 1.10),
    new THREE.MeshBasicMaterial({ color: 0x0F2044 }),
  );
  header.position.set(0, 0.38, 0);
  g.add(frame, cork, header);

  const flyerCols = [0xFEF08A, 0xBFDBFE, 0xFBCFE8, 0xBBF7D0, 0xFED7AA];
  const flyerPos = [
    [0.08, -0.44],
    [0.06, 0.0],
    [0.08, 0.44],
    [-0.24, -0.24],
    [-0.22, 0.26],
  ];
  flyerPos.forEach(([py, pz], idx) => {
    const flyer = new THREE.Mesh(
      new THREE.BoxGeometry(0.125, 0.26, 0.26),
      new THREE.MeshBasicMaterial({ color: flyerCols[idx % flyerCols.length] }),
    );
    flyer.position.set(0, py, pz);
    g.add(flyer);
  });
  return g;
}

/**
 * Potted veranda plant (terracotta pot + soil + layered faceted shrub + optional blossoms).
 */
export function createPottedPlant(scale = 1, seed = 710, flowerHex = null) {
  const g = new THREE.Group();
  const pot = createFacetedMesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.20 * scale, 0.42 * scale, 7),
    0xC96846,
    { variance: 0.03, seed },
  );
  pot.position.y = 0.21 * scale;
  const rim = createFacetedMesh(
    new THREE.CylinderGeometry(0.32 * scale, 0.30 * scale, 0.08 * scale, 7),
    0xB65638,
    { variance: 0.02, seed: seed + 1 },
  );
  rim.position.y = 0.42 * scale;
  const bush1 = createFacetedMesh(
    new THREE.IcosahedronGeometry(0.34 * scale, 0),
    0x4FB368,
    { variance: 0.05, seed: seed + 2 },
  );
  bush1.position.y = 0.68 * scale;
  const bush2 = createFacetedMesh(
    new THREE.IcosahedronGeometry(0.24 * scale, 0),
    0x66C77A,
    { variance: 0.05, seed: seed + 3 },
  );
  bush2.position.set(0.14 * scale, 0.86 * scale, 0.08 * scale);
  g.add(pot, rim, bush1, bush2);

  if (flowerHex) {
    [
      [-0.14, 0.84, 0.12],
      [0.18, 0.98, 0.06],
      [0.02, 0.78, -0.18],
    ].forEach(([fx, fy, fz], idx) => {
      const fl = createFacetedMesh(new THREE.OctahedronGeometry(0.10 * scale, 0), flowerHex, {
        variance: 0.04,
        seed: seed + 10 + idx,
      });
      fl.position.set(fx * scale, fy * scale, fz * scale);
      g.add(fl);
    });
  }
  return g;
}

/**
 * Cozy wooden courtyard park bench (bangku taman sekolah).
 */
export function createParkBench(seed = 720) {
  const g = new THREE.Group();
  g.add(createContactShadow(2.2, 0.95, 'rect', 0.62));

  [-0.82, 0.82].forEach((lx, idx) => {
    const legF = createFacetedMesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), 0x1E293B, { seed: seed + idx });
    legF.position.set(lx, 0.23, 0.24);
    const legB = createFacetedMesh(new THREE.BoxGeometry(0.08, 0.90, 0.08), 0x1E293B, { seed: seed + 2 + idx });
    legB.position.set(lx, 0.45, -0.24);
    const bar = createFacetedMesh(new THREE.BoxGeometry(0.08, 0.06, 0.56), 0x1E293B, { seed: seed + 4 + idx });
    bar.position.set(lx, 0.44, 0);
    g.add(legF, legB, bar);
  });

  [-0.14, 0.04, 0.22].forEach((sz, idx) => {
    const slat = createFacetedMesh(new THREE.BoxGeometry(1.96, 0.055, 0.14), 0xB4784B, {
      variance: 0.03,
      seed: seed + 10 + idx,
    });
    slat.position.set(0, 0.48, sz);
    g.add(slat);
  });

  [0.68, 0.85].forEach((by, idx) => {
    const slat = createFacetedMesh(new THREE.BoxGeometry(1.96, 0.12, 0.055), 0xA66B3E, {
      variance: 0.03,
      seed: seed + 15 + idx,
    });
    slat.position.set(0, by, -0.22);
    slat.rotation.x = -0.14;
    g.add(slat);
  });

  return g;
}

/**
 * Indonesian school dual recycling trash bin pair (Organik hijau + Anorganik kuning).
 */
export function createTrashBinPair(seed = 740) {
  const g = new THREE.Group();
  g.add(createContactShadow(1.3, 0.75, 'rect', 0.58));

  const stand = createFacetedMesh(new THREE.BoxGeometry(1.12, 0.08, 0.42), 0x334155, { seed });
  stand.position.y = 0.04;
  g.add(stand);

  [
    [-0.28, 0x22C55E],
    [0.28, 0xF59E0B],
  ].forEach(([bx, col], idx) => {
    const body = createFacetedMesh(new THREE.BoxGeometry(0.42, 0.66, 0.36), col, {
      variance: 0.03,
      seed: seed + 1 + idx,
    });
    body.position.set(bx, 0.40, 0);
    const lid = createFacetedMesh(new THREE.BoxGeometry(0.46, 0.14, 0.40), col, {
      variance: 0.025,
      seed: seed + 3 + idx,
    });
    lid.position.set(bx, 0.78, 0);
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.08, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x0F172A }),
    );
    slot.position.set(bx, 0.78, 0.20);
    g.add(body, lid, slot);
  });

  return g;
}

/**
 * Cozy low-poly campus lamppost (lampu taman sekolah).
 */
export function createCampusLamp(seed = 755) {
  const g = new THREE.Group();
  g.add(createContactShadow(0.7, 0.7, 'circle', 0.55));

  const base = createFacetedMesh(new THREE.CylinderGeometry(0.14, 0.20, 0.35, 6), 0x334155, { seed });
  base.position.y = 0.175;
  const pole = createFacetedMesh(new THREE.CylinderGeometry(0.055, 0.075, 3.3, 6), 0x1E293B, {
    seed: seed + 1,
  });
  pole.position.y = 1.9;
  const lantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: 0xFEF3C7 }),
  );
  lantern.position.y = 3.65;
  const cap = createFacetedMesh(new THREE.ConeGeometry(0.32, 0.22, 6), 0x1E293B, { seed: seed + 2 });
  cap.position.y = 3.92;
  g.add(base, pole, lantern, cap);
  return g;
}

/**
 * Low-poly schoolyard basketball hoop (ring basket) for the central courtyard.
 */
export function createBasketballHoop(seed = 770) {
  const g = new THREE.Group();
  g.add(createContactShadow(1.3, 1.3, 'rect', 0.6));

  const base = createFacetedMesh(new THREE.BoxGeometry(0.95, 0.42, 0.95), 0x475569, { seed });
  base.position.y = 0.21;
  const post = createFacetedMesh(new THREE.BoxGeometry(0.16, 3.25, 0.16), 0x1E293B, { seed: seed + 1 });
  post.position.y = 1.95;
  const arm = createFacetedMesh(new THREE.BoxGeometry(0.14, 0.14, 0.95), 0x1E293B, { seed: seed + 2 });
  arm.position.set(0, 3.45, 0.45);

  const board = createFacetedMesh(new THREE.BoxGeometry(1.75, 1.12, 0.08), 0xF8FAFC, { seed: seed + 3 });
  board.position.set(0, 3.48, 0.92);
  const redBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.48, 0.095),
    new THREE.MeshBasicMaterial({ color: 0xDC2626 }),
  );
  redBox.position.set(0, 3.32, 0.92);
  const innerWhite = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.36, 0.10),
    new THREE.MeshBasicMaterial({ color: 0xF8FAFC }),
  );
  innerWhite.position.set(0, 3.32, 0.92);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.032, 5, 10),
    new THREE.MeshBasicMaterial({ color: 0xF97316 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 3.08, 1.24);

  const net = createFacetedMesh(
    new THREE.CylinderGeometry(0.24, 0.14, 0.42, 7, 1, true),
    0xFFFFFF,
    { seed: seed + 4, side: THREE.DoubleSide, castShadow: false },
  );
  net.position.set(0, 2.86, 1.24);

  g.add(base, post, arm, board, redBox, innerWhite, rim, net);
  return g;
}

/**
 * School sports ball rack with faceted orange basketballs beside the court.
 */
export function createBasketballRack(seed = 776) {
  const g = new THREE.Group();
  g.add(createContactShadow(1.3, 0.65, 'rect', 0.52));

  [-0.52, 0.52].forEach((rx, idx) => {
    const leg = createFacetedMesh(new THREE.BoxGeometry(0.06, 0.92, 0.42), 0x334155, { seed: seed + idx });
    leg.position.set(rx, 0.46, 0);
    g.add(leg);
  });
  [0.24, 0.72].forEach((ry, idx) => {
    const barF = createFacetedMesh(new THREE.BoxGeometry(1.10, 0.05, 0.05), 0x475569, { seed: seed + 4 + idx });
    barF.position.set(0, ry, 0.18);
    const barB = barF.clone();
    barB.position.z = -0.18;
    g.add(barF, barB);
  });

  // 4 orange basketballs resting on the rack
  [[-0.28, 0.40], [0.24, 0.40], [-0.26, 0.88], [0.26, 0.88]].forEach(([bx, by], idx) => {
    const ball = createFacetedMesh(new THREE.IcosahedronGeometry(0.17, 1), 0xEA580C, {
      variance: 0.04,
      seed: seed + 10 + idx,
    });
    ball.position.set(bx, by, 0);
    g.add(ball);
  });
  return g;
}

/**
 * Authentic Indonesian 2-story school outdoor concrete staircase (tangga luar lantai 2).
 */
export function createExternalStaircase(seed = 785) {
  const g = new THREE.Group();
  const steps = 12;
  const totalH = 3.85;
  const totalLen = 4.6;
  const stepH = totalH / steps;
  const stepD = totalLen / steps;

  for (let i = 0; i < steps; i++) {
    const h = stepH * (i + 1);
    const step = createFacetedMesh(new THREE.BoxGeometry(1.55, h, stepD + 0.03), 0xE2E8F0, {
      variance: 0.02,
      seed: seed + i,
    });
    step.position.set(0, h / 2, -totalLen / 2 + stepD * (i + 0.5));
    g.add(step);
  }

  const p0 = new THREE.Vector3(-0.74, 0.95, -totalLen / 2);
  const p1 = new THREE.Vector3(-0.74, totalH + 0.95, totalLen / 2);
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const rail = createFacetedMesh(new THREE.BoxGeometry(0.08, dir.length(), 0.08), 0x334155, {
    seed: seed + 20,
  });
  rail.position.copy(p0).addScaledVector(dir, 0.5);
  rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  g.add(rail);

  for (let p = 0; p < 4; p++) {
    const frac = p / 3;
    const post = createFacetedMesh(new THREE.BoxGeometry(0.07, 0.96, 0.07), 0x475569, {
      seed: seed + 25 + p,
    });
    post.position.set(-0.74, frac * totalH + 0.48, -totalLen / 2 + frac * totalLen);
    g.add(post);
  }

  return g;
}

/**
 * Authentic Indonesian School Security Post (POS SATPAM) beside the front gate.
 */
export function createSecurityPost(seed = 795) {
  const g = new THREE.Group();
  g.add(createContactShadow(3.6, 3.2, 'rect', 0.68));

  const body = createFacetedMesh(createBeveledBoxGeometry(2.8, 2.65, 2.4, 0.04), 0xFFFBF2, {
    variance: 0.02,
    seed,
  });
  body.position.y = 1.325;
  g.add(body);

  const plinth = createFacetedMesh(new THREE.BoxGeometry(2.88, 0.55, 2.48), 0xCBD5E1, {
    variance: 0.02,
    seed: seed + 1,
  });
  plinth.position.y = 0.28;
  g.add(plinth);

  const win = createSchoolWindow(1.55, 1.05, seed + 2, true);
  win.rotation.y = Math.PI / 2;
  win.position.set(0, 1.55, 1.22);
  g.add(win);

  const roof = createHipRoof(3.5, 1.05, 3.1, 0x26345E, seed + 5, 0x172142);
  roof.position.y = 2.75;
  g.add(roof);

  const signTex = createCanvasSignTexture(256, 72, (ctx, w, h) => {
    ctx.fillStyle = '#0F2044';
    roundRect(ctx, 4, 4, w - 8, h - 8, 12);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POS SATPAM', w / 2, h / 2 + 2);
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.48),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  sign.position.set(0, 2.42, 1.26);
  g.add(sign);

  return g;
}

/**
 * Indonesian roadside black-and-white painted curb block strip (kanstin/trotoar khas Indonesia).
 */
export function createSidewalkCurb(xStart, xEnd, zPos, seed = 798) {
  const g = new THREE.Group();
  const blockLen = 1.4;
  const count = Math.max(1, Math.floor((xEnd - xStart) / blockLen));
  for (let i = 0; i < count; i++) {
    const cx = xStart + (i + 0.5) * blockLen;
    const curb = createFacetedMesh(
      new THREE.BoxGeometry(blockLen - 0.02, 0.18, 0.34),
      i % 2 === 0 ? 0xF8FAFC : 0x1E293B,
      { variance: 0.015, seed: seed + i, castShadow: false },
    );
    curb.position.set(cx, 0.09, zPos);
    g.add(curb);
  }
  return g;
}

/**
 * Cozy low-poly Indonesian neighborhood house for across-the-street background depth (Scene 10).
 */
export function createNeighborHouse(wallHex, roofHex, seed = 880) {
  const g = new THREE.Group();
  g.add(createContactShadow(7.4, 6.4, 'rect', 0.65));

  const body = createFacetedMesh(createBeveledBoxGeometry(6.6, 3.6, 5.4, 0.05), wallHex, {
    variance: 0.022,
    seed,
  });
  body.position.y = 1.8;
  g.add(body);

  const roof = createHipRoof(7.6, 1.85, 6.4, roofHex, seed + 2);
  roof.position.y = 3.7;
  g.add(roof);

  const door = createSchoolDoor(seed + 10);
  door.rotation.y = -Math.PI / 2;
  door.position.set(-1.3, 0, -2.72);
  const win = createSchoolWindow(2.0, 1.35, seed + 15, true);
  win.rotation.y = -Math.PI / 2;
  win.position.set(1.2, 1.95, -2.72);
  g.add(door, win);

  return g;
}

/**
 * Detailed Low-Poly Indonesian Tree (flared trunk + rich multi-layered faceted canopy).
 * Variants: 0 = 4-tier tropical pine, 1 = 5-cluster green shade tree, 2 = flowering pink/yellow Tabebuya tree!
 */
export function createLowPolyTree(scale = 1, variant = 0, seed = 100) {
  const g = new THREE.Group();
  g.add(createContactShadow(2.6 * scale, 2.6 * scale, 'circle', 0.68));

  const trunk = createFacetedMesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.34 * scale, 1.95 * scale, 6),
    0x8B5A3C,
    { variance: 0.04, seed },
  );
  trunk.position.y = 0.98 * scale;
  g.add(trunk);

  const roots = createFacetedMesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.48 * scale, 0.36 * scale, 6),
    0x784B30,
    { variance: 0.035, seed: seed + 1 },
  );
  roots.position.y = 0.18 * scale;
  g.add(roots);

  if (variant % 3 === 0) {
    // 4-tier layered faceted tropical cypress / pine tree
    for (let i = 0; i < 4; i++) {
      const r = (1.42 - i * 0.24) * scale;
      const h = (1.38 - i * 0.12) * scale;
      const cone = createFacetedMesh(new THREE.ConeGeometry(r, h, 7), i % 2 === 0 ? 0x45A862 : 0x56B870, {
        variance: 0.055,
        seed: seed + 4 + i * 11,
      });
      cone.position.y = (1.82 + i * 0.78) * scale;
      cone.rotation.y = i * 0.55;
      g.add(cone);
    }
  } else {
    // Rich 5-cluster faceted leafy shade tree (or Indonesian blooming Tabebuya for variant 2!)
    const isBlooming = variant % 3 === 2;
    const clusters = isBlooming
      ? [
          [0, 2.55, 0, 1.15, 0x56B870],
          [0.68, 2.20, 0.34, 0.84, 0xF472B6],
          [-0.64, 2.25, -0.28, 0.82, 0x66C77A],
          [0.18, 2.22, -0.64, 0.78, 0xF9A8D4],
          [-0.24, 3.08, 0.22, 0.74, 0xF472B6],
        ]
      : [
          [0, 2.55, 0, 1.18, 0x4FB368],
          [0.68, 2.15, 0.34, 0.86, 0x66C77A],
          [-0.64, 2.22, -0.28, 0.82, 0x3D9E5C],
          [0.18, 2.20, -0.64, 0.76, 0x52B76E],
          [-0.24, 3.08, 0.22, 0.72, 0x74D184],
        ];
    clusters.forEach(([cx, cy, cz, cr, col], idx) => {
      const c = createFacetedMesh(new THREE.IcosahedronGeometry(cr * scale, 0), col, {
        variance: 0.055,
        seed: seed + 5 + idx,
      });
      c.position.set(cx * scale, cy * scale, cz * scale);
      g.add(c);
    });
  }
  return g;
}

/**
 * Rich schoolyard flower bed with beveled stone curb, dark soil, shrubs & layered blossoms.
 */
export function createFlowerBed(width, depth, seed = 200) {
  const g = new THREE.Group();
  const rand = seededRandom(seed);

  const curb = createFacetedMesh(
    createBeveledBoxGeometry(width, 0.28, depth, 0.035),
    0xE6DED2,
    { variance: 0.03, seed },
  );
  curb.position.y = 0.14;
  g.add(curb);

  const soil = createFacetedMesh(
    new THREE.BoxGeometry(width - 0.26, 0.16, depth - 0.26),
    0x6C513D,
    { variance: 0.04, seed: seed + 1, castShadow: false },
  );
  soil.position.y = 0.22;
  g.add(soil);

  const flowerColors = [0xF472B6, 0xFBBF24, 0xFB7185, 0xA78BFA, 0xFEF08A, 0xF97316];
  const bushCount = Math.max(8, Math.floor((width * depth) / 0.9));
  for (let i = 0; i < bushCount; i++) {
    const fx = (rand() - 0.5) * (width - 0.65);
    const fz = (rand() - 0.5) * (depth - 0.65);
    const bush = createFacetedMesh(
      new THREE.IcosahedronGeometry(0.28 + rand() * 0.16, 0),
      i % 2 === 0 ? 0x4CA964 : 0x5EC074,
      { variance: 0.05, seed: seed + 10 + i },
    );
    bush.position.set(fx, 0.40, fz);
    g.add(bush);

    const blossom = createFacetedMesh(
      new THREE.OctahedronGeometry(0.13, 0),
      flowerColors[i % flowerColors.length],
      { variance: 0.04, seed: seed + 50 + i },
    );
    blossom.position.set(fx, 0.63, fz);
    g.add(blossom);
  }
  return g;
}

/**
 * Trimmed low-poly garden hedge strip for framing fences and school walkways.
 */
export function createGardenHedge(length, seed = 230) {
  const g = new THREE.Group();
  const base = createFacetedMesh(
    createBeveledBoxGeometry(length, 0.62, 0.58, 0.06),
    0x45A862,
    { variance: 0.05, seed },
  );
  base.position.y = 0.31;
  g.add(base);

  const count = Math.max(2, Math.floor(length / 1.1));
  for (let i = 0; i < count; i++) {
    const px = -length / 2 + 0.55 + (i / count) * (length - 0.5);
    const puff = createFacetedMesh(new THREE.IcosahedronGeometry(0.32, 0), 0x5BC272, {
      variance: 0.05,
      seed: seed + 10 + i,
    });
    puff.position.set(px, 0.58, (i % 2 === 0 ? 1 : -1) * 0.08);
    g.add(puff);
  }
  return g;
}

/**
 * Detailed Low-Poly Indonesian Scooter/Motorbike (rims, fairing, seat, headlight, taillight, mirrors, exhaust).
 */
export function createLowPolyMotorbike(colorHex, seed = 300) {
  const g = new THREE.Group();
  g.add(createContactShadow(0.95, 1.95, 'circle', 0.65));

  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.155, 6);
  hubGeo.rotateZ(Math.PI / 2);

  [0.58, -0.56].forEach((wz, idx) => {
    const w = createFacetedMesh(wheelGeo.clone(), 0x1E293B, { variance: 0.02, seed: seed + idx });
    w.position.set(0, 0.28, wz);
    const hub = createFacetedMesh(hubGeo.clone(), 0xCBD5E1, {
      seed: seed + 10 + idx,
      metalness: 0.45,
      roughness: 0.35,
    });
    hub.position.set(0, 0.28, wz);
    g.add(w, hub);
  });

  const body = createFacetedMesh(
    createBeveledBoxGeometry(0.42, 0.34, 1.24, 0.03),
    colorHex,
    { variance: 0.035, seed: seed + 2 },
  );
  body.position.set(0, 0.56, -0.05);
  g.add(body);

  const seat = createFacetedMesh(
    createBeveledBoxGeometry(0.36, 0.14, 0.68, 0.02),
    0x273043,
    { variance: 0.02, seed: seed + 3 },
  );
  seat.position.set(0, 0.78, -0.22);
  g.add(seat);

  const front = createFacetedMesh(
    createBeveledBoxGeometry(0.40, 0.60, 0.24, 0.025),
    colorHex,
    { variance: 0.03, seed: seed + 4 },
  );
  front.position.set(0, 0.72, 0.44);
  front.rotation.x = -0.18;
  g.add(front);

  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.12, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xFEF9C3 }),
  );
  headlight.position.set(0, 0.90, 0.55);
  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.20, 0.10, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xEF4444 }),
  );
  taillight.position.set(0, 0.68, -0.68);

  const handle = createFacetedMesh(new THREE.BoxGeometry(0.64, 0.06, 0.06), 0x334155, {
    variance: 0.02,
    seed: seed + 5,
  });
  handle.position.set(0, 1.04, 0.40);

  [-0.26, 0.26].forEach((mx) => {
    const mirror = createFacetedMesh(new THREE.BoxGeometry(0.11, 0.08, 0.04), 0x1E293B, {
      seed: seed + 6,
    });
    mirror.position.set(mx, 1.15, 0.38);
    g.add(mirror);
  });

  const exhaust = createFacetedMesh(new THREE.CylinderGeometry(0.055, 0.065, 0.58, 6), 0x475569, {
    seed: seed + 7,
    metalness: 0.4,
    roughness: 0.4,
  });
  exhaust.rotation.x = Math.PI / 2 - 0.18;
  exhaust.position.set(0.24, 0.38, -0.34);

  g.add(headlight, taillight, handle, exhaust);
  return g;
}

/**
 * Detailed Low-Poly Server Rack (chassis, caster wheels, purple tech trim,
 * 7 blinking server blades, network switch, patch panel & ventilation grills).
 */
export function createServerRack(seed = 800) {
  const g = new THREE.Group();
  g.add(createContactShadow(1.38, 1.28, 'rect', 0.8));

  [[-0.36, -0.32], [0.36, -0.32], [-0.36, 0.32], [0.36, 0.32]].forEach(([wx, wz], idx) => {
    const foot = createFacetedMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 6), 0x0F172A, {
      seed: seed + 90 + idx,
    });
    foot.position.set(wx, 0.04, wz);
    g.add(foot);
  });

  const chassis = createFacetedMesh(
    createBeveledBoxGeometry(0.94, 2.04, 0.88, 0.03),
    0x1E293B,
    { variance: 0.03, seed, roughness: 0.58, metalness: 0.28 },
  );
  chassis.position.y = 1.08;
  g.add(chassis);

  [-0.48, 0.48].forEach((sx, idx) => {
    const strip = createFacetedMesh(new THREE.BoxGeometry(0.03, 1.85, 0.08), 0x6D28D9, {
      seed: seed + 95 + idx,
    });
    strip.position.set(sx, 1.08, 0.38);
    g.add(strip);
  });

  const topTrim = createFacetedMesh(
    createBeveledBoxGeometry(0.98, 0.12, 0.92, 0.02),
    0x312E81,
    { variance: 0.03, seed: seed + 1, roughness: 0.48 },
  );
  topTrim.position.y = 2.12;
  g.add(topTrim);

  [-0.22, 0.22].forEach((fx, idx) => {
    const fan = createFacetedMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 8), 0x0F172A, {
      seed: seed + 2 + idx,
    });
    fan.position.set(fx, 2.19, 0);
    g.add(fan);
  });

  const leds = [];
  for (let i = 0; i < 7; i++) {
    const blade = createFacetedMesh(
      new THREE.BoxGeometry(0.80, 0.20, 0.05),
      i === 6 ? 0x3730A3 : i === 0 ? 0x334155 : 0x263449,
      { variance: 0.025, seed: seed + 10 + i, roughness: 0.46, metalness: 0.28 },
    );
    blade.position.set(0, 0.34 + i * 0.25, 0.44);
    g.add(blade);

    for (let j = 0; j < 3; j++) {
      const ledMat = new THREE.MeshBasicMaterial({
        color: j === 0 ? 0x22C55E : j === 1 ? 0x38BDF8 : 0xA855F7,
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.02), ledMat);
      led.position.set(-0.28 + j * 0.09, 0.34 + i * 0.25, 0.472);
      g.add(led);
      leds.push({ mat: ledMat, idx: i * 3 + j });
    }

    const vent = createFacetedMesh(
      new THREE.BoxGeometry(0.32, 0.075, 0.022),
      i === 6 ? 0x38BDF8 : 0x0F172A,
      { variance: 0.01, seed: seed + 30 + i },
    );
    vent.position.set(0.18, 0.34 + i * 0.25, 0.47);
    g.add(vent);
  }

  g.userData.leds = leds;
  return g;
}

/**
 * Rich interior hardware for the Server Room (raised anti-static floor grid, UPS unit,
 * wall patch cabinet, curved CAT6 conduits, overhead cable tray, glowing floor strip & red APAR).
 */
export function createServerRoomHardware(seed = 860) {
  const g = new THREE.Group();

  // Raised anti-static tiled floor overlay
  const srTileTex = createTileGridTexture('#DBE4EE', '#94A3B8', '#E4ECF4', 6, 4, 3);
  const raisedFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(10.8, 8.2),
    new THREE.MeshStandardMaterial({ map: srTileTex, roughness: 0.65, metalness: 0.08 }),
  );
  raisedFloor.rotation.x = -Math.PI / 2;
  raisedFloor.position.set(0, 0.21, 0);
  raisedFloor.receiveShadow = true;
  g.add(raisedFloor);

  // Subtle glowing tech LED accent trim along the back server wall baseboard
  const floorLed = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.05, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x38BDF8 }),
  );
  floorLed.position.set(0, 0.24, -4.02);
  g.add(floorLed);

  // Floor-standing UPS backup unit beside main rack (generously clear of Scene 7 lineup characters)
  const ups = createFacetedMesh(createBeveledBoxGeometry(0.58, 0.96, 0.64, 0.025), 0x1E293B, {
    variance: 0.025,
    seed,
  });
  ups.position.set(-3.05, 0.66, -3.15);
  const upsLcd = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.12, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x22C55E }),
  );
  upsLcd.position.set(-3.05, 0.92, -2.82);
  g.add(ups, upsLcd);

  // Secondary wall-mounted network patch switch cabinet on right back wall
  const patchCab = createFacetedMesh(createBeveledBoxGeometry(0.88, 1.02, 0.42, 0.025), 0x1E293B, {
    variance: 0.02,
    seed: seed + 30,
  });
  patchCab.position.set(2.85, 2.25, -3.86);
  const patchLeds = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.06, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x38BDF8 }),
  );
  patchLeds.position.set(2.85, 2.52, -3.64);
  const patchLeds2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.06, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x22C55E }),
  );
  patchLeds2.position.set(2.85, 2.24, -3.64);
  g.add(patchCab, patchLeds, patchLeds2);

  // Overhead cable ladder tray running from rack to back wall + vertical drop conduit
  const trayL = createFacetedMesh(new THREE.BoxGeometry(0.06, 0.08, 2.2), 0x64748B, { seed: seed + 1 });
  trayL.position.set(-0.34, 3.35, -3.0);
  const trayR = trayL.clone();
  trayR.position.x = 0.34;
  g.add(trayL, trayR);
  for (let r = 0; r < 5; r++) {
    const rung = createFacetedMesh(new THREE.BoxGeometry(0.72, 0.04, 0.06), 0x94A3B8, {
      seed: seed + 2 + r,
    });
    rung.position.set(0, 3.34, -3.9 + r * 0.45);
    g.add(rung);
  }
  [0x38BDF8, 0x6D28D9, 0x22C55E].forEach((col, idx) => {
    const cable = createFacetedMesh(new THREE.BoxGeometry(0.10, 0.06, 2.1), col, { seed: seed + 10 + idx });
    cable.position.set(-0.18 + idx * 0.18, 3.40, -3.0);
    const drop = createFacetedMesh(new THREE.BoxGeometry(0.08, 1.15, 0.08), col, { seed: seed + 14 + idx });
    drop.position.set(-0.18 + idx * 0.18, 2.82, -2.55);
    g.add(cable, drop);
  });

  // Wall-mounted red APAR fire extinguisher on right interior wall
  const apar = createFacetedMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 8), 0xDC2626, {
    variance: 0.03,
    seed: seed + 20,
    roughness: 0.42,
  });
  apar.position.set(4.95, 1.35, -2.6);
  const aparHead = createFacetedMesh(new THREE.CylinderGeometry(0.05, 0.08, 0.14, 6), 0x1E293B, {
    seed: seed + 21,
  });
  aparHead.position.set(4.95, 1.72, -2.6);
  g.add(apar, aparHead);

  return g;
}

/**
 * Classroom ceiling lights (lampu TL) & spinning ceiling fan + Garuda crest frame helper.
 */
export function createClassroomCeilingSet(seed = 1270) {
  const g = new THREE.Group();

  // Dual recessed/hanging fluorescent light bars
  [-2.6, 2.6].forEach((lx, idx) => {
    const housing = createFacetedMesh(new THREE.BoxGeometry(0.24, 0.10, 3.2), 0xE2E8F0, {
      seed: seed + idx,
      castShadow: false,
    });
    housing.position.set(lx, 4.35, -0.6);
    const tube = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.05, 3.0),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF }),
    );
    tube.position.set(lx, 4.29, -0.6);
    g.add(housing, tube);
  });

  // Center Indonesian classroom ceiling fan (kipas angin gantung)
  const fanRod = createFacetedMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 6), 0x94A3B8, {
    seed: seed + 5,
    castShadow: false,
  });
  fanRod.position.set(0, 4.20, -0.4);
  const fanMotor = createFacetedMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 8), 0xF8FAFC, {
    seed: seed + 6,
    castShadow: false,
  });
  fanMotor.position.set(0, 3.96, -0.4);
  g.add(fanRod, fanMotor);
  for (let b = 0; b < 3; b++) {
    const ang = (b / 3) * Math.PI * 2 + 0.4;
    const blade = createFacetedMesh(new THREE.BoxGeometry(0.85, 0.025, 0.14), 0xE2E8F0, {
      seed: seed + 10 + b,
      castShadow: false,
    });
    blade.position.set(Math.cos(ang) * 0.46, 3.95, -0.4 + Math.sin(ang) * 0.46);
    blade.rotation.y = -ang;
    g.add(blade);
  }

  return g;
}

/**
 * Recognizable 3D School WiFi Access Point / Router with dual antennas, glowing status LEDs,
 * and a large pulsing 3D WiFi Signal Arc Icon hovering above it so WiFi clearly looks ON!
 */
export function createWifiAccessPoint(scale = 1, seed = 980) {
  const g = new THREE.Group();

  // Mounting mast & base bracket
  const mast = createFacetedMesh(new THREE.CylinderGeometry(0.08, 0.10, 0.75, 6), 0x334155, {
    seed,
  });
  mast.position.y = 0.35;
  g.add(mast);

  // Sleek white enterprise WiFi router chassis with dark navy front strip
  const body = createFacetedMesh(createBeveledBoxGeometry(1.55, 0.36, 0.92, 0.04), 0xF8FAFC, {
    variance: 0.02,
    seed: seed + 1,
  });
  body.position.y = 0.85;
  const frontBand = createFacetedMesh(new THREE.BoxGeometry(1.42, 0.16, 0.06), 0x0F2044, {
    seed: seed + 2,
  });
  frontBand.position.set(0, 0.85, 0.46);
  g.add(body, frontBand);

  // Dual angled WiFi antennas on left & right (bold & instantly recognizable from aerial camera)
  [-0.58, 0.58].forEach((ax, idx) => {
    const ant = createFacetedMesh(new THREE.CylinderGeometry(0.055, 0.075, 1.35, 6), 0x1E293B, {
      seed: seed + 5 + idx,
    });
    ant.position.set(ax, 1.56, -0.14);
    ant.rotation.z = idx === 0 ? 0.24 : -0.24;
    const tip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshBasicMaterial({ color: 0x38BDF8 }),
    );
    tip.position.set(ax + (idx === 0 ? -0.16 : 0.16), 2.22, -0.14);
    g.add(ant, tip);
  });

  // 3 bright glowing status LEDs on router front (Power green, WiFi cyan, 5G purple)
  const leds = [];
  const ledColors = [0x22C55E, 0x38BDF8, 0xA855F7];
  ledColors.forEach((col, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: col });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.04), mat);
    led.position.set(-0.36 + i * 0.36, 0.85, 0.50);
    g.add(led);
    leds.push({ mat, baseColor: col, idx: i });
  });

  // Prominent glowing 3D WiFi Signal Icon (bottom dot + 3 concentric luminous arcs) right above the router!
  const iconGroup = new THREE.Group();
  iconGroup.position.set(0, 1.55, 0.05);

  const dotMat = new THREE.MeshBasicMaterial({ color: 0x38BDF8 });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), dotMat);
  iconGroup.add(dot);

  const arcs = [];
  const arcConfigs = [
    { r: 0.62, tube: 0.10, col: 0x38BDF8 },
    { r: 1.08, tube: 0.11, col: 0x8B5CF6 },
    { r: 1.54, tube: 0.11, col: 0x22C55E },
  ];
  arcConfigs.forEach((cfg, idx) => {
    // 110-degree upward curved arc centered at +Y (PI/2)
    const arcGeo = new THREE.TorusGeometry(cfg.r, cfg.tube, 6, 20, Math.PI * 0.62);
    const arcMat = new THREE.MeshBasicMaterial({
      color: cfg.col,
      transparent: true,
      opacity: 0.95,
    });
    const arcMesh = new THREE.Mesh(arcGeo, arcMat);
    arcMesh.rotation.z = Math.PI * 0.19; // Centers the 0.62*PI arc symmetrically pointing UP!
    iconGroup.add(arcMesh);
    arcs.push({ mesh: arcMesh, mat: arcMat, idx });
  });

  g.add(iconGroup);
  g.scale.setScalar(scale);
  g.userData = { leds, arcs, dotMat, iconGroup };
  return g;
}

/**
 * Low-poly swivel office/meeting chair (kursi rapat & ruang guru) sized cleanly for seated chibis.
 */
export function createMeetingChair(seatColor = 0x334155, seed = 1010) {
  const g = new THREE.Group();

  // Base pedestal + 4 star legs
  const post = createFacetedMesh(new THREE.CylinderGeometry(0.05, 0.06, 0.34, 6), 0x1E293B, {
    seed,
  });
  post.position.y = 0.21;
  g.add(post);

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = createFacetedMesh(new THREE.BoxGeometry(0.42, 0.055, 0.065), 0x1E293B, {
      seed: seed + 1 + i,
    });
    leg.position.set(Math.cos(ang) * 0.18, 0.05, Math.sin(ang) * 0.18);
    leg.rotation.y = -ang;
    g.add(leg);
  }

  // Wide cushioned armless seat + cleanly offset backrest (zero arm/hijab/skirt clipping for seated chibis!)
  const seat = createFacetedMesh(createBeveledBoxGeometry(0.66, 0.085, 0.58, 0.02), seatColor, {
    variance: 0.025,
    seed: seed + 6,
  });
  seat.position.set(0, 0.40, 0.02);

  const spine = createFacetedMesh(new THREE.BoxGeometry(0.10, 0.34, 0.06), 0x1E293B, {
    seed: seed + 8,
  });
  spine.position.set(0, 0.56, -0.29);

  const backrest = createFacetedMesh(createBeveledBoxGeometry(0.56, 0.46, 0.08, 0.02), seatColor, {
    variance: 0.025,
    seed: seed + 7,
  });
  backrest.position.set(0, 0.72, -0.31);
  backrest.rotation.x = -0.10;

  g.add(seat, spine, backrest);
  return g;
}

/**
 * Crisp open silver/navy laptop with glowing screen texture (Dapodik, e-Rapor, or Live CBT Scores).
 */
export function createOpenLaptop(screenTex = null, seed = 1030) {
  const g = new THREE.Group();

  const base = createFacetedMesh(new THREE.BoxGeometry(0.76, 0.038, 0.50), 0x94A3B8, {
    variance: 0.015,
    seed,
  });
  base.position.y = 0.02;
  const keyboard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.32),
    new THREE.MeshBasicMaterial({ color: 0x334155 }),
  );
  keyboard.rotation.x = -Math.PI / 2;
  keyboard.position.set(0, 0.041, 0.02);

  const lid = createFacetedMesh(new THREE.BoxGeometry(0.76, 0.52, 0.036), 0x1E293B, {
    variance: 0.015,
    seed: seed + 1,
  });
  lid.position.set(0, 0.26, -0.24);
  lid.rotation.x = -0.18;

  const screenMat = screenTex
    ? new THREE.MeshBasicMaterial({ map: screenTex })
    : new THREE.MeshBasicMaterial({ color: 0x38BDF8 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.44), screenMat);
  screen.position.set(0, 0.26, -0.215);
  screen.rotation.x = -0.18;

  g.add(base, keyboard, lid, screen);
  return g;
}

