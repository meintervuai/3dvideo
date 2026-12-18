import * as THREE from 'three';
import {
  animateChibi,
  createChibiCharacter,
  createChibiStudentCrowd,
} from './characters.js';
import { createSchoolCampusEnvironment, createServerRack } from './environment.js';
import {
  clamp01,
  evaluateCamera,
  getSceneAtTime,
  lerp,
  smoothstep,
} from './timeline.js';

/**
 * 3D Reels Director
 * -----------------
 * Connects the reusable campus environment, boxy chibi characters, and deterministic timeline
 * so any timestamp `t ∈ [0, 55.0]` produces an exact reproducible 3D frame — ideal for both
 * real-time interactive preview AND Puppeteer frame-by-frame video export!
 */
export function createReelsDirector(scene, camera, lights = {}) {
  const env = createSchoolCampusEnvironment(scene);

  // 1. Reusable Boxy Chibi Student Crowd (64 diverse students — strictly non-overlapping & locked to Scene 4 phone anchors!)
  const crowd = createChibiStudentCrowd(64, 400, env.studentOriginCoords);
  scene.add(crowd.group);

  // 2. Scene 5: Two helmeted adult technicians carrying a mobile server rack (clean 1.0m offset -> hands rest on rack edges with ZERO penetration!)
  const carryRig = new THREE.Group();
  const carriedRack = createServerRack(820);
  carriedRack.position.set(0, 0.24, 0);
  carryRig.add(carriedRack);

  const techFront = createChibiCharacter({
    role: 'technician',
    gender: 'male',
    helmet: true,
    hasBeard: true,
    seed: 511,
  });
  techFront.position.set(0, 0, -1.00);
  techFront.rotation.y = 0; // Faces +Z directly toward the server rack & partner, walking backwards!
  carryRig.add(techFront);

  const techBack = createChibiCharacter({
    role: 'technician',
    gender: 'male',
    helmet: true,
    hasBeard: true,
    seed: 522,
  });
  techBack.position.set(0, 0, 1.00);
  techBack.rotation.y = Math.PI; // Faces -Z directly toward the server rack, walking forwards!
  carryRig.add(techBack);

  carryRig.visible = false;
  scene.add(carryRig);

  // 3. Scene 7: Three characters lined up proudly in front of the server rack (generous clearance from rack & UPS!)
  const lineupGroup = new THREE.Group();
  const lineupPrincipal = createChibiCharacter({
    role: 'principal',
    gender: 'male',
    glasses: true,
    hasBeard: true,
    seed: 701,
  });
  lineupPrincipal.position.set(-1.45, 0.16, -19.35);

  const lineupTeacher = createChibiCharacter({
    role: 'teacher_female',
    gender: 'female',
    hijab: true,
    hijabColor: 0xF8FAFC,
    seed: 702,
  });
  lineupTeacher.position.set(0.0, 0.16, -19.15);

  const lineupTech = createChibiCharacter({
    role: 'technician',
    gender: 'male',
    helmet: true,
    hasBeard: true,
    seed: 703,
  });
  lineupTech.position.set(1.45, 0.16, -19.35);

  lineupGroup.add(lineupPrincipal, lineupTeacher, lineupTech);
  lineupGroup.visible = false;
  scene.add(lineupGroup);

  // 4. Scene 3 & Scene 8: 9 Seated Boxy Chibi Students taking & finishing CBT exam inside Classroom + 1 Teacher
  const examStudents = env.examSeatCoords.map((seat, idx) => {
    const isFemale = idx % 2 === 0;
    const isHijab = isFemale && idx % 4 === 0;
    const ch = createChibiCharacter({
      role: 'student',
      gender: isFemale ? 'female' : 'male',
      hijab: isHijab,
      holdingPhone: true,
      hasBackpack: false,
      seed: 1300 + idx * 23,
    });
    ch.position.set(seat.x, seat.y, seat.z);
    ch.rotation.y = idx % 3 === 0 ? 0.14 : idx % 3 === 2 ? -0.14 : 0;
    env.examClassroom.add(ch);
    return ch;
  });

  const examProctor = createChibiCharacter({
    role: 'teacher_female',
    gender: 'female',
    hijab: true,
    shirtColor: 0x6D28D9,
    seed: 1399,
  });
  examProctor.position.set(-3.2, 0.18, -3.1);
  examProctor.rotation.y = 0.45;
  env.examClassroom.add(examProctor);

  // 5. Scene 9: 3 Seated Teachers inside Ruang Guru using open laptops for Dapodik & e-Rapor
  const roomTeacherConfigs = [
    { role: 'teacher_female', gender: 'female', hijab: true, shirtColor: 0x6D28D9, seed: 1901 },
    { role: 'teacher_male', gender: 'male', hijab: false, hasBeard: true, shirtColor: 0x3B82F6, seed: 1902 },
    { role: 'teacher_female', gender: 'female', hijab: true, hijabColor: 0xF8FAFC, shirtColor: 0x0D9488, seed: 1903 },
  ];
  const roomTeachers = env.teacherRoomSeatCoords.map((seat, idx) => {
    const cfg = roomTeacherConfigs[idx % roomTeacherConfigs.length];
    const ch = createChibiCharacter({
      role: cfg.role,
      gender: cfg.gender,
      hijab: cfg.hijab,
      hijabColor: cfg.hijabColor,
      hasBeard: cfg.hasBeard,
      shirtColor: cfg.shirtColor,
      seed: cfg.seed,
    });
    ch.position.set(seat.x, seat.y, seat.z);
    ch.rotation.y = seat.ry;
    env.teachersRoom.add(ch);
    return ch;
  });

  // 6. Scene 10: Teacher seated inside 2nd-floor room on chair cushion (exact floor y=4.04 -> ZERO seat/backrest clipping!)
  const homeTeacher = createChibiCharacter({
    role: 'teacher_female',
    gender: 'female',
    hijab: true,
    shirtColor: 0x7C5CE6,
    seed: 1001,
  });
  homeTeacher.position.set(0, 4.04, -1.32);
  homeTeacher.rotation.y = Math.PI;
  env.homeBuilding.add(homeTeacher);

  // 7. Scene 11: Seated Meeting Room characters on floor y=0.18 (thighs & skirt rest cleanly ON TOP of meeting chairs!)
  const meetPrincipal = createChibiCharacter({
    role: 'principal',
    gender: 'male',
    glasses: true,
    hasBeard: true,
    seed: 1101,
  });
  meetPrincipal.position.set(-1.42, 0.18, 1.38);
  meetPrincipal.rotation.y = Math.PI * 0.78;

  const meetTeacher1 = createChibiCharacter({
    role: 'teacher_female',
    gender: 'female',
    hijab: true,
    seed: 1102,
  });
  meetTeacher1.position.set(1.42, 0.18, 1.38);
  meetTeacher1.rotation.y = -Math.PI * 0.78;

  const meetTeacher2 = createChibiCharacter({
    role: 'teacher_male',
    gender: 'male',
    hasBeard: true,
    seed: 1103,
  });
  meetTeacher2.position.set(0.0, 0.18, 1.88);
  meetTeacher2.rotation.y = Math.PI;

  env.meetingRoom.add(meetPrincipal, meetTeacher1, meetTeacher2);

  const _p1 = new THREE.Vector3();
  const _tmp = new THREE.Vector3();
  const _colBlue = new THREE.Color(0x3B82F6);
  const _colRed = new THREE.Color(0xEF4444);

  // Reusable colors for Scene 2 Pagi -> Siang -> Sore lighting cycle (ShaderMaterial uniforms)
  const _defaultSkyTop = new THREE.Color('#5AA9F0');
  const _defaultSkyMid = new THREE.Color('#C4E4FF');
  const _defaultSkyHorizon = new THREE.Color('#FFF2DF');
  const _defaultSkyBottom = new THREE.Color('#F3E5D0');
  const _defaultSkySun = new THREE.Color('#FFF7DC');
  const _defaultBg = new THREE.Color('#CBE8FF');
  const _defaultFog = new THREE.Color('#EAF4FF');
  const _defaultKeyCol = new THREE.Color(0xFFF0D2);
  const _defaultHemiSky = new THREE.Color(0xD2EAFF);
  const _defaultHemiGnd = new THREE.Color(0xF5D4A8);

  const _pagiSkyTop = new THREE.Color('#6BA8DC');
  const _pagiSkyMid = new THREE.Color('#FBD9B3');
  const _pagiSkyHorizon = new THREE.Color('#FFE5B8');
  const _siangSkyTop = new THREE.Color('#2E8EEA');
  const _siangSkyMid = new THREE.Color('#B5E0FF');
  const _siangSkyHorizon = new THREE.Color('#EEF8FF');
  const _soreSkyTop = new THREE.Color('#4B4E8A');
  const _soreSkyMid = new THREE.Color('#F4895F');
  const _soreSkyHorizon = new THREE.Color('#FFB870');

  const _pagiFog = new THREE.Color('#FCE9D2');
  const _siangFog = new THREE.Color('#E8F5FF');
  const _soreFog = new THREE.Color('#F5B88E');

  const _pagiKey = new THREE.Color(0xFFE4B5);
  const _siangKey = new THREE.Color(0xFFFDF5);
  const _soreKey = new THREE.Color(0xFF914D);

  const _soreHemiSky = new THREE.Color(0xFDBA8C);
  const _soreHemiGnd = new THREE.Color(0x9A5B3A);
  const _sunPagiCol = new THREE.Color(0xFDE047);
  const _sunSoreCol = new THREE.Color(0xF97316);

  const schoolHub = new THREE.Vector3(0.0, 5.8, -19.5);

  function evaluateQuadBezier(a, b, c, t, out) {
    const inv = 1 - t;
    out.set(
      inv * inv * a.x + 2 * inv * t * b.x + t * t * c.x,
      inv * inv * a.y + 2 * inv * t * b.y + t * t * c.y,
      inv * inv * a.z + 2 * inv * t * b.z + t * t * c.z,
    );
    return out;
  }

  /**
   * Deterministically updates the entire 3D world and camera for timestamp `timeSec`.
   */
  function updateAtTime(timeSec) {
    const { scene: activeScene, u, t } = getSceneAtTime(timeSec);
    const camState = evaluateCamera(t);

    // Apply camera state
    camera.position.set(camState.position[0], camState.position[1], camState.position[2]);
    camera.lookAt(camState.target[0], camState.target[1], camState.target[2]);
    if (Math.abs(camera.fov - camState.fov) > 0.01) {
      camera.fov = camState.fov;
      camera.updateProjectionMatrix();
    }

    env.flagCloth.rotation.y = Math.sin(t * 3.8) * 0.24;
    env.internetCloudGroup.position.y = 15.2 + Math.sin(t * 1.4) * 0.25;

    const blinkRackLeds = (rack) => {
      const leds = rack.userData.leds;
      if (!leds) return;
      for (let i = 0; i < leds.length; i++) {
        const on = Math.sin(t * 5.2 + leds[i].idx * 1.7) > -0.35;
        leds[i].mat.color.setHex(
          on ? (i % 3 === 0 ? 0x22C55E : i % 3 === 1 ? 0x38BDF8 : 0xA855F7) : 0x1E293B,
        );
      }
    };
    blinkRackLeds(env.installedServerRack);
    blinkRackLeds(carriedRack);
    blinkRackLeds(env.teacherRoomRack);

    const id = activeScene.id;
    env.scheduleBoardGroup.visible = id === 'masalah';
    env.examClassroom.visible = id === 'ide' || id === 'hasilnya';
    env.examChalkboardGroup.visible = id === 'ide';
    env.classroomScoreScreen.visible = id === 'hasilnya';
    env.teachersRoom.visible = id === 'bonus_dapodik';
    env.internetCloudGroup.visible = id === 'masalah_baru' || id === 'bonus_luar';
    env.internetTubeA.visible = id === 'masalah_baru';
    env.internetTubeB.visible = id === 'masalah_baru';
    env.studentInternetGroup.visible = id === 'masalah_baru';
    env.wifiGroup.visible = id === 'wifi_sekolah';
    env.remoteTubeGroup.visible = id === 'bonus_luar';
    carryRig.visible = id === 'solusi';
    lineupGroup.visible = id === 'syaratnya';
    env.scoreBoardGroup.visible = false; // Scene 8 now uses indoor classroomScoreScreen!
    env.connectedPanel.visible = id === 'bonus_luar' && u > 0.24;

    // --- SCENE 2 TIME-OF-DAY CYCLE (PAGI -> SIANG -> SORE) + SPINNING CLOCK ---
    const { keyLight, hemiLight } = lights;
    const skyUniforms = env.sky?.material?.uniforms;
    if (id === 'masalah') {
      // Spin clock rapidly through 4 full days of Pagi-Sore shifts!
      env.shiftClockMinute.rotation.z = -u * Math.PI * 2 * 14;
      env.shiftClockHour.rotation.z = -u * Math.PI * 2 * 2.2 - 1.1;

      // Active PAGI / SIANG / SORE badge above schedule board
      env.todBadges.pagi.visible = u < 0.34;
      env.todBadges.siang.visible = u >= 0.34 && u < 0.67;
      env.todBadges.sore.visible = u >= 0.67;

      // Crisp low-poly Sun arcing cleanly across open sky LEFT of the flagpole & BELOW top headline (zero overlap!)
      env.daySunGroup.visible = true;
      env.daySunGroup.position.set(
        lerp(-16.2, -9.8, u),
        8.8 + Math.sin(u * Math.PI) * 3.1,
        -38.0,
      );
      env.sunCoreMat.color.copy(_sunPagiCol).lerp(_sunSoreCol, smoothstep(clamp01((u - 0.55) / 0.45)));
      env.sunHaloMat.opacity = 0.28 + Math.sin(u * Math.PI) * 0.14;

      // Smooth sky, fog, and keyLight transitions: Pagi (0..0.48) -> Siang (0.48) -> Sore (0.48..1.0)
      if (u < 0.48) {
        const k = smoothstep(u / 0.48);
        if (skyUniforms) {
          skyUniforms.topColor.value.copy(_pagiSkyTop).lerp(_siangSkyTop, k);
          skyUniforms.midColor.value.copy(_pagiSkyMid).lerp(_siangSkyMid, k);
          skyUniforms.horizonColor.value.copy(_pagiSkyHorizon).lerp(_siangSkyHorizon, k);
          skyUniforms.bottomColor.value.copy(_pagiFog).lerp(_siangFog, k);
          skyUniforms.sunColor.value.copy(_sunPagiCol).lerp(_defaultSkySun, k);
          skyUniforms.sunDir.value.set(lerp(0.65, 0.08, k), lerp(0.28, 0.85, k), -0.6).normalize();
        }
        if (scene.fog) scene.fog.color.copy(_pagiFog).lerp(_siangFog, k);
        if (scene.background?.isColor) scene.background.copy(_pagiFog).lerp(_defaultBg, k);
        if (keyLight) {
          keyLight.color.copy(_pagiKey).lerp(_siangKey, k);
          keyLight.intensity = lerp(1.52, 1.98, k);
          keyLight.position.set(lerp(42, 4, k), lerp(20, 56, k), lerp(16, 14, k));
        }
        if (hemiLight) {
          hemiLight.color.copy(_defaultHemiSky);
          hemiLight.groundColor.copy(_defaultHemiGnd);
          hemiLight.intensity = lerp(0.78, 0.94, k);
        }
      } else {
        const k = smoothstep((u - 0.48) / 0.52);
        if (skyUniforms) {
          skyUniforms.topColor.value.copy(_siangSkyTop).lerp(_soreSkyTop, k);
          skyUniforms.midColor.value.copy(_siangSkyMid).lerp(_soreSkyMid, k);
          skyUniforms.horizonColor.value.copy(_siangSkyHorizon).lerp(_soreSkyHorizon, k);
          skyUniforms.bottomColor.value.copy(_siangFog).lerp(_soreFog, k);
          skyUniforms.sunColor.value.copy(_defaultSkySun).lerp(_sunSoreCol, k);
          skyUniforms.sunDir.value.set(lerp(0.08, -0.72, k), lerp(0.85, 0.22, k), -0.6).normalize();
        }
        if (scene.fog) scene.fog.color.copy(_siangFog).lerp(_soreFog, k);
        if (scene.background?.isColor) scene.background.copy(_defaultBg).lerp(_soreFog, k);
        if (keyLight) {
          keyLight.color.copy(_siangKey).lerp(_soreKey, k);
          keyLight.intensity = lerp(1.98, 1.48, k);
          keyLight.position.set(lerp(4, -44, k), lerp(56, 16, k), lerp(14, 22, k));
        }
        if (hemiLight) {
          hemiLight.color.copy(_defaultHemiSky).lerp(_soreHemiSky, k);
          hemiLight.groundColor.copy(_defaultHemiGnd).lerp(_soreHemiGnd, k);
          hemiLight.intensity = lerp(0.94, 0.72, k);
        }
      }
    } else {
      env.daySunGroup.visible = false;
      if (skyUniforms) {
        skyUniforms.topColor.value.copy(_defaultSkyTop);
        skyUniforms.midColor.value.copy(_defaultSkyMid);
        skyUniforms.horizonColor.value.copy(_defaultSkyHorizon);
        skyUniforms.bottomColor.value.copy(_defaultSkyBottom);
        skyUniforms.sunColor.value.copy(_defaultSkySun);
        skyUniforms.sunDir.value.set(0.48, 0.56, 0.42).normalize();
      }
      if (scene.fog) scene.fog.color.copy(_defaultFog);
      if (scene.background?.isColor) scene.background.copy(_defaultBg);
      if (keyLight) {
        keyLight.color.copy(_defaultKeyCol);
        keyLight.intensity = 1.72;
        keyLight.position.set(34, 52, 28);
      }
      if (hemiLight) {
        hemiLight.color.copy(_defaultHemiSky);
        hemiLight.groundColor.copy(_defaultHemiGnd);
        hemiLight.intensity = 0.86;
      }
    }

    // --- SCENE 3 & SCENE 8: CLASSROOM EXAM & REALTIME RESULTS ---
    if (id === 'ide') {
      examProctor.position.set(-3.2, 0.18, -3.1);
      examProctor.rotation.y = 0.45;
      for (let i = 0; i < examStudents.length; i++) {
        animateChibi(examStudents[i], 'sitPhone', t, i * 0.55);
        const cm = examStudents[i].userData.rig.checkMark;
        if (cm) cm.visible = false;
        if (examStudents[i].userData.rig.phoneGroup?.userData?.screenMat) {
          examStudents[i].userData.rig.phoneGroup.userData.screenMat.color.setHex(0x60A5FA);
        }
      }
      animateChibi(examProctor, 'idle', t, 0.3);
    } else if (id === 'hasilnya') {
      // Teacher stands clearly inside the classroom frame beside the HASIL UJIAN CBT monitor & celebrates as scores arrive!
      examProctor.position.set(-1.72, 0.18, -3.15);
      examProctor.rotation.y = 0.36;
      const teacherCeleb = u > 0.38;
      animateChibi(examProctor, teacherCeleb ? 'celebrate' : 'idle', t, 0.2);

      for (let i = 0; i < examStudents.length; i++) {
        const st = examStudents[i];
        const popStart = 0.08 + i * 0.035;
        const popU = smoothstep(clamp01((u - popStart) / 0.14));
        animateChibi(st, popU > 0.72 ? 'sitCelebrate' : 'sitPhone', t, i * 0.5);
        const cm = st.userData.rig.checkMark;
        if (cm) {
          cm.visible = popU > 0.02;
          cm.scale.setScalar(Math.max(0.001, popU * 0.72));
          // Float cleanly above right shoulder so student hair/hijab & score screen stay 100% clear!
          cm.position.set(0.32, 1.94 + Math.sin(t * 4.5 + i) * 0.04, 0.08);
        }
        if (st.userData.rig.phoneGroup?.userData?.screenMat) {
          st.userData.rig.phoneGroup.userData.screenMat.color.setHex(popU > 0.35 ? 0x22C55E : 0x60A5FA);
        }
      }
    }

    const doorOpen = id === 'solusi' ? smoothstep(clamp01(u * 3.5)) : id === 'syaratnya' ? 1.0 : 0.12;
    env.srDoorLeftPivot.rotation.y = -doorOpen * 1.9;
    env.srDoorRightPivot.rotation.y = doorOpen * 1.9;

    env.installedServerRack.visible = t >= 24.4;
    env.dapodikBoard.visible = id === 'syaratnya' || t >= 24.4;
    env.eraporBoard.visible = id === 'syaratnya' || t >= 24.4;

    const hideCrowd =
      id === 'ide' || id === 'hasilnya' || id === 'syaratnya' || id === 'bonus_dapodik' || id === 'sekolah_anda';
    crowd.group.visible = !hideCrowd;

    if (!hideCrowd) {
      for (let i = 0; i < crowd.members.length; i++) {
        const m = crowd.members[i];
        if (id === 'hook') {
          const runProg = smoothstep(clamp01((u - 0.18) / 0.78));
          m.mesh.position.lerpVectors(m.startPos, m.courtyardPos, runProg);
          _tmp.subVectors(m.courtyardPos, m.startPos);
          m.mesh.rotation.y = Math.atan2(_tmp.x, _tmp.z);
          animateChibi(m.mesh, runProg > 0.02 && runProg < 0.98 ? 'run' : 'idle', t, m.phase);
        } else if (id === 'masalah') {
          m.mesh.position.copy(m.queuePos);
          m.mesh.rotation.y = -Math.PI * 0.55;
          animateChibi(m.mesh, 'idle', t, m.phase);
        } else if (id === 'masalah_baru') {
          // Snap first 14 phone-holding students directly under the 14 internet uplink beams & spinning red loading rings!
          if (i < env.studentOriginCoords.length) {
            const [ox, , oz] = env.studentOriginCoords[i];
            m.mesh.position.set(ox, 0, oz);
            m.mesh.rotation.y = Math.atan2(-ox, -oz - 18);
          } else {
            m.mesh.position.copy(m.courtyardPos);
            m.mesh.rotation.y = Math.atan2(-m.courtyardPos.x, -m.courtyardPos.z);
          }
          animateChibi(m.mesh, i < 24 ? 'phoneTap' : 'idle', t, m.phase);
        } else if (id === 'wifi_sekolah' || id === 'solusi') {
          m.mesh.position.copy(m.courtyardPos);
          m.mesh.rotation.y = Math.atan2(-m.courtyardPos.x, -m.courtyardPos.z);
          animateChibi(m.mesh, i < 24 ? 'phoneTap' : 'idle', t, m.phase);
        } else {
          m.mesh.position.copy(m.courtyardPos);
          animateChibi(m.mesh, 'idle', t, m.phase);
        }
      }
    }

    // --- SCENE 4: MULTI-STUDENT PHONE INTERNET UPLINKS + CONGESTED BOTTLENECK ---
    const showInternet = id === 'masalah_baru';
    const jamProgress = showInternet ? smoothstep(clamp01((u - 0.28) / 0.36)) : 0;
    if (showInternet) {
      env.internetTubeMat.color.copy(_colBlue).lerp(_colRed, jamProgress);
      env.studentUplinkMat.color.copy(_colBlue).lerp(_colRed, jamProgress);
      env.bottleneckRingMat.color.copy(_colBlue).lerp(_colRed, jamProgress);
      const bScale = 1.0 + jamProgress * (0.28 + Math.sin(t * 10) * 0.14);
      env.bottleneckRing.scale.setScalar(bScale);

      for (let i = 0; i < env.studentUplinkPackets.length; i++) {
        const sp = env.studentUplinkPackets[i];
        const rawFlow = (t * 0.52 + sp.offset) % 1.0;
        const jammedPos = 0.72 + ((sp.offset * 0.26 + Math.sin(t * 5.0 + i) * 0.015) % 0.26);
        const frac = lerp(rawFlow, jammedPos, jamProgress);
        sp.curve.getPoint(frac, sp.mesh.position);
        sp.mat.color.copy(_colBlue).lerp(_colRed, jamProgress);
        sp.mesh.scale.setScalar(1.0 + jamProgress * 0.25);
      }

      for (let i = 0; i < env.studentLoadingRings.length; i++) {
        const lr = env.studentLoadingRings[i];
        lr.mesh.visible = jamProgress > 0.22;
        lr.mesh.rotation.z = -t * 6.5 + lr.phase;
        const sc = smoothstep(clamp01((jamProgress - 0.22) / 0.35));
        lr.mesh.scale.setScalar(Math.max(0.001, sc));
      }
    }
    for (let i = 0; i < env.internetPackets.length; i++) {
      const p = env.internetPackets[i];
      p.mesh.visible = showInternet;
      if (!showInternet) continue;

      const laneOffset = (p.lane - 1) * 0.65;
      const rawFlow = (t * 0.42 + p.tOffset) % 1.0;
      const jammedPos = 0.34 + ((p.tOffset * 0.34 + Math.sin(t * 4.2 + i) * 0.012) % 0.34);
      const frac = lerp(rawFlow, jammedPos, jamProgress);

      if (frac < 0.50) {
        const seg = frac / 0.50;
        env.routeIspCurve.getPoint(seg, p.mesh.position);
        p.mesh.position.z += laneOffset;
      } else {
        const seg = (frac - 0.50) / 0.50;
        env.routeSchoolCurve.getPoint(seg, p.mesh.position);
        p.mesh.position.x += laneOffset;
      }

      p.mat.color.copy(_colBlue).lerp(_colRed, jamProgress);
      const pulse = 1.0 + jamProgress * (0.22 + Math.sin(t * 9.0 + i) * 0.12);
      p.mesh.scale.setScalar(pulse);
    }

    // --- SCENE 5: TECHNICIANS CARRYING SERVER RACK (FRONT STEPS BACKWARDS FACING RACK!) ---
    if (id === 'solusi') {
      const carryU = smoothstep(clamp01(u / 0.72));
      const rackZ = lerp(-8.4, -20.2, carryU);
      carryRig.position.set(0, 0, rackZ);
      carryRig.visible = u < 0.78;
      animateChibi(techFront, carryU < 0.96 ? 'carryBackward' : 'idle', t, 0);
      animateChibi(techBack, carryU < 0.96 ? 'carry' : 'idle', t, 0);
    }

    const showLan = id === 'solusi' && u > 0.50;
    for (let i = 0; i < env.lanPulses.length; i++) {
      const lp = env.lanPulses[i];
      lp.mesh.visible = showLan;
      if (!showLan) continue;
      const flow = ((u - 0.50) * 2.4 + lp.offset) % 1.0;
      _p1.set(
        lerp(schoolHub.x, lp.target.x, 0.5),
        Math.max(schoolHub.y, lp.target.y) + 2.8,
        lerp(schoolHub.z, lp.target.z, 0.5),
      );
      evaluateQuadBezier(schoolHub, _p1, lp.target, flow, lp.mesh.position);
    }

    // --- SCENE 6: GLOWING 3D SCHOOL WIFI ACCESS POINTS + PULSING WIFI ICON ARCS ---
    if (id === 'wifi_sekolah') {
      for (let a = 0; a < env.wifiAps.length; a++) {
        const ap = env.wifiAps[a];
        const { arcs, leds, iconGroup } = ap.userData;
        if (iconGroup) {
          iconGroup.position.y = 1.55 + Math.sin(t * 3.2 + a) * 0.08;
        }
        if (arcs) {
          for (let j = 0; j < arcs.length; j++) {
            const wave = Math.sin(t * 7.0 - j * 1.15) * 0.5 + 0.5;
            arcs[j].mat.opacity = 0.35 + wave * 0.65;
            arcs[j].mesh.scale.setScalar(0.95 + wave * 0.12);
          }
        }
        if (leds) {
          for (let j = 0; j < leds.length; j++) {
            const lit = Math.sin(t * 9.0 + j * 1.8) > -0.45;
            leds[j].mat.color.setHex(lit ? leds[j].baseColor : 0x1E293B);
          }
        }
      }
      for (let i = 0; i < env.wifiRings.length; i++) {
        const r = env.wifiRings[i];
        const prog = (t * 0.55 + r.phase) % 1.0;
        const sc = 0.42 + prog * 1.18;
        r.mesh.scale.set(sc, 1, sc);
        r.mesh.position.y = 9.05 + prog * 1.35;
        r.mat.opacity = Math.sin(prog * Math.PI) * 0.82;
      }
      for (let i = 0; i < env.wifiPulses.length; i++) {
        const wp = env.wifiPulses[i];
        const flow = (t * 0.82 + wp.offset) % 1.0;
        wp.curve.getPoint(flow, wp.mesh.position);
      }
    }

    // --- SCENE 7: THREE CHARACTERS LINED UP (STEADY, CALM, ZERO SHAKE!) ---
    if (id === 'syaratnya') {
      animateChibi(lineupPrincipal, 'idle', t * 0.45, 0.2);
      animateChibi(lineupTeacher, 'idle', t * 0.45, 1.4);
      animateChibi(lineupTech, 'idle', t * 0.45, 2.5);
    }

    // --- SCENE 8: INDOOR CLASSROOM CONFETTI BURST (CLEAN SIDE/UPPER AIRSPACE — ZERO OVERLAP OVER SCORE SCREEN OR HEADS!) ---
    const showConfetti = id === 'hasilnya' && u > 0.42;
    const confElapsed = Math.max(0, (u - 0.42) * 3.2);
    for (let c = 0; c < env.confettiItems.length; c++) {
      const cf = env.confettiItems[c];
      cf.mesh.visible = showConfetti;
      if (!showConfetti) continue;
      const ct = confElapsed;
      const isUpper = c % 3 === 0;
      const side = c % 2 === 0 ? -1 : 1;
      const cx = isUpper
        ? cf.vx * 0.62 * ct
        : side * (2.05 + Math.abs(cf.vx) * 0.42 * ct);
      const cy = isUpper
        ? Math.max(3.55, 3.85 + Math.sin(ct * 2.4 + c) * 0.28)
        : Math.max(2.35, 3.45 + cf.vy * 0.35 * ct - 1.25 * ct * ct);
      const cz = 45.8 + (c % 5) * 0.45 + cf.vz * 0.25 * ct;
      cf.mesh.position.set(cx, cy, cz);
      cf.mesh.rotation.set(ct * cf.spin, ct * cf.spin * 0.7, ct * cf.spin * 0.5);
    }

    // --- SCENE 9: RUANG GURU — 3 SEATED TEACHERS ON LAPTOPS OPENING DAPODIK & e-RAPOR ---
    if (id === 'bonus_dapodik') {
      for (let i = 0; i < roomTeachers.length; i++) {
        animateChibi(roomTeachers[i], 'sitType', t, i * 0.9);
      }
      for (let i = 0; i < env.teacherRoomPulses.length; i++) {
        const tp = env.teacherRoomPulses[i];
        const flow = (t * 0.65 + tp.offset) % 1.0;
        tp.curve.getPoint(flow, tp.mesh.position);
      }
    }

    // --- SCENE 10: TEACHER WORKING FROM HOME ---
    animateChibi(homeTeacher, 'sitType', t, 0.4);
    const showRemote = id === 'bonus_luar';
    for (let i = 0; i < env.remotePulses.length; i++) {
      const rp = env.remotePulses[i];
      rp.mesh.visible = showRemote;
      if (!showRemote) continue;
      const flow = (t * 0.46 + rp.offset) % 1.0;
      if (flow < 0.46) {
        env.remoteSeg1.getPoint(flow / 0.46, rp.mesh.position);
      } else if (flow < 0.76) {
        env.remoteSeg2.getPoint((flow - 0.46) / 0.30, rp.mesh.position);
      } else {
        env.remoteSeg3.getPoint((flow - 0.76) / 0.24, rp.mesh.position);
      }
    }

    if (env.connectedPanel.visible) {
      const pop = smoothstep(clamp01((u - 0.24) / 0.14));
      env.connectedPanel.scale.set(14.8 * pop, 3.22 * pop, 1);
    }

    // --- SCENE 11: SEATED MEETING ROOM DISCUSSION ---
    if (id === 'sekolah_anda') {
      animateChibi(meetPrincipal, 'sitMeet', t, 0);
      animateChibi(meetTeacher1, 'sitMeet', t, 1.5);
      animateChibi(meetTeacher2, 'sitMeet', t, 0.8);
    }

    return { scene: activeScene, u, camState };
  }

  return {
    env,
    updateAtTime,
  };
}
