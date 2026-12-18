#!/usr/bin/env node
/**
 * Edtekno 3D Reels Puppeteer + FFmpeg Production Renderer
 * -------------------------------------------------------
 * Modes:
 *   node scripts/render-reels.mjs --qa     -> Renders Cover PNG + 12 Scene QA Keyframes + Contact Sheet + Text/Camera Audit
 *   node scripts/render-reels.mjs --full   -> Renders all 1,650 frames (1080x1920 @ 30fps, 55.0s) via Puppeteer,
 *                                             generates warm ambient BGM with VO sidechain ducking (VO starts at 1.0s),
 *                                             encodes public/output/reels-server-sekolah.mp4 & public/output/reels-cover.png
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import {
  FPS,
  SCENES,
  TOTAL_DURATION,
  TOTAL_FRAMES,
  VO_START_TIME,
  evaluateCamera,
  findCameraCollision,
} from '../src/scene/timeline.js';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'output');
const TMP_DIR = '/tmp/edtekno-reels-render';
const VO_PATH = path.join(ROOT, 'public', 'assets', 'aistudio', 'vo_reels_4_new_f24fa96a.wav');
const MP4_OUT = path.join(OUT_DIR, 'reels-server-sekolah.mp4');
const COVER_OUT = path.join(OUT_DIR, 'reels-cover.png');
const QA_DIR = path.join(TMP_DIR, 'qa');
const QA_CONTACT_SHEET = path.join(OUT_DIR, 'qa-contact-sheet.png');
const QA_REPORT_JSON = path.join(OUT_DIR, 'qa-report.json');

const APP_BASE = process.env.REELS_APP_URL || 'http://localhost:3000';

function resolveChromePath() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

const CHROME_PATH = resolveChromePath();

const rawArgs = process.argv.slice(2);
const args = new Set(rawArgs);
const QA_ONLY = args.has('--qa');
const AUDIO_ONLY = args.has('--audio');
const MUX_ONLY = args.has('--mux');
const GPU_MODE = args.has('--gpu');
const chunkArg = rawArgs.find((a) => a.startsWith('--chunk='));
const rangeArgGlobal = rawArgs.find((a) => a.startsWith('--range='));
const FULL_MODE =
  args.has('--full') ||
  GPU_MODE ||
  (!QA_ONLY && !AUDIO_ONLY && !MUX_ONLY && !chunkArg && !rangeArgGlobal);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(QA_DIR, { recursive: true });

/**
 * Generates a warm cozy ambient stereo WAV (48kHz, 16-bit PCM)
 * using soft warm electric-piano/pad chords (Cmaj9 -> Am9 -> Fmaj7 -> G6)
 * and gentle plucked bell harmonics.
 */
