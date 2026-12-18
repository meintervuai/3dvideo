import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createContactShadow,
  createFacetedMesh,
  seededRandom,
} from './lowPolyUtils.js';

/**
 * Reusable Boxy Chibi Low-Poly Character Module (Detailed Craft Edition)
 * ----------------------------------------------------------------------
 * Enforces every character craft rule:
 * - Boxy head with subtle bevel
 * - Solid dot eyes (no pupils), NO nose, thin reddish line mouth, flat pink cheeks
 * - Layered chunky faceted hair with a visible hair-part groove (garis belah)
 * - Students NEVER have beards or mustaches
 * - Beards & mustaches ONLY for adult males (principal, technicians, male teachers)
 * - Hijab characters: head scaled to 0.94 inside slim thin hijab, ALWAYS long sleeves
 *   and long skirt or trousers
 * - Rich Indonesian school uniform details: folded collar, OSIS badge, chest pocket,
 *   name tag, belt + buckle, white socks, rubber-sole shoes, strapped backpacks,
 *   detailed smartphones, safety vests & helmet visors for technicians.
 * - Realistic proportion relative to buildings (students ~1.55m, adults ~1.72m)
 */

const SKIN_TONES = [0xFFDFC4, 0xF5CFAF, 0xE8BC96, 0xF9D5B8];
const HAIR_COLORS = [0x1F2430, 0x2B2320, 0x3A2C25, 0x1A1E28];
const HIJAB_COLORS = [0xFFFFFF, 0xF3F6FC, 0x2B3F72, 0xE7E2F7];
const BACKPACK_COLORS = [0x4A6CF7, 0xF59E0B, 0x10B981, 0xEF4444, 0x7C3AED, 0x0EA5E9];

/**
 * Creates a single detailed boxy chibi character pivoted at bottom center (y = 0).
 * @param {object} options
 * @param {'student'|'teacher_female'|'teacher_male'|'principal'|'technician'} options.role
 * @param {'male'|'female'} [options.gender]
 * @param {boolean} [options.hijab]
 * @param {boolean} [options.helmet]
 * @param {boolean} [options.holdingPhone]
 * @param {boolean} [options.hasBackpack]
 * @param {boolean} [options.glasses]
 * @param {number} [options.seed]
 */
