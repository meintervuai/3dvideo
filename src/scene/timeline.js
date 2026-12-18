/**
 * Pure Deterministic Timeline, Camera Choreography, Obstacle Safety & Typography Spec
 * -----------------------------------------------------------------------------------
 * Synchronized directly with `vo_reels_4_new_f24fa96a.wav` (duration 50.73s),
 * starting VO at t = 1.00s and holding the End Card for ~3.15s (total 55.00s = 1650 frames @ 30fps).
 */

export const FPS = 30;
export const TOTAL_DURATION = 55.0;
export const TOTAL_FRAMES = Math.round(TOTAL_DURATION * FPS); // 1650 frames
export const VO_START_TIME = 1.0;
export const VO_DURATION = 50.73;

export const BRAND_NAVY = '#0F2044';
export const BRAND_PURPLE = '#6D28D9';

/**
 * Unified Typography Spec (One size, left-aligned, identical margins, 2 colors only, no subtitles)
 */
export const TYPOGRAPHY_SPEC = {
  fontFamily: '"Plus Jakarta Sans", sans-serif',
  fontSizePx: 56, // Fixed unified size at 1080x1920 reference resolution
  lineHeight: 1.18,
  marginLeftPx: 72,
  marginRightPx: 72,
  marginTopPx: 148,
  maxWidthPx: 1080 - 72 * 2, // 936px
  navyColor: BRAND_NAVY,
  purpleColor: BRAND_PURPLE,
};

/**
 * 12 Scenes mapped tightly to the VO phrases (VO offset +1.0s):
 * Each overlay uses ONLY navy and purple spans, concise non-subtitle punch lines,
 * and `showLogo` is strictly false for scenes 1-11 and true ONLY for scene 12.
 */