function generateWarmAmbientBgm(wavPath, durationSec = TOTAL_DURATION) {
  const sampleRate = 48000;
  const numChannels = 2;
  const totalSamples = Math.ceil(durationSec * sampleRate);
  const pcm = new Int16Array(totalSamples * numChannels);

  const chords = [
    [130.81, 261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
    [110.0, 220.0, 261.63, 329.63, 392.0, 493.88],   // Am9
    [87.31, 174.61, 220.0, 261.63, 329.63, 392.0],   // Fmaj7
    [98.0, 196.0, 246.94, 293.66, 329.63, 440.0],    // G6
  ];
  const barDuration = 3.5; // Gentle cozy tempo
  const melodyNotes = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0];

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const barIndex = Math.floor(t / barDuration);
    const barPos = (t % barDuration) / barDuration;
    const chord = chords[barIndex % chords.length];

    // Smooth crossfaded chord pad envelope
    const env = Math.sin(Math.min(1, barPos / 0.14) * (Math.PI / 2)) *
                (0.72 + 0.28 * Math.cos(barPos * Math.PI));

    let left = 0;
    let right = 0;

    for (let n = 0; n < chord.length; n++) {
      const f = chord[n];
      const detune = n % 2 === 0 ? 1.0012 : 0.9988;
      const amp = n === 0 ? 0.22 : 0.095;
      const sigL = Math.sin(2 * Math.PI * f * t) + 0.18 * Math.sin(2 * Math.PI * f * 2 * t);
      const sigR = Math.sin(2 * Math.PI * f * detune * t + 0.35) + 0.18 * Math.sin(2 * Math.PI * f * 2 * detune * t);
      const pan = n === 0 ? 0.5 : 0.28 + (n / chord.length) * 0.44;
      left += sigL * amp * (1 - pan * 0.45);
      right += sigR * amp * (0.55 + pan * 0.45);
    }

    // Gentle warm marimba/bell accent every 0.875s
    const beatLen = barDuration / 4;
    const beatIdx = Math.floor(t / beatLen);
    const beatT = t % beatLen;
    const bellFreq = melodyNotes[beatIdx % melodyNotes.length];
    const bellEnv = Math.exp(-beatT * 5.8) * Math.min(1, beatT / 0.015);
    const bell = Math.sin(2 * Math.PI * bellFreq * t) * bellEnv * 0.075;

    left = left * env + bell * 0.85;
    right = right * env + bell * 1.15;

    // Gentle master fade-in (0.6s) and fade-out on final 0.8s (after 3s end card hold)
    let master = 0.62;
    if (t < 0.6) master *= t / 0.6;
    if (t > durationSec - 0.8) master *= Math.max(0, (durationSec - t) / 0.8);

    const sL = Math.max(-0.95, Math.min(0.95, left * master));
    const sR = Math.max(-0.95, Math.min(0.95, right * master));
    pcm[i * 2] = Math.round(sL * 32767);
    pcm[i * 2 + 1] = Math.round(sR * 32767);
  }

  // Write standard 44-byte WAV header + PCM payload
  const dataSize = pcm.length * 2;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * numChannels * 2, 28);
  header.writeUInt16LE(numChannels * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  fs.writeFileSync(wavPath, Buffer.concat([header, Buffer.from(pcm.buffer)]));
}

/**
 * Mixes VO (starting at 1.0s) + warm ambient BGM with smooth FFmpeg sidechain ducking.
 */
function buildMixedAudio(bgmWav, mixedWav) {
  const delayMs = Math.round(VO_START_TIME * 1000);
  const filterComplex = [
    // Delay VO to start at exactly 1.00s, convert stereo 48kHz, normalize gently, split for ducking key + mix
    `[0:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},volume=1.18,asplit=2[vo_mix][vo_key]`,
    // Warm ambient BGM low-passed gently for cozy clarity, ducked whenever VO speaks!
    `[1:a]aresample=48000,aformat=channel_layouts=stereo,lowpass=f=4800,volume=0.34[bgm_base]`,
    `[bgm_base][vo_key]sidechaincompress=threshold=0.015:ratio=7.5:attack=45:release=360:makeup=1[bgm_ducked]`,
    `[vo_mix][bgm_ducked]amix=inputs=2:duration=longest:normalize=0,atrim=0:${TOTAL_DURATION},apad=whole_dur=${TOTAL_DURATION},alimiter=limit=0.95[aout]`,
  ].join(';');

  const res = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      VO_PATH,
      '-i',
      bgmWav,
      '-filter_complex',
      filterComplex,
      '-map',
      '[aout]',
      '-c:a',
      'pcm_s16le',
      '-ar',
      '48000',
      mixedWav,
    ],
    { stdio: 'pipe' },
  );
  if (res.status !== 0) {
    throw new Error(`FFmpeg audio mix failed:\n${res.stderr.toString()}`);
  }
}

async function launchBrowserWithGlArgs(label, glArgs) {
  console.log(`Launching Chromium (${label}): ${CHROME_PATH}`);
  return puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    protocolTimeout: 0,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      ...glArgs,
      '--window-size=1080,1920',
    ],
  });
}