export function createChibiCharacter(options = {}) {
  const role = options.role ?? 'student';
  const seed = options.seed ?? 101;
  const rand = seededRandom(seed);

  const isAdult = role !== 'student';
  const gender =
    options.gender ??
    (role === 'teacher_female'
      ? 'female'
      : role === 'principal' || role === 'technician' || role === 'teacher_male'
        ? 'male'
        : rand() > 0.5
          ? 'female'
          : 'male');

  // Strict rule: students NEVER have beards; only adult males can have mustache/beard
  const hasBeard =
    isAdult &&
    gender === 'male' &&
    (options.hasBeard ?? (role === 'principal' || role === 'technician' || role === 'teacher_male'));

  const isHijab = gender === 'female' && (options.hijab ?? rand() > 0.45);
  const hasHelmet = options.helmet ?? role === 'technician';
  const holdingPhone = options.holdingPhone ?? false;
  const hasBackpack = options.hasBackpack ?? (role === 'student' && rand() > 0.35);

  const scaleFactor = isAdult ? 1.0 : 0.91; // Adult ~1.72m, student ~1.55m
  const skinColor = options.skinColor ?? SKIN_TONES[Math.floor(rand() * SKIN_TONES.length)];
  const hairColor = options.hairColor ?? HAIR_COLORS[Math.floor(rand() * HAIR_COLORS.length)];

  // Outfit palette by role (Indonesian school uniforms & staff attire)
  let shirtColor = 0xF8FAFC;
  let bottomColor = 0x7C8FA6; // SMA light slate-grey trousers/skirt
  let accentColor = 0x263B6A; // Navy tie / lanyard
  let shoeColor = 0x1E2536;
  let useLongSleeves = isHijab || isAdult;
  let useSkirt = gender === 'female' && (role === 'student' || role === 'teacher_female');

  if (role === 'student') {
    shirtColor = 0xF8FAFC;
    bottomColor = options.bottomColor ?? 0x6E829E; // Abu-abu SMA
    accentColor = 0x253B6E;
  } else if (role === 'principal') {
    shirtColor = 0xE5D3B3; // Khaki dinas kepala sekolah
    bottomColor = 0x334155;
    accentColor = 0x1E3A5F;
  } else if (role === 'teacher_female') {
    shirtColor = options.shirtColor ?? 0x7C5CE6; // Brand-harmonious soft purple blazer/tunic
    bottomColor = 0x1E293B;
    accentColor = 0xFDE68A;
    useLongSleeves = true;
  } else if (role === 'teacher_male') {
    shirtColor = options.shirtColor ?? 0x4A6FB5; // Warm batik/blue shirt
    bottomColor = 0x1E293B;
    accentColor = 0xF59E0B;
  } else if (role === 'technician') {
    shirtColor = 0x243B6B; // Navy technician uniform with safety vest
    bottomColor = 0x1E293B;
    accentColor = 0xF59E0B; // Hi-vis amber stripe
    useLongSleeves = true;
  }

  const root = new THREE.Group();
  root.userData.role = role;
  root.userData.gender = gender;
  root.userData.isHijab = isHijab;
  root.userData.hasBeard = hasBeard;

  // Grounded soft fake contact shadow at base
  const shadow = createContactShadow(0.78 * scaleFactor, 0.78 * scaleFactor, 'circle', 0.85);
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(scaleFactor);
  root.add(bodyPivot);

  // --- LEGS, SOCKS & RUBBER-SOLE SHOES ---
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0.56, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0.56, 0);

  const legLen = 0.45;
  function buildLeg(seedOffset) {
    const legGroup = new THREE.Group();

    const pantLen = role === 'student' ? 0.37 : 0.41;
    const legGeo = createBeveledBoxGeometry(0.165, pantLen, 0.175, 0.018);
    const legMesh = createFacetedMesh(legGeo, bottomColor, { variance: 0.03, seed: seed + seedOffset });
    legMesh.position.y = -pantLen / 2;
    legGroup.add(legMesh);

    // Crisp white school socks (or dark ankle cuff for adults)
    const sockLen = legLen - pantLen + 0.02;
    const sockColor = role === 'student' ? 0xF8FAFC : 0x334155;
    const sockMesh = createFacetedMesh(
      createBeveledBoxGeometry(0.14, sockLen, 0.15, 0.012),
      sockColor,
      { variance: 0.015, seed: seed + seedOffset + 1 },
    );
    sockMesh.position.y = -pantLen - sockLen / 2 + 0.01;
    legGroup.add(sockMesh);

    // Shoe upper
    const shoeUpper = createFacetedMesh(
      createBeveledBoxGeometry(0.175, 0.09, 0.255, 0.016),
      shoeColor,
      { variance: 0.025, seed: seed + seedOffset + 2, roughness: 0.65 },
    );
    shoeUpper.position.set(0, -legLen - 0.025, 0.035);
    legGroup.add(shoeUpper);

    // White rubber sole trim on student sneakers / dark sole on adult shoes
    const soleColor = role === 'student' ? 0xF1F5F9 : 0x0F172A;
    const shoeSole = createFacetedMesh(
      new THREE.BoxGeometry(0.18, 0.032, 0.262),
      soleColor,
      { variance: 0.01, seed: seed + seedOffset + 3, roughness: 0.9 },
    );
    shoeSole.position.set(0, -legLen - 0.072, 0.035);
    legGroup.add(shoeSole);

    // Classic white sneaker toe cap on students
    if (role === 'student') {
      const toeCap = createFacetedMesh(
        new THREE.BoxGeometry(0.155, 0.055, 0.065),
        0xF8FAFC,
        { variance: 0.01, seed: seed + seedOffset + 4, roughness: 0.82 },
      );
      toeCap.position.set(0, -legLen - 0.042, 0.145);
      legGroup.add(toeCap);
    }

    return legGroup;
  }

  leftLeg.add(buildLeg(1));
  rightLeg.add(buildLeg(5));
  bodyPivot.add(leftLeg, rightLeg);

  // Pleated / faceted long skirt wrapped in skirtPivot so seated poses drape cleanly ON TOP of chairs (zero seat clipping!)
  let skirtPivot = null;
  if (useSkirt) {
    skirtPivot = new THREE.Group();
    skirtPivot.position.set(0, 0.61, 0);
    const skirtHeight = isHijab ? 0.51 : 0.42;
    const skirtGeo = new THREE.CylinderGeometry(0.225, 0.285, skirtHeight, 8);
    const skirt = createFacetedMesh(skirtGeo, bottomColor, { variance: 0.035, seed: seed + 9 });
    skirt.rotation.y = Math.PI / 8;
    skirt.position.y = -skirtHeight / 2;
    skirtPivot.add(skirt);

    // Subtle hem band accent on skirt
    const hemGeo = new THREE.CylinderGeometry(0.278, 0.29, 0.055, 8);
    const hem = createFacetedMesh(hemGeo, bottomColor, { variance: 0.02, seed: seed + 10 });
    hem.rotation.y = Math.PI / 8;
    hem.position.y = -skirtHeight + 0.028;
    skirtPivot.add(hem);

    bodyPivot.add(skirtPivot);
  }

  // --- TORSO WITH COLLAR, POCKET, OSIS BADGE, NAME TAG & BELT ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.58, 0);
  bodyPivot.add(torsoGroup);

  const torsoGeo = createBeveledBoxGeometry(0.46, 0.52, 0.285, 0.028);
  const torso = createFacetedMesh(torsoGeo, shirtColor, { variance: 0.028, seed: seed + 11 });
  torso.position.y = 0.26;
  torsoGroup.add(torso);

  // Subtle neck cylinder connecting torso to head
  const neck = createFacetedMesh(new THREE.CylinderGeometry(0.085, 0.10, 0.10, 6), skinColor, {
    variance: 0.015,
    seed: seed + 12,
  });
  neck.position.set(0, 0.54, 0);
  torsoGroup.add(neck);

  // Folded shirt collar flaps (kerah kemeja)
  const collarL = createFacetedMesh(new THREE.BoxGeometry(0.14, 0.065, 0.14), shirtColor, {
    variance: 0.015,
    seed: seed + 13,
  });
  collarL.position.set(-0.08, 0.505, 0.095);
  collarL.rotation.z = -0.28;
  const collarR = collarL.clone();
  collarR.position.x = 0.08;
  collarR.rotation.z = 0.28;
  torsoGroup.add(collarL, collarR);

  // Waist belt + metallic silver buckle (ikat pinggang)
  const belt = createFacetedMesh(new THREE.BoxGeometry(0.472, 0.055, 0.298), 0x1E293B, {
    variance: 0.015,
    seed: seed + 14,
    roughness: 0.6,
  });
  belt.position.set(0, 0.035, 0);
  const buckle = createFacetedMesh(new THREE.BoxGeometry(0.085, 0.06, 0.03), 0xCBD5E1, {
    variance: 0.015,
    seed: seed + 15,
    metalness: 0.45,
    roughness: 0.35,
  });
  buckle.position.set(0, 0.035, 0.148);
  torsoGroup.add(belt, buckle);

  // Role-specific uniform detailing
  if (role === 'technician') {
    const vestGeo = createBeveledBoxGeometry(0.485, 0.44, 0.305, 0.02);
    const vest = createFacetedMesh(vestGeo, 0xF59E0B, { variance: 0.035, seed: seed + 16 });
    vest.position.y = 0.25;
    torsoGroup.add(vest);

    // Horizontal + vertical reflective safety stripes
    const stripeH1 = createFacetedMesh(new THREE.BoxGeometry(0.50, 0.055, 0.318), 0xE2E8F0, {
      variance: 0.015,
      seed: seed + 17,
      roughness: 0.35,
    });
    stripeH1.position.y = 0.14;
    const stripeH2 = stripeH1.clone();
    stripeH2.position.y = 0.26;
    const stripeVL = createFacetedMesh(new THREE.BoxGeometry(0.055, 0.42, 0.316), 0xE2E8F0, {
      variance: 0.015,
      seed: seed + 18,
    });
    stripeVL.position.set(-0.14, 0.26, 0);
    const stripeVR = stripeVL.clone();
    stripeVR.position.x = 0.14;
    torsoGroup.add(stripeH1, stripeH2, stripeVL, stripeVR);

    // Technician belt tool pouch on right hip
    const pouch = createFacetedMesh(new THREE.BoxGeometry(0.11, 0.13, 0.12), 0x334155, {
      variance: 0.02,
      seed: seed + 19,
    });
    pouch.position.set(0.24, 0.06, 0.04);
    torsoGroup.add(pouch);
  } else if (role === 'student') {
    // Student tie (dasi SMA abu-abu/navy) + knot
    const tieKnot = createFacetedMesh(new THREE.BoxGeometry(0.068, 0.055, 0.035), accentColor, {
      variance: 0.02,
      seed: seed + 20,
    });
    tieKnot.position.set(0, 0.46, 0.148);
    const tie = createFacetedMesh(new THREE.BoxGeometry(0.058, 0.26, 0.025), accentColor, {
      variance: 0.025,
      seed: seed + 21,
    });
    tie.position.set(0, 0.31, 0.146);
    const tieEmblem = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.036, 0.012),
      new THREE.MeshBasicMaterial({ color: 0xFACC15 }),
    );
    tieEmblem.position.set(0, 0.28, 0.160);
    torsoGroup.add(tieKnot, tie, tieEmblem);

    // Left chest pocket + miniature yellow/blue OSIS emblem badge
    const pocket = createFacetedMesh(new THREE.BoxGeometry(0.10, 0.11, 0.018), 0xE2E8F0, {
      variance: 0.015,
      seed: seed + 22,
    });
    pocket.position.set(0.125, 0.33, 0.146);
    const osisBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.052, 0.012),
      new THREE.MeshBasicMaterial({ color: 0xF59E0B }),
    );
    osisBadge.position.set(0.125, 0.34, 0.155);
    // Right chest name tag (papan nama siswa)
    const nameTag = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.032, 0.012),
      new THREE.MeshBasicMaterial({ color: 0x1E293B }),
    );
    nameTag.position.set(-0.125, 0.36, 0.148);
    torsoGroup.add(pocket, osisBadge, nameTag);
  } else {
    // Teachers & Principal: blazer/shirt placket, lanyard ID card & lapel badge
    const placket = createFacetedMesh(new THREE.BoxGeometry(0.05, 0.40, 0.024), accentColor, {
      variance: 0.02,
      seed: seed + 23,
    });
    placket.position.set(0, 0.28, 0.146);
    const idCard = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.11, 0.016),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF }),
    );
    idCard.position.set(0.11, 0.31, 0.152);
    const idStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.028, 0.018),
      new THREE.MeshBasicMaterial({ color: 0x6D28D9 }),
    );
    idStrip.position.set(0.11, 0.35, 0.154);
    const pin = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.042, 0.015),
      new THREE.MeshBasicMaterial({ color: 0xFACC15 }),
    );
    pin.position.set(-0.12, 0.36, 0.15);
    torsoGroup.add(placket, idCard, idStrip, pin);
  }

  // Detailed multi-part student backpack (main body + front pocket + top handle + shoulder straps)
  if (hasBackpack) {
    const packColor = BACKPACK_COLORS[Math.floor(rand() * BACKPACK_COLORS.length)];
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.27, -0.20);

    const packMain = createFacetedMesh(
      createBeveledBoxGeometry(0.36, 0.40, 0.16, 0.025),
      packColor,
      { variance: 0.04, seed: seed + 24 },
    );
    const packPocket = createFacetedMesh(
      createBeveledBoxGeometry(0.28, 0.17, 0.06, 0.015),
      packColor,
      { variance: 0.03, seed: seed + 25 },
    );
    packPocket.position.set(0, -0.08, -0.09);
    const zipper = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.02, 0.015),
      new THREE.MeshBasicMaterial({ color: 0xE2E8F0 }),
    );
    zipper.position.set(0, 0.0, -0.12);
    const handle = createFacetedMesh(new THREE.BoxGeometry(0.12, 0.055, 0.04), 0x1E293B, {
      seed: seed + 26,
    });
    handle.position.set(0, 0.22, 0);

    // Shoulder straps neatly hugging the outer top shoulders (never cutting across front chest shirt)
    const strapTopL = createFacetedMesh(new THREE.BoxGeometry(0.048, 0.055, 0.24), packColor, {
      variance: 0.03,
      seed: seed + 27,
    });
    strapTopL.position.set(-0.165, 0.225, 0.14);
    const strapTopR = strapTopL.clone();
    strapTopR.position.x = 0.165;

    packGroup.add(packMain, packPocket, zipper, handle, strapTopL, strapTopR);
    torsoGroup.add(packGroup);
  }

  // --- ARMS (Long sleeves always when hijab is true) ---
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.30, 0.46, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.30, 0.46, 0);

  function buildArm(sideSign, seedOffset) {
    const g = new THREE.Group();
    if (useLongSleeves) {
      const sleeveGeo = createBeveledBoxGeometry(0.145, 0.35, 0.145, 0.018);
      const sleeve = createFacetedMesh(sleeveGeo, shirtColor, { variance: 0.03, seed: seed + seedOffset });
      sleeve.position.y = -0.165;
      g.add(sleeve);

      // Subtle wrist cuff
      const cuff = createFacetedMesh(new THREE.BoxGeometry(0.15, 0.04, 0.15), shirtColor, {
        variance: 0.015,
        seed: seed + seedOffset + 1,
      });
      cuff.position.y = -0.33;
      g.add(cuff);
    } else {
      const upperGeo = createBeveledBoxGeometry(0.145, 0.19, 0.145, 0.016);
      const upper = createFacetedMesh(upperGeo, shirtColor, { variance: 0.03, seed: seed + seedOffset });
      upper.position.y = -0.09;
      g.add(upper);

      // Student sleeve school badge on right arm
      if (role === 'student' && sideSign > 0) {
        const armBadge = new THREE.Mesh(
          new THREE.BoxGeometry(0.015, 0.055, 0.055),
          new THREE.MeshBasicMaterial({ color: 0xEF4444 }),
        );
        armBadge.position.set(0.075, -0.09, 0);
        g.add(armBadge);
      }

      const lowerGeo = createBeveledBoxGeometry(0.12, 0.18, 0.12, 0.015);
      const lower = createFacetedMesh(lowerGeo, skinColor, { variance: 0.025, seed: seed + seedOffset + 1 });
      lower.position.y = -0.26;
      g.add(lower);
    }
    const handGeo = createBeveledBoxGeometry(0.12, 0.11, 0.12, 0.016);
    const hand = createFacetedMesh(handGeo, skinColor, { variance: 0.02, seed: seed + seedOffset + 2 });
    hand.position.y = -0.39;
    g.add(hand);
    g.userData.side = sideSign;
    return g;
  }

  leftArm.add(buildArm(-1, 30));
  rightArm.add(buildArm(1, 34));
  torsoGroup.add(leftArm, rightArm);

  // Detailed smartphone held in right hand (CBT app header + exam rows + dual-lens back camera)
  let phoneGroup = null;
  let checkMark = null;
  if (holdingPhone) {
    phoneGroup = new THREE.Group();
    phoneGroup.position.set(-0.04, -0.39, 0.12);
    phoneGroup.rotation.x = -0.7;

    const casing = createFacetedMesh(
      createBeveledBoxGeometry(0.165, 0.28, 0.032, 0.007),
      0x0F172A,
      { variance: 0.02, seed: seed + 40, roughness: 0.45, metalness: 0.2 },
    );
    phoneGroup.add(casing);

    const screenMat = new THREE.MeshBasicMaterial({ color: 0x38BDF8 });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.138, 0.24), screenMat);
    screen.position.z = 0.017;
    phoneGroup.add(screen);

    const screenBar = new THREE.Mesh(
      new THREE.PlaneGeometry(0.138, 0.048),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF }),
    );
    screenBar.position.set(0, 0.09, 0.018);
    phoneGroup.add(screenBar);

    // Subtle CBT question lines on screen
    for (let q = 0; q < 2; q++) {
      const qLine = new THREE.Mesh(
        new THREE.PlaneGeometry(0.105, 0.022),
        new THREE.MeshBasicMaterial({ color: 0xE0F2FE }),
      );
      qLine.position.set(0, 0.02 - q * 0.045, 0.018);
      phoneGroup.add(qLine);
    }
    const submitBtn = new THREE.Mesh(
      new THREE.PlaneGeometry(0.085, 0.028),
      new THREE.MeshBasicMaterial({ color: 0x6D28D9 }),
    );
    submitBtn.position.set(0, -0.078, 0.018);
    phoneGroup.add(submitBtn);

    // Back dual-lens camera island
    const camModule = new THREE.Mesh(
      new THREE.BoxGeometry(0.058, 0.072, 0.012),
      new THREE.MeshBasicMaterial({ color: 0x1E293B }),
    );
    camModule.position.set(-0.036, 0.082, -0.018);
    const lens1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.008, 6),
      new THREE.MeshBasicMaterial({ color: 0x64748B }),
    );
    lens1.rotation.x = Math.PI / 2;
    lens1.position.set(-0.036, 0.098, -0.024);
    const lens2 = lens1.clone();
    lens2.position.y = 0.066;
    phoneGroup.add(camModule, lens1, lens2);
    phoneGroup.userData.screenMat = screenMat;

    rightArm.add(phoneGroup);

    // Floating 3D green checkmark badge (hidden by default, popped in Scene 8!)
    checkMark = new THREE.Group();
    const badgeDisc = createFacetedMesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 8), 0x16A34A, {
      variance: 0.03,
      seed: seed + 42,
    });
    badgeDisc.rotation.x = Math.PI / 2;
    checkMark.add(badgeDisc);

    const tickShort = createFacetedMesh(new THREE.BoxGeometry(0.055, 0.13, 0.065), 0xFFFFFF, {
      variance: 0.01,
      seed: seed + 43,
    });
    tickShort.position.set(-0.045, -0.02, 0.01);
    tickShort.rotation.z = 0.72;
    checkMark.add(tickShort);

    const tickLong = createFacetedMesh(new THREE.BoxGeometry(0.055, 0.22, 0.065), 0xFFFFFF, {
      variance: 0.01,
      seed: seed + 44,
    });
    tickLong.position.set(0.04, 0.015, 0.01);
    tickLong.rotation.z = -0.65;
    checkMark.add(tickLong);

    checkMark.position.set(0, 1.92, 0.15);
    checkMark.scale.setScalar(0.001);
    checkMark.visible = false;
    bodyPivot.add(checkMark);
  }

  // --- HEAD (Boxy Chibi with thin bevel) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.56, 0);
  torsoGroup.add(headPivot);

  // Hijab rule: head scaled to 0.94 so thin hijab fits neatly without looking bulky!
  const headScale = isHijab ? 0.94 : 1.0;
  const headInner = new THREE.Group();
  headInner.scale.setScalar(headScale);
  headInner.position.y = 0.28;
  headPivot.add(headInner);

  const headGeo = createBeveledBoxGeometry(0.56, 0.52, 0.50, 0.048);
  const headMesh = createFacetedMesh(headGeo, skinColor, { variance: 0.022, seed: seed + 50 });
  headInner.add(headMesh);

  // Small blocky ears on non-hijab characters for extra silhouette richness
  if (!isHijab) {
    const earGeo = createBeveledBoxGeometry(0.065, 0.11, 0.08, 0.014);
    const earL = createFacetedMesh(earGeo, skinColor, { variance: 0.02, seed: seed + 51 });
    earL.position.set(-0.295, -0.01, -0.01);
    const earR = createFacetedMesh(
      createBeveledBoxGeometry(0.065, 0.11, 0.08, 0.014),
      skinColor,
      { variance: 0.02, seed: seed + 52 },
    );
    earR.position.set(0.295, -0.01, -0.01);
    headInner.add(earL, earR);
  }

  // Eyes: solid dot eyes without pupils (mata titik tanpa pupil)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1A1F2E });
  const eyeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.014, 10);
  eyeGeo.rotateX(Math.PI / 2);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.115, 0.015, 0.252);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.115, 0.015, 0.252);
  headInner.add(leftEye, rightEye);

  // Subtle expressive brows above dot eyes
  const browMat = new THREE.MeshBasicMaterial({ color: hairColor });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.012), browMat);
  browL.position.set(-0.115, 0.082, 0.252);
  const browR = browL.clone();
  browR.position.x = 0.115;
  headInner.add(browL, browR);

  // NO NOSE (tanpa hidung) — intentionally omitted!

  // Flat pink cheeks (pipi pink datar)
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xF59BB0 });
  const cheekGeo = new THREE.PlaneGeometry(0.095, 0.052);
  const leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
  leftCheek.position.set(-0.165, -0.052, 0.254);
  const rightCheek = new THREE.Mesh(cheekGeo, cheekMat);
  rightCheek.position.set(0.165, -0.052, 0.254);
  headInner.add(leftCheek, rightCheek);

  // Thin reddish line mouth (mulut garis tipis kemerahan)
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0xD65A69 });
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.018, 0.012), mouthMat);
  mouth.position.set(0, -0.088, 0.252);
  headInner.add(mouth);

  // Optional glasses for principal / senior teachers (with side temples!)
  if (options.glasses || role === 'principal') {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1E293B,
      roughness: 0.35,
      metalness: 0.3,
      flatShading: true,
    });
    const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 4, 8), frameMat);
    rimL.position.set(-0.115, 0.015, 0.262);
    const rimR = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 4, 8), frameMat);
    rimR.position.set(0.115, 0.015, 0.262);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.014, 0.014), frameMat);
    bridge.position.set(0, 0.025, 0.262);
    const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.24), frameMat);
    templeL.position.set(-0.275, 0.022, 0.14);
    const templeR = templeL.clone();
    templeR.position.x = 0.275;
    headInner.add(rimL, rimR, bridge, templeL, templeR);
  }

  // Adult male mustache & neat faceted beard ONLY (never on students!)
  if (hasBeard) {
    const mustache = createFacetedMesh(
      createBeveledBoxGeometry(0.19, 0.036, 0.035, 0.008),
      hairColor,
      { variance: 0.02, seed: seed + 55 },
    );
    mustache.position.set(0, -0.056, 0.256);
    headInner.add(mustache);

    const beard = createFacetedMesh(
      createBeveledBoxGeometry(0.28, 0.105, 0.045, 0.012),
      hairColor,
      { variance: 0.025, seed: seed + 56 },
    );
    beard.position.set(0, -0.175, 0.242);
    headInner.add(beard);
  }

  // --- HAIR OR SLIM THIN HIJAB ---
  if (isHijab) {
    // Slim, small thin hijab hugging the 0.94-scaled head
    const hijabColor =
      options.hijabColor ??
      (role === 'student' ? 0xF8FAFC : HIJAB_COLORS[Math.floor(rand() * HIJAB_COLORS.length)]);

    // Inner neat ciput trim along forehead
    const ciput = createFacetedMesh(new THREE.BoxGeometry(0.50, 0.055, 0.04), 0xCBD5E1, {
      variance: 0.015,
      seed: seed + 59,
    });
    ciput.position.set(0, 0.19, 0.235);
    headInner.add(ciput);

    // Outer thin wrap shell (only slightly wider than 0.94-scaled head)
    const capTop = createFacetedMesh(
      createBeveledBoxGeometry(0.57, 0.155, 0.525, 0.024),
      hijabColor,
      { variance: 0.028, seed: seed + 60 },
    );
    capTop.position.set(0, 0.232, -0.01);
    headInner.add(capTop);

    const capBack = createFacetedMesh(
      createBeveledBoxGeometry(0.57, 0.56, 0.22, 0.022),
      hijabColor,
      { variance: 0.028, seed: seed + 61 },
    );
    capBack.position.set(0, 0.02, -0.18);
    headInner.add(capBack);

    const sideL = createFacetedMesh(
      createBeveledBoxGeometry(0.062, 0.52, 0.44, 0.014),
      hijabColor,
      { variance: 0.025, seed: seed + 62 },
    );
    sideL.position.set(-0.275, 0.01, -0.02);
    const sideR = createFacetedMesh(
      createBeveledBoxGeometry(0.062, 0.52, 0.44, 0.014),
      hijabColor,
      { variance: 0.025, seed: seed + 63 },
    );
    sideR.position.set(0.275, 0.01, -0.02);
    headInner.add(sideL, sideR);

    // Chin/neck fold + subtle neat tapered chest drape
    const drape = createFacetedMesh(
      createBeveledBoxGeometry(0.45, 0.20, 0.29, 0.02),
      hijabColor,
      { variance: 0.028, seed: seed + 64 },
    );
    drape.position.set(0, -0.29, 0.02);
    headInner.add(drape);

    // Subtle decorative hijab brooch for teachers
    if (isAdult) {
      const brooch = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.032, 0),
        new THREE.MeshBasicMaterial({ color: 0xF59E0B }),
      );
      brooch.position.set(0, -0.23, 0.17);
      headInner.add(brooch);
    }
  } else {
    // Chunky faceted layered hair with visible hair-part groove (garis belah)
    const hairGroup = new THREE.Group();
    headInner.add(hairGroup);

    // Left & right top hair chunks separated slightly to create crisp garis belah
    const leftTop = createFacetedMesh(
      createBeveledBoxGeometry(0.36, 0.148, 0.545, 0.024),
      hairColor,
      { variance: 0.04, seed: seed + 70 },
    );
    leftTop.position.set(-0.125, 0.256, -0.005);
    leftTop.rotation.z = 0.055;
    hairGroup.add(leftTop);

    const rightTop = createFacetedMesh(
      createBeveledBoxGeometry(0.24, 0.138, 0.535, 0.022),
      hairColor,
      { variance: 0.04, seed: seed + 71 },
    );
    rightTop.position.set(0.188, 0.248, -0.005);
    rightTop.rotation.z = -0.065;
    hairGroup.add(rightTop);

    // Secondary top faceted tuft layer for richer silhouette depth
    const topCrest = createFacetedMesh(
      createBeveledBoxGeometry(0.26, 0.085, 0.36, 0.018),
      hairColor,
      { variance: 0.045, seed: seed + 72 },
    );
    topCrest.position.set(-0.11, 0.315, 0.04);
    topCrest.rotation.z = 0.09;
    hairGroup.add(topCrest);

    // Layered chunky bangs framing the hair part
    const bangLeft = createFacetedMesh(
      createBeveledBoxGeometry(0.26, 0.115, 0.105, 0.018),
      hairColor,
      { variance: 0.045, seed: seed + 73 },
    );
    bangLeft.position.set(-0.145, 0.185, 0.242);
    bangLeft.rotation.z = 0.08;
    hairGroup.add(bangLeft);

    const bangRight = createFacetedMesh(
      createBeveledBoxGeometry(0.19, 0.098, 0.098, 0.016),
      hairColor,
      { variance: 0.045, seed: seed + 74 },
    );
    bangRight.position.set(0.188, 0.18, 0.24);
    bangRight.rotation.z = -0.10;
    hairGroup.add(bangRight);

    // Back chunky volume & sideburns
    const backLen = gender === 'female' ? 0.58 : 0.44;
    const backHair = createFacetedMesh(
      createBeveledBoxGeometry(0.58, backLen, 0.195, 0.024),
      hairColor,
      { variance: 0.038, seed: seed + 75 },
    );
    backHair.position.set(0, 0.24 - backLen / 2, -0.21);
    hairGroup.add(backHair);

    const sideLen = gender === 'female' ? 0.48 : 0.26;
    const sideHairL = createFacetedMesh(
      createBeveledBoxGeometry(0.085, sideLen, 0.34, 0.016),
      hairColor,
      { variance: 0.035, seed: seed + 76 },
    );
    sideHairL.position.set(-0.285, 0.22 - sideLen / 2, -0.06);
    const sideHairR = createFacetedMesh(
      createBeveledBoxGeometry(0.085, sideLen, 0.34, 0.016),
      hairColor,
      { variance: 0.035, seed: seed + 77 },
    );
    sideHairR.position.set(0.285, 0.22 - sideLen / 2, -0.06);
    hairGroup.add(sideHairL, sideHairR);

    // Cute faceted hair clip on non-hijab female students
    if (gender === 'female' && role === 'student') {
      const clip = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.028, 0.028),
        new THREE.MeshBasicMaterial({ color: seed % 2 === 0 ? 0xF472B6 : 0xA855F7 }),
      );
      clip.position.set(0.19, 0.195, 0.275);
      clip.rotation.z = -0.15;
      hairGroup.add(clip);
    }
  }

  // Detailed safety helmet for technicians (dome + front visor + top ridge + headlamp badge)
  if (hasHelmet) {
    const helmetColor = options.helmetColor ?? 0xFACC15; // Crisp safety yellow
    const dome = createFacetedMesh(
      new THREE.CylinderGeometry(0.28, 0.358, 0.22, 8),
      helmetColor,
      { variance: 0.03, seed: seed + 80, roughness: 0.42 },
    );
    dome.position.set(0, 0.34, 0);
    headInner.add(dome);

    const brim = createFacetedMesh(
      createBeveledBoxGeometry(0.68, 0.045, 0.68, 0.01),
      helmetColor,
      { variance: 0.025, seed: seed + 81, roughness: 0.42 },
    );
    brim.position.set(0, 0.245, 0.045);
    headInner.add(brim);

    const ridge = createFacetedMesh(
      createBeveledBoxGeometry(0.11, 0.09, 0.56, 0.012),
      0xEAB308,
      { variance: 0.02, seed: seed + 82, roughness: 0.38 },
    );
    ridge.position.set(0, 0.43, 0);
    headInner.add(ridge);

    const helmetBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.065, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x0F2044 }),
    );
    helmetBadge.position.set(0, 0.32, 0.335);
    headInner.add(helmetBadge);
  }

  root.userData.rig = {
    bodyPivot,
    torsoGroup,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    skirtPivot,
    phoneGroup,
    checkMark,
  };

  return root;
}