export const SCENES = [
  {
    id: 'hook',
    index: 1,
    name: 'Hook — 3 Lab, Ratusan Siswa',
    start: 0.0,
    end: 4.65,
    isIndoor: false,
    showLogo: false,
    voCue: 'Lab komputernya cuma tiga. Siswanya ratusan.',
    lines: [
      [
        { text: 'Lab cuma ', color: 'navy' },
        { text: 'tiga,', color: 'purple' },
      ],
      [
        { text: 'siswanya ', color: 'navy' },
        { text: 'ratusan.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'masalah',
    index: 2,
    name: 'Masalahnya — CBT Banyak Shift',
    start: 4.65,
    end: 10.3,
    isIndoor: false,
    showLogo: false,
    voCue: 'Kalau ujian CBT di lab, harus dibagi banyak shift. Jadwalnya bisa molor berhari-hari.',
    lines: [
      [
        { text: 'CBT ', color: 'purple' },
        { text: 'banyak shift,', color: 'navy' },
      ],
      [
        { text: 'molor sampai ', color: 'navy' },
        { text: 'Hari 4.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'ide',
    index: 3,
    name: 'Idenya — Ujian Pakai HP Siswa',
    start: 10.3,
    end: 14.3,
    isIndoor: true,
    showLogo: false,
    voCue: 'Jadi, sekolah memilih ujian pakai HP siswa.',
    lines: [
      [
        { text: 'Ujian pakai ', color: 'navy' },
        { text: 'HP siswa.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'masalah_baru',
    index: 4,
    name: 'Masalah Baru — Internet Penuh',
    start: 14.3,
    end: 21.35,
    isIndoor: false,
    showLogo: false,
    voCue: 'Masalah baru muncul. Kalau ratusan HP buka aplikasi ujian lewat internet, koneksi sekolah bisa langsung penuh.',
    lines: [
      [
        { text: 'Lewat ', color: 'navy' },
        { text: 'internet,', color: 'purple' },
      ],
      [
        { text: 'koneksi ', color: 'navy' },
        { text: 'langsung penuh.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'solusi',
    index: 5,
    name: 'Solusi — Pasang Server Lokal',
    start: 21.35,
    end: 26.8,
    isIndoor: false,
    showLogo: false,
    voCue: 'Solusinya, sekolah pasang server sendiri. Aplikasi ujiannya jalan di jaringan lokal,',
    lines: [
      [
        { text: 'Pasang ', color: 'navy' },
        { text: 'server lokal', color: 'purple' },
      ],
      [
        { text: 'langsung di ', color: 'navy' },
        { text: 'sekolah.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'wifi_sekolah',
    index: 6,
    name: 'WiFi Sekolah — Jaringan Lokal',
    start: 26.8,
    end: 29.6,
    isIndoor: false,
    showLogo: false,
    voCue: 'siswa cukup tersambung ke WiFi sekolah.',
    lines: [
      [
        { text: 'Cukup sambung ', color: 'navy' },
        { text: 'WiFi sekolah.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'syaratnya',
    index: 7,
    name: 'Syaratnya — Kuat & Stabil',
    start: 29.6,
    end: 34.2,
    isIndoor: true,
    showLogo: false,
    voCue: 'Syaratnya, server dan WiFi-nya kuat menampung ratusan siswa sekaligus.',
    lines: [
      [
        { text: 'Server & WiFi ', color: 'purple' },
        { text: 'harus kuat', color: 'navy' },
      ],
      [
        { text: 'tampung ', color: 'navy' },
        { text: 'ratusan siswa.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'hasilnya',
    index: 8,
    name: 'Hasilnya — Ujian Lancar & Nilai Cepat',
    start: 34.2,
    end: 38.95,
    isIndoor: true,
    showLogo: false,
    voCue: 'Ujian jadi lancar. Siswa selesai, guru langsung lihat nilainya.',
    lines: [
      [
        { text: 'Ujian ', color: 'navy' },
        { text: 'lancar,', color: 'purple' },
      ],
      [
        { text: 'nilai ', color: 'navy' },
        { text: 'langsung muncul.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'bonus_dapodik',
    index: 9,
    name: 'Bonus — Dapodik & e-Rapor',
    start: 38.95,
    end: 42.1,
    isIndoor: true,
    showLogo: false,
    voCue: 'Server yang sama juga dipakai untuk Dapodik dan e-Rapor.',
    lines: [
      [
        { text: 'Satu server untuk ', color: 'navy' },
        { text: 'Dapodik', color: 'purple' },
      ],
      [
        { text: 'dan ', color: 'navy' },
        { text: 'e-Rapor.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'bonus_luar',
    index: 10,
    name: 'Bonus — Akses Aman dari Rumah',
    start: 42.1,
    end: 45.8,
    isIndoor: true,
    showLogo: false,
    voCue: 'Lewat akses yang aman, guru bisa mengerjakannya dari rumah.',
    lines: [
      [
        { text: 'Akses ', color: 'purple' },
        { text: 'aman dari rumah', color: 'navy' },
      ],
      [
        { text: 'lewat ', color: 'navy' },
        { text: 'jalur khusus.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'sekolah_anda',
    index: 11,
    name: 'Sekolah Anda — DM @edteknoinovasi',
    start: 45.8,
    end: 51.85,
    isIndoor: true,
    showLogo: false,
    voCue: 'Sekolah Anda lagi mikirin hal yang sama? Cerita saja dulu lewat DM. Siapa tahu nggak perlu nambah lab.',
    lines: [
      [
        { text: 'Cerita saja dulu', color: 'purple' },
      ],
      [
        { text: 'lewat DM ', color: 'navy' },
        { text: '@edteknoinovasi.', color: 'purple' },
      ],
    ],
  },
  {
    id: 'end_card',
    index: 12,
    name: 'End Card — Logo Edtekno (3 dtk)',
    start: 51.85,
    end: 55.0,
    isIndoor: false,
    showLogo: true,
    voCue: '(End card ditahan 3 detik tanpa fade putih)',
    lines: [],
  },
];

/**
 * Solid architectural obstacle AABBs used to guarantee zero camera penetration
 * across all 1,650 frames.
 */
export const SOLID_OBSTACLES = [
  // Lab Wing (West)
  { name: 'Lab Wing', min: [-24.5, 0.0, -13.6], max: [-14.5, 7.2, 11.6] },
  // 2-Story Classroom Wing (East)
  { name: 'Classroom Wing', min: [15.0, 0.0, -13.6], max: [25.0, 10.6, 11.6] },
  // Server Room Back Wall
  { name: 'Server Room Back Wall', min: [-5.8, 0.0, -24.1], max: [5.8, 5.0, -23.4] },
  // Server Room Left Wall
  { name: 'Server Room Left Wall', min: [-5.8, 0.0, -24.1], max: [-5.2, 5.0, -15.0] },
  // Server Room Right Wall
  { name: 'Server Room Right Wall', min: [5.2, 0.0, -24.1], max: [5.8, 5.0, -15.0] },
  // Server Room Front Left Pillar (outside wide door opening)
  { name: 'Server Room Front Left', min: [-5.8, 0.0, -15.55], max: [-2.25, 5.0, -14.95] },
  // Server Room Front Right Pillar
  { name: 'Server Room Front Right', min: [2.25, 0.0, -15.55], max: [5.8, 5.0, -14.95] },
  // Server Room Roof Slab
  { name: 'Server Room Roof', min: [-6.1, 4.55, -24.3], max: [6.1, 5.1, -14.7] },
  // Installed Server Rack inside Server Room
  { name: 'Installed Server Rack', min: [-0.55, 0.0, -22.55], max: [0.55, 2.3, -21.55] },
  // Canteen
  { name: 'Canteen', min: [-20.8, 0.0, 15.6], max: [-12.2, 3.4, 20.8] },
  // Motorbike Parking Canopy
  { name: 'Parking Canopy', min: [9.9, 0.0, 15.0], max: [21.1, 3.1, 21.0] },
  // Meeting Room Back Wall
  { name: 'Meeting Room Back Wall', min: [-39.6, 0.0, 39.4], max: [-28.4, 4.9, 40.0] },
  // Meeting Room Left Wall
  { name: 'Meeting Room Left Wall', min: [-39.6, 0.0, 39.4], max: [-39.0, 4.9, 48.5] },
  // Meeting Room Right Wall
  { name: 'Meeting Room Right Wall', min: [-29.0, 0.0, 39.4], max: [-28.4, 4.9, 48.5] },
  // Meeting Room Roof
  { name: 'Meeting Room Roof', min: [-39.9, 4.5, 39.2], max: [-28.1, 5.0, 48.8] },
  // Exam Classroom Walls & Roof (Scene 3 & Scene 8, open on +Z)
  { name: 'Exam Classroom Back Wall', min: [-5.4, 0.0, 41.2], max: [5.4, 4.7, 41.7] },
  { name: 'Exam Classroom Left Wall', min: [-5.4, 0.0, 41.2], max: [-4.9, 4.7, 50.8] },
  { name: 'Exam Classroom Right Wall', min: [4.9, 0.0, 41.2], max: [5.4, 4.7, 50.8] },
  { name: 'Exam Classroom Roof', min: [-5.6, 4.35, 41.0], max: [5.6, 4.8, 51.0] },
  // Teachers Room / Ruang Guru Walls & Roof (Scene 9 @ x=0, z=62, open on +Z)
  { name: 'Teachers Room Back Wall', min: [-5.6, 0.0, 57.3], max: [5.6, 4.9, 57.8] },
  { name: 'Teachers Room Left Wall', min: [-5.6, 0.0, 57.3], max: [-5.2, 4.9, 66.6] },
  { name: 'Teachers Room Right Wall', min: [5.2, 0.0, 57.3], max: [5.6, 4.9, 66.6] },
  { name: 'Teachers Room Roof', min: [-5.8, 4.55, 57.2], max: [5.8, 4.9, 66.8] },
  // Teacher Home Lower Floor (Scene 10 @ x=22, z=43)
  { name: 'Home Lower Floor', min: [17.0, 0.0, 38.5], max: [27.0, 3.9, 47.5] },
];

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(t) {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export function smootherstep(t) {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpVec3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/**
 * Returns the active scene descriptor and normalized local progress `u ∈ [0, 1]`.
 */
export function getSceneAtTime(timeSec) {
  const t = Math.max(0, Math.min(TOTAL_DURATION, timeSec));
  for (let i = 0; i < SCENES.length; i++) {
    const s = SCENES[i];
    if (t < s.end || i === SCENES.length - 1) {
      const duration = Math.max(0.001, s.end - s.start);
      const u = clamp01((t - s.start) / duration);
      return { scene: s, u, t };
    }
  }
  return { scene: SCENES[SCENES.length - 1], u: 1, t };
}

/**
 * Evaluates deterministic camera position, target, and FOV for any timestamp `timeSec`.
 * - Every scene 1–11 has continuous smooth camera motion.
 * - Indoor cameras strictly satisfy z <= 120.
 * - Scene 7 ("Syaratnya") uses pure smooth zoom-out with ZERO oscillation/shake.
 * - Zero camera penetration into any SOLID_OBSTACLES AABB.
 */
export function evaluateCamera(timeSec) {
  const { scene, u } = getSceneAtTime(timeSec);
  const e = smoothstep(u);

  switch (scene.id) {
    case 'hook': {
      // Phase 1 (0..0.52): swoop down framing all 3 Labs (LAB 1, LAB 2, LAB 3) cleanly
      // Phase 2 (0.52..1.0): sweep across courtyard as hundreds of chibi students sprint out
      if (u < 0.52) {
        const k = smootherstep(u / 0.52);
        return {
          sceneId: scene.id,
          isIndoor: false,
          position: lerpVec3([14.0, 17.0, 18.5], [1.2, 6.8, 12.2], k),
          target: lerpVec3([-14.0, 3.3, -1.0], [-14.8, 3.0, -1.0], k),
          fov: lerp(46, 44, k),
        };
      }
      const k = smootherstep((u - 0.52) / 0.48);
      return {
        sceneId: scene.id,
        isIndoor: false,
        position: lerpVec3([1.2, 6.8, 12.2], [5.5, 10.5, 22.0], k),
        target: lerpVec3([-14.8, 3.0, -1.0], [-0.5, 1.4, 2.2], k),
        fov: lerp(44, 46, k),
      };
    }

    case 'masalah': {
      // CBT many shifts: Schedule board ("Hari 4" + hours + spinning clock + PAGI/SIANG/SORE badge)
      // plus arcing Sun & long student shift queues
      return {
        sceneId: scene.id,
        isIndoor: false,
        position: lerpVec3([-5.4, 5.2, 13.0], [-6.8, 4.4, 10.6], e),
        target: lerpVec3([-8.6, 2.75, -5.4], [-8.8, 2.65, -5.6], e),
        fov: 48,
      };
    }

    case 'ide': {
      const k = smootherstep(u);
      return {
        sceneId: scene.id,
        isIndoor: true,
        position: lerpVec3([1.4, 2.85, 54.4], [0.45, 2.05, 50.4], k),
        target: lerpVec3([-0.15, 1.48, 44.0], [-0.15, 1.32, 46.2], k),
        fov: lerp(48, 42, e),
      };
    }

    case 'masalah_baru': {
      return {
        sceneId: scene.id,
        isIndoor: false,
        position: lerpVec3([4.5, 38.5, 37.0], [8.5, 34.5, 29.5], e),
        target: lerpVec3([5.2, 8.6, -14.8], [5.8, 9.4, -16.2], e),
        fov: 50,
      };
    }

    case 'solusi': {
      if (u < 0.70) {
        const k = smoothstep(u / 0.70);
        return {
          sceneId: scene.id,
          isIndoor: false,
          position: lerpVec3([7.2, 4.2, -4.8], [6.4, 4.8, -8.2], k),
          target: lerpVec3([0.0, 1.35, -10.8], [0.0, 1.55, -16.8], k),
          fov: 46,
        };
      }
      const k = smoothstep((u - 0.70) / 0.30);
      return {
        sceneId: scene.id,
        isIndoor: false,
        position: lerpVec3([6.4, 4.8, -8.2], [12.5, 18.0, 12.5], k),
        target: lerpVec3([0.0, 1.55, -16.8], [0.0, 2.2, -7.5], k),
        fov: lerp(46, 50, k),
      };
    }

    case 'wifi_sekolah': {
      // Showcase the glowing 3D School WiFi Router AP mounted cleanly on RUANG SERVER roof ridge & pull back to connected students
      const k = smootherstep(u);
      return {
        sceneId: scene.id,
        isIndoor: false,
        position: lerpVec3([2.4, 11.2, 4.2], [5.2, 22.8, 25.0], k),
        target: lerpVec3([0.0, 7.6, -17.8], [0.0, 4.2, -9.5], k),
        fov: 48,
      };
    }

    case 'syaratnya': {
      // Three characters lined up proudly in front of the server rack.
      // Start close, smoothly zoom out — STRICTLY ZERO camera shake/jitter!
      const k = smoothstep(u);
      return {
        sceneId: scene.id,
        isIndoor: true,
        position: [0.0, lerp(1.92, 2.35, k), lerp(-13.4, -8.2, k)],
        target: [0.0, lerp(1.48, 1.55, k), -21.2],
        fov: 46,
      };
    }

    case 'hasilnya': {
      // Scene 8 INSIDE classroom (examClassroom @ x=0, z=46):
      // Phase 1 (0..0.40): Seated students finish CBT on phones -> green checkmarks pop & hands raise
      // Phase 2 (0.40..1.0): Wide classroom framing showing celebrating students + teacher + HASIL UJIAN CBT screen + confetti
      if (u < 0.40) {
        const k = smootherstep(u / 0.40);
        return {
          sceneId: scene.id,
          isIndoor: true,
          position: lerpVec3([1.65, 2.55, 53.8], [0.65, 2.38, 51.8], k),
          target: lerpVec3([-0.25, 1.50, 46.2], [-0.15, 1.85, 44.2], k),
          fov: 48,
        };
      }
      const k = smootherstep((u - 0.40) / 0.60);
      return {
        sceneId: scene.id,
        isIndoor: true,
        position: lerpVec3([0.65, 2.38, 51.8], [-0.45, 2.48, 53.6], k),
        target: lerpVec3([-0.15, 1.85, 44.2], [-0.30, 2.02, 41.8], k),
        fov: 49,
      };
    }

    case 'bonus_dapodik': {
      // Scene 9 INSIDE Ruang Guru (teachersRoom @ x=0, z=62):
      // Elevated 3/4 view over 3 seated teachers using open Dapodik & e-Rapor laptops linked to Server Rack + both full wall monitors!
      return {
        sceneId: scene.id,
        isIndoor: true,
        position: lerpVec3([-0.85, 3.12, 71.8], [0.85, 3.04, 71.2], e),
        target: lerpVec3([0.0, 1.68, 59.5], [0.0, 1.72, 59.5], e),
        fov: 49,
      };
    }

    case 'bonus_luar': {
      if (u < 0.36) {
        const k = smoothstep(u / 0.36);
        return {
          sceneId: scene.id,
          isIndoor: true,
          position: lerpVec3([24.2, 5.55, 43.8], [26.8, 7.5, 48.6], k),
          target: lerpVec3([18.0, 5.25, 34.0], [11.5, 7.1, 6.0], k),
          fov: lerp(46, 50, k),
        };
      }
      const k = smootherstep((u - 0.36) / 0.64);
      return {
        sceneId: scene.id,
        isIndoor: true,
        position: lerpVec3([26.8, 7.5, 48.6], [31.5, 14.8, 57.5], k),
        target: lerpVec3([11.5, 7.1, 6.0], [4.5, 9.0, -14.5], k),
        fov: lerp(50, 53, k),
      };
    }

    case 'sekolah_anda': {
      // Meeting room framing ALL 3 seated leadership/teachers on meeting chairs around conference table + full DM TV
      return {
        sceneId: scene.id,
        isIndoor: true,
        position: lerpVec3([-33.1, 2.58, 53.5], [-34.8, 2.48, 52.1], e),
        target: lerpVec3([-34.0, 1.90, 42.2], [-34.0, 1.98, 42.0], e),
        fov: 49,
      };
    }

    case 'end_card':
    default: {
      return {
        sceneId: 'end_card',
        isIndoor: false,
        position: lerpVec3([14.0, 14.0, 32.0], [16.0, 14.5, 33.0], e),
        target: [0.0, 2.0, 0.0],
        fov: 45,
      };
    }
  }
}

/**
 * Checks whether a 3D point lies inside any solid obstacle AABB (with safety margin).
 */
export function findCameraCollision(pos, margin = 0.25) {
  const [x, y, z] = pos;
  for (const box of SOLID_OBSTACLES) {
    if (
      x >= box.min[0] - margin &&
      x <= box.max[0] + margin &&
      y >= box.min[1] - margin &&
      y <= box.max[1] + margin &&
      z >= box.min[2] - margin &&
      z <= box.max[2] + margin
    ) {
      return box.name;
    }
  }
  return null;
}

/**
 * Computes approximate max single-line pixel width at 1080x1920 to detect any text overflow/clipping.
 */
export function estimateLineWidthPx(spans, fontSizePx = TYPOGRAPHY_SPEC.fontSizePx) {
  const fullText = spans.map((s) => s.text).join('');
  // Plus Jakarta Sans ExtraBold average glyph advance ≈ 0.56 * fontSize
  return fullText.length * fontSizePx * 0.56;
}
