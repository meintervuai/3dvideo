import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createCanvasSignTexture,
  createContactShadow,
  createFacetedMesh,
  createSkyDome,
  createTileGridTexture,
  roundRect,
  seededRandom,
} from './lowPolyUtils.js';

import {
  createAcOutdoorUnit,
  createBasketballHoop,
  createBasketballRack,
  createCampusLamp,
  createClassroomCeilingSet,
  createExternalStaircase,
  createFlowerBed,
  createGardenHedge,
  createHipRoof,
  createLowPolyMotorbike,
  createLowPolyTree,
  createMeetingChair,
  createNeighborHouse,
  createOpenLaptop,
  createParkBench,
  createPottedPlant,
  createSchoolDoor,
  createSchoolWindow,
  createSecurityPost,
  createServerRack,
  createServerRoomHardware,
  createSidewalkCurb,
  createTrashBinPair,
  createWallNoticeBoard,
  createWifiAccessPoint,
} from './campusProps.js';

export { createServerRack };

/**
 * Reusable Cozy Low-Poly School Campus & Interior Rooms Module
 * ------------------------------------------------------------
 * 1 world unit = 1 meter (realistic proportions vs ~1.55m chibi students & ~1.72m adults).
 * All indoor rooms are placed well within z <= 65 (guaranteed z <= 120 camera limit!).
 */

/**
 * Creates a faceted low-poly cloud cluster.
 */
export function createLowPolyCloud(scale = 1, seed = 900) {
  const g = new THREE.Group();
  const puffs = [
    [0, 0, 0, 1.4],
    [-1.2, -0.15, 0.2, 1.05],
    [1.25, -0.1, -0.15, 1.12],
    [-0.55, 0.55, -0.25, 0.95],
    [0.65, 0.5, 0.25, 0.98],
    [0, -0.32, 0.65, 0.85],
  ];
  puffs.forEach(([x, y, z, r], idx) => {
    const mesh = createFacetedMesh(
      new THREE.IcosahedronGeometry(r * scale, 1),
      0xF8FAFC,
      { variance: 0.025, seed: seed + idx * 7, roughness: 0.94 },
    );
    mesh.position.set(x * scale, y * scale, z * scale);
    mesh.scale.set(1.15, 0.78, 0.95);
    g.add(mesh);
  });
  return g;
}

/**
 * Builds the entire school campus, internet cloud + ISP tower,
 * 2nd-floor home room, and meeting room.
 * Returns handles to animated props and interactive scene stations.
 */
