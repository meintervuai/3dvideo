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
export function createReelsDirector(scene, camera) {
  const env = createSchoolCampusEnvironment(scene);

  // 1. Reusable Boxy Chibi Student Crowd (64 diverse students — zero beards, slim hijabs @ 0.94 scale)
  const crowd = createChibiStudentCrowd(64, 400);
  scene.add(crowd.group);

  // 2. Scene 5: Two helmeted adult technicians (with beards) carrying a mobile server rack
  const carryRig = new THREE.Group();
  const carriedRack = createServerRack(820);
  carriedRack.position.set(0, 0.32, 0);
  carryRig.add(carriedRack);

  const techFront = createChibiCharacter({
    role: 'technician',
    gender: 'male',
    helmet: true,
    hasBeard: true,
    seed: 511,
  });
  techFront.position.set(0, 0, -1.05);
  techFront.rotation.y = Math.PI; // Walking toward -Z (into Server Room)
  carryRig.add(techFront);

  const techBack = createChibiCharacter({
    role: 'technician',
    gender: 'male',
    helmet: true,
    hasBeard: true,
    seed: 522,
  });
  techBack.position.set(0, 0, 1.05);
  techBack.rotation.y = Math.PI;
  carryRig.add(techBack);

  carryRig.visible = false;
  scene.add(carryRig);

  // 3. Scene 7: Three characters lined up proudly in front of the server rack
  const lineupGroup = new THREE.Group();
  const lineupPrincipal = createChibiCharacter({
    role: 'principal',
    gender: 'male',
    glasses: true,
    hasBeard: true,
    seed: 701,
  });
  lineupPrincipal.position.set(-1.35, 0.16, -20.0);

  const lineupTeacher = createChibiCharacter({
    role: 'teacher_female',
    gender: 'female',
    hijab: true,
    hijabColor: 0xF8FAFC,
    seed: 702,
  });
  lineupTeacher.position.set(0.0, 0.16, -19.8);

  const lineupTech = createChibiCharacter({
    role: 'technician',
    gender: 'male',
    helmet: true,
    hasBeard: true,
    seed: 703,
  });
  lineupTech.position.set(1.35, 0.16, -20.0);

  lineupGroup.add(lineupPrincipal, lineupTeacher, lineupTech);
  lineupGroup.visible = false;
  scene.add(lineupGroup);

  // 4. Scene 8: Five diverse boxy chibi students pressing "Selesai" on phones + 2 celebrating teachers
  const resultGroup = new THREE.Group();
  const fiveStudentConfigs = [
    { gender: 'female', hijab: true, x: -4.2, z: 4.5, ry: 0.28 },
    { gender: 'male', hijab: false, x: -3.25, z: 4.9, ry: 0.14 },
    { gender: 'female', hijab: false, x: -2.3, z: 5.05, ry: 0.0 },
    { gender: 'male', hijab: false, x: -1.35, z: 4.9, ry: -0.14 },
    { gender: 'female', hijab: true, x: -0.4, z: 4.5, ry: -0.28 },
  ];
  const fiveStudents = fiveStudentConfigs.map((cfg, idx) => {
    const ch = createChibiCharacter({
      role: 'student',
      gender: cfg.gender,
      hijab: cfg.hijab,
      holdingPhone: true,
      hasBackpack: true,
      seed: 810 + idx * 19,
    });
    ch.position.set(cfg.x, 0, cfg.z);
    ch.rotation.y = cfg.ry;
    resultGroup.add(ch);
    return ch;
  });

  const celebTeacherMale = createChibiCharacter({
    role: 'teacher_male',
    gender: 'male',
    hasBeard: true,
    seed: 851,
  });
  celebTeacherMale.position.set(2.3, 0, 3.8);
  celebTeacherMale.rotation.y = -0.22;

  const celebTeacherFemale = createChibiCharacter({
    role: 'teacher_female',
    gender: 'female',
    hijab: true,
    shirtColor: 0x6D28D9,
    seed: 852,
  });
  celebTeacherFemale.position.set(7.7, 0, 4.4);
  celebTeacherFemale.rotation.y = -0.48;

  resultGroup.add(celebTeacherMale, celebTeacherFemale);
  resultGroup.visible = false;
  scene.add(resultGroup);

  // 5. Scene 3: 9 Seated Boxy Chibi Students taking CBT exam on smartphones inside Classroom + 1 Teacher Proctor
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
    ch.rotation.y = (idx % 3 === 0 ? 0.14 : idx % 3 === 2 ? -0.14 : 0);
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
  examProctor.position.set(-3.7, 0.18, -3.1);
  examProctor.rotation.y = 0.45;
  env.examClassroom.add(examProctor);

  // 6. Scene 10: Teacher seated inside 2nd-floor room facing e-Rapor laptop & wide window
  const homeTeacher = createChibiCharacter({
    role: 'teacher_female',
    gender: 'female',
    hijab: true,
    shirtColor: 0x7C5CE6,
    seed: 1001,
  });
  homeTeacher.position.set(0, 4.08, -1.36);
  homeTeacher.rotation.y = Math.PI;
  env.homeBuilding.add(homeTeacher);

  // 7. Scene 11: Meeting room characters (Principal + 2 teachers discussing DM to @edteknoinovasi)
  const meetPrincipal = createChibiCharacter({
    role: 'principal',
    gender: 'male',
    glasses: true,
    hasBeard: true,
    seed: 1101,
  });
  meetPrincipal.position.set(-1.5, 0.18, 1.5);
  meetPrincipal.rotation.y = Math.PI * 0.85;

  const meetTeacher1 = createChibiCharacter({
    role: 'teacher_female',
    gender: 'female',
    hijab: true,
    seed: 1102,
  });
  meetTeacher1.position.set(1.5, 0.18, 1.5);
  meetTeacher1.rotation.y = -Math.PI * 0.85;

  const meetTeacher2 = createChibiCharacter({
    role: 'teacher_male',
    gender: 'male',
    hasBeard: true,
    seed: 1103,
  });
  meetTeacher2.position.set(0.0, 0.18, 2.05);
  meetTeacher2.rotation.y = Math.PI;

  env.meetingRoom.add(meetPrincipal, meetTeacher1, meetTeacher2);

  const _p1 = new THREE.Vector3();
  const _tmp = new THREE.Vector3();
  const _colBlue = new THREE.Color(0x3B82F6);
  const _colRed = new THREE.Color(0xEF4444);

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

    const id = activeScene.id;
    env.scheduleBoardGroup.visible = id === 'masalah';
    env.examClassroom.visible = id === 'ide';
    env.internetCloudGroup.visible = id === 'masalah_baru' || id === 'bonus_luar';
    env.internetTubeA.visible = id === 'masalah_baru';
    env.internetTubeB.visible = id === 'masalah_baru';
    env.wifiGroup.visible = id === 'wifi_sekolah';
    env.remoteTubeGroup.visible = id === 'bonus_luar';
    carryRig.visible = id === 'solusi';
    lineupGroup.visible = id === 'syaratnya';
    resultGroup.visible = id === 'hasilnya';
    env.scoreBoardGroup.visible = id === 'hasilnya';
    env.connectedPanel.visible = id === 'bonus_luar' && u > 0.24;

    if (id === 'ide') {
      for (let i = 0; i < examStudents.length; i++) {
        animateChibi(examStudents[i], 'sitPhone', t, i * 0.55);
      }
      animateChibi(examProctor, 'idle', t, 0.3);
    }

    const doorOpen = id === 'solusi' ? smoothstep(clamp01(u * 3.5)) : id === 'syaratnya' || id === 'bonus_dapodik' ? 1.0 : 0.12;
    env.srDoorLeftPivot.rotation.y = -doorOpen * 1.9;
    env.srDoorRightPivot.rotation.y = doorOpen * 1.9;

    env.installedServerRack.visible = t >= 24.4;
    env.dapodikBoard.visible = id === 'bonus_dapodik' || id === 'syaratnya' || t >= 24.4;
    env.eraporBoard.visible = id === 'bonus_dapodik' || id === 'syaratnya' || t >= 24.4;

    const hideCrowd = id === 'ide' || id === 'syaratnya' || id === 'bonus_dapodik' || id === 'sekolah_anda';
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
        } else if (id === 'wifi_sekolah' || id === 'masalah_baru' || id === 'solusi') {
          m.mesh.position.copy(m.courtyardPos);
          m.mesh.rotation.y = Math.atan2(-m.courtyardPos.x, -m.courtyardPos.z);
          animateChibi(m.mesh, i < 24 ? 'phoneTap' : 'idle', t, m.phase);
        } else if (id === 'hasilnya') {
          m.mesh.position.set(m.courtyardPos.x, 0, Math.min(m.courtyardPos.z - 5.5, -1.5));
          m.mesh.rotation.y = 0;
          animateChibi(m.mesh, 'idle', t, m.phase);
        } else {
          m.mesh.position.copy(m.courtyardPos);
          animateChibi(m.mesh, 'idle', t, m.phase);
        }
      }
    }

    const showInternet = id === 'masalah_baru';
    const jamProgress = showInternet ? smoothstep(clamp01((u - 0.34) / 0.34)) : 0;
    if (showInternet) {
      env.internetTubeMat.color.copy(_colBlue).lerp(_colRed, jamProgress);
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

    if (id === 'solusi') {
      const carryU = smoothstep(clamp01(u / 0.60));
      const rackZ = lerp(-9.5, -20.8, carryU);
      carryRig.position.set(0, 0, rackZ);
      carryRig.visible = u < 0.72;
      animateChibi(techFront, carryU < 0.96 ? 'carry' : 'idle', t, 0);
      animateChibi(techBack, carryU < 0.96 ? 'carry' : 'idle', t, 1.4);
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

    if (id === 'wifi_sekolah') {
      for (let i = 0; i < env.wifiRings.length; i++) {
        const r = env.wifiRings[i];
        const prog = (t * 0.55 + r.phase) % 1.0;
        const sc = 0.45 + prog * 1.15;
        r.mesh.scale.set(sc, 1, sc);
        r.mesh.position.y = 7.6 + prog * 1.4;
        r.mat.opacity = Math.sin(prog * Math.PI) * 0.78;
      }
      for (let i = 0; i < env.wifiPulses.length; i++) {
        const wp = env.wifiPulses[i];
        const flow = (t * 0.75 + wp.offset) % 1.0;
        wp.curve.getPoint(flow, wp.mesh.position);
      }
    }

    // --- SCENE 7: THREE CHARACTERS LINED UP (STEADY, CALM, ZERO SHAKE!) ---
    if (id === 'syaratnya') {
      animateChibi(lineupPrincipal, 'idle', t * 0.45, 0.2);
      animateChibi(lineupTeacher, 'idle', t * 0.45, 1.4);
      animateChibi(lineupTech, 'idle', t * 0.45, 2.5);
    }

    // --- SCENE 8: 5 STUDENTS PRESS FINISH -> GREEN CHECKMARKS -> SCOREBOARD + CONFETTI ---
    if (id === 'hasilnya') {
      fiveStudents.forEach((st, idx) => {
        animateChibi(st, 'phoneTap', t, idx * 0.6);
        const popStart = 0.14 + idx * 0.045;
        const popU = smoothstep(clamp01((u - popStart) / 0.14));
        const cm = st.userData.rig.checkMark;
        if (cm) {
          cm.visible = popU > 0.01;
          cm.scale.setScalar(Math.max(0.001, popU * 1.12));
          cm.position.y = 1.88 + Math.sin(t * 4.5 + idx) * 0.05;
        }
        if (st.userData.rig.phoneGroup?.userData?.screenMat) {
          st.userData.rig.phoneGroup.userData.screenMat.color.setHex(popU > 0.4 ? 0x22C55E : 0x60A5FA);
        }
      });

      const celebActive = u > 0.45;
      animateChibi(celebTeacherMale, celebActive ? 'celebrate' : 'idle', t, 0);
      animateChibi(celebTeacherFemale, celebActive ? 'celebrate' : 'idle', t, 0.9);
    }

    // Confetti burst around teachers & scoreboard in Scene 8
    const showConfetti = id === 'hasilnya' && u > 0.45;
    const confElapsed = Math.max(0, (u - 0.45) * 4.6);
    for (let c = 0; c < env.confettiItems.length; c++) {
      const cf = env.confettiItems[c];
      cf.mesh.visible = showConfetti;
      if (!showConfetti) continue;
      const ct = confElapsed;
      cf.mesh.position.set(
        5.0 + cf.vx * ct,
        Math.max(0.15, 2.1 + cf.vy * ct - 1.65 * ct * ct),
        3.6 + cf.vz * ct,
      );
      cf.mesh.rotation.set(ct * cf.spin, ct * cf.spin * 0.7, ct * cf.spin * 0.5);
    }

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

    // --- SCENE 11: MEETING ROOM DISCUSSION ---
    if (id === 'sekolah_anda') {
      animateChibi(meetPrincipal, 'talk', t, 0);
      animateChibi(meetTeacher1, 'talk', t, 1.5);
      animateChibi(meetTeacher2, 'idle', t, 0.7);
    }

    return { scene: activeScene, u, camState };
  }

  return {
    env,
    updateAtTime,
  };
}