async function probeWebGLRenderer(browser) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) return null;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    });
  } catch {
    return null;
  } finally {
    await page.close().catch(() => {});
  }
}

async function launchBrowser() {
  if (!GPU_MODE) {
    return launchBrowserWithGlArgs('CPU SwiftShader mode', [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ]);
  }

  // Prefer NVIDIA GLVND EGL / Vulkan ICDs on Colab T4 VMs when available
  const nvidiaEglIcd = '/usr/share/glvnd/egl_vendor.d/10_nvidia.json';
  const nvidiaVkIcd = '/usr/share/vulkan/icd.d/nvidia_icd.json';
  if (fs.existsSync(nvidiaEglIcd) && !process.env.__EGL_VENDOR_LIBRARY_FILENAMES) {
    process.env.__EGL_VENDOR_LIBRARY_FILENAMES = nvidiaEglIcd;
  }
  if (fs.existsSync(nvidiaVkIcd) && !process.env.VK_ICD_FILENAMES) {
    process.env.VK_ICD_FILENAMES = nvidiaVkIcd;
  }

  const gpuCandidates = [
    {
      label: 'GPU ANGLE/EGL (NVIDIA T4)',
      args: ['--use-gl=angle', '--use-angle=gl-egl', '--ozone-platform=headless'],
    },
    {
      label: 'GPU ANGLE/Vulkan (NVIDIA T4)',
      args: ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan'],
    },
    {
      label: 'GPU Desktop EGL',
      args: ['--use-gl=egl'],
    },
  ];

  for (const cand of gpuCandidates) {
    let browser = null;
    try {
      browser = await launchBrowserWithGlArgs(cand.label, cand.args);
      const renderer = await probeWebGLRenderer(browser);
      if (renderer && !/swiftshader|llvmpipe|softpipe/i.test(renderer)) {
        console.log(`Hardware WebGL active: ${renderer}`);
        return browser;
      }
      console.log(`Backend ${cand.label} returned "${renderer || 'none'}", trying next...`);
      await browser.close().catch(() => {});
    } catch (err) {
      console.log(`Backend ${cand.label} failed (${err.message}), trying next...`);
      if (browser) await browser.close().catch(() => {});
    }
  }

  console.log('No hardware WebGL backend detected; falling back safely to SwiftShader.');
  return launchBrowserWithGlArgs('Fallback SwiftShader', [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ]);
}

