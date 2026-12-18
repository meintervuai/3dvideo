import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createReelsDirector } from '../scene/director.js';
import {
  BRAND_NAVY,
  BRAND_PURPLE,
  TOTAL_DURATION,
  TYPOGRAPHY_SPEC,
  getSceneAtTime,
} from '../scene/timeline.js';

export interface ReelsViewportProps {
  currentTime: number;
  isPlaying: boolean;
  isRenderMode?: boolean;
  isCoverMode?: boolean;
  showSafeZone?: boolean;
  onTimeAdvance?: (nextTime: number) => void;
  onPlaybackEnded?: () => void;
}

declare global {
  interface Window {
    __REELS_SET_TIME__?: (t: number) => {
      time: number;
      sceneId: string;
      cameraPos: number[];
      isIndoor: boolean;
    };
    __REELS_READY__?: boolean;
    __REELS_TEXT_METRICS__?: () => {
      clipped: boolean;
      rect: { left: number; right: number; top: number; bottom: number; width: number; height: number } | null;
      stageWidth: number;
      stageHeight: number;
    };
  }
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function ReelsViewport({
  currentTime,
  isPlaying,
  isRenderMode = false,
  isCoverMode = false,
  showSafeZone = false,
  onTimeAdvance,
  onPlaybackEnded,
}: ReelsViewportProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const [renderTime, setRenderTime] = useState<number>(isCoverMode ? 22.8 : currentTime);
  const [stageWidth, setStageWidth] = useState<number>(isRenderMode || isCoverMode ? 1080 : 380);

  // Refs to keep Three.js lifecycle 100% stable across React state updates
  const playingRef = useRef(isPlaying);
  const timeRef = useRef(isCoverMode ? 22.8 : currentTime);
  const onTimeAdvanceRef = useRef(onTimeAdvance);
  const onPlaybackEndedRef = useRef(onPlaybackEnded);
  const renderOnceRef = useRef<((t: number) => void) | null>(null);

  playingRef.current = isPlaying;
  onTimeAdvanceRef.current = onTimeAdvance;
  onPlaybackEndedRef.current = onPlaybackEnded;

  // Track stage width to keep Plus Jakarta Sans typography 1:1 proportional to 1080x1920
  useEffect(() => {
    if (isRenderMode || isCoverMode) {
      setStageWidth(1080);
      return;
    }
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setStageWidth(rect.width);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isRenderMode, isCoverMode]);

  // Sync external scrubber jumps without tearing down WebGL
  useEffect(() => {
    if (isRenderMode || isCoverMode) return;
    if (Math.abs(timeRef.current - currentTime) > 0.04 || !isPlaying) {
      timeRef.current = currentTime;
      setRenderTime(currentTime);
      renderOnceRef.current?.(currentTime);
    }
  }, [currentTime, isPlaying, isRenderMode, isCoverMode]);

  // Mount Three.js renderer, scene, lights, RoomEnvironment, and director ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const deterministicExport = isRenderMode || isCoverMode;

    const width = deterministicExport ? 1080 : Math.max(240, mount.clientWidth || 380);
    const height = deterministicExport ? 1920 : Math.max(426, mount.clientHeight || 676);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#CBE8FF');
    // Soft light atmospheric fog matching cozy horizon
    scene.fog = new THREE.FogExp2('#EAF4FF', 0.0052);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.2, 420);

    const renderer = new THREE.WebGLRenderer({
      antialias: deterministicExport ? true : !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: deterministicExport,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(
      deterministicExport ? 1 : isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    // Studio procedural environment reflection on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.44;
    pmrem.dispose();

    // Warm sunlit Key Light with soft shadows + Cool Sky/Warm Ground Hemisphere Fill + Crisp Rim Light
    const hemiLight = new THREE.HemisphereLight(0xD2EAFF, 0xF5D4A8, 0.86);
    hemiLight.position.set(0, 60, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xFFF0D2, 1.72);
    keyLight.position.set(34, 52, 28);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = deterministicExport ? 2048 : 1024;
    keyLight.shadow.mapSize.height = deterministicExport ? 2048 : 1024;
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 145;
    keyLight.shadow.camera.left = -44;
    keyLight.shadow.camera.right = 44;
    keyLight.shadow.camera.top = 46;
    keyLight.shadow.camera.bottom = -46;
    keyLight.shadow.bias = -0.00045;
    keyLight.shadow.normalBias = 0.045;
    keyLight.shadow.radius = 2.6;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xC8E1FF, 0.56);
    fillLight.position.set(-38, 24, 18);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xFFE4BE, 0.68);
    rimLight.position.set(-14, 28, -42);
    scene.add(rimLight);

    const director = createReelsDirector(scene, camera, { keyLight, hemiLight });

    const drawAt = (t: number) => {
      if (isCoverMode) {
        // Hero scenic diorama angle showing cozy campus + 3 labs + server room + chibi students
        director.updateAtTime(22.4);
        camera.position.set(17.5, 13.5, 24.5);
        camera.lookAt(-2.0, 2.2, -5.0);
        camera.fov = 44;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
        return {
          time: 22.4,
          sceneId: 'cover',
          cameraPos: [17.5, 13.5, 24.5],
          isIndoor: false,
        };
      }
      const res = director.updateAtTime(t);
      renderer.render(scene, camera);
      return {
        time: t,
        sceneId: res.scene.id,
        cameraPos: res.camState.position,
        isIndoor: res.camState.isIndoor,
      };
    };

    renderOnceRef.current = (t: number) => {
      drawAt(t);
    };

    // Expose deterministic frame-stepping API for Puppeteer renderer & QA audit
    if (deterministicExport) {
      window.__REELS_SET_TIME__ = (t: number) => {
        timeRef.current = t;
        setRenderTime(t);
        return drawAt(t);
      };
      window.__REELS_TEXT_METRICS__ = () => {
        const stage = stageRef.current;
        const overlay = overlayRef.current;
        if (!stage) {
          return { clipped: false, rect: null, stageWidth: 1080, stageHeight: 1920 };
        }
        const sr = stage.getBoundingClientRect();
        if (!overlay) {
          return { clipped: false, rect: null, stageWidth: sr.width, stageHeight: sr.height };
        }
        const or = overlay.getBoundingClientRect();
        const clipped =
          or.left < sr.left + 12 ||
          or.right > sr.right - 12 ||
          or.top < sr.top + 12 ||
          or.bottom > sr.bottom - 12 ||
          overlay.scrollWidth > overlay.clientWidth + 2;
        return {
          clipped,
          rect: {
            left: Math.round(or.left - sr.left),
            right: Math.round(or.right - sr.left),
            top: Math.round(or.top - sr.top),
            bottom: Math.round(or.bottom - sr.top),
            width: Math.round(or.width),
            height: Math.round(or.height),
          },
          stageWidth: Math.round(sr.width),
          stageHeight: Math.round(sr.height),
        };
      };

      drawAt(timeRef.current);
      Promise.resolve(document.fonts?.ready).finally(() => {
        window.__REELS_READY__ = true;
      });

      return () => {
        delete window.__REELS_SET_TIME__;
        delete window.__REELS_TEXT_METRICS__;
        window.__REELS_READY__ = false;
        envTex.dispose();
        renderer.dispose();
      };
    }

    // Interactive Preview Mode: software-WebGL safe render loop + ResizeObserver
    let frameId = 0;
    let disposed = false;
    let lastClockMs = performance.now();
    let lastReactSyncMs = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.12, Math.max(0, (now - lastClockMs) / 1000));
      lastClockMs = now;

      if (playingRef.current) {
        let nextT = timeRef.current + dt;
        if (nextT >= TOTAL_DURATION) {
          nextT = TOTAL_DURATION;
          playingRef.current = false;
          onPlaybackEndedRef.current?.();
        }
        timeRef.current = nextT;
        drawAt(nextT);

        // Throttle React overlay updates to ~15Hz max (never 60Hz setState!)
        if (now - lastReactSyncMs >= 65 || nextT >= TOTAL_DURATION) {
          lastReactSyncMs = now;
          setRenderTime(nextT);
          onTimeAdvanceRef.current?.(nextT);
        }

        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      } else {
        // Idle: stop busy looping when paused!
        frameId = window.setTimeout(() => {
          lastClockMs = performance.now();
          if (playingRef.current) tick();
          else if (!disposed) {
            // Check again gently without rendering
            scheduleIdleWatch();
          }
        }, 120);
      }
    };

    const scheduleIdleWatch = () => {
      if (disposed) return;
      frameId = window.setTimeout(() => {
        if (disposed) return;
        if (playingRef.current) {
          lastClockMs = performance.now();
          tick();
        } else {
          scheduleIdleWatch();
        }
      }, 120);
    };

    // Draw initial frame immediately on mount
    drawAt(timeRef.current);
    scheduleIdleWatch();

    const ro = new ResizeObserver(() => {
      if (disposed || !mount) return;
      const w = Math.max(240, mount.clientWidth);
      const h = Math.max(426, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      drawAt(timeRef.current);
    });
    ro.observe(mount);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      envTex.dispose();
      renderer.dispose();
    };
  }, [isRenderMode, isCoverMode]);

  const scale = stageWidth / 1080;
  const { scene: activeScene } = getSceneAtTime(renderTime);
  const isEndCard = !isCoverMode && activeScene.showLogo;

  return (
    <div
      ref={stageRef}
      data-testid="reels-stage"
      data-scene={isCoverMode ? 'cover' : activeScene.id}
      className="relative overflow-hidden select-none bg-[#CBE8FF]"
      style={
        isRenderMode || isCoverMode
          ? { width: '1080px', height: '1920px' }
          : { width: '100%', height: '100%' }
      }
    >
      {/* Dedicated isolated WebGL canvas mount — 100% full-screen diorama */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Cover Typography Overlay (only when ?cover=1) */}
      {isCoverMode && (
        <div
          className="absolute inset-0 pointer-events-none flex flex-col justify-between"
          style={{
            paddingLeft: `${TYPOGRAPHY_SPEC.marginLeftPx * scale}px`,
            paddingRight: `${TYPOGRAPHY_SPEC.marginRightPx * scale}px`,
            paddingTop: `${210 * scale}px`,
            paddingBottom: `${180 * scale}px`,
          }}
        >
          <div
            ref={overlayRef}
            style={{
              maxWidth: `${TYPOGRAPHY_SPEC.maxWidthPx * scale}px`,
              textShadow: `0 ${2 * scale}px ${18 * scale}px rgba(255,255,255,0.92), 0 0 ${8 * scale}px rgba(255,255,255,0.95)`,
            }}
          >
            <div
              style={{
                fontFamily: TYPOGRAPHY_SPEC.fontFamily,
                fontSize: `${TYPOGRAPHY_SPEC.fontSizePx * 1.18 * scale}px`,
                lineHeight: 1.14,
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: BRAND_NAVY,
              }}
            >
              <div>
                Server Lokal <span style={{ color: BRAND_PURPLE }}>Sekolah</span>
              </div>
              <div>
                CBT, <span style={{ color: BRAND_PURPLE }}>e-Rapor</span> &amp; Dapodik
              </div>
            </div>
          </div>

          <div className="flex items-center justify-start">
            <div
              style={{
                backgroundColor: 'rgba(255,255,255,0.94)',
                borderRadius: `${20 * scale}px`,
                padding: `${18 * scale}px ${28 * scale}px`,
                boxShadow: `0 ${10 * scale}px ${28 * scale}px rgba(15,32,68,0.14)`,
              }}
            >
              <img
                src="/assets/aistudio/pt_edtekno_4b441063.png"
                alt="PT Edtekno Inovasi Indonesia"
                style={{ height: `${118 * scale}px`, width: 'auto', display: 'block' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Subtle airy top readability veil ONLY on dark-ceiling/roof-overhang scenes so Navy & Purple stay crisp */}
      {!isCoverMode && !isEndCard && (activeScene.isIndoor || activeScene.id === 's5_install') && (
        <div
          className="absolute left-0 right-0 top-0 pointer-events-none"
          style={{
            height: `${380 * scale}px`,
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.72) 56%, rgba(255,255,255,0) 100%)',
          }}
        />
      )}

      {/* Scene 1–11 Overlay Typography:
          - Plus Jakarta Sans, ONE unified size, left-aligned, identical margins
          - Strictly TWO colors: Navy (#0F2044) & Brand Purple (#6D28D9)
          - Pure floating overlay (model & environment stay 100% full-screen), NO subtitles, NO clipping, NO Edtekno logo! */}
      {!isCoverMode && !isEndCard && activeScene.lines.length > 0 && (
        <div
          ref={overlayRef}
          data-testid="scene-headline"
          className="absolute pointer-events-none"
          style={{
            left: `${TYPOGRAPHY_SPEC.marginLeftPx * scale}px`,
            right: `${TYPOGRAPHY_SPEC.marginRightPx * scale}px`,
            top: `${TYPOGRAPHY_SPEC.marginTopPx * scale}px`,
            textAlign: 'left',
          }}
        >
          <div
            style={{
              fontFamily: TYPOGRAPHY_SPEC.fontFamily,
              fontSize: `${TYPOGRAPHY_SPEC.fontSizePx * scale}px`,
              lineHeight: TYPOGRAPHY_SPEC.lineHeight,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              maxWidth: '100%',
              textShadow: `0 0 ${6 * scale}px rgba(255,255,255,0.98), 0 ${2 * scale}px ${18 * scale}px rgba(255,255,255,0.96)`,
            }}
          >
            {activeScene.lines.map((line, lIdx) => (
              <div key={lIdx} style={{ whiteSpace: 'normal', wordBreak: 'keep-all' }}>
                {line.map((span, sIdx) => (
                  <span
                    key={sIdx}
                    style={{
                      color: span.color === 'purple' ? BRAND_PURPLE : BRAND_NAVY,
                    }}
                  >
                    {span.text}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scene 12 End Card (~3.15s solid hold, NO white fade, Edtekno Logo ONLY here!) */}
      {isEndCard && (
        <div
          data-testid="end-card"
          className="absolute inset-0 flex flex-col items-center justify-center"
          style={{
            backgroundColor: '#FFFFFF',
            paddingLeft: `${TYPOGRAPHY_SPEC.marginLeftPx * scale}px`,
            paddingRight: `${TYPOGRAPHY_SPEC.marginRightPx * scale}px`,
          }}
        >
          <img
            src="/assets/aistudio/pt_edtekno_4b441063.png"
            alt="PT Edtekno Inovasi Indonesia"
            style={{
              width: `${560 * scale}px`,
              maxWidth: '72%',
              height: 'auto',
              display: 'block',
            }}
          />
          <div
            style={{
              marginTop: `${36 * scale}px`,
              fontFamily: TYPOGRAPHY_SPEC.fontFamily,
              fontSize: `${TYPOGRAPHY_SPEC.fontSizePx * scale}px`,
              fontWeight: 800,
              color: BRAND_PURPLE,
              letterSpacing: '-0.015em',
            }}
          >
            @edteknoinovasi
          </div>
        </div>
      )}

      {/* Optional Instagram Reels safe-zone guide (studio preview toggle only) */}
      {showSafeZone && !isRenderMode && !isCoverMode && (
        <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-violet-500/60">
          <div
            className="absolute left-0 right-0 border-t border-dashed border-violet-500/60"
            style={{ top: `${120 * scale}px` }}
          />
          <div
            className="absolute left-0 right-0 border-b border-dashed border-violet-500/60"
            style={{ bottom: `${320 * scale}px` }}
          />
        </div>
      )}
    </div>
  );
}