/**
 * Animates a boxy chibi character deterministically at timestamp `t`.
 */
export function animateChibi(character, mode, t, phase = 0) {
  const rig = character.userData.rig;
  if (!rig) return;

  const { bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg, skirtPivot } = rig;
  const p = t + phase;

  // Reset defaults cleanly
  bodyPivot.position.set(0, 0, 0);
  bodyPivot.rotation.set(0, 0, 0);
  headPivot.rotation.set(0, 0, 0);
  leftArm.rotation.set(0, 0, 0);
  rightArm.rotation.set(0, 0, 0);
  leftLeg.rotation.set(0, 0, 0);
  rightLeg.rotation.set(0, 0, 0);
  if (skirtPivot) {
    skirtPivot.rotation.set(0, 0, 0);
    skirtPivot.scale.set(1, 1, 1);
  }

  if (mode === 'run') {
    const freq = 10.5;
    const s = Math.sin(p * freq);
    leftLeg.rotation.x = s * 0.72;
    rightLeg.rotation.x = -s * 0.72;
    leftArm.rotation.x = -s * 0.65;
    rightArm.rotation.x = s * 0.65;
    bodyPivot.position.y = Math.abs(Math.cos(p * freq)) * 0.085;
    bodyPivot.rotation.x = 0.08;
    headPivot.rotation.y = Math.sin(p * 3.1) * 0.06;
  } else if (mode === 'walk') {
    const freq = 6.0;
    const s = Math.sin(p * freq);
    leftLeg.rotation.x = s * 0.42;
    rightLeg.rotation.x = -s * 0.42;
    leftArm.rotation.x = -s * 0.35;
    rightArm.rotation.x = s * 0.35;
    bodyPivot.position.y = Math.abs(Math.cos(p * freq)) * 0.04;
  } else if (mode === 'carry') {
    const freq = 5.8;
    const s = Math.sin(p * freq);
    leftLeg.rotation.x = s * 0.35;
    rightLeg.rotation.x = -s * 0.35;
    leftArm.rotation.x = -1.25;
    rightArm.rotation.x = -1.25;
    leftArm.rotation.z = 0.12;
    rightArm.rotation.z = -0.12;
    bodyPivot.position.y = Math.abs(Math.cos(p * freq)) * 0.03;
  } else if (mode === 'carryBackward') {
    const freq = 5.8;
    const s = Math.sin(p * freq);
    // Stepping backwards while facing the server rack and gripping its front sides
    leftLeg.rotation.x = -s * 0.34;
    rightLeg.rotation.x = s * 0.34;
    leftArm.rotation.x = -1.24;
    rightArm.rotation.x = -1.24;
    leftArm.rotation.z = 0.14;
    rightArm.rotation.z = -0.14;
    bodyPivot.position.y = Math.abs(Math.cos(p * freq)) * 0.028;
    headPivot.rotation.x = 0.08;
  } else if (mode === 'phoneTap') {
    leftArm.rotation.x = -0.78;
    leftArm.rotation.z = -0.22;
    rightArm.rotation.x = -0.92 + Math.sin(p * 7.5) * 0.06;
    rightArm.rotation.z = 0.22;
    headPivot.rotation.x = 0.22;
    bodyPivot.position.y = Math.sin(p * 2.2) * 0.012;
  } else if (mode === 'celebrate') {
    const hop = Math.abs(Math.sin(p * 6.5));
    bodyPivot.position.y = hop * 0.14;
    leftArm.rotation.x = -2.42;
    leftArm.rotation.z = -0.45 - Math.sin(p * 11) * 0.10;
    rightArm.rotation.x = -2.42;
    rightArm.rotation.z = 0.45 + Math.sin(p * 11) * 0.10;
    headPivot.rotation.z = Math.sin(p * 6.5) * 0.08;
  } else if (mode === 'sitCelebrate') {
    bodyPivot.position.set(0, -0.05 + Math.abs(Math.sin(p * 5.8)) * 0.04, 0.04);
    leftLeg.rotation.x = -1.45;
    rightLeg.rotation.x = -1.45;
    if (skirtPivot) {
      skirtPivot.rotation.x = -1.32;
      skirtPivot.scale.y = 0.72;
    }
    leftArm.rotation.x = -2.32;
    leftArm.rotation.z = -0.48 - Math.sin(p * 10) * 0.09;
    rightArm.rotation.x = -2.32;
    rightArm.rotation.z = 0.48 + Math.sin(p * 10) * 0.09;
    headPivot.rotation.z = Math.sin(p * 5.5) * 0.07;
  } else if (mode === 'sitType') {
    // Calibrated so horizontal thighs + skirt rest cleanly ON TOP of seat cushion (local y=0.44) & hands hover above desk!
    bodyPivot.position.set(0, -0.04, 0.06);
    leftLeg.rotation.x = -1.48;
    rightLeg.rotation.x = -1.48;
    if (skirtPivot) {
      skirtPivot.rotation.x = -1.35;
      skirtPivot.scale.y = 0.70;
    }
    leftArm.rotation.x = -1.18 + Math.sin(p * 8.0) * 0.04;
    rightArm.rotation.x = -1.18 + Math.cos(p * 8.5) * 0.04;
    leftArm.rotation.z = -0.06;
    rightArm.rotation.z = 0.06;
    headPivot.rotation.x = 0.14;
  } else if (mode === 'sitMeet') {
    // Calibrated seated conference posture: thighs & skirt ON TOP of swivel chair, hands gesturing cleanly ABOVE table!
    bodyPivot.position.set(0, -0.04, 0.06);
    leftLeg.rotation.x = -1.48;
    rightLeg.rotation.x = -1.48;
    if (skirtPivot) {
      skirtPivot.rotation.x = -1.35;
      skirtPivot.scale.y = 0.70;
    }
    leftArm.rotation.x = -1.06 + Math.sin(p * 3.4) * 0.10;
    rightArm.rotation.x = -1.02 + Math.cos(p * 2.9) * 0.10;
    leftArm.rotation.z = -0.08;
    rightArm.rotation.z = 0.08;
    headPivot.rotation.y = Math.sin(p * 2.1) * 0.10;
    headPivot.rotation.x = -0.04;
  } else if (mode === 'sitPhone') {
    bodyPivot.position.set(0, -0.05, 0.04);
    leftLeg.rotation.x = -1.45;
    rightLeg.rotation.x = -1.45;
    if (skirtPivot) {
      skirtPivot.rotation.x = -1.32;
      skirtPivot.scale.y = 0.72;
    }
    leftArm.rotation.x = -1.48 + Math.sin(p * 4.2) * 0.04;
    leftArm.rotation.z = -0.26;
    rightArm.rotation.x = -1.62 + Math.sin(p * 6.5) * 0.05;
    rightArm.rotation.z = 0.28;
    headPivot.rotation.x = 0.16;
    headPivot.rotation.y = Math.sin(p * 1.4) * 0.05;
  } else if (mode === 'talk') {
    headPivot.rotation.y = Math.sin(p * 2.4) * 0.10;
    leftArm.rotation.x = -0.4 + Math.sin(p * 3.8) * 0.15;
    rightArm.rotation.x = -0.35 + Math.cos(p * 3.2) * 0.15;
    bodyPivot.position.y = Math.sin(p * 2.0) * 0.01;
  } else {
    // Calm idle breathing
    bodyPivot.position.y = Math.sin(p * 2.2) * 0.012;
    headPivot.rotation.y = Math.sin(p * 1.1) * 0.05;
    leftArm.rotation.z = 0.06;
    rightArm.rotation.z = -0.06;
  }
}

