import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND_NAVY,
  BRAND_PURPLE,
  FPS,
  SCENES,
  TOTAL_DURATION,
  TOTAL_FRAMES,
  TYPOGRAPHY_SPEC,
  VO_DURATION,
  VO_START_TIME,
  estimateLineWidthPx,
  evaluateCamera,
  findCameraCollision,
  getSceneAtTime,
} from './timeline.js';
import { resolveNonOverlappingPoints } from './characters.js';

test('timeline covers full ~55s duration seamlessly with 12 contiguous scenes and ~3s end card', () => {
  assert.equal(SCENES.length, 12);
  assert.equal(TOTAL_DURATION, 55.0);
  assert.equal(TOTAL_FRAMES, 1650);
  assert.equal(SCENES[0].start, 0);
  assert.equal(SCENES[SCENES.length - 1].end, TOTAL_DURATION);

  for (let i = 1; i < SCENES.length; i++) {
    assert.equal(SCENES[i].start, SCENES[i - 1].end, `Gap/overlap at scene ${SCENES[i].id}`);
    assert.ok(SCENES[i].end > SCENES[i].start, `Non-positive duration at ${SCENES[i].id}`);
  }

  const endCard = SCENES[11];
  const voEnd = VO_START_TIME + VO_DURATION; // 51.73s
  assert.ok(endCard.start >= voEnd, 'End card must start after VO completes');
  const endCardDur = endCard.end - endCard.start;
  assert.ok(endCardDur >= 2.8 && endCardDur <= 3.6, `End card duration ${endCardDur}s should be ~3s`);
});

test('camera never penetrates any solid building, wall, roof, or server rack across all 1,650 frames', () => {
  for (let f = 0; f <= TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const cam = evaluateCamera(t);
    const hit = findCameraCollision(cam.position, 0.25);
    assert.equal(
      hit,
      null,
      `Camera penetrated obstacle "${hit}" at frame ${f} (t=${t.toFixed(2)}s, scene=${cam.sceneId}, pos=${cam.position.map((v) => v.toFixed(2)).join(',')})`,
    );
  }
});

test('indoor cameras strictly satisfy z <= 120 across all frames', () => {
  for (let f = 0; f <= TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const cam = evaluateCamera(t);
    if (cam.isIndoor) {
      assert.ok(
        cam.position[2] <= 120,
        `Indoor camera z=${cam.position[2]} exceeded 120 at t=${t.toFixed(2)}s (${cam.sceneId})`,
      );
    }
  }
});

test('camera is always moving in every active scene 1-11', () => {
  for (let i = 0; i < 11; i++) {
    const s = SCENES[i];
    const startCam = evaluateCamera(s.start + 0.05);
    const midCam = evaluateCamera((s.start + s.end) / 2);
    const endCam = evaluateCamera(s.end - 0.05);

    const dist = (a: number[], b: number[]) =>
      Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const totalMove = dist(startCam.position, midCam.position) + dist(midCam.position, endCam.position);
    assert.ok(totalMove > 1.0, `Scene ${s.id} camera movement too small (${totalMove.toFixed(2)}m)`);
  }
});

test('Scene 7 (Syaratnya) zooms out smoothly with zero jitter or reversal', () => {
  const s7 = SCENES.find((s) => s.id === 'syaratnya');
  assert.ok(s7);
  let prevZ = -Infinity;
  for (let t = s7.start; t < s7.end; t += 1 / FPS) {
    const cam = evaluateCamera(t);
    assert.ok(
      cam.position[2] >= prevZ - 1e-6,
      `Scene 7 camera z reversed/jittered at t=${t.toFixed(2)}s (${cam.position[2]} < ${prevZ})`,
    );
    assert.equal(cam.position[0], 0, 'Scene 7 should have zero lateral camera shake');
    prevZ = cam.position[2];
  }
});