export function createSchoolCampusEnvironment(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // Sky dome & warm-to-cool fog + animated Sun Orb for Scene 2 Pagi -> Siang -> Sore timelapse
  const sky = createSkyDome(300);
  root.add(sky);

  const daySunGroup = new THREE.Group();
  const sunCoreMat = new THREE.MeshBasicMaterial({ color: 0xFDE047 });
  const sunCore = new THREE.Mesh(new THREE.IcosahedronGeometry(1.18, 1), sunCoreMat);
  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xFDBA74,
    transparent: true,
    opacity: 0.30,
  });
  const sunHalo = new THREE.Mesh(new THREE.IcosahedronGeometry(1.88, 1), sunHaloMat);
  daySunGroup.add(sunCore, sunHalo);
  daySunGroup.visible = false;
  root.add(daySunGroup);

  // --- EXTENDED GROUND TERRAIN (No floating void!) ---
  const meadow = createFacetedMesh(
    new THREE.PlaneGeometry(340, 340, 28, 28),
    0xA3DA83,
    { variance: 0.032, seed: 12, roughness: 0.96, castShadow: false },
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.04;
  root.add(meadow);

  // Two-layer rolling tropical mountains & hillside pines around far horizon
  const midHillSpots = [
    [-75, -68, 28, 10],
    [-25, -82, 36, 12],
    [45, -76, 32, 11],
    [88, -32, 26, 9],
    [-88, 12, 27, 9],
  ];
  midHillSpots.forEach(([hx, hz, r, h], idx) => {
    const hill = createFacetedMesh(new THREE.ConeGeometry(r, h, 7), 0x86CC70, {
      variance: 0.045,
      seed: 20 + idx,
      castShadow: false,
    });
    hill.position.set(hx, h * 0.42 - 0.1, hz);
    root.add(hill);
  });

  const farMountainSpots = [
    [-110, -115, 48, 22],
    [-45, -128, 56, 26],
    [35, -124, 52, 24],
    [108, -108, 46, 20],
  ];
  farMountainSpots.forEach(([mx, mz, r, h], idx) => {
    const mtn = createFacetedMesh(new THREE.ConeGeometry(r, h, 8), 0x7EC088, {
      variance: 0.035,
      seed: 26 + idx,
      castShadow: false,
    });
    mtn.position.set(mx, h * 0.44 - 0.1, mz);
    root.add(mtn);
  });

  // Cozy floating background sky clouds (well clear of headlines & hero Internet cloud)
  [
    [-46, 29, -56, 1.55],
    [42, 31, -52, 1.75],
    [-58, 26, 12, 1.4],
    [54, 28, 18, 1.5],
    [8, 34, -74, 1.9],
  ].forEach(([cx, cy, cz, sc], idx) => {
    const cl = createLowPolyCloud(sc, 960 + idx * 17);
    cl.position.set(cx, cy, cz);
    cl.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    root.add(cl);
  });

  // Campus main base pad (paved warm stone with subtle architectural paving block lines)
  const pavingTex = createTileGridTexture('#EFEAE0', '#DDD5C7', '#F4F0E7', 6, 14, 12);
  const campusBase = new THREE.Mesh(
    new THREE.BoxGeometry(58, 0.14, 52),
    new THREE.MeshStandardMaterial({ map: pavingTex, roughness: 0.92, metalness: 0.02 }),
  );
  campusBase.position.set(0, -0.07, 0);
  campusBase.receiveShadow = true;
  root.add(campusBase);

  // Asphalt road outside front gate (z = 26.4..34.0) + Indonesian black/white sidewalk curbs (kanstin)
  const road = createFacetedMesh(new THREE.BoxGeometry(160, 0.08, 7.6), 0x4E5A6C, {
    variance: 0.022,
    seed: 31,
    castShadow: false,
  });
  road.position.set(0, -0.02, 30.2);
  root.add(road);
  root.add(createSidewalkCurb(-42, -5.2, 26.3, 801));
  root.add(createSidewalkCurb(5.2, 42, 26.3, 825));
  root.add(createSidewalkCurb(-42, 42, 34.1, 850));

  // Cozy Indonesian neighborhood houses across the street (clear of indoor rooms at x=0, x=22, x=-34)
  [
    [-17.5, 41.5, 0xFFF7E6, 0xD96B4F, 0],
    [10.8, 41.2, 0xF0F7F4, 0xC85A3F, 0.05],
    [35.5, 42.0, 0xFEF3C7, 0x475569, -0.08],
  ].forEach(([nx, nz, wCol, rCol, rotY], idx) => {
    const house = createNeighborHouse(wCol, rCol, 880 + idx * 20);
    house.position.set(nx, 0, nz);
    house.rotation.y = rotY;
    root.add(house);
  });

  // Road dashes + school gate zebra crosswalk (zebra cross)
  for (let rx = -60; rx <= 60; rx += 6) {
    if (Math.abs(rx) < 4.5) continue;
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.02, 0.25),
      new THREE.MeshBasicMaterial({ color: 0xF8FAFC }),
    );
    dash.position.set(rx, 0.03, 30.2);
    root.add(dash);
  }
  for (let zx = -3.0; zx <= 3.0; zx += 1.0) {
    const zebra = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.025, 5.2),
      new THREE.MeshBasicMaterial({ color: 0xF8FAFC }),
    );
    zebra.position.set(zx, 0.032, 30.2);
    root.add(zebra);
  }

  // --- CENTRAL COURTYARD (LAPANGAN UPACARA & BASKET SEKOLAH) ---
  const courtyard = createFacetedMesh(new THREE.BoxGeometry(26, 0.06, 23), 0xD9E3EE, {
    variance: 0.02,
    seed: 35,
    castShadow: false,
  });
  courtyard.position.set(0, 0.01, 2.5);
  root.add(courtyard);

  const courtBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(23.2, 20.2),
    new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.9 }),
  );
  courtBorder.rotation.x = -Math.PI / 2;
  courtBorder.position.set(0, 0.055, 2.5);
  courtBorder.receiveShadow = true;
  root.add(courtBorder);

  const courtInner = new THREE.Mesh(
    new THREE.PlaneGeometry(22.6, 19.6),
    new THREE.MeshStandardMaterial({ color: 0xD0DFEE, roughness: 0.88 }),
  );
  courtInner.rotation.x = -Math.PI / 2;
  courtInner.position.set(0, 0.062, 2.5);
  courtInner.receiveShadow = true;
  root.add(courtInner);

  // Full Basketball Court Markings (half-court line, center circle, painted free-throw keys & circles)
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.85 });
  const keyFillMat = new THREE.MeshStandardMaterial({ color: 0xB8CDE3, roughness: 0.88 });
  const midLine = new THREE.Mesh(new THREE.PlaneGeometry(22.5, 0.16), lineMat);
  midLine.rotation.x = -Math.PI / 2;
  midLine.position.set(0, 0.070, 2.5);
  midLine.receiveShadow = true;

  const centerFill = new THREE.Mesh(new THREE.CircleGeometry(2.34, 24), keyFillMat);
  centerFill.rotation.x = -Math.PI / 2;
  centerFill.position.set(0, 0.068, 2.5);
  centerFill.receiveShadow = true;
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(2.34, 2.52, 24), lineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(0, 0.072, 2.5);
  centerCircle.receiveShadow = true;
  root.add(midLine, centerFill, centerCircle);

  // Free-throw key boxes on North & South court ends
  [-5.6, 10.6].forEach((kz) => {
    const keyBox = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4), keyFillMat);
    keyBox.rotation.x = -Math.PI / 2;
    keyBox.position.set(0, 0.067, kz);
    keyBox.receiveShadow = true;
    const keyEdge = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.14), lineMat);
    keyEdge.rotation.x = -Math.PI / 2;
    keyEdge.position.set(0, 0.071, kz + (kz < 2.5 ? 1.7 : -1.7));
    keyEdge.receiveShadow = true;
    root.add(keyBox, keyEdge);
  });

  // Two low-poly basketball hoops + sports ball rack at courtyard edges
  const hoopSouth = createBasketballHoop(771);
  hoopSouth.position.set(0, 0, 13.0);
  hoopSouth.rotation.y = Math.PI;
  const hoopEast = createBasketballHoop(772);
  hoopEast.position.set(11.8, 0, 2.5);
  hoopEast.rotation.y = -Math.PI / 2;
  const ballRack = createBasketballRack(776);
  ballRack.position.set(2.8, 0, 13.3);
  ballRack.rotation.y = -0.2;
  root.add(hoopSouth, hoopEast, ballRack);

  // Cozy campus benches, dual recycling trash bins, flowering pots & garden lampposts around courtyard edges
  const benchPositions = [
    [-11.8, 12.2, 0.0],
    [10.2, -10.8, 0.0],
    [-4.5, 16.2, Math.PI],
  ];
  benchPositions.forEach(([bx, bz, bry], idx) => {
    const b = createParkBench(720 + idx * 10);
    b.position.set(bx, 0, bz);
    b.rotation.y = bry;
    root.add(b);
  });

  [
    [-11.8, -11.5, 0.2],
    [11.8, 12.5, -0.5],
    [-11.8, 15.8, Math.PI],
  ].forEach(([tx, tz, tryRot], idx) => {
    const bin = createTrashBinPair(740 + idx * 5);
    bin.position.set(tx, 0, tz);
    bin.rotation.y = tryRot;
    root.add(bin);
  });

  // Flowering bougainvillea pots accenting flagpole & main entrance walkway
  [
    [-9.5, -10.4, 0xEC4899],
    [-5.7, -10.4, 0xF472B6],
    [-3.4, 23.8, 0xEC4899],
    [3.4, 23.8, 0xF59E0B],
  ].forEach(([px, pz, flCol], idx) => {
    const pot = createPottedPlant(1.12, 760 + idx * 6, flCol);
    pot.position.set(px, 0, pz);
    root.add(pot);
  });

  // Trimmed garden hedges along inner front fence & north wall
  [
    [-16.0, 24.3, 14.0, 0],
    [16.0, 24.3, 14.0, 0],
    [-18.0, -24.1, 14.0, 0],
    [18.0, -24.1, 14.0, 0],
  ].forEach(([hx, hz, len, rotY], idx) => {
    const hedge = createGardenHedge(len, 230 + idx * 15);
    hedge.position.set(hx, 0, hz);
    hedge.rotation.y = rotY;
    root.add(hedge);
  });

  [
    [-12.6, 13.8],
    [12.6, 13.8],
    [-12.6, -13.2],
    [12.6, -13.2],
    [-5.6, 22.8],
    [5.6, 22.8],
  ].forEach(([lx, lz], idx) => {
    const lamp = createCampusLamp(755 + idx * 4);
    lamp.position.set(lx, 0, lz);
    root.add(lamp);
  });

  // --- FLAGPOLE (TIANG BENDERA — 3-tier ceremonial podium, front-left of north courtyard) ---
  const flagGroup = new THREE.Group();
  flagGroup.position.set(-7.6, 0, -10.4);
  root.add(flagGroup);

  const plinth0 = createFacetedMesh(new THREE.BoxGeometry(2.9, 0.22, 2.9), 0xCBD5E1, {
    variance: 0.02,
    seed: 39,
  });
  plinth0.position.y = 0.11;
  const plinth1 = createFacetedMesh(new THREE.BoxGeometry(2.15, 0.28, 2.15), 0xE2E8F0, {
    variance: 0.02,
    seed: 40,
  });
  plinth1.position.y = 0.36;
  const plinth2 = createFacetedMesh(new THREE.BoxGeometry(1.35, 0.28, 1.35), 0xF8FAFC, {
    variance: 0.02,
    seed: 41,
  });
  plinth2.position.y = 0.64;
  const pole = createFacetedMesh(new THREE.CylinderGeometry(0.06, 0.095, 10.2, 6), 0xF8FAFC, {
    variance: 0.015,
    seed: 42,
    metalness: 0.3,
    roughness: 0.45,
  });
  pole.position.y = 5.65;
  const finial = createFacetedMesh(new THREE.OctahedronGeometry(0.20, 0), 0xF59E0B, {
    variance: 0.02,
    seed: 43,
    metalness: 0.4,
    roughness: 0.35,
  });
  finial.position.y = 10.85;
  flagGroup.add(plinth0, plinth1, plinth2, pole, finial);

  const flagCloth = new THREE.Group();
  flagCloth.position.set(0.08, 9.75, 0);
  const redHalf = createFacetedMesh(new THREE.BoxGeometry(2.05, 0.58, 0.05), 0xDC2626, {
    variance: 0.03,
    seed: 44,
  });
  redHalf.position.set(1.02, 0.29, 0);
  const whiteHalf = createFacetedMesh(new THREE.BoxGeometry(2.05, 0.58, 0.05), 0xFFFFFF, {
    variance: 0.015,
    seed: 45,
  });
  whiteHalf.position.set(1.02, -0.29, 0);
  flagCloth.add(redHalf, whiteHalf);
  flagGroup.add(flagCloth);

  // --- 3 COMPUTER LABS BUILDING (WEST WING: LAB 1, LAB 2, LAB 3) ---
  const labWing = new THREE.Group();
  labWing.position.set(-19.5, 0, -1.0);
  root.add(labWing);
  labWing.add(createContactShadow(12.2, 26.8, 'rect', 0.85));

  const labDeck = createFacetedMesh(new THREE.BoxGeometry(12.2, 0.24, 25.4), 0xD8D2C7, {
    variance: 0.02,
    seed: 49,
  });
  labDeck.position.set(1.0, 0.12, 0);
  labWing.add(labDeck);

  const labBody = createFacetedMesh(
    createBeveledBoxGeometry(9.6, 4.35, 25.0, 0.06),
    0xFFFBF2,
    { variance: 0.022, seed: 50 },
  );
  labBody.position.y = 2.28;
  labWing.add(labBody);

  const labPlinth = createFacetedMesh(new THREE.BoxGeometry(9.72, 0.68, 25.12), 0xCBD5E1, {
    variance: 0.02,
    seed: 501,
  });
  labPlinth.position.y = 0.48;
  labWing.add(labPlinth);

  const labRoof = createHipRoof(10.8, 2.35, 26.2, 0xD96B4F, 51, 0xB8523A);
  labRoof.position.y = 4.55;
  labWing.add(labRoof);

  const porchRoof = createFacetedMesh(new THREE.BoxGeometry(2.4, 0.18, 24.8), 0xC95F45, {
    variance: 0.03,
    seed: 52,
  });
  porchRoof.position.set(5.75, 3.65, 0);
  porchRoof.rotation.z = -0.14;
  labWing.add(porchRoof);

  const porchTrim = createFacetedMesh(new THREE.BoxGeometry(0.14, 0.24, 24.85), 0xF8FAFC, {
    variance: 0.015,
    seed: 53,
  });
  porchTrim.position.set(6.9, 3.48, 0);
  labWing.add(porchTrim);

  for (let cz = -11; cz <= 11; cz += 4.4) {
    const col = createFacetedMesh(new THREE.BoxGeometry(0.26, 3.35, 0.26), 0xF8FAFC, {
      variance: 0.02,
      seed: 55 + cz,
    });
    col.position.set(6.65, 1.85, cz);
    const colBase = createFacetedMesh(new THREE.BoxGeometry(0.38, 0.48, 0.38), 0x94A3B8, {
      variance: 0.02,
      seed: 56 + cz,
    });
    colBase.position.set(6.65, 0.44, cz);
    labWing.add(col, colBase);
  }

  const labSignMeshes = [];
  const labOffsetsZ = [-7.8, 0.0, 7.8];
  labOffsetsZ.forEach((lz, i) => {
    const label = `LAB ${i + 1}`;
    const signTex = createCanvasSignTexture(256, 96, (ctx, w, h) => {
      ctx.fillStyle = '#0F2044';
      roundRect(ctx, 4, 4, w - 8, h - 8, 18);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 48px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, h / 2 + 2);
    });
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.88, 2.45),
      [
        new THREE.MeshBasicMaterial({ map: signTex }),
        new THREE.MeshStandardMaterial({ color: 0x0F2044, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x0F2044, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x0F2044, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x0F2044, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x0F2044, flatShading: true }),
      ],
    );
    signBoard.position.set(6.98, 3.88, lz);
    labWing.add(signBoard);
    labSignMeshes.push(signBoard);

    const door = createSchoolDoor(60 + i * 5);
    door.position.set(4.84, 0.24, lz - 2.1);
    labWing.add(door);

    const labWin = createSchoolWindow(3.8, 1.8, 65 + i, true);
    labWin.position.set(4.82, 2.25, lz + 1.15);
    labWing.add(labWin);

    // Outdoor AC condenser unit & corridor potted plant beside each computer lab
    const acOut = createAcOutdoorUnit(680 + i * 4);
    acOut.position.set(5.05, 3.05, lz - 3.6);
    labWing.add(acOut);

    const pot = createPottedPlant(0.95, 710 + i * 5, i % 2 === 0 ? 0xF472B6 : 0xFBBF24);
    pot.position.set(6.2, 0.24, lz + 3.4);
    labWing.add(pot);

    // Visible interior computer lab PCs (dark bezels + bright blue CBT screens + keyboard stands)
    for (let m = 0; m < 3; m++) {
      const mx = lz + 0.05 + m * 1.08;
      const monFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.44, 0.58),
        new THREE.MeshBasicMaterial({ color: 0x0F172A }),
      );
      monFrame.position.set(4.92, 1.92, mx);
      const monScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.068, 0.34, 0.48),
        new THREE.MeshBasicMaterial({ color: m % 2 === 0 ? 0xE0F2FE : 0xEDE9FE }),
      );
      monScreen.position.set(4.925, 1.94, mx);
      labWing.add(monFrame, monScreen);
    }
  });

  // Corridor notice boards (MADING SEKOLAH) between labs + front concrete steps
  [-3.9, 3.9].forEach((mz, idx) => {
    const mading = createWallNoticeBoard(690 + idx * 5);
    mading.position.set(4.85, 2.05, mz);
    labWing.add(mading);
  });
  const labStep = createFacetedMesh(new THREE.BoxGeometry(0.42, 0.14, 24.8), 0xCBD5E1, {
    variance: 0.02,
    seed: 502,
  });
  labStep.position.set(7.25, 0.07, 0);
  labWing.add(labStep);

  // --- 2-STORY CLASSROOM BUILDING (EAST WING) ---
  const classWing = new THREE.Group();
  classWing.position.set(20.0, 0, -1.0);
  root.add(classWing);
  classWing.add(createContactShadow(12.2, 26.8, 'rect', 0.85));

  const classDeck = createFacetedMesh(new THREE.BoxGeometry(12.2, 0.24, 25.4), 0xD8D2C7, {
    variance: 0.02,
    seed: 69,
  });
  classDeck.position.set(-1.0, 0.12, 0);
  classWing.add(classDeck);

  const classBody = createFacetedMesh(
    createBeveledBoxGeometry(9.6, 7.5, 25.0, 0.06),
    0xFFF9EE,
    { variance: 0.022, seed: 70 },
  );
  classBody.position.y = 3.87;
  classWing.add(classBody);

  const classPlinth = createFacetedMesh(new THREE.BoxGeometry(9.72, 0.72, 25.12), 0xCBD5E1, {
    variance: 0.02,
    seed: 701,
  });
  classPlinth.position.y = 0.52;
  classWing.add(classPlinth);

  const floorBand = createFacetedMesh(new THREE.BoxGeometry(11.8, 0.34, 25.2), 0xE6DED2, {
    variance: 0.02,
    seed: 71,
  });
  floorBand.position.set(-0.95, 3.92, 0);
  classWing.add(floorBand);

  const railWall = createFacetedMesh(new THREE.BoxGeometry(0.16, 0.82, 24.8), 0xF8FAFC, {
    variance: 0.02,
    seed: 72,
  });
  railWall.position.set(-6.68, 4.48, 0);
  const railCap = createFacetedMesh(new THREE.BoxGeometry(0.24, 0.10, 24.9), 0x334155, {
    variance: 0.02,
    seed: 721,
  });
  railCap.position.set(-6.68, 4.92, 0);
  classWing.add(railWall, railCap);

  for (let cz = -11; cz <= 11; cz += 4.4) {
    const col = createFacetedMesh(new THREE.BoxGeometry(0.28, 7.45, 0.28), 0xF8FAFC, {
      variance: 0.02,
      seed: 725 + cz,
    });
    col.position.set(-6.65, 3.85, cz);
    const colBase = createFacetedMesh(new THREE.BoxGeometry(0.40, 0.48, 0.40), 0x94A3B8, {
      variance: 0.02,
      seed: 726 + cz,
    });
    colBase.position.set(-6.65, 0.44, cz);
    classWing.add(col, colBase);
  }

  // Authentic outdoor concrete staircase on south end connecting Floor 1 -> Floor 2
  const extStairs = createExternalStaircase(785);
  extStairs.position.set(-5.7, 0.24, 10.2);
  classWing.add(extStairs);

  const classRoof = createHipRoof(13.2, 2.75, 26.6, 0xD97757, 73, 0xB8523A);
  classRoof.position.set(-0.9, 7.72, 0);
  classWing.add(classRoof);

  const roomLabels = [
    ['X-A', 'X-B', 'XI-A'],
    ['XI-B', 'XII-A', 'XII-B'],
  ];
  for (let fl = 0; fl < 2; fl++) {
    const wy = fl === 0 ? 2.2 : 5.75;
    const dy = fl === 0 ? 0.24 : 4.08;
    for (let bay = -1; bay <= 1; bay++) {
      const bz = bay * 7.8;
      const cWin = createSchoolWindow(3.4, 1.65, 740 + fl * 10 + bay, true);
      cWin.rotation.y = Math.PI;
      cWin.position.set(-4.82, wy, bz + 1.0);
      classWing.add(cWin);

      const cDoor = createSchoolDoor(760 + fl * 10 + bay, roomLabels[fl][bay + 1]);
      cDoor.rotation.y = Math.PI;
      cDoor.position.set(-4.84, dy, bz - 2.0);
      classWing.add(cDoor);

      if (fl === 0) {
        const cPot = createPottedPlant(0.88, 730 + bay * 5);
        cPot.position.set(-6.15, 0.24, bz + 3.4);
        classWing.add(cPot);
      }
    }
  }

  // --- DEDICATED SERVER ROOM PAVILION (NORTH, WIDE DOUBLE DOORS) ---
  const serverRoom = new THREE.Group();
  serverRoom.position.set(0, 0, -19.5);
  root.add(serverRoom);
  serverRoom.add(createContactShadow(12.6, 10.0, 'rect', 0.85));

  const srFloor = createFacetedMesh(new THREE.BoxGeometry(11.6, 0.20, 9.0), 0xE2E8F0, {
    variance: 0.02,
    seed: 80,
  });
  srFloor.position.y = 0.10;
  serverRoom.add(srFloor);

  const srBack = createFacetedMesh(new THREE.BoxGeometry(11.4, 4.6, 0.36), 0xFFFBF5, {
    variance: 0.02,
    seed: 81,
  });
  srBack.position.set(0, 2.35, -4.25);
  serverRoom.add(srBack);

  const srAccentPanel = createFacetedMesh(new THREE.BoxGeometry(6.6, 3.4, 0.12), 0x1E294B, {
    variance: 0.025,
    seed: 82,
  });
  srAccentPanel.position.set(0, 2.3, -4.02);
  serverRoom.add(srAccentPanel);

  const srLeft = createFacetedMesh(new THREE.BoxGeometry(0.36, 4.6, 8.8), 0xFFFBF5, {
    variance: 0.02,
    seed: 83,
  });
  srLeft.position.set(-5.52, 2.35, 0);
  const srRight = createFacetedMesh(new THREE.BoxGeometry(0.36, 4.6, 8.8), 0xFFFBF5, {
    variance: 0.02,
    seed: 84,
  });
  srRight.position.set(5.52, 2.35, 0);
  serverRoom.add(srLeft, srRight);

  const srFrontL = createFacetedMesh(new THREE.BoxGeometry(3.4, 4.6, 0.36), 0xFFFBF5, {
    variance: 0.02,
    seed: 85,
  });
  srFrontL.position.set(-3.95, 2.35, 4.25);
  const srFrontR = createFacetedMesh(new THREE.BoxGeometry(3.4, 4.6, 0.36), 0xFFFBF5, {
    variance: 0.02,
    seed: 86,
  });
  srFrontR.position.set(3.95, 2.35, 4.25);

  [-3.95, 3.95].forEach((fx, idx) => {
    const fPlinth = createFacetedMesh(new THREE.BoxGeometry(3.45, 0.68, 0.42), 0xCBD5E1, {
      variance: 0.02,
      seed: 860 + idx,
    });
    fPlinth.position.set(fx, 0.48, 4.25);
    const fWin = createSchoolWindow(1.85, 1.55, 865 + idx);
    fWin.rotation.y = Math.PI / 2;
    fWin.position.set(fx, 2.35, 4.38);
    serverRoom.add(fPlinth, fWin);
  });

  const srLintel = createFacetedMesh(new THREE.BoxGeometry(5.1, 1.38, 0.44), 0x1E294B, {
    variance: 0.025,
    seed: 87,
  });
  srLintel.position.set(0, 3.96, 4.25);
  serverRoom.add(srFrontL, srFrontR, srLintel);

  const srDoorLeftPivot = new THREE.Group();
  srDoorLeftPivot.position.set(-2.25, 0.20, 4.25);
  const srDoorL = createFacetedMesh(new THREE.BoxGeometry(2.15, 3.05, 0.14), 0x4C1D95, {
    variance: 0.03,
    seed: 88,
  });
  srDoorL.position.set(1.075, 1.525, 0);
  const srDoorLGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.45, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xBAE6FD, roughness: 0.2, flatShading: true }),
  );
  srDoorLGlass.position.set(1.075, 1.98, 0);
  srDoorLeftPivot.add(srDoorL, srDoorLGlass);
  serverRoom.add(srDoorLeftPivot);

  const srDoorRightPivot = new THREE.Group();
  srDoorRightPivot.position.set(2.25, 0.20, 4.25);
  const srDoorR = createFacetedMesh(new THREE.BoxGeometry(2.15, 3.05, 0.14), 0x4C1D95, {
    variance: 0.03,
    seed: 89,
  });
  srDoorR.position.set(-1.075, 1.525, 0);
  const srDoorRGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.45, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xBAE6FD, roughness: 0.2, flatShading: true }),
  );
  srDoorRGlass.position.set(-1.075, 1.98, 0);
  srDoorRightPivot.add(srDoorR, srDoorRGlass);
  serverRoom.add(srDoorRightPivot);

  const srRoof = createHipRoof(12.6, 2.05, 9.8, 0x26345E, 90, 0x172142);
  srRoof.position.y = 4.78;
  serverRoom.add(srRoof);

  const srSignTex = createCanvasSignTexture(512, 110, (ctx, w, h) => {
    ctx.fillStyle = '#0F2044';
    roundRect(ctx, 4, 4, w - 8, h - 8, 16);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 46px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RUANG SERVER', w / 2, h / 2 + 2);
  });
  const srSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.95),
    new THREE.MeshBasicMaterial({ map: srSignTex }),
  );
  srSign.position.set(0, 3.92, 4.48);
  serverRoom.add(srSign);

  // Server Room entrance concrete ramp (for rolling server racks in) + portico columns + outdoor AC
  const srRamp = createFacetedMesh(new THREE.BoxGeometry(4.4, 0.16, 1.4), 0xCBD5E1, {
    variance: 0.02,
    seed: 901,
  });
  srRamp.position.set(0, 0.08, 4.95);
  const srGlowBar = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.08, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x38BDF8 }),
  );
  srGlowBar.position.set(0, 4.44, 4.48);
  const srAcOut = createAcOutdoorUnit(905);
  srAcOut.position.set(5.88, 1.5, -1.2);
  serverRoom.add(srRamp, srGlowBar, srAcOut);

  // Cooling AC unit inside Server Room + UPS, cable ladder tray & red APAR fire extinguisher
  const acUnit = createFacetedMesh(createBeveledBoxGeometry(1.5, 0.44, 0.36, 0.03), 0xFFFFFF, {
    variance: 0.015,
    seed: 91,
  });
  acUnit.position.set(3.8, 3.6, -3.9);
  serverRoom.add(acUnit, createServerRoomHardware(860));

  // Secondary rack + Dapodik & e-Rapor glowing wall displays inside Server Room (for Scene 9!)
  const installedServerRack = createServerRack(810);
  installedServerRack.position.set(0, 0.16, -2.55);
  serverRoom.add(installedServerRack);

  const dapodikTex = createCanvasSignTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0F2044';
    roundRect(ctx, 0, 0, w, h, 20);
    ctx.fill();
    ctx.fillStyle = '#6D28D9';
    roundRect(ctx, 20, 20, w - 40, 62, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DAPODIK LOKAL', 40, 62);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Sinkronisasi Data Sekolah', 36, 132);
    ctx.fillStyle = '#22C55E';
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('● Terhubung ke Server Lokal', 36, 178);

    // Progress bars
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#1E3A5F';
      roundRect(ctx, 36, 208 + i * 32, w - 72, 18, 8);
      ctx.fill();
      ctx.fillStyle = i === 0 ? '#38BDF8' : i === 1 ? '#A78BFA' : '#22C55E';
      roundRect(ctx, 36, 208 + i * 32, (w - 72) * (0.92 - i * 0.08), 18, 8);
      ctx.fill();
    }
  });

  const eraporTex = createCanvasSignTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 0, 0, w, h, 20);
    ctx.fill();
    ctx.fillStyle = '#0F2044';
    roundRect(ctx, 20, 20, w - 40, 62, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('e-RAPOR SEKOLAH', 40, 62);

    const rows = [
      ['Kelas X-A', '100% Terisi'],
      ['Kelas XI-B', '100% Terisi'],
      ['Kelas XII-C', '98% Terisi'],
    ];
    rows.forEach(([cls, stat], i) => {
      ctx.fillStyle = '#F1F5F9';
      roundRect(ctx, 28, 106 + i * 64, w - 56, 50, 10);
      ctx.fill();
      ctx.fillStyle = '#0F2044';
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(cls, 46, 139 + i * 64);
      ctx.fillStyle = '#6D28D9';
      ctx.textAlign = 'right';
      ctx.fillText(stat, w - 46, 139 + i * 64);
      ctx.textAlign = 'left';
    });
  });

  const dapodikBoard = new THREE.Group();
  const dapFrame = createFacetedMesh(new THREE.BoxGeometry(1.95, 1.32, 0.12), 0x0F172A, {
    variance: 0.015,
    seed: 92,
  });
  const dapFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.82, 1.2),
    new THREE.MeshBasicMaterial({ map: dapodikTex }),
  );
  dapFace.position.z = 0.068;
  dapodikBoard.add(dapFrame, dapFace);
  dapodikBoard.position.set(-1.35, 2.55, -3.55);
  dapodikBoard.rotation.y = 0.16;
  serverRoom.add(dapodikBoard);

  const eraporBoard = new THREE.Group();
  const eraFrame = createFacetedMesh(new THREE.BoxGeometry(1.95, 1.32, 0.12), 0x0F172A, {
    variance: 0.015,
    seed: 93,
  });
  const eraFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.82, 1.2),
    new THREE.MeshBasicMaterial({ map: eraporTex }),
  );
  eraFace.position.z = 0.068;
  eraporBoard.add(eraFrame, eraFace);
  eraporBoard.position.set(1.35, 2.55, -3.55);
  eraporBoard.rotation.y = -0.16;
  serverRoom.add(eraporBoard);

  // --- CANTEEN (KANTIN SEKOLAH) ---
  const canteen = new THREE.Group();
  canteen.position.set(-16.5, 0, 18.2);
  root.add(canteen);
  canteen.add(createContactShadow(9.4, 6.2, 'rect', 0.8));

  const cantBody = createFacetedMesh(createBeveledBoxGeometry(8.2, 3.2, 4.8, 0.06), 0xFFF7E8, {
    variance: 0.025,
    seed: 110,
  });
  cantBody.position.y = 1.6;
  canteen.add(cantBody);

  const cantRoof = createHipRoof(9.2, 1.45, 5.8, 0xD96B4F, 111, 0xB8523A);
  cantRoof.position.y = 3.28;
  canteen.add(cantRoof);

  // Striped cozy awning
  for (let s = 0; s < 6; s++) {
    const stripe = createFacetedMesh(
      new THREE.BoxGeometry(1.38, 0.14, 1.65),
      s % 2 === 0 ? 0xF97316 : 0xFFFBEB,
      { variance: 0.025, seed: 112 + s },
    );
    stripe.position.set(-3.45 + s * 1.38, 2.85, -2.95);
    stripe.rotation.x = -0.26;
    canteen.add(stripe);
  }

  // Serving counter window + "KANTIN SEHAT" sign + colorful snack jars
  const cantCounter = createFacetedMesh(new THREE.BoxGeometry(5.6, 0.95, 0.55), 0xA6744C, {
    variance: 0.025,
    seed: 118,
  });
  cantCounter.position.set(0, 0.58, -2.42);
  const cantOpening = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.25, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x1E293B, flatShading: true }),
  );
  cantOpening.position.set(0, 1.68, -2.36);
  canteen.add(cantCounter, cantOpening);

  [0xEF4444, 0xF59E0B, 0x22C55E, 0x38BDF8].forEach((col, j) => {
    const jar = createFacetedMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 6), col, {
      seed: 119 + j,
    });
    jar.position.set(-1.8 + j * 1.15, 1.22, -2.48);
    canteen.add(jar);
  });

  const cantSignTex = createCanvasSignTexture(384, 88, (ctx, w, h) => {
    ctx.fillStyle = '#EA580C';
    roundRect(ctx, 4, 4, w - 8, h - 8, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KANTIN SEHAT', w / 2, h / 2 + 2);
  });
  const cantSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.78),
    new THREE.MeshBasicMaterial({ map: cantSignTex }),
  );
  cantSign.position.set(0, 3.05, -2.44);
  cantSign.rotation.y = Math.PI;
  canteen.add(cantSign);

  // Canteen wooden picnic tables + bench seats
  for (let t = 0; t < 2; t++) {
    const tx = -2.0 + t * 4.0;
    const table = createFacetedMesh(new THREE.BoxGeometry(1.9, 0.12, 0.95), 0xB4784B, {
      variance: 0.03,
      seed: 120 + t,
    });
    table.position.set(tx, 0.78, -3.85);
    const leg = createFacetedMesh(new THREE.BoxGeometry(0.24, 0.75, 0.55), 0x7C4E2D, {
      variance: 0.02,
      seed: 122 + t,
    });
    leg.position.set(tx, 0.375, -3.85);
    [-0.78, 0.78].forEach((bz) => {
      const seatBench = createFacetedMesh(new THREE.BoxGeometry(1.85, 0.09, 0.34), 0xA66B3E, {
        variance: 0.03,
        seed: 125 + t,
      });
      seatBench.position.set(tx, 0.46, -3.85 + bz);
      canteen.add(seatBench);
    });
    canteen.add(table, leg);
  }

  // --- MOTORBIKE PARKING (PARKIRAN MOTOR) ---
  const parking = new THREE.Group();
  parking.position.set(15.5, 0, 18.0);
  root.add(parking);
  parking.add(createContactShadow(11.4, 6.4, 'rect', 0.72));

  const parkPad = createFacetedMesh(new THREE.BoxGeometry(10.8, 0.12, 5.6), 0xCBD5E1, {
    variance: 0.02,
    seed: 130,
  });
  parkPad.position.y = 0.06;
  parking.add(parkPad);

  // Painted white parking bay divider lines
  for (let s = 0; s <= 7; s++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.02, 2.5),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF }),
    );
    stripe.position.set(-4.78 + s * 1.36, 0.13, 0.15);
    parking.add(stripe);
  }

  const canopy = createFacetedMesh(new THREE.BoxGeometry(11.2, 0.18, 5.9), 0x475569, {
    variance: 0.03,
    seed: 131,
  });
  canopy.position.set(0, 2.85, 0);
  canopy.rotation.x = 0.09;
  const canopyBeam = createFacetedMesh(new THREE.BoxGeometry(10.8, 0.18, 0.18), 0x334155, {
    seed: 132,
  });
  canopyBeam.position.set(0, 2.68, -2.4);
  parking.add(canopy, canopyBeam);

  [[-5.0, -2.4], [0, -2.4], [5.0, -2.4], [-5.0, 2.4], [0, 2.4], [5.0, 2.4]].forEach(([px, pz], idx) => {
    const post = createFacetedMesh(new THREE.BoxGeometry(0.18, 2.9, 0.18), 0x64748B, {
      variance: 0.02,
      seed: 135 + idx,
    });
    post.position.set(px, 1.45, pz);
    parking.add(post);
  });

  const parkSignTex = createCanvasSignTexture(384, 72, (ctx, w, h) => {
    ctx.fillStyle = '#0F2044';
    roundRect(ctx, 4, 4, w - 8, h - 8, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PARKIR MOTOR', w / 2, h / 2 + 2);
  });
  const parkSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.54),
    new THREE.MeshBasicMaterial({ map: parkSignTex }),
  );
  parkSign.position.set(0, 2.84, -2.98);
  parkSign.rotation.y = Math.PI;
  parking.add(parkSign);

  const bikeColors = [0xEF4444, 0x3B82F6, 0x10B981, 0xF59E0B, 0x6366F1, 0xEC4899, 0x14B8A6];
  for (let b = 0; b < 7; b++) {
    const bike = createLowPolyMotorbike(bikeColors[b % bikeColors.length], 310 + b * 11);
    bike.position.set(-4.1 + b * 1.36, 0.12, 0.15);
    bike.rotation.y = Math.PI + (b % 2 === 0 ? 0.05 : -0.05);
    parking.add(bike);
  }

  // --- FRONT GATE, FENCE, SECURITY POST & WELCOME BOARD ---
  const gateZ = 25.0;
  const buildFence = (xStart, xEnd, zPos, alongZ = false) => {
    const len = Math.abs(xEnd - xStart);
    const mid = (xStart + xEnd) / 2;
    const baseWall = createFacetedMesh(
      alongZ ? new THREE.BoxGeometry(0.32, 0.85, len) : new THREE.BoxGeometry(len, 0.85, 0.32),
      0xE2E8F0,
      { variance: 0.02, seed: 150 },
    );
    baseWall.position.set(alongZ ? zPos : mid, 0.425, alongZ ? mid : zPos);
    root.add(baseWall);

    const railTop = createFacetedMesh(
      alongZ ? new THREE.BoxGeometry(0.14, 0.1, len) : new THREE.BoxGeometry(len, 0.1, 0.14),
      0x334155,
      { variance: 0.02, seed: 151 },
    );
    railTop.position.set(alongZ ? zPos : mid, 1.85, alongZ ? mid : zPos);
    root.add(railTop);

    const barCount = Math.floor(len / 1.1);
    for (let i = 0; i <= barCount; i++) {
      const t = xStart + (i / barCount) * (xEnd - xStart);
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.05, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x334155, flatShading: true }),
      );
      bar.position.set(alongZ ? zPos : t, 1.35, alongZ ? t : zPos);
      root.add(bar);
    }
  };

  buildFence(-28, -4.4, gateZ, false);
  buildFence(4.4, 28, gateZ, false);
  buildFence(-24, 25, -28, true);
  buildFence(-24, 25, 28, true);
  buildFence(-28, 28, -24.8, false);

  // Main Gate Pillars, Pillar Lanterns, Open Iron Gate Leaves & Overhead Arch
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, gateZ);
  root.add(gateGroup);

  [-4.4, 4.4].forEach((gx, idx) => {
    const pillar = createFacetedMesh(createBeveledBoxGeometry(1.18, 4.2, 1.18, 0.04), 0xF8FAFC, {
      variance: 0.02,
      seed: 160 + idx,
    });
    pillar.position.set(gx, 2.1, 0);
    const pBase = createFacetedMesh(new THREE.BoxGeometry(1.36, 0.72, 1.36), 0xCBD5E1, {
      seed: 161 + idx,
    });
    pBase.position.set(gx, 0.36, 0);
    const cap = createFacetedMesh(new THREE.BoxGeometry(1.42, 0.35, 1.42), 0x0F2044, {
      variance: 0.02,
      seed: 162 + idx,
    });
    cap.position.set(gx, 4.35, 0);
    const lampGlobe = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0xFEF08A }),
    );
    lampGlobe.position.set(gx, 4.72, 0);

    // Open wrought-iron gate leaf folded cleanly inward
    const gateLeaf = createFacetedMesh(new THREE.BoxGeometry(0.10, 2.05, 3.2), 0x1E293B, {
      seed: 163 + idx,
    });
    gateLeaf.position.set(gx * 0.85, 1.15, -1.7);
    gateGroup.add(pillar, pBase, cap, lampGlobe, gateLeaf);
  });

  // Authentic Security Post (POS SATPAM) beside the east side of the main gate
  const secPost = createSecurityPost(795);
  secPost.position.set(7.4, 0, 23.0);
  root.add(secPost);

  const arch = createFacetedMesh(createBeveledBoxGeometry(10.2, 1.1, 0.85, 0.04), 0x0F2044, {
    variance: 0.025,
    seed: 165,
  });
  arch.position.set(0, 4.75, 0);
  gateGroup.add(arch);

  const welcomeTex = createCanvasSignTexture(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0F2044';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FACC15';
    ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SELAMAT DATANG', w / 2, 62);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 42px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SMA NUSANTARA', w / 2, 118);
  });
  const archSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 1.0),
    new THREE.MeshBasicMaterial({ map: welcomeTex }),
  );
  archSign.position.set(0, 4.75, 0.45);
  gateGroup.add(archSign);

  // Standing Welcome Board ("Papan Selamat Datang") beside the gate
  const welcomeBoard = new THREE.Group();
  welcomeBoard.position.set(-7.6, 0, 22.8);
  welcomeBoard.rotation.y = 0.25;
  const wbPostL = createFacetedMesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), 0x334155, { seed: 170 });
  wbPostL.position.set(-1.35, 1.3, 0);
  const wbPostR = createFacetedMesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), 0x334155, { seed: 171 });
  wbPostR.position.set(1.35, 1.3, 0);
  const wbPanel = createFacetedMesh(new THREE.BoxGeometry(3.1, 1.3, 0.16), 0x0F2044, { seed: 172 });
  wbPanel.position.set(0, 2.05, 0);
  const wbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 1.12),
    new THREE.MeshBasicMaterial({ map: welcomeTex }),
  );
  wbFace.position.set(0, 2.05, 0.09);
  welcomeBoard.add(wbPostL, wbPostR, wbPanel, wbFace);
  root.add(welcomeBoard);

  // --- FLOWER GARDENS & TREES ---
  const flowerBeds = [
    [-9.5, -13.5, 6.2, 2.6],
    [9.5, -13.5, 6.2, 2.6],
    [-8.5, 15.2, 5.2, 2.4],
    [7.2, 15.2, 4.8, 2.4],
  ];
  flowerBeds.forEach(([fx, fz, fw, fd], idx) => {
    const fb = createFlowerBed(fw, fd, 210 + idx * 17);
    fb.position.set(fx, 0, fz);
    root.add(fb);
  });

  const treeCoords = [
    [-25.5, -18, 1.15, 0],
    [-26.0, 15, 1.08, 2],
    [-23.5, 22, 1.12, 1],
    [25.5, -18, 1.2, 1],
    [26.2, 14, 1.1, 2],
    [24.5, 22, 1.12, 1],
    [-12.5, -21, 1.22, 2],
    [12.5, -21, 1.18, 1],
    [-34, -8, 1.35, 0],
    [-36, 12, 1.25, 1],
    [35, -12, 1.3, 1],
    [36, 10, 1.22, 2],
    [-18, 36, 1.18, 2],
    [14, 36, 1.2, 1],
    [-30, 36, 1.15, 0],
    [30, 36, 1.15, 1],
  ];
  treeCoords.forEach(([tx, tz, sc, variant], idx) => {
    const tree = createLowPolyTree(sc, variant, 250 + idx * 13);
    tree.position.set(tx, 0, tz);
    root.add(tree);
  });

  // --- SCENE 2 PROP: SCHEDULE BOARD UP TO "HARI 4" WITH HOURS + SPINNING CLOCK + PAGI/SIANG/SORE BADGES ---
  const scheduleBoardGroup = new THREE.Group();
  const schedTex = createCanvasSignTexture(680, 560, (ctx, w, h) => {
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 0, 0, w, h, 26);
    ctx.fill();
    ctx.strokeStyle = '#0F2044';
    ctx.lineWidth = 10;
    roundRect(ctx, 6, 6, w - 12, h - 12, 22);
    ctx.stroke();

    ctx.fillStyle = '#0F2044';
    roundRect(ctx, 20, 20, w - 40, 74, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 33px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JADWAL UJIAN CBT (PAGI – SORE)', w / 2, 68);

    const days = [
      ['HARI 1', 'Shift 1 – 3', '07.00 – 16.00 WIB', '#3B82F6'],
      ['HARI 2', 'Shift 4 – 6', '07.00 – 16.00 WIB', '#6366F1'],
      ['HARI 3', 'Shift 7 – 9', '07.00 – 16.00 WIB', '#F59E0B'],
      ['HARI 4', 'Shift 10 – 12', '07.00 – 16.00 · Molor!', '#DC2626'],
    ];
    days.forEach(([day, shift, hours, col], i) => {
      const y = 114 + i * 104;
      ctx.fillStyle = i === 3 ? '#FEE2E2' : '#F8FAFC';
      roundRect(ctx, 26, y, w - 52, 88, 14);
      ctx.fill();
      ctx.fillStyle = col;
      roundRect(ctx, 38, y + 14, 152, 60, 10);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(day, 114, y + 54);

      ctx.fillStyle = i === 3 ? '#991B1B' : '#0F2044';
      ctx.font = '800 27px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(shift, 212, y + 42);

      ctx.fillStyle = i === 3 ? '#DC2626' : '#475569';
      ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(hours, 212, y + 73);
    });
  });

  const sbStandL = createFacetedMesh(new THREE.BoxGeometry(0.16, 3.6, 0.16), 0x334155, { seed: 400 });
  sbStandL.position.set(-1.75, 1.8, 0);
  const sbStandR = createFacetedMesh(new THREE.BoxGeometry(0.16, 3.6, 0.16), 0x334155, { seed: 401 });
  sbStandR.position.set(1.75, 1.8, 0);
  const sbFrame = createFacetedMesh(new THREE.BoxGeometry(4.25, 3.5, 0.18), 0x0F2044, { seed: 402 });
  sbFrame.position.set(0, 2.75, 0);
  const sbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.06, 3.32),
    new THREE.MeshBasicMaterial({ map: schedTex }),
  );
  sbFace.position.set(0, 2.75, 0.10);
  scheduleBoardGroup.add(sbStandL, sbStandR, sbFrame, sbFace);

  // 3D Spinning Shift Clock mounted cleanly above top-right of CBT Schedule Board (zero overlap with header!)
  const shiftClockGroup = new THREE.Group();
  shiftClockGroup.position.set(1.74, 5.02, 0.14);
  const scRim = createFacetedMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 16), 0x0F2044, { seed: 405 });
  scRim.rotation.x = Math.PI / 2;
  const shiftClockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 16),
    new THREE.MeshBasicMaterial({ color: 0xFFFFFF }),
  );
  shiftClockFace.position.z = 0.08;
  // Clock hour ticks
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, h % 3 === 0 ? 0.10 : 0.06, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x0F2044 }),
    );
    tick.position.set(Math.sin(a) * 0.41, Math.cos(a) * 0.41, 0.09);
    tick.rotation.z = -a;
    shiftClockGroup.add(tick);
  }
  const shiftClockHour = new THREE.Group();
  shiftClockHour.position.z = 0.10;
  const scHourBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.28, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x0F2044 }),
  );
  scHourBar.position.y = 0.11;
  shiftClockHour.add(scHourBar);

  const shiftClockMinute = new THREE.Group();
  shiftClockMinute.position.z = 0.115;
  const scMinBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.038, 0.40, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xDC2626 }),
  );
  scMinBar.position.y = 0.17;
  shiftClockMinute.add(scMinBar);

  const scPin = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xDC2626 }),
  );
  scPin.position.z = 0.125;
  shiftClockGroup.add(scRim, shiftClockFace, shiftClockHour, shiftClockMinute, scPin);
  scheduleBoardGroup.add(shiftClockGroup);

  // Live Time-of-Day Badges above Schedule Board (PAGI -> SIANG -> SORE)
  const todSpecs = [
    { key: 'pagi', label: 'PAGI  ·  07.30 WIB', bg: '#FEF3C7', border: '#F59E0B', text: '#92400E' },
    { key: 'siang', label: 'SIANG  ·  12.30 WIB', bg: '#E0F2FE', border: '#0284C7', text: '#0C4A6E' },
    { key: 'sore', label: 'SORE  ·  16.30 WIB', bg: '#FFEDD5', border: '#EA580C', text: '#9A3412' },
  ];
  const todBadges = {};
  todSpecs.forEach((spec) => {
    const tex = createCanvasSignTexture(440, 96, (ctx, w, h) => {
      ctx.fillStyle = spec.bg;
      roundRect(ctx, 4, 4, w - 8, h - 8, 22);
      ctx.fill();
      ctx.strokeStyle = spec.border;
      ctx.lineWidth = 8;
      roundRect(ctx, 6, 6, w - 12, h - 12, 20);
      ctx.stroke();
      ctx.fillStyle = spec.text;
      ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.label, w / 2, h / 2 + 2);
    });
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.75, 0.62),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
    );
    mesh.position.set(-0.46, 5.02, 0.14);
    mesh.visible = spec.key === 'pagi';
    scheduleBoardGroup.add(mesh);
    todBadges[spec.key] = mesh;
  });

  // Placed cleanly shifted LEFT inside the Scene 2 portrait frame (zero edge clipping!)
  scheduleBoardGroup.position.set(-10.5, 0, -6.2);
  scheduleBoardGroup.rotation.y = 0.26;
  root.add(scheduleBoardGroup);

  // --- SCENE 4 & 10 PROPS: GIANT "INTERNET" CLOUD, SLEEK LATTICE ISP/RELAY TOWER & CURVED PATHS ---
  const internetCloudGroup = new THREE.Group();
  internetCloudGroup.position.set(-1.5, 15.2, -29.0);
  root.add(internetCloudGroup);

  const bigCloud = createLowPolyCloud(2.6, 910);
  internetCloudGroup.add(bigCloud);

  const internetLabelTex = createCanvasSignTexture(512, 140, (ctx, w, h) => {
    ctx.fillStyle = '#0F2044';
    roundRect(ctx, 14, 14, w - 28, h - 28, 28);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 68px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Internet', w / 2, h / 2 + 2);
  });
  const internetLabel = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: internetLabelTex, transparent: true }),
  );
  internetLabel.scale.set(10.4, 2.82, 1);
  internetLabel.position.set(0, 4.45, 0);
  internetCloudGroup.add(internetLabel);

  const ispTower = new THREE.Group();
  ispTower.position.set(17.5, 0, -29.0);
  root.add(ispTower);
  ispTower.add(createContactShadow(3.8, 3.8, 'rect', 0.65));

  const ispShelter = createFacetedMesh(createBeveledBoxGeometry(2.4, 1.8, 2.0, 0.03), 0xE2E8F0, {
    variance: 0.02,
    seed: 918,
  });
  ispShelter.position.set(2.2, 0.9, 0.4);
  const ispShelterRoof = createFacetedMesh(new THREE.BoxGeometry(2.6, 0.16, 2.2), 0x334155, {
    variance: 0.02,
    seed: 919,
  });
  ispShelterRoof.position.set(2.2, 1.88, 0.4);
  ispTower.add(ispShelter, ispShelterRoof);

  const legCorners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const towerHeight = 14.2;
  const baseHalf = 1.25;
  const topHalf = 0.28;
  legCorners.forEach(([sx, sz], idx) => {
    const pBot = new THREE.Vector3(sx * baseHalf, 0, sz * baseHalf);
    const pTop = new THREE.Vector3(sx * topHalf, towerHeight, sz * topHalf);
    const dir = new THREE.Vector3().subVectors(pTop, pBot);
    const len = dir.length();
    const leg = createFacetedMesh(new THREE.CylinderGeometry(0.08, 0.12, len, 5), 0xF1F5F9, {
      variance: 0.02,
      seed: 920 + idx,
    });
    leg.position.copy(pBot).addScaledVector(dir, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    ispTower.add(leg);
  });

  for (let tier = 0; tier < 6; tier++) {
    const frac = (tier + 0.7) / 6.2;
    const ty = frac * towerHeight;
    const span = (baseHalf + (topHalf - baseHalf) * frac) * 2;
    const isRed = tier % 2 === 1;
    const col = isRed ? 0xEF4444 : 0xE2E8F0;
    const beamF = createFacetedMesh(new THREE.BoxGeometry(span, 0.16, 0.12), col, { seed: 925 + tier });
    beamF.position.set(0, ty, span / 2);
    const beamB = beamF.clone();
    beamB.position.z = -span / 2;
    const beamL = createFacetedMesh(new THREE.BoxGeometry(0.12, 0.16, span), col, { seed: 935 + tier });
    beamL.position.set(-span / 2, ty, 0);
    const beamR = beamL.clone();
    beamR.position.x = span / 2;
    ispTower.add(beamF, beamB, beamL, beamR);
  }

  for (let a = 0; a < 3; a++) {
    const ang = (a / 3) * Math.PI * 2;
    const panel = createFacetedMesh(new THREE.BoxGeometry(0.24, 1.35, 0.52), 0xF8FAFC, {
      variance: 0.02,
      seed: 942 + a,
    });
    panel.position.set(Math.cos(ang) * 0.62, towerHeight - 0.3, Math.sin(ang) * 0.62);
    panel.rotation.y = -ang;
    ispTower.add(panel);
  }
  const antennaMast = createFacetedMesh(new THREE.CylinderGeometry(0.05, 0.07, 1.6, 6), 0xCBD5E1, {
    seed: 946,
  });
  antennaMast.position.y = towerHeight + 0.75;
  const antennaTop = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshBasicMaterial({ color: 0x38BDF8 }),
  );
  antennaTop.position.y = towerHeight + 1.65;
  ispTower.add(antennaMast, antennaTop);

  const routeIspCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(17.5, 15.2, -29.0),
    new THREE.Vector3(8.5, 18.2, -29.0),
    new THREE.Vector3(-1.5, 14.8, -29.0),
  );
  const routeSchoolCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-1.5, 14.5, -29.0),
    new THREE.Vector3(-1.0, 12.2, -16.0),
    new THREE.Vector3(0.0, 4.2, -3.0),
  );
  const internetTubeMat = new THREE.MeshBasicMaterial({
    color: 0x60A5FA,
    transparent: true,
    opacity: 0.52,
  });
  const internetTubeA = new THREE.Mesh(
    new THREE.TubeGeometry(routeIspCurve, 32, 0.14, 8, false),
    internetTubeMat,
  );
  const internetTubeB = new THREE.Mesh(
    new THREE.TubeGeometry(routeSchoolCurve, 32, 0.14, 8, false),
    internetTubeMat,
  );
  internetTubeA.visible = false;
  internetTubeB.visible = false;
  root.add(internetTubeA, internetTubeB);

  const internetPackets = [];
  const packetGeo = new THREE.IcosahedronGeometry(0.34, 1);
  for (let i = 0; i < 28; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x3B82F6 });
    const mesh = new THREE.Mesh(packetGeo, mat);
    mesh.visible = false;
    root.add(mesh);
    internetPackets.push({ mesh, mat, tOffset: i / 28, lane: i % 3 });
  }

  // Scene 4: Multi-student phone internet uplinks fanning from 14 students across courtyard into choked Internet bottleneck!
  const studentInternetGroup = new THREE.Group();
  studentInternetGroup.visible = false;
  root.add(studentInternetGroup);

  const bottleneckPt = new THREE.Vector3(-0.7, 11.4, -22.2);
  const bottleneckRingMat = new THREE.MeshBasicMaterial({
    color: 0xEF4444,
    transparent: true,
    opacity: 0.85,
  });
  const bottleneckRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.18, 6, 18),
    bottleneckRingMat,
  );
  bottleneckRing.rotation.x = Math.PI / 2;
  bottleneckRing.position.copy(bottleneckPt);
  studentInternetGroup.add(bottleneckRing);

  const studentOriginCoords = [
    [-9.2, 1.05, -2.5],
    [-6.4, 1.05, 1.8],
    [-4.8, 1.05, 6.2],
    [-2.2, 1.05, -1.2],
    [-1.4, 1.05, 3.6],
    [0.6, 1.05, 7.8],
    [2.1, 1.05, -3.4],
    [3.8, 1.05, 1.2],
    [5.2, 1.05, 5.4],
    [7.8, 1.05, -1.8],
    [8.6, 1.05, 3.2],
    [-7.8, 1.05, 5.1],
    [0.2, 1.05, -4.8],
    [4.4, 1.05, 8.2],
  ];
  const studentUplinkMat = new THREE.MeshBasicMaterial({
    color: 0x60A5FA,
    transparent: true,
    opacity: 0.44,
  });
  const studentUplinkPackets = [];
  const studentLoadingRings = [];
  const smallPacketGeo = new THREE.IcosahedronGeometry(0.24, 0);
  const loadRingGeo = new THREE.TorusGeometry(0.42, 0.075, 5, 12, Math.PI * 1.45);

  studentOriginCoords.forEach(([sx, sy, sz], idx) => {
    const startV = new THREE.Vector3(sx, sy, sz);
    const midV = new THREE.Vector3(
      sx * 0.42,
      6.4 + (idx % 3) * 0.65,
      (sz + bottleneckPt.z) * 0.52,
    );
    const curve = new THREE.QuadraticBezierCurve3(startV, midV, bottleneckPt);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.065, 5, false),
      studentUplinkMat,
    );
    studentInternetGroup.add(tube);

    // 2 animated traffic spheres per student phone flying up to the choked bottleneck
    for (let k = 0; k < 2; k++) {
      const pMat = new THREE.MeshBasicMaterial({ color: 0x3B82F6 });
      const pMesh = new THREE.Mesh(smallPacketGeo, pMat);
      studentInternetGroup.add(pMesh);
      studentUplinkPackets.push({
        mesh: pMesh,
        mat: pMat,
        curve,
        offset: (idx * 0.13 + k * 0.5) % 1.0,
      });
    }

    // Floating red spinning loading/buffer ring above each student's phone
    const lMat = new THREE.MeshBasicMaterial({ color: 0xEF4444 });
    const lMesh = new THREE.Mesh(loadRingGeo, lMat);
    lMesh.position.set(sx, 2.25, sz);
    lMesh.rotation.x = -0.35;
    studentInternetGroup.add(lMesh);
    studentLoadingRings.push({ mesh: lMesh, mat: lMat, phase: idx * 0.7 });
  });

  const lanPulses = [];
  const lanTargets = [
    new THREE.Vector3(-15, 3.6, -8.5),
    new THREE.Vector3(-15, 3.6, -1.0),
    new THREE.Vector3(-15, 3.6, 6.8),
    new THREE.Vector3(15, 5.2, -5.0),
    new THREE.Vector3(15, 5.2, 4.0),
  ];
  for (let b = 0; b < lanTargets.length; b++) {
    for (let k = 0; k < 5; k++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x22C55E });
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), mat);
      orb.visible = false;
      root.add(orb);
      lanPulses.push({ mesh: orb, target: lanTargets[b], offset: k / 5 });
    }
  }

  // --- SCENE 6: PROMINENT LIT-UP 3D SCHOOL WIFI ROUTERS/APs + PULSING WIFI ICON ARCS + DIRECT STUDENT BEAMS ---
  const wifiGroup = new THREE.Group();
  wifiGroup.visible = false;
  root.add(wifiGroup);

  // Hero School WiFi Access Point mounted cleanly ON TOP of the Ruang Server roof ridge (y=6.85 -> ZERO roof clipping!) + 2 ridge-mounted wing APs
  const wifiAps = [];
  const apSpecs = [
    { pos: [0.0, 6.85, -19.5], scale: 1.42, ry: 0, seed: 960 },
    { pos: [-19.5, 6.85, -1.0], scale: 1.05, ry: Math.PI / 2, seed: 970 },
    { pos: [19.5, 10.35, -1.0], scale: 1.05, ry: -Math.PI / 2, seed: 980 },
  ];
  apSpecs.forEach((spec) => {
    const ap = createWifiAccessPoint(spec.scale, spec.seed);
    ap.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    ap.rotation.y = spec.ry;
    wifiGroup.add(ap);
    wifiAps.push(ap);
  });

  const wifiOrigin = new THREE.Vector3(0.0, 9.05, -19.5);
  const wifiArcTargets = [
    new THREE.Vector3(-19.5, 8.35, -1.0),
    new THREE.Vector3(19.5, 11.85, -1.0),
    new THREE.Vector3(-7.2, 1.5, 2.2),
    new THREE.Vector3(-2.4, 1.5, 5.4),
    new THREE.Vector3(2.8, 1.5, 4.8),
    new THREE.Vector3(7.4, 1.5, 1.8),
    new THREE.Vector3(-4.2, 1.5, -3.2),
    new THREE.Vector3(4.2, 1.5, -3.2),
  ];
  const wifiArcCurves = [];
  wifiArcTargets.forEach((tgt, idx) => {
    const mid = new THREE.Vector3(
      (wifiOrigin.x + tgt.x) * 0.5,
      Math.max(wifiOrigin.y, tgt.y) + (idx < 2 ? 3.2 : 2.2),
      (wifiOrigin.z + tgt.z) * 0.5,
    );
    const curve = new THREE.QuadraticBezierCurve3(wifiOrigin, mid, tgt);
    wifiArcCurves.push(curve);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, idx < 2 ? 0.11 : 0.075, 6, false),
      new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x38BDF8 : 0x8B5CF6,
        transparent: true,
        opacity: 0.62,
      }),
    );
    wifiGroup.add(tube);
  });

  const wifiRings = [];
  const baseRadii = [3.2, 6.5, 10.0, 13.5];
  for (let r = 0; r < 4; r++) {
    const torusGeo = new THREE.TorusGeometry(baseRadii[r], 0.14, 6, 48);
    torusGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: r % 2 === 0 ? 0x38BDF8 : 0x7C3AED,
      transparent: true,
      opacity: 0.82,
    });
    const ring = new THREE.Mesh(torusGeo, ringMat);
    ring.position.set(0, 9.05, -19.5);
    wifiGroup.add(ring);
    wifiRings.push({ mesh: ring, mat: ringMat, phase: r / 4, baseRadius: baseRadii[r] });
  }

  const wifiPulses = [];
  for (let c = 0; c < wifiArcCurves.length; c++) {
    for (let k = 0; k < 3; k++) {
      const bead = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshBasicMaterial({ color: c % 2 === 0 ? 0x38BDF8 : 0xA855F7 }),
      );
      wifiGroup.add(bead);
      wifiPulses.push({ mesh: bead, curve: wifiArcCurves[c], offset: k / 3 });
    }
  }

  // --- SCENE 8 PROP: BIG GENERIC SCORES BOARD + CONFETTI ---
  const scoreBoardGroup = new THREE.Group();
  scoreBoardGroup.position.set(5.2, 0, 2.2);
  scoreBoardGroup.rotation.y = -0.35;
  root.add(scoreBoardGroup);

  const scoresTex = createCanvasSignTexture(720, 560, (ctx, w, h) => {
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 0, 0, w, h, 28);
    ctx.fill();
    ctx.strokeStyle = '#6D28D9';
    ctx.lineWidth = 10;
    roundRect(ctx, 6, 6, w - 12, h - 12, 24);
    ctx.stroke();

    ctx.fillStyle = '#0F2044';
    roundRect(ctx, 22, 22, w - 44, 76, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HASIL UJIAN CBT — REALTIME', 46, 70);

    // Strictly generic names ("Nama di layar generik")
    const entries = [
      ['Siswa 01', 'Selesai', '94'],
      ['Siswa 02', 'Selesai', '90'],
      ['Siswa 03', 'Selesai', '96'],
      ['Siswa 04', 'Selesai', '88'],
      ['Siswa 05', 'Selesai', '92'],
    ];
    entries.forEach(([name, status, score], i) => {
      const y = 116 + i * 82;
      ctx.fillStyle = i % 2 === 0 ? '#F8FAFC' : '#F3F0FF';
      roundRect(ctx, 26, y, w - 52, 68, 12);
      ctx.fill();

      ctx.fillStyle = '#0F2044';
      ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(name, 48, y + 44);

      ctx.fillStyle = '#16A34A';
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('✓ ' + status, 320, y + 44);

      ctx.fillStyle = '#6D28D9';
      ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(score, w - 48, y + 45);
      ctx.textAlign = 'left';
    });
  });

  const scStandL = createFacetedMesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), 0x1E293B, { seed: 600 });
  scStandL.position.set(-2.1, 1.7, 0);
  const scStandR = createFacetedMesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), 0x1E293B, { seed: 601 });
  scStandR.position.set(2.1, 1.7, 0);
  const scFrame = createFacetedMesh(new THREE.BoxGeometry(4.9, 3.85, 0.2), 0x0F2044, { seed: 602 });
  scFrame.position.set(0, 2.95, 0);
  const scFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.68, 3.64),
    new THREE.MeshBasicMaterial({ map: scoresTex }),
  );
  scFace.position.set(0, 2.95, 0.11);
  scoreBoardGroup.add(scStandL, scStandR, scFrame, scFace);
  scoreBoardGroup.visible = false;

  // Confetti particles for Scene 8 celebration
  const confettiColors = [0x6D28D9, 0x22C55E, 0xF59E0B, 0xEC4899, 0x38BDF8];
  const confettiItems = [];
  const confettiGeo = new THREE.BoxGeometry(0.16, 0.04, 0.10);
  const cRand = seededRandom(777);
  for (let c = 0; c < 48; c++) {
    const piece = createFacetedMesh(confettiGeo.clone(), confettiColors[c % confettiColors.length], {
      variance: 0.02,
      seed: 780 + c,
    });
    piece.visible = false;
    root.add(piece);
    confettiItems.push({
      mesh: piece,
      vx: (cRand() - 0.5) * 4.5,
      vy: 2.2 + cRand() * 3.5,
      vz: (cRand() - 0.5) * 3.5,
      spin: (cRand() - 0.5) * 8,
    });
  }

  // --- SCENE 3: COZY LOW-POLY CLASSROOM INTERIOR ("UJIAN PAKAI HP SISWA") ---
  const examClassroom = new THREE.Group();
  examClassroom.position.set(0, 0, 46);
  root.add(examClassroom);

  const crFloorTex = createTileGridTexture('#F4ECE0', '#DFD3C1', '#F8F2E8', 6, 4, 4);
  const crFloor = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.18, 9.4),
    new THREE.MeshStandardMaterial({ map: crFloorTex, roughness: 0.85, metalness: 0.04 }),
  );
  crFloor.position.y = 0.09;
  crFloor.receiveShadow = true;
  examClassroom.add(crFloor, createClassroomCeilingSet(1270));

  const crBack = createFacetedMesh(new THREE.BoxGeometry(10.6, 4.4, 0.32), 0xFFFBF2, {
    variance: 0.018,
    seed: 1201,
  });
  crBack.position.set(0, 2.28, -4.55);
  const crWainscotB = createFacetedMesh(new THREE.BoxGeometry(10.4, 1.15, 0.08), 0xDCE7E2, {
    variance: 0.015,
    seed: 1202,
  });
  crWainscotB.position.set(0, 0.72, -4.36);

  const crLeft = createFacetedMesh(new THREE.BoxGeometry(0.32, 4.4, 9.4), 0xFFF8EC, {
    variance: 0.018,
    seed: 1203,
  });
  crLeft.position.set(-5.15, 2.28, 0);
  const crRight = createFacetedMesh(new THREE.BoxGeometry(0.32, 4.4, 9.4), 0xFFF8EC, {
    variance: 0.018,
    seed: 1204,
  });
  crRight.position.set(5.15, 2.28, 0);
  const crRoof = createFacetedMesh(new THREE.BoxGeometry(11.0, 0.28, 9.8), 0xE2D6C3, {
    variance: 0.02,
    seed: 1205,
  });
  crRoof.position.set(0, 4.55, 0);
  examClassroom.add(crBack, crWainscotB, crLeft, crRight, crRoof);

  // Windows placed cleanly outboard at x=-3.6 & +3.6 (width 1.85 -> ZERO overlap with center chalkboard or score screen!)
  [-3.6, 3.6].forEach((wx, idx) => {
    const win = createSchoolWindow(1.85, 1.55, 1210 + idx);
    win.rotation.y = Math.PI / 2;
    win.position.set(wx, 2.45, -4.35);
    examClassroom.add(win);
  });

  const boardTex = createCanvasSignTexture(720, 300, (ctx, w, h) => {
    ctx.fillStyle = '#1E4631';
    roundRect(ctx, 0, 0, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = '#92623A';
    ctx.lineWidth = 18;
    roundRect(ctx, 9, 9, w - 18, h - 18, 10);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UJIAN CBT — HP SISWA', w / 2, 108);
    ctx.fillStyle = '#BBF7D0';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Buka Aplikasi Ujian di HP', w / 2, 176);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Ruang Kelas XI-A  ·  90 Menit', w / 2, 232);
  });
  const examChalkboardGroup = new THREE.Group();
  const classBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(3.55, 1.5),
    new THREE.MeshBasicMaterial({ map: boardTex }),
  );
  classBoard.position.set(0.0, 2.45, -4.34);

  // Chalk ledge + eraser grouped cleanly with chalkboard so Scene 8 score screen replaces them with zero overlap!
  const chalkLedge = createFacetedMesh(new THREE.BoxGeometry(3.4, 0.08, 0.16), 0x8D5B36, { seed: 1213 });
  chalkLedge.position.set(0.0, 1.68, -4.28);
  const eraser = createFacetedMesh(new THREE.BoxGeometry(0.24, 0.08, 0.10), 0x334155, { seed: 1214 });
  eraser.position.set(0.95, 1.75, -4.26);
  examChalkboardGroup.add(classBoard, chalkLedge, eraser);
  examClassroom.add(examChalkboardGroup);

  const crAc = createFacetedMesh(createBeveledBoxGeometry(1.25, 0.34, 0.28, 0.025), 0xFFFFFF, {
    variance: 0.015,
    seed: 1217,
  });
  crAc.position.set(3.55, 3.75, -4.24);
  examClassroom.add(crAc);

  // Framed classroom plaques & wall clock placed cleanly at y=3.86 (strictly ABOVE board & score monitor — zero overlap!)
  [-1.15, 1.15].forEach((px, idx) => {
    const picFrame = createFacetedMesh(new THREE.BoxGeometry(0.40, 0.48, 0.05), 0x8B5A3C, {
      seed: 1218 + idx,
    });
    picFrame.position.set(px, 3.86, -4.36);
    const picInner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.30, 0.38),
      new THREE.MeshBasicMaterial({ color: idx === 0 ? 0xFEF3C7 : 0xE0F2FE }),
    );
    picInner.position.set(px, 3.86, -4.33);
    examClassroom.add(picFrame, picInner);
  });

  const clockRim = createFacetedMesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 12), 0x0F2044, {
    seed: 1215,
  });
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(0.0, 3.86, -4.35);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.20, 12),
    new THREE.MeshBasicMaterial({ color: 0xFFFFFF }),
  );
  clockFace.position.set(0.0, 3.86, -4.30);
  const clockHandH = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.11, 0.01),
    new THREE.MeshBasicMaterial({ color: 0x0F2044 }),
  );
  clockHandH.position.set(0.0, 3.90, -4.29);
  const clockHandM = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.024, 0.01),
    new THREE.MeshBasicMaterial({ color: 0xDC2626 }),
  );
  clockHandM.position.set(0.06, 3.86, -4.29);
  examClassroom.add(clockRim, clockFace, clockHandH, clockHandM);

  // Left-wall classroom bulletin board (MADING KELAS)
  const crNotice = createWallNoticeBoard(1260);
  crNotice.position.set(-4.95, 2.15, -0.8);
  examClassroom.add(crNotice);

  // Right-wall stocked classroom bookcase with colorful low-poly books
  const shelf = createFacetedMesh(new THREE.BoxGeometry(0.55, 2.0, 2.2), 0xA6744C, {
    variance: 0.03,
    seed: 1216,
  });
  shelf.position.set(4.65, 1.18, -1.6);
  examClassroom.add(shelf);
  const bookCols = [0x3B82F6, 0xEF4444, 0x10B981, 0xF59E0B, 0x8B5CF6];
  for (let b = 0; b < 8; b++) {
    const bk = createFacetedMesh(new THREE.BoxGeometry(0.28, 0.34, 0.14), bookCols[b % bookCols.length], {
      seed: 1265 + b,
    });
    bk.position.set(4.52, 2.34, -2.3 + b * 0.19);
    examClassroom.add(bk);
  }

  // 3 rows x 3 columns = 9 wooden school desks & chairs facing +Z (toward camera) + desk notebooks
  const examSeatCoords = [];
  const deskCols = [-2.25, 0.0, 2.25];
  const deskRows = [-2.15, -0.15, 1.85];
  deskRows.forEach((rz, ri) => {
    deskCols.forEach((cx, ci) => {
      const sd = new THREE.Group();
      sd.position.set(cx, 0.18, rz);
      const top = createFacetedMesh(createBeveledBoxGeometry(1.32, 0.08, 0.68, 0.015), 0xC68B59, {
        variance: 0.03,
        seed: 1220 + ri * 10 + ci,
      });
      top.position.set(0, 0.66, 0.36);
      const legL = createFacetedMesh(new THREE.BoxGeometry(0.07, 0.64, 0.56), 0x475569, { seed: 1230 + ci });
      legL.position.set(-0.55, 0.32, 0.36);
      const legR = legL.clone();
      legR.position.x = 0.55;
      const frontP = createFacetedMesh(new THREE.BoxGeometry(1.12, 0.28, 0.05), 0xB07A4F, { seed: 1240 + ri });
      frontP.position.set(0, 0.48, 0.64);

      // Small closed notebook & pencil case resting on corner of each desk
      const notebook = createFacetedMesh(
        new THREE.BoxGeometry(0.28, 0.03, 0.20),
        (ri + ci) % 2 === 0 ? 0x38BDF8 : 0xA78BFA,
        { seed: 1245 + ri * 3 + ci },
      );
      notebook.position.set(-0.42, 0.715, 0.38);
      notebook.rotation.y = 0.15;

      const seat = createFacetedMesh(new THREE.BoxGeometry(0.50, 0.07, 0.46), 0x8D5B36, { seed: 1250 + ci });
      seat.position.set(0, 0.40, -0.22);
      const back = createFacetedMesh(new THREE.BoxGeometry(0.50, 0.44, 0.07), 0x8D5B36, { seed: 1255 + ri });
      back.position.set(0, 0.64, -0.44);
      const cLegL = createFacetedMesh(new THREE.BoxGeometry(0.06, 0.40, 0.40), 0x334155, { seed: 1258 });
      cLegL.position.set(-0.20, 0.20, -0.22);
      const cLegR = cLegL.clone();
      cLegR.position.x = 0.20;

      // Student colorful backpack hanging neatly on the chair backrest
      const hangBagCols = [0x3B82F6, 0xEC4899, 0x10B981, 0xF59E0B, 0x8B5CF6, 0xEF4444];
      const hangBag = createFacetedMesh(
        createBeveledBoxGeometry(0.32, 0.36, 0.14, 0.02),
        hangBagCols[(ri * 3 + ci) % hangBagCols.length],
        { variance: 0.03, seed: 1262 + ri * 4 + ci },
      );
      hangBag.position.set(0, 0.56, -0.54);

      sd.add(top, legL, legR, frontP, notebook, seat, back, cLegL, cLegR, hangBag);
      examClassroom.add(sd);

      examSeatCoords.push({ x: cx, y: 0.18, z: rz - 0.16 });
    });
  });

  // Teacher's desk & live score laptop in front-left corner of classroom + Scene 8 classroom Live CBT Scoreboard
  const tDesk = createFacetedMesh(createBeveledBoxGeometry(1.65, 0.09, 0.82, 0.02), 0x9C6644, { seed: 1280 });
  tDesk.position.set(-3.35, 0.86, -3.2);
  const tDeskBase = createFacetedMesh(new THREE.BoxGeometry(1.48, 0.68, 0.68), 0x7F5539, { seed: 1281 });
  tDeskBase.position.set(-3.35, 0.52, -3.2);
  const tPaperStack = createFacetedMesh(new THREE.BoxGeometry(0.32, 0.07, 0.24), 0xFFFFFF, { seed: 1282 });
  tPaperStack.position.set(-2.82, 0.94, -3.12);
  const tLaptop = createOpenLaptop(scoresTex, 1285);
  tLaptop.position.set(-3.55, 0.91, -3.22);
  tLaptop.rotation.y = Math.PI + 0.35;
  examClassroom.add(tDesk, tDeskBase, tPaperStack, tLaptop);

  // Classroom Live Score Monitor (cleanly replaces chalkboard during Scene 8, strictly below clock/frames & between windows!)
  const classroomScoreScreen = new THREE.Group();
  const csFrame = createFacetedMesh(new THREE.BoxGeometry(3.60, 2.25, 0.16), 0x0F2044, { seed: 1288 });
  const csFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.40, 2.06),
    new THREE.MeshBasicMaterial({ map: scoresTex }),
  );
  csFace.position.z = 0.09;
  classroomScoreScreen.add(csFrame, csFace);
  classroomScoreScreen.position.set(0.10, 2.38, -4.22);
  classroomScoreScreen.visible = false;
  examClassroom.add(classroomScoreScreen);

  // --- SCENE 9: RUANG GURU INTERIOR (3 TEACHERS ON LAPTOPS OPENING DAPODIK & e-RAPOR CONNECTED TO SERVER) ---
  // Positioned cleanly at (0, 0, 62), open on +Z (camera z ≈ 69.5 <= 120, zero overlap with any other room!)
  const teachersRoom = new THREE.Group();
  teachersRoom.position.set(0, 0, 62);
  teachersRoom.visible = false;
  root.add(teachersRoom);

  const trFloorTex = createTileGridTexture('#F4ECE0', '#DFD3C1', '#F8F2E8', 6, 4, 4);
  const trFloor = new THREE.Mesh(
    new THREE.BoxGeometry(11.2, 0.18, 9.2),
    new THREE.MeshStandardMaterial({ map: trFloorTex, roughness: 0.85, metalness: 0.04 }),
  );
  trFloor.position.y = 0.09;
  trFloor.receiveShadow = true;
  teachersRoom.add(trFloor, createClassroomCeilingSet(1470));

  const trBack = createFacetedMesh(new THREE.BoxGeometry(11.2, 4.6, 0.34), 0xFFFBF5, {
    variance: 0.018,
    seed: 1401,
  });
  trBack.position.set(0, 2.3, -4.45);
  const trWainscot = createFacetedMesh(new THREE.BoxGeometry(11.0, 1.12, 0.08), 0xE2E8F0, {
    seed: 1402,
  });
  trWainscot.position.set(0, 0.72, -4.25);
  const trLeft = createFacetedMesh(new THREE.BoxGeometry(0.34, 4.6, 9.2), 0xF8F4EC, {
    variance: 0.018,
    seed: 1403,
  });
  trLeft.position.set(-5.45, 2.3, 0);
  const trRight = createFacetedMesh(new THREE.BoxGeometry(0.34, 4.6, 9.2), 0xF8F4EC, {
    variance: 0.018,
    seed: 1404,
  });
  trRight.position.set(5.45, 2.3, 0);
  const trRoof = createFacetedMesh(new THREE.BoxGeometry(11.6, 0.30, 9.6), 0xECE8DF, {
    variance: 0.02,
    seed: 1405,
  });
  trRoof.position.set(0, 4.72, 0);
  teachersRoom.add(trBack, trWainscot, trLeft, trRight, trRoof);

  // Compact Server Rack in back-center + dual crisp wall displays (DAPODIK LOKAL & e-RAPOR SEKOLAH) framed cleanly inside 9:16
  const teacherRoomRack = createServerRack(1420);
  teacherRoomRack.position.set(0, 0.18, -3.65);
  teacherRoomRack.scale.setScalar(0.82);
  teachersRoom.add(teacherRoomRack);

  const trDapodikFrame = createFacetedMesh(new THREE.BoxGeometry(2.38, 1.54, 0.14), 0x0F2044, { seed: 1425 });
  trDapodikFrame.position.set(-1.95, 2.92, -4.18);
  const trDapodikFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.24, 1.40),
    new THREE.MeshBasicMaterial({ map: dapodikTex }),
  );
  trDapodikFace.position.set(-1.95, 2.92, -4.09);

  const trEraporFrame = createFacetedMesh(new THREE.BoxGeometry(2.38, 1.54, 0.14), 0x0F2044, { seed: 1426 });
  trEraporFrame.position.set(1.95, 2.92, -4.18);
  const trEraporFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.24, 1.40),
    new THREE.MeshBasicMaterial({ map: eraporTex }),
  );
  trEraporFace.position.set(1.95, 2.92, -4.09);
  teachersRoom.add(trDapodikFrame, trDapodikFace, trEraporFrame, trEraporFace);

  // Corner plants in Ruang Guru
  const trPlantL = createPottedPlant(1.1, 1430, 0xF472B6);
  trPlantL.position.set(-4.35, 0.18, -3.45);
  const trPlantR = createPottedPlant(1.05, 1431);
  trPlantR.position.set(4.35, 0.18, -3.45);
  teachersRoom.add(trPlantL, trPlantR);

  // 3 Teacher Workstations: laptops cleanly offset slightly to the visible side so ALL 3 Dapodik/e-Rapor screens shine clearly & ZERO cables cross any teacher's head!
  const teacherRoomSeatCoords = [];
  const teacherRoomPulses = [];
  const trWorkstations = [
    { x: -1.78, z: -0.10, ry: 0.34, lapOffX: -0.10, tex: dapodikTex, chairCol: 0x334155, cableCol: 0x38BDF8, midOffX: -1.0 },
    { x: 0.0, z: 1.05, ry: 0.0, lapOffX: 0.24, tex: eraporTex, chairCol: 0x4C1D95, cableCol: 0xA855F7, midOffX: 0.90 },
    { x: 1.78, z: -0.10, ry: -0.34, lapOffX: 0.10, tex: eraporTex, chairCol: 0x334155, cableCol: 0x22C55E, midOffX: 1.0 },
  ];
  const trServerOrigin = new THREE.Vector3(0, 1.75, -3.55);
  trWorkstations.forEach((ws, idx) => {
    const deskG = new THREE.Group();
    deskG.position.set(ws.x, 0.18, ws.z);
    deskG.rotation.y = ws.ry;

    const dTop = createFacetedMesh(createBeveledBoxGeometry(1.52, 0.09, 0.82, 0.02), 0xB07A4F, {
      variance: 0.025,
      seed: 1440 + idx,
    });
    dTop.position.set(0, 0.72, 0);
    const dLegL = createFacetedMesh(new THREE.BoxGeometry(0.085, 0.70, 0.68), 0x475569, { seed: 1445 + idx });
    dLegL.position.set(-0.66, 0.35, 0);
    const dLegR = dLegL.clone();
    dLegR.position.x = 0.66;

    // Open glowing laptop cleanly angled on desk so camera sees the full Dapodik/e-Rapor UI!
    const lap = createOpenLaptop(ws.tex, 1450 + idx * 3);
    lap.position.set(ws.lapOffX, 0.77, -0.06);
    lap.rotation.y = ws.lapOffX > 0 ? -0.18 : 0.18;
    lap.scale.setScalar(1.06);

    const mug = createFacetedMesh(new THREE.CylinderGeometry(0.055, 0.05, 0.11, 7), 0xFFFFFF, {
      seed: 1460 + idx,
    });
    mug.position.set(ws.lapOffX > 0 ? -0.52 : 0.52, 0.82, 0.10);

    // Armless ergonomic swivel chair placed cleanly on +Z side facing -Z (zero arm/backrest/skirt clipping!)
    const chair = createMeetingChair(ws.chairCol, 1465 + idx * 10);
    chair.position.set(0, 0, 0.78);
    chair.rotation.y = Math.PI;
    deskG.add(dTop, dLegL, dLegR, lap, mug, chair);
    teachersRoom.add(deskG);

    // Seat position in teachersRoom local coordinates (aligned cleanly with chair cushion center!)
    const seatLocal = new THREE.Vector3(0, 0, 0.78).applyAxisAngle(new THREE.Vector3(0, 1, 0), ws.ry);
    teacherRoomSeatCoords.push({
      x: ws.x + seatLocal.x,
      y: 0.18,
      z: ws.z + seatLocal.z,
      ry: ws.ry + Math.PI,
    });

    // Sleek glowing fiber arc routed cleanly from Server Rack to back of each laptop (zero overlap over teacher heads!)
    const lapLocalOffset = new THREE.Vector3(ws.lapOffX, 0.90, -0.24).applyAxisAngle(new THREE.Vector3(0, 1, 0), ws.ry);
    const lapWorldLocal = new THREE.Vector3(ws.x + lapLocalOffset.x, 0.18 + lapLocalOffset.y, ws.z + lapLocalOffset.z);
    const midPt = new THREE.Vector3(ws.midOffX, 1.55, (ws.z - 3.55) * 0.52);
    const fCurve = new THREE.QuadraticBezierCurve3(trServerOrigin, midPt, lapWorldLocal);
    const fTube = new THREE.Mesh(
      new THREE.TubeGeometry(fCurve, 22, 0.036, 6, false),
      new THREE.MeshBasicMaterial({ color: ws.cableCol, transparent: true, opacity: 0.72 }),
    );
    teachersRoom.add(fTube);

    for (let k = 0; k < 2; k++) {
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.10, 0),
        new THREE.MeshBasicMaterial({ color: ws.cableCol }),
      );
      teachersRoom.add(orb);
      teacherRoomPulses.push({ mesh: orb, curve: fCurve, offset: (idx * 0.25 + k * 0.5) % 1.0 });
    }
  });

  // --- SCENE 10: 2ND-FLOOR TEACHER HOME ROOM (CLEAN CUTAWAY, WIDE WINDOW FACING SCHOOL) ---
  const homeBuilding = new THREE.Group();
  homeBuilding.position.set(22.0, 0, 43.0);
  homeBuilding.rotation.y = 0.34;
  root.add(homeBuilding);
  homeBuilding.add(createContactShadow(10.6, 8.8, 'rect', 0.82));

  const homeLower = createFacetedMesh(new THREE.BoxGeometry(9.2, 3.8, 7.6), 0xEBE2D4, {
    variance: 0.025,
    seed: 940,
  });
  homeLower.position.y = 1.9;
  homeBuilding.add(homeLower);

  const hFloor = createFacetedMesh(new THREE.BoxGeometry(9.4, 0.24, 7.8), 0xD6B588, {
    variance: 0.03,
    seed: 941,
  });
  hFloor.position.y = 3.92;
  homeBuilding.add(hFloor);

  const hWallL = createFacetedMesh(new THREE.BoxGeometry(0.30, 3.3, 7.8), 0xFFF8EE, {
    variance: 0.02,
    seed: 942,
  });
  hWallL.position.set(-4.55, 5.65, 0);
  const hWallR = createFacetedMesh(new THREE.BoxGeometry(0.30, 3.3, 7.8), 0xFFF8EE, {
    variance: 0.02,
    seed: 943,
  });
  hWallR.position.set(4.55, 5.65, 0);
  homeBuilding.add(hWallL, hWallR);

  const hWinSillWall = createFacetedMesh(new THREE.BoxGeometry(9.4, 1.05, 0.32), 0xFFF8EE, {
    variance: 0.02,
    seed: 944,
  });
  hWinSillWall.position.set(0, 4.55, -3.75);
  const hWinSillTop = createFacetedMesh(new THREE.BoxGeometry(7.2, 0.10, 0.44), 0xA6744C, {
    variance: 0.02,
    seed: 945,
  });
  hWinSillTop.position.set(0, 5.10, -3.75);
  const hWinPillarL = createFacetedMesh(new THREE.BoxGeometry(1.15, 2.25, 0.32), 0xFFF8EE, {
    variance: 0.02,
    seed: 946,
  });
  hWinPillarL.position.set(-4.12, 6.18, -3.75);
  const hWinPillarR = createFacetedMesh(new THREE.BoxGeometry(1.15, 2.25, 0.32), 0xFFF8EE, {
    variance: 0.02,
    seed: 947,
  });
  hWinPillarR.position.set(4.12, 6.18, -3.75);

  const hShelf = createFacetedMesh(new THREE.BoxGeometry(0.36, 0.08, 1.8), 0xA6744C, { seed: 948 });
  hShelf.position.set(-4.22, 6.0, -1.6);
  const hPlantPot = createFacetedMesh(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 6), 0xD97757, { seed: 949 });
  hPlantPot.position.set(-4.22, 6.16, -2.0);
  const hPlantTop = createFacetedMesh(new THREE.IcosahedronGeometry(0.22, 0), 0x4FB368, { seed: 9491 });
  hPlantTop.position.set(-4.22, 6.42, -2.0);

  // Cozy home floor rug + curtain rod + framed curtains on window edges + tall bookshelf + ground-floor home window
  const hRug = createFacetedMesh(new THREE.BoxGeometry(3.8, 0.04, 2.8), 0xDDD6FE, {
    variance: 0.025,
    seed: 9492,
    castShadow: false,
  });
  hRug.position.set(0, 4.06, -1.7);
  const curtainRod = createFacetedMesh(new THREE.CylinderGeometry(0.035, 0.035, 7.6, 6), 0x334155, {
    seed: 9493,
  });
  curtainRod.rotation.z = Math.PI / 2;
  curtainRod.position.set(0, 7.22, -3.55);
  [-3.42, 3.42].forEach((cx, idx) => {
    const curtain = createFacetedMesh(new THREE.BoxGeometry(0.46, 2.2, 0.16), 0x7C5CE6, {
      variance: 0.03,
      seed: 9494 + idx,
    });
    curtain.position.set(cx, 6.12, -3.55);
    homeBuilding.add(curtain);
  });
  // Right-wall cozy home bookcase with colorful books
  const hBookcase = createFacetedMesh(new THREE.BoxGeometry(0.44, 1.85, 1.45), 0xA6744C, { seed: 9496 });
  hBookcase.position.set(4.18, 4.96, -1.4);
  homeBuilding.add(hBookcase);
  [0x3B82F6, 0xEF4444, 0x10B981, 0xF59E0B].forEach((col, bi) => {
    const bk = createFacetedMesh(new THREE.BoxGeometry(0.24, 0.28, 0.14), col, { seed: 9501 + bi });
    bk.position.set(4.12, 6.02, -1.8 + bi * 0.22);
    homeBuilding.add(bk);
  });
  const homeLowerWin = createSchoolWindow(2.6, 1.45, 9497, true);
  homeLowerWin.rotation.y = Math.PI / 2;
  homeLowerWin.position.set(-1.6, 2.1, -3.82);
  homeBuilding.add(
    hWinSillWall,
    hWinSillTop,
    hWinPillarL,
    hWinPillarR,
    hShelf,
    hPlantPot,
    hPlantTop,
    hRug,
    curtainRod,
    homeLowerWin,
  );

  const deskTop = createFacetedMesh(createBeveledBoxGeometry(2.5, 0.12, 1.15, 0.02), 0xA6744C, {
    variance: 0.03,
    seed: 950,
  });
  deskTop.position.set(0, 4.92, -2.25);
  const deskLegL = createFacetedMesh(new THREE.BoxGeometry(0.12, 0.86, 0.9), 0x7C5132, { seed: 951 });
  deskLegL.position.set(-1.1, 4.48, -2.25);
  const deskLegR = createFacetedMesh(new THREE.BoxGeometry(0.12, 0.86, 0.9), 0x7C5132, { seed: 952 });
  deskLegR.position.set(1.1, 4.48, -2.25);

  const hChairSeat = createFacetedMesh(new THREE.BoxGeometry(0.66, 0.08, 0.58), 0x334155, { seed: 9521 });
  hChairSeat.position.set(0, 4.46, -1.32);
  const hChairBack = createFacetedMesh(new THREE.BoxGeometry(0.58, 0.48, 0.08), 0x334155, { seed: 9522 });
  hChairBack.position.set(0, 4.76, -0.96);

  const lampBase = createFacetedMesh(new THREE.CylinderGeometry(0.12, 0.15, 0.06, 6), 0x334155, { seed: 9523 });
  lampBase.position.set(-0.92, 5.01, -2.42);
  const lampStem = createFacetedMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 5), 0x475569, { seed: 9524 });
  lampStem.position.set(-0.92, 5.22, -2.42);
  const lampShade = createFacetedMesh(new THREE.ConeGeometry(0.18, 0.22, 6), 0xF59E0B, { seed: 9525 });
  lampShade.position.set(-0.84, 5.42, -2.36);
  const mug = createFacetedMesh(new THREE.CylinderGeometry(0.07, 0.065, 0.14, 7), 0xF8FAFC, { seed: 9526 });
  mug.position.set(0.86, 5.05, -2.18);
  homeBuilding.add(deskTop, deskLegL, deskLegR, hChairSeat, hChairBack, lampBase, lampStem, lampShade, mug);

  const laptop = new THREE.Group();
  laptop.position.set(0, 4.99, -2.35);
  const lapBase = createFacetedMesh(new THREE.BoxGeometry(0.82, 0.04, 0.54), 0x334155, { seed: 953 });
  const lapLid = createFacetedMesh(new THREE.BoxGeometry(0.82, 0.56, 0.04), 0x1E293B, { seed: 954 });
  lapLid.position.set(0, 0.27, -0.26);
  lapLid.rotation.x = -0.18;
  const lapScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.74, 0.48),
    new THREE.MeshBasicMaterial({ map: eraporTex }),
  );
  lapScreen.position.set(0, 0.27, -0.23);
  lapScreen.rotation.x = -0.18;
  laptop.add(lapBase, lapLid, lapScreen);
  homeBuilding.add(laptop);

  const connectedTex = createCanvasSignTexture(680, 148, (ctx, w, h) => {
    ctx.fillStyle = '#0F2044';
    roundRect(ctx, 4, 4, w - 8, h - 8, 24);
    ctx.fill();
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 6;
    roundRect(ctx, 8, 8, w - 16, h - 16, 20);
    ctx.stroke();

    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(58, h / 2, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓', 58, h / 2 + 2);

    ctx.textAlign = 'left';
    ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Terhubung ke server sekolah', 100, h / 2 + 2);
  });
  const connectedPanel = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: connectedTex, transparent: true }),
  );
  connectedPanel.scale.set(14.8, 3.22, 1);
  connectedPanel.position.set(-4.5, 13.0, -6.5);
  connectedPanel.visible = false;
  root.add(connectedPanel);

  // Connects seamlessly from teacher's home laptop, threads out open window, & arches high over parking canopy + classroom roof!
  const remoteSeg1 = new THREE.CubicBezierCurve3(
    new THREE.Vector3(21.12, 5.45, 40.50),
    new THREE.Vector3(20.6, 6.85, 36.2),
    new THREE.Vector3(23.2, 21.5, 8.0),
    new THREE.Vector3(17.5, 15.2, -29.0),
  );
  const remoteSeg2 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(17.5, 15.2, -29.0),
    new THREE.Vector3(8.0, 15.8, -29.0),
    new THREE.Vector3(-1.5, 14.0, -29.0),
  );
  const remoteSeg3 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-1.5, 14.0, -29.0),
    new THREE.Vector3(-0.8, 10.6, -24.2),
    new THREE.Vector3(0.0, 6.9, -19.5),
  );
  const remoteTubeMat = new THREE.MeshBasicMaterial({
    color: 0x22C55E,
    transparent: true,
    opacity: 0.58,
  });
  const remoteTubeGroup = new THREE.Group();
  remoteTubeGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(remoteSeg1, 36, 0.14, 8, false), remoteTubeMat),
    new THREE.Mesh(new THREE.TubeGeometry(remoteSeg2, 24, 0.14, 8, false), remoteTubeMat),
    new THREE.Mesh(new THREE.TubeGeometry(remoteSeg3, 20, 0.14, 8, false), remoteTubeMat),
  );
  remoteTubeGroup.visible = false;
  root.add(remoteTubeGroup);

  const remotePulses = [];
  for (let i = 0; i < 16; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x22C55E : 0xA855F7 });
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), mat);
    orb.visible = false;
    root.add(orb);
    remotePulses.push({ mesh: orb, offset: i / 16 });
  }

  // --- SCENE 11: MEETING ROOM WITH BIG DM TV ("SEKOLAH ANDA") ---
  // Placed at x = -34, y = 0, z = 44 (well inside z <= 120!)
  const meetingRoom = new THREE.Group();
  meetingRoom.position.set(-34, 0, 44);
  root.add(meetingRoom);
  meetingRoom.add(createContactShadow(11.8, 9.6, 'rect', 0.85));

  const mrFloor = createFacetedMesh(new THREE.BoxGeometry(11.0, 0.18, 8.8), 0xE5D3B8, {
    variance: 0.025,
    seed: 960,
  });
  mrFloor.position.y = 0.09;
  meetingRoom.add(mrFloor);

  const mrBack = createFacetedMesh(new THREE.BoxGeometry(11.0, 4.6, 0.34), 0xFFFBF5, {
    variance: 0.02,
    seed: 961,
  });
  mrBack.position.set(0, 2.3, -4.25);
  const mrLeft = createFacetedMesh(new THREE.BoxGeometry(0.34, 4.6, 8.8), 0xF8F4EC, {
    variance: 0.02,
    seed: 962,
  });
  mrLeft.position.set(-5.35, 2.3, 0);
  const mrRight = createFacetedMesh(new THREE.BoxGeometry(0.34, 4.6, 8.8), 0xF8F4EC, {
    variance: 0.02,
    seed: 963,
  });
  mrRight.position.set(5.35, 2.3, 0);
  const mrRoof = createFacetedMesh(new THREE.BoxGeometry(11.6, 0.34, 9.4), 0xECE8DF, {
    variance: 0.02,
    seed: 964,
  });
  mrRoof.position.set(0, 4.72, 0);
  meetingRoom.add(mrBack, mrLeft, mrRight, mrRoof);

  // Conference table (sized cleanly for seated meeting characters!) + 3 swivel office meeting chairs + laptops & coffee cups
  const confTable = createFacetedMesh(createBeveledBoxGeometry(3.85, 0.14, 1.72, 0.03), 0xB07A4F, {
    variance: 0.03,
    seed: 965,
  });
  confTable.position.set(0, 0.84, 0.52);
  const confBase = createFacetedMesh(new THREE.BoxGeometry(2.55, 0.72, 0.72), 0x7A4F2E, { seed: 966 });
  confBase.position.set(0, 0.45, 0.52);
  meetingRoom.add(confTable, confBase);

  // 3 Ergonomic Meeting Chairs positioned around the conference table (all 3 cleanly visible inside 9:16 portrait frame!)
  const meetChairSpecs = [
    { x: -1.42, z: 1.38, ry: Math.PI * 0.78, col: 0x334155, seed: 1510 },
    { x: 0.0, z: 1.88, ry: Math.PI, col: 0x4C1D95, seed: 1525 },
    { x: 1.42, z: 1.38, ry: -Math.PI * 0.78, col: 0x334155, seed: 1540 },
  ];
  meetChairSpecs.forEach((mc) => {
    const chair = createMeetingChair(mc.col, mc.seed);
    chair.position.set(mc.x, 0.18, mc.z);
    chair.rotation.y = mc.ry;
    meetingRoom.add(chair);
  });

  // Subtle decorative wood-slat accent panel framing the big DM TV
  for (let s = -4; s <= 4; s++) {
    if (Math.abs(s) <= 2) continue;
    const slat = createFacetedMesh(new THREE.BoxGeometry(0.18, 3.8, 0.08), 0xC69C72, {
      variance: 0.025,
      seed: 967 + s,
    });
    slat.position.set(s * 0.92, 2.35, -4.04);
    meetingRoom.add(slat);
  }

  // Woven carpet + tabletop open laptop, notebooks & coffee mugs + warm linear pendant light + corner flowering plant
  const mrRug = createFacetedMesh(new THREE.BoxGeometry(6.4, 0.03, 4.4), 0xE2E8F0, {
    variance: 0.02,
    seed: 971,
    castShadow: false,
  });
  mrRug.position.set(0, 0.20, 0.65);
  meetingRoom.add(mrRug);

  // Open silver conference laptop on center of meeting table
  const mrLapBase = createFacetedMesh(new THREE.BoxGeometry(0.62, 0.03, 0.42), 0x94A3B8, { seed: 972 });
  mrLapBase.position.set(0, 0.93, 0.65);
  const mrLapLid = createFacetedMesh(new THREE.BoxGeometry(0.62, 0.40, 0.03), 0x64748B, { seed: 973 });
  mrLapLid.position.set(0, 1.11, 0.45);
  mrLapLid.rotation.x = -0.18;
  meetingRoom.add(mrLapBase, mrLapLid);

  // Sleek overhead linear pendant light fixture
  const mrPendant = createFacetedMesh(new THREE.BoxGeometry(3.2, 0.10, 0.24), 0x1E293B, {
    seed: 974,
    castShadow: false,
  });
  mrPendant.position.set(0, 4.18, 0.55);
  const mrPendantGlow = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.04, 0.16),
    new THREE.MeshBasicMaterial({ color: 0xFEF3C7 }),
  );
  mrPendantGlow.position.set(0, 4.12, 0.55);
  meetingRoom.add(mrPendant, mrPendantGlow);

  [-1.35, 1.35].forEach((mx, idx) => {
    const nb = createFacetedMesh(new THREE.BoxGeometry(0.45, 0.035, 0.34), idx === 0 ? 0x6D28D9 : 0x0F2044, {
      seed: 975 + idx,
    });
    nb.position.set(mx, 0.93, 0.72);
    const cup = createFacetedMesh(new THREE.CylinderGeometry(0.06, 0.055, 0.13, 7), 0xFFFFFF, {
      seed: 977 + idx,
    });
    cup.position.set(mx + (idx === 0 ? 0.38 : -0.38), 0.98, 0.55);
    meetingRoom.add(nb, cup);
  });

  // Potted indoor plants in both corners of meeting room + side window
  const mrPlant = createPottedPlant(1.25, 978, 0xF472B6);
  mrPlant.position.set(-4.35, 0.18, -3.25);
  const mrPlantR = createPottedPlant(1.1, 979);
  mrPlantR.position.set(4.35, 0.18, -3.25);
  const mrWin = createSchoolWindow(2.8, 1.65, 980, false);
  mrWin.position.set(-5.16, 2.45, -0.4);
  meetingRoom.add(mrPlant, mrPlantR, mrWin);

  // Big Wall-Mounted TV displaying Instagram DM to @edteknoinovasi + "Cerita saja dulu"
  const dmTvTex = createCanvasSignTexture(860, 520, (ctx, w, h) => {
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 0, 0, w, h, 26);
    ctx.fill();

    // Header bar
    ctx.fillStyle = '#0F2044';
    ctx.fillRect(0, 0, w, 98);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 36px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Direct Message  ·  @edteknoinovasi', 42, 62);

    // Incoming friendly message bubble
    ctx.fillStyle = '#F1F5F9';
    roundRect(ctx, 42, 134, 540, 114, 24);
    ctx.fill();
    ctx.fillStyle = '#0F2044';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Halo @edteknoinovasi, sekolah kami', 72, 182);
    ctx.fillText('ingin konsultasi server lokal CBT.', 72, 222);

    // Brand purple reply bubble: "Cerita saja dulu"
    ctx.fillStyle = '#6D28D9';
    roundRect(ctx, 250, 276, 568, 120, 24);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Cerita saja dulu', 288, 330);
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#EDE9FE';
    ctx.fillText('Siapa tahu nggak perlu nambah lab :)', 288, 370);

    // Bottom input bar
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    roundRect(ctx, 42, 424, w - 84, 64, 32);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Kirim DM ke @edteknoinovasi...', 78, 464);
  });

  const tvFrame = createFacetedMesh(new THREE.BoxGeometry(4.45, 3.0, 0.22), 0x0F172A, {
    variance: 0.015,
    seed: 970,
  });
  tvFrame.position.set(0, 2.86, -3.95);
  const tvFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.22, 2.78),
    new THREE.MeshBasicMaterial({ map: dmTvTex }),
  );
  tvFace.position.set(0, 2.86, -3.82);
  meetingRoom.add(tvFrame, tvFace);

  return {
    root,
    sky,
    daySunGroup,
    sunCoreMat,
    sunHaloMat,
    flagCloth,
    labSignMeshes,
    serverRoom,
    srDoorLeftPivot,
    srDoorRightPivot,
    installedServerRack,
    dapodikBoard,
    eraporBoard,
    scheduleBoardGroup,
    shiftClockHour,
    shiftClockMinute,
    todBadges,
    examClassroom,
    examChalkboardGroup,
    examSeatCoords,
    classroomScoreScreen,
    teachersRoom,
    teacherRoomRack,
    teacherRoomSeatCoords,
    teacherRoomPulses,
    internetCloudGroup,
    ispTower,
    routeIspCurve,
    routeSchoolCurve,
    internetTubeA,
    internetTubeB,
    internetTubeMat,
    internetPackets,
    studentInternetGroup,
    studentOriginCoords,
    studentUplinkMat,
    studentUplinkPackets,
    studentLoadingRings,
    bottleneckRing,
    bottleneckRingMat,
    lanPulses,
    wifiGroup,
    wifiAps,
    wifiRings,
    wifiPulses,
    scoreBoardGroup,
    confettiItems,
    homeBuilding,
    connectedPanel,
    remoteSeg1,
    remoteSeg2,
    remoteSeg3,
    remoteTubeGroup,
    remotePulses,
    meetingRoom,
  };
}