async function openRenderPage(browser, query) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto(`${APP_BASE}/${query}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.__REELS_READY__ === true, { timeout: 90000 });
  return { page, errors };
}

async function runQaAndCover(browser) {
  console.log('1) Capturing 1080x1920 Reels Cover...');
  const coverCtx = await openRenderPage(browser, '?cover=1');
  await coverCtx.page.screenshot({ path: COVER_OUT, type: 'png' });
  const coverMetrics = await coverCtx.page.evaluate(() => window.__REELS_TEXT_METRICS__?.());
  await coverCtx.page.close();

  console.log('2) Running 12-Scene QA Keyframe Capture & Text/Camera Audit...');
  const { page, errors } = await openRenderPage(browser, '?render=1');

  const qaResults = [];
  const keyframePaths = [];

  for (let i = 0; i < SCENES.length; i++) {
    const sc = SCENES[i];
    // Pick the most informative visual moment in each scene
    const sampleRatio =
      sc.id === 'hook'
        ? 0.34
        : sc.id === 'solusi'
          ? 0.42
          : sc.id === 'hasilnya'
            ? 0.78
            : sc.id === 'masalah_baru' || sc.id === 'bonus_luar'
              ? 0.70
              : 0.52;
    const t = Number((sc.start + (sc.end - sc.start) * sampleRatio).toFixed(2));

    const frameMeta = await page.evaluate(async (sec) => {
      const info = window.__REELS_SET_TIME__(sec);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const text = window.__REELS_TEXT_METRICS__?.() ?? null;
      return { info, text };
    }, t);

    const outPng = path.join(QA_DIR, `scene_${String(sc.index).padStart(2, '0')}_${sc.id}.png`);
    await page.screenshot({ path: outPng, type: 'png' });
    keyframePaths.push(outPng);

    const collision = findCameraCollision(frameMeta.info.cameraPos, 0.25);
    const indoorZOk = !frameMeta.info.isIndoor || frameMeta.info.cameraPos[2] <= 120;

    qaResults.push({
      sceneIndex: sc.index,
      sceneId: sc.id,
      sampleTime: t,
      cameraPos: frameMeta.info.cameraPos.map((v) => Number(v.toFixed(2))),
      isIndoor: frameMeta.info.isIndoor,
      indoorZOk,
      collision,
      textClipped: frameMeta.text?.clipped ?? false,
      textRect: frameMeta.text?.rect ?? null,
    });
    console.log(`   [QA] Scene ${sc.index}/${SCENES.length} (${sc.id}) OK`);
  }

  await page.close();

  // Build 4x3 visual contact sheet via FFmpeg so we can inspect all 12 scenes cleanly!
  console.log('   [QA] Menyusun contact sheet 12 adegan...');
  const ffInputs = [];
  for (const p of keyframePaths) ffInputs.push('-i', p);
  const scaleNodes = keyframePaths
    .map((_, i) => `[${i}:v]scale=360:640[v${i}]`)
    .join(';');
  const stackInputs = keyframePaths.map((_, i) => `[v${i}]`).join('');
  const xstack = `${stackInputs}xstack=inputs=12:layout=0_0|360_0|720_0|1080_0|0_640|360_640|720_640|1080_640|0_1280|360_1280|720_1280|1080_1280[out]`;

  const csRes = spawnSync(
    'ffmpeg',
    ['-y', ...ffInputs, '-filter_complex', `${scaleNodes};${xstack}`, '-map', '[out]', QA_CONTACT_SHEET],
    { stdio: 'pipe' },
  );
  if (csRes.status !== 0) {
    throw new Error(`Contact sheet build failed:\n${csRes.stderr.toString()}`);
  }

  // Full 1650-frame camera safety check
  let totalCollisions = 0;
  let indoorZViolations = 0;
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const cam = evaluateCamera(f / FPS);
    if (findCameraCollision(cam.position, 0.25)) totalCollisions++;
    if (cam.isIndoor && cam.position[2] > 120) indoorZViolations++;
  }

  const report = {
    generatedAt: new Date().toISOString(),
    resolution: '1080x1920',
    fps: FPS,
    totalDuration: TOTAL_DURATION,
    totalFrames: TOTAL_FRAMES,
    voStartTime: VO_START_TIME,
    coverTextClipped: coverMetrics?.clipped ?? false,
    pageErrors: [...coverCtx.errors, ...errors],
    totalCameraCollisions: totalCollisions,
    indoorZViolations,
    scenes: qaResults,
  };
  fs.writeFileSync(QA_REPORT_JSON, JSON.stringify(report, null, 2));
  console.log('QA Report summary:', {
    coverTextClipped: report.coverTextClipped,
    anyTextClipped: qaResults.some((s) => s.textClipped),
    totalCameraCollisions: totalCollisions,
    indoorZViolations,
    pageErrors: report.pageErrors.length,
  });
  return report;
}

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function renderProgressBar(ratio, width = 20) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * width);
  return `${'█'.repeat(filled)}${'░'.repeat(width - filled)}`;
}

function getSceneIndexAtTime(sec) {
  for (let i = SCENES.length - 1; i >= 0; i--) {
    if (sec >= SCENES[i].start) return SCENES[i].index;
  }
  return 1;
}

function withTimeout(promise, ms, label) {
  let timer = null;
  return new Promise((resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`Timeout (${ms}ms) pada ${label}`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function writeFrameSafe(ff, buf) {
  return new Promise((resolve, reject) => {
    if (ff.exitCode !== null || ff.killed) {
      reject(new Error(`FFmpeg sudah berhenti lebih awal (exitCode=${ff.exitCode})`));
      return;
    }
    const onErr = (err) => {
      cleanup();
      reject(err);
    };
    const onClose = (code) => {
      cleanup();
      reject(new Error(`FFmpeg menutup pipa saat menulis frame (code=${code})`));
    };
    const onDrain = () => {
      cleanup();
      resolve();
    };
    const cleanup = () => {
      ff.stdin.off('error', onErr);
      ff.off('close', onClose);
      ff.stdin.off('drain', onDrain);
    };
    ff.stdin.once('error', onErr);
    ff.once('close', onClose);
    if (ff.stdin.write(buf)) {
      cleanup();
      resolve();
    } else {
      ff.stdin.once('drain', onDrain);
    }
  });
}

async function renderFrameChunk(
  browserRef,
  chunkIdx,
  startFrame,
  endFrame,
  outMp4,
  preopenedPage = null,
  onProgress = null,
  allowBrowserRestart = false,
) {
  let page = preopenedPage || (await openRenderPage(browserRef.current, '?render=1')).page;
  let cdp = await page.createCDPSession();

  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-framerate',
      String(FPS),
      '-i',
      '-',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '19',
      '-pix_fmt',
      'yuv420p',
      outMp4,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] },
  );

  let ffErr = '';
  ff.stderr.on('data', (chunk) => {
    ffErr += chunk.toString();
    if (ffErr.length > 8000) ffErr = ffErr.slice(-4000);
  });

  let cachedEndCardBuf = null;
  const endCardStart = SCENES[11].start;
  const count = endFrame - startFrame;

  const captureSingleFrame = async (sec, frameNum) => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await withTimeout(
          page.evaluate(async (s) => {
            window.__REELS_SET_TIME__(s);
            await new Promise((r) => setTimeout(r, 0));
          }, sec),
          20000,
          `evaluate frame ${frameNum}`,
        );
        const shot = await withTimeout(
          cdp.send('Page.captureScreenshot', {
            format: 'jpeg',
            quality: 92,
            fromSurface: true,
            optimizeForSpeed: true,
          }),
          20000,
          `captureScreenshot frame ${frameNum}`,
        );
        return Buffer.from(shot.data, 'base64');
      } catch (err) {
        console.log(
          `   [Recovery] Frame ${frameNum} gagal/macet (percobaan ${attempt}/3): ${err.message}. Memulihkan tab...`,
        );
        await cdp.detach().catch(() => {});
        await page.close().catch(() => {});
        if (attempt >= 2 && allowBrowserRestart) {
          console.log('   [Recovery] Me-restart Chromium GPU agar compositor kembali segar...');
          await browserRef.current.close().catch(() => {});
          browserRef.current = await launchBrowser();
        }
        if (attempt === 3) throw err;
        page = (await openRenderPage(browserRef.current, '?render=1')).page;
        cdp = await page.createCDPSession();
      }
    }
    throw new Error(`Frame ${frameNum} gagal setelah 3 percobaan`);
  };

  try {
    for (let f = startFrame; f < endFrame; f++) {
      const t = f / FPS;
      let buf;
      if (t >= endCardStart && cachedEndCardBuf) {
        buf = cachedEndCardBuf;
      } else {
        buf = await captureSingleFrame(t, f);
        if (t >= endCardStart) cachedEndCardBuf = buf;
      }

      await writeFrameSafe(ff, buf);

      const done = f - startFrame + 1;
      if (onProgress) {
        onProgress(chunkIdx, done, count, t);
      } else if (done % 10 === 0 || done === count) {
        console.log(`   [Chunk ${chunkIdx + 1}] ${done}/${count} frames`);
      }
    }
  } finally {
    await cdp.detach().catch(() => {});
    await page.close().catch(() => {});
  }

  console.log(`   [Segmen ${chunkIdx + 1}] Capture ${count} frame selesai, finalisasi H.264...`);
  ff.stdin.end();
  const exitCode = await new Promise((resolve) => ff.on('close', resolve));
  if (exitCode !== 0) {
    throw new Error(`Chunk ${chunkIdx} FFmpeg failed (code ${exitCode}):\n${ffErr.slice(-800)}`);
  }
  console.log(`   [Segmen ${chunkIdx + 1}] Chunk MP4 tersimpan!`);
}

function concatMp4Parts(partPaths, outMp4) {
  const listPath = `${outMp4}.concat.txt`;
  fs.writeFileSync(listPath, partPaths.map((p) => `file '${p}'`).join('\n'));
  const res = spawnSync(
    'ffmpeg',
    ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outMp4],
    { stdio: 'pipe' },
  );
  if (res.status !== 0) {
    throw new Error(`Part concat failed:\n${res.stderr.toString()}`);
  }
  for (const p of partPaths) fs.rmSync(p, { force: true });
  fs.rmSync(listPath, { force: true });
}

function muxChunksToMp4(totalChunks) {
  console.log('5) Menggabungkan seluruh chunk video + audio VO & BGM (FFmpeg muxing)...');
  const mixedWav = path.join(TMP_DIR, 'audio_mixed.wav');
  if (!fs.existsSync(mixedWav)) {
    const bgmWav = path.join(TMP_DIR, 'bgm_warm.wav');
    generateWarmAmbientBgm(bgmWav, TOTAL_DURATION);
    buildMixedAudio(bgmWav, mixedWav);
  }
  const chunkPaths = [];
  for (let i = 0; i < totalChunks; i++) {
    const p = path.join(TMP_DIR, `chunk_${i}.mp4`);
    if (!fs.existsSync(p)) throw new Error(`Missing chunk: ${p}`);
    chunkPaths.push(p);
  }
  const concatListPath = path.join(TMP_DIR, 'concat.txt');
  fs.writeFileSync(concatListPath, chunkPaths.map((p) => `file '${p}'`).join('\n'));

  const mux = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatListPath,
      '-i',
      mixedWav,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      '-shortest',
      MP4_OUT,
    ],
    { stdio: 'pipe' },
  );
  if (mux.status !== 0) {
    throw new Error(`Final FFmpeg mux failed:\n${mux.stderr.toString()}`);
  }
  const stat = fs.statSync(MP4_OUT);
  console.log(`Muxed MP4 successfully: ${MP4_OUT} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
}