test('typography uses unified size, only navy & brand purple, zero clipping, and logo ONLY on end card', () => {
  assert.equal(TYPOGRAPHY_SPEC.navyColor, BRAND_NAVY);
  assert.equal(TYPOGRAPHY_SPEC.purpleColor, BRAND_PURPLE);

  for (const s of SCENES) {
    if (s.id === 'end_card') {
      assert.equal(s.showLogo, true, 'Logo must show on end card');
      continue;
    }
    assert.equal(s.showLogo, false, `Logo must NOT show on scene ${s.id}`);
    assert.ok(s.lines.length >= 1 && s.lines.length <= 2, `Scene ${s.id} should have 1-2 short overlay lines`);
    for (const line of s.lines) {
      for (const span of line) {
        assert.ok(span.color === 'navy' || span.color === 'purple', `Invalid color "${span.color}" in ${s.id}`);
      }
      const estWidth = estimateLineWidthPx(line);
      assert.ok(
        estWidth <= TYPOGRAPHY_SPEC.maxWidthPx,
        `Potential text clipping in scene ${s.id}: estimated ${estWidth.toFixed(0)}px > max ${TYPOGRAPHY_SPEC.maxWidthPx}px`,
      );
    }
  }

  // Spot check scene lookup
  assert.equal(getSceneAtTime(0.5).scene.id, 'hook');
  assert.equal(getSceneAtTime(53.5).scene.id, 'end_card');
});

test('student crowd solver guarantees zero pairwise overlaps and zero obstacle penetrations', () => {
  const lockedAnchors = [
    [-7.8, -5.0],
    [-4.8, -5.8],
    [-1.4, -5.5],
    [2.4, -5.2],
    [5.8, -4.6],
    [-8.6, -1.2],
    [-4.6, -1.5],
    [-0.4, -1.2],
    [3.8, -1.4],
    [7.4, -1.0],
    [-6.6, 2.8],
    [-2.0, 3.0],
    [2.6, 2.8],
    [6.6, 3.2],
  ];

  // Deterministic pseudo-random crowd of 64 students
  const raw = [];
  let s = 400;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  for (let i = 0; i < 64; i++) {
    if (i < lockedAnchors.length) {
      raw.push({ x: lockedAnchors[i][0], z: lockedAnchors[i][1], locked: true });
    } else {
      const a = rand() * Math.PI * 2;
      const r = 2.0 + Math.sqrt(rand()) * 9.8;
      raw.push({ x: Math.cos(a) * r * 1.08, z: 1.5 + Math.sin(a) * r * 0.86 });
    }
  }

  const bounds = { minX: -11.4, maxX: 11.0, minZ: -9.6, maxZ: 12.2 };
  const solved = resolveNonOverlappingPoints(raw, 1.15, bounds);
  assert.equal(solved.length, 64);

  // 1) Zero pairwise overlaps (< 1.02m clearance)
  for (let i = 0; i < solved.length; i++) {
    for (let j = i + 1; j < solved.length; j++) {
      const d = Math.hypot(solved[i].x - solved[j].x, solved[i].z - solved[j].z);
      assert.ok(
        d >= 1.02,
        `Students ${i} and ${j} overlap too closely: dist=${d.toFixed(3)}m`,
      );
    }
  }

  // 2) Zero courtyard obstacle penetrations & strictly inside bounds (outside porch columns)
  const obstacles = [
    { name: 'flagpole', x: -9.6, z: -10.8, r: 2.35 },
    { name: 'basketballHoop', x: 10.5, z: 3.0, r: 3.10 },
    { name: 'flowerBedNW', x: -9.5, z: -13.5, r: 3.6 },
    { name: 'flowerBedNE', x: 9.5, z: -13.5, r: 3.6 },
    { name: 'benchLamp', x: 10.2, z: -8.5, r: 1.8 },
  ];
  for (let i = 0; i < solved.length; i++) {
    const p = solved[i];
    assert.ok(p.x >= bounds.minX - 1e-4 && p.x <= bounds.maxX + 1e-4, `Student ${i} X out of bounds: ${p.x}`);
    assert.ok(p.z >= bounds.minZ - 1e-4 && p.z <= bounds.maxZ + 1e-4, `Student ${i} Z out of bounds: ${p.z}`);
    for (const ob of obstacles) {
      const d = Math.hypot(p.x - ob.x, p.z - ob.z);
      assert.ok(
        d >= ob.r - 0.05,
        `Student ${i} penetrated obstacle ${ob.name}: dist=${d.toFixed(3)}m < r=${ob.r}m`,
      );
    }
  }
});