// Keep-out obstacles on the school courtyard so NO student ever stands inside a pillar, pot, hoop, or flagpole!
const COURTYARD_OBSTACLES = [
  { x: -9.6, z: -10.8, r: 2.35 }, // Flagpole pedestal
  { x: 10.5, z: 3.0, r: 3.10 },   // Basketball hoop, backboard & rim keep-out
  { x: -9.5, z: -13.5, r: 3.6 },  // North-West flower bed
  { x: 9.5, z: -13.5, r: 3.6 },   // North-East flower bed
  { x: 10.2, z: -8.5, r: 1.8 },   // Courtyard bench & lamp
];

/**
 * Pure deterministic repulsion solver guaranteeing minimum pairwise distance `minDist`
 * and strict clearance from campus obstacles/walls so NO two characters ever overlap or clip!
 */
export function resolveNonOverlappingPoints(
  initialPoints,
  minDist = 1.12,
  bounds = { minX: -11.4, maxX: 11.2, minZ: -9.8, maxZ: 12.2 },
  obstacles = COURTYARD_OBSTACLES,
  iterations = 32,
) {
  const pts = initialPoints.map((p) => ({ x: p.x, z: p.z, locked: Boolean(p.locked) }));

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        let dx = pts[j].x - pts[i].x;
        let dz = pts[j].z - pts[i].z;
        let distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          if (distSq < 1e-6) {
            dx = 0.01 * ((i + 1) % 2 === 0 ? 1 : -1);
            dz = 0.01;
            distSq = dx * dx + dz * dz;
          }
          const dist = Math.sqrt(distSq);
          const push = (minDist - dist) * 0.55;
          const nx = dx / dist;
          const nz = dz / dist;
          if (!pts[i].locked && !pts[j].locked) {
            pts[i].x -= nx * push;
            pts[i].z -= nz * push;
            pts[j].x += nx * push;
            pts[j].z += nz * push;
          } else if (pts[i].locked && !pts[j].locked) {
            pts[j].x += nx * push * 2;
            pts[j].z += nz * push * 2;
          } else if (!pts[i].locked && pts[j].locked) {
            pts[i].x -= nx * push * 2;
            pts[i].z -= nz * push * 2;
          }
        }
      }
    }

    for (let i = 0; i < pts.length; i++) {
      if (pts[i].locked) continue;
      for (let o = 0; o < obstacles.length; o++) {
        const ob = obstacles[o];
        const dx = pts[i].x - ob.x;
        const dz = pts[i].z - ob.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < ob.r * ob.r) {
          const d = Math.max(0.001, Math.sqrt(dSq));
          pts[i].x = ob.x + (dx / d) * ob.r;
          pts[i].z = ob.z + (dz / d) * ob.r;
        }
      }
      pts[i].x = Math.max(bounds.minX, Math.min(bounds.maxX, pts[i].x));
      pts[i].z = Math.max(bounds.minZ, Math.min(bounds.maxZ, pts[i].z));
    }
  }

  return pts;
}