async function runFullVideoRender(browserRef) {
  console.log('3) Generating warm ambient BGM & mixing with VO (VO starts at 1.0s + sidechain ducking)...');
  const bgmWav = path.join(TMP_DIR, 'bgm_warm.wav');
  const mixedWav = path.join(TMP_DIR, 'audio_mixed.wav');
  generateWarmAmbientBgm(bgmWav, TOTAL_DURATION);
  buildMixedAudio(bgmWav, mixedWav);

  const workersArg = rawArgs.find((a) => a.startsWith('--workers='));
  // Default to 1 foreground tab in GPU mode to completely prevent Chromium ANGLE/EGL multi-tab compositor deadlocks
  const defaultWorkers = GPU_MODE ? 1 : 2;
  const workers = workersArg ? Math.max(1, Number(workersArg.split('=')[1]) || defaultWorkers) : defaultWorkers;

  const t0 = Date.now();
  let lastLogTs = 0;
  let lastLoggedTotal = 0;

  if (workers === 1) {
    // Split into 6 clean 275-frame segments so Chromium tab & GPU surface pools recycle cleanly every ~20s
    const segmentSize = 275;
    const segments = [];
    for (let s = 0; s * segmentSize < TOTAL_FRAMES; s++) {
      const startF = s * segmentSize;
      const endF = Math.min(TOTAL_FRAMES, startF + segmentSize);
      segments.push({ s, startF, endF, chunkOut: path.join(TMP_DIR, `chunk_${s}.mp4`) });
    }
    console.log(
      `4) Rendering ${TOTAL_FRAMES} frames (1080x1920 @ ${FPS}fps) via single-tab GPU anti-deadlock (${segments.length} segmen × ${segmentSize} frame) -> FFmpeg...`,
    );

    let completedPriorFrames = 0;
    for (const seg of segments) {
      console.log(
        `   Memulai Segmen ${seg.s + 1}/${segments.length} (frame ${seg.startF}..${seg.endF - 1})...`,
      );
      const onProgress = (_idx, done, count, timeSec) => {
        const totalDone = completedPriorFrames + done;
        const now = Date.now();
        const isComplete = totalDone >= TOTAL_FRAMES || done === count;
        if (!isComplete && totalDone - lastLoggedTotal < 5 && now - lastLogTs < 1000) {
          return;
        }
        lastLogTs = now;
        lastLoggedTotal = totalDone;

        const elapsedSec = Math.max(0.1, (now - t0) / 1000);
        const fps = totalDone / elapsedSec;
        const etaSec = fps > 0 ? (TOTAL_FRAMES - totalDone) / fps : 0;
        const pct = (totalDone / TOTAL_FRAMES) * 100;
        const bar = renderProgressBar(totalDone / TOTAL_FRAMES, 20);
        const sceneIdx = getSceneIndexAtTime(timeSec);
        console.log(
          `[PROGRESS] ${totalDone}/${TOTAL_FRAMES} (${pct.toFixed(1)}%) [${bar}] ${fps.toFixed(1)} fps | Elapsed ${formatClock(elapsedSec)} | ETA ${formatClock(etaSec)} | Scene ${sceneIdx}/${SCENES.length} | Seg ${seg.s + 1}/${segments.length} (${done}/${count})`,
        );
      };

      await renderFrameChunk(
        browserRef,
        seg.s,
        seg.startF,
        seg.endF,
        seg.chunkOut,
        null,
        onProgress,
        true,
      );
      completedPriorFrames += seg.endF - seg.startF;
    }

    muxChunksToMp4(segments.length);
    console.log(`Total render time: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    return;
  }

  const chunkSize = Math.ceil(TOTAL_FRAMES / workers);
  console.log(
    `4) Rendering ${TOTAL_FRAMES} frames (1080x1920 @ ${FPS}fps) via ${workers} parallel Puppeteer workers (${GPU_MODE ? 'GPU' : 'CPU'}) -> FFmpeg...`,
  );

  const workerSpecs = [];
  for (let w = 0; w < workers; w++) {
    const startF = w * chunkSize;
    const endF = Math.min(TOTAL_FRAMES, startF + chunkSize);
    if (startF >= endF) break;
    console.log(`   Menyiapkan Worker ${w + 1}/${workers} (frame ${startF}..${endF - 1})...`);
    const { page } = await openRenderPage(browserRef.current, '?render=1');
    workerSpecs.push({ w, startF, endF, chunkOut: path.join(TMP_DIR, `chunk_${w}.mp4`), page });
  }

  const workerDone = new Array(workerSpecs.length).fill(0);
  const workerTotals = workerSpecs.map((s) => s.endF - s.startF);

  const onProgress = (wIdx, done, _count, timeSec) => {
    workerDone[wIdx] = done;
    const totalDone = workerDone.reduce((acc, v) => acc + v, 0);
    const now = Date.now();
    const isComplete = totalDone >= TOTAL_FRAMES;
    if (!isComplete && totalDone - lastLoggedTotal < 5 && now - lastLogTs < 1000) {
      return;
    }
    lastLogTs = now;
    lastLoggedTotal = totalDone;

    const elapsedSec = Math.max(0.1, (now - t0) / 1000);
    const fps = totalDone / elapsedSec;
    const etaSec = fps > 0 ? (TOTAL_FRAMES - totalDone) / fps : 0;
    const pct = (totalDone / TOTAL_FRAMES) * 100;
    const bar = renderProgressBar(totalDone / TOTAL_FRAMES, 20);
    const sceneIdx = getSceneIndexAtTime(timeSec);
    const perWorker = workerDone.map((d, i) => `W${i + 1}:${d}/${workerTotals[i]}`).join(' ');
    console.log(
      `[PROGRESS] ${totalDone}/${TOTAL_FRAMES} (${pct.toFixed(1)}%) [${bar}] ${fps.toFixed(1)} fps | Elapsed ${formatClock(elapsedSec)} | ETA ${formatClock(etaSec)} | Scene ${sceneIdx}/${SCENES.length} | ${perWorker}`,
    );
  };

  const tasks = workerSpecs.map(({ w, startF, endF, chunkOut, page }) =>
    renderFrameChunk(browserRef, w, startF, endF, chunkOut, page, onProgress, false),
  );
  await Promise.all(tasks);
  muxChunksToMp4(workerSpecs.length);
  console.log(`Total render time: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

async function main() {
  if (AUDIO_ONLY) {
    const bgmWav = path.join(TMP_DIR, 'bgm_warm.wav');
    const mixedWav = path.join(TMP_DIR, 'audio_mixed.wav');
    generateWarmAmbientBgm(bgmWav, TOTAL_DURATION);
    buildMixedAudio(bgmWav, mixedWav);
    console.log('Mixed audio ready:', mixedWav);
    return;
  }

  if (MUX_ONLY) {
    const totalArg = rawArgs.find((a) => a.startsWith('--chunks='));
    const total = totalArg ? Number(totalArg.split('=')[1]) : 4;
    muxChunksToMp4(total);
    return;
  }

  const browserRef = { current: await launchBrowser() };
  try {
    const rangeArg = rawArgs.find((a) => a.startsWith('--range='));
    if (rangeArg) {
      const [startStr, endStr, idxStr] = rangeArg.split('=')[1].split(':');
      const startF = Number(startStr);
      const endF = Math.min(TOTAL_FRAMES, Number(endStr));
      const idx = Number(idxStr);
      const outPath = path.join(TMP_DIR, `chunk_${idx}.mp4`);
      const t0 = Date.now();
      console.log(`Rendering slice chunk_${idx}: frames [${startF}..${endF}) -> ${outPath}`);
      await renderFrameChunk(browserRef, idx, startF, endF, outPath, null, null, true);
      console.log(`Slice chunk_${idx} done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      return;
    }

    if (chunkArg) {
      const [idxStr, totalStr] = chunkArg.split('=')[1].split('/');
      const idx = Number(idxStr);
      const total = Number(totalStr);
      const chunkSize = Math.ceil(TOTAL_FRAMES / total);
      const startF = idx * chunkSize;
      const endF = Math.min(TOTAL_FRAMES, startF + chunkSize);
      const outPath = path.join(TMP_DIR, `chunk_${idx}.mp4`);
      const t0 = Date.now();
      console.log(`Rendering chunk ${idx + 1}/${total}: frames [${startF}..${endF}) -> ${outPath}`);
      await renderFrameChunk(browserRef, idx, startF, endF, outPath, null, null, true);
      console.log(`Chunk ${idx + 1}/${total} done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      return;
    }

    await runQaAndCover(browserRef.current);
    if (FULL_MODE) {
      await runFullVideoRender(browserRef);
    }
  } finally {
    await browserRef.current.close().catch(() => {});
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