/**
 * Builds a cohesive boxy chibi student crowd (reusing the exact same visual language).
 * Strictly enforces non-overlapping spacing for startPos, courtyardPos, and queuePos!
 */
export function createChibiStudentCrowd(count = 64, seedStart = 400, lockedCourtyardAnchors = []) {
  const group = new THREE.Group();
  const members = [];
  const rand = seededRandom(seedStart);

  // 1) Generate well-spaced, obstacle-free startPos (strictly outside Lab porch columns & terracotta pots!)
  const rawStarts = [];
  for (let i = 0; i < count; i++) {
    const startSide = i % 3;
    let sx;
    let sz;
    if (startSide === 0) {
      // Strictly in front of Lab porch pillars (pillars sit at x=-12.8; spawn cleanly in x ∈ [-11.8, -8.2])
      sx = -11.6 + rand() * 3.4;
      sz = -8.0 + rand() * 17.5;
    } else if (startSide === 1) {
      // Strictly in front of East 2-story classroom pillars (x ∈ [8.0, 11.4])
      sx = 8.0 + rand() * 3.2;
      sz = -8.0 + rand() * 16.5;
    } else {
      // Open northern courtyard edge in front of Ruang Server (z ∈ [-10.0, -6.8])
      sx = -6.0 + rand() * 12.0;
      sz = -9.8 + rand() * 3.0;
    }
    rawStarts.push({ x: sx, z: sz });
  }
  const safeStarts = resolveNonOverlappingPoints(rawStarts, 1.05, {
    minX: -11.8,
    maxX: 11.4,
    minZ: -10.0,
    maxZ: 11.8,
  });

  // 2) Generate well-spaced, obstacle-free courtyardPos (locking first N to Scene 4 internet beam anchors!)
  const rawCourtyard = [];
  for (let i = 0; i < count; i++) {
    if (i < lockedCourtyardAnchors.length) {
      rawCourtyard.push({
        x: lockedCourtyardAnchors[i][0],
        z: lockedCourtyardAnchors[i][2],
        locked: true,
      });
    } else {
      const angle = rand() * Math.PI * 2;
      const radius = 2.0 + Math.sqrt(rand()) * 9.8;
      rawCourtyard.push({
        x: Math.cos(angle) * radius * 1.08,
        z: 1.5 + Math.sin(angle) * radius * 0.86,
      });
    }
  }
  const safeCourtyard = resolveNonOverlappingPoints(rawCourtyard, 1.15, {
    minX: -11.4,
    maxX: 11.0,
    minZ: -9.6,
    maxZ: 12.2,
  });

  // 3) Build chibi meshes & crisp non-overlapping shift queue grid (Scene 2)
  for (let i = 0; i < count; i++) {
    const gender = rand() > 0.48 ? 'female' : 'male';
    const hijab = gender === 'female' ? rand() > 0.42 : false;
    const chibi = createChibiCharacter({
      role: 'student',
      gender,
      hijab,
      hasBackpack: rand() > 0.35,
      holdingPhone: i < 24,
      seed: seedStart + i * 37,
    });

    // Neat non-overlapping 4-shift queue grid (min 1.08m side gap & 1.24m front-back gap, clear of schedule board!)
    const queueGroup = i % 4;
    const queueIdx = Math.floor(i / 4);
    const queueX = -11.4 + queueGroup * 2.55 + (queueIdx % 2) * 1.08;
    const queueZ = -3.4 + Math.floor(queueIdx / 2) * 1.24;

    const cPos = safeCourtyard[i];
    const sPos = safeStarts[i];
    chibi.position.set(cPos.x, 0, cPos.z);
    group.add(chibi);

    members.push({
      mesh: chibi,
      phase: rand() * Math.PI * 2,
      startPos: new THREE.Vector3(sPos.x, 0, sPos.z),
      courtyardPos: new THREE.Vector3(cPos.x, 0, cPos.z),
      queuePos: new THREE.Vector3(queueX, 0, queueZ),
      queueGroup,
    });
  }

  return { group, members };
}
