import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import ReelsViewport from './components/ReelsViewport';
import {
  FPS,
  SCENES,
  TOTAL_DURATION,
  VO_DURATION,
  VO_START_TIME,
  evaluateCamera,
  findCameraCollision,
  getSceneAtTime,
} from './scene/timeline.js';
import { ReelsAudioController } from './utils/audioPlayer';

type ActiveTab = 'stage' | 'video' | 'cover';

interface MediaStatus {
  checked: boolean;
  available: boolean;
  sizeMb: string | null;
}

function formatTimecode(sec: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_DURATION, sec));
  const m = Math.floor(clamped / 60);
  const s = Math.floor(clamped % 60);
  const f = Math.floor((clamped - Math.floor(clamped)) * FPS);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(f).padStart(2, '0')}`;
}

export default function App() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const isRenderMode = params.get('render') === '1';
  const isCoverMode = params.get('cover') === '1';

  const [activeTab, setActiveTab] = useState<ActiveTab>('stage');
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);
  const [mp4Status, setMp4Status] = useState<MediaStatus>({
    checked: false,
    available: false,
    sizeMb: null,
  });
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);

  const audioRef = useRef<ReelsAudioController | null>(null);

  useEffect(() => {
    if (isRenderMode || isCoverMode) return;
    audioRef.current = new ReelsAudioController();
    return () => {
      audioRef.current?.dispose();
    };
  }, [isRenderMode, isCoverMode]);

  // Verify real MP4 file availability (prevent Vite SPA HTML fallback from masquerading as MP4)
  useEffect(() => {
    if (isRenderMode || isCoverMode) return;
    let cancelled = false;

    async function checkMp4() {
      try {
        const res = await fetch('/output/reels-server-sekolah.mp4', {
          method: 'HEAD',
          cache: 'no-store',
        });
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        const contentLength = Number(res.headers.get('content-length') || '0');
        const isRealVideo =
          res.ok &&
          (contentType.startsWith('video/') || contentType === 'application/octet-stream') &&
          !contentType.includes('text/html');

        if (!cancelled) {
          setMp4Status({
            checked: true,
            available: isRealVideo,
            sizeMb:
              isRealVideo && contentLength > 0
                ? `${(contentLength / (1024 * 1024)).toFixed(1)} MB`
                : null,
          });
        }
      } catch {
        if (!cancelled) {
          setMp4Status({ checked: true, available: false, sizeMb: null });
        }
      }
    }

    checkMp4();
    return () => {
      cancelled = true;
    };
  }, [isRenderMode, isCoverMode]);

  // Pure headless render stage (zero UI chrome — exact 1080x1920 for Puppeteer!)
  if (isRenderMode || isCoverMode) {
    return (
      <div className="m-0 p-0 overflow-hidden bg-white" style={{ width: 1080, height: 1920 }}>
        <ReelsViewport
          currentTime={0}
          isPlaying={false}
          isRenderMode={isRenderMode}
          isCoverMode={isCoverMode}
        />
      </div>
    );
  }

  const { scene: activeScene } = getSceneAtTime(currentTime);
  const camInfo = evaluateCamera(currentTime);
  const collisionHit = findCameraCollision(camInfo.position, 0.25);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      audioRef.current?.pause();
    } else {
      const startAt = currentTime >= TOTAL_DURATION - 0.1 ? 0 : currentTime;
      setCurrentTime(startAt);
      setIsPlaying(true);
      audioRef.current?.start(startAt);
    }
  };

  const handleSeek = (nextT: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_DURATION, nextT));
    setCurrentTime(clamped);
    if (isPlaying) {
      audioRef.current?.syncAtTime(clamped, true);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    audioRef.current?.pause();
    setCurrentTime(0);
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    audioRef.current?.setMuted(next);
  };

  const handleVerifiedDownload = async (
    key: string,
    url: string,
    filename: string,
    expectedMimePrefix: 'video/' | 'image/',
  ) => {
    setDownloadMessage(null);
    setDownloadingKey(key);
    try {
      const res = await fetch(url, { cache: 'no-store' });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (
        !res.ok ||
        contentType.includes('text/html') ||
        (!contentType.startsWith(expectedMimePrefix) &&
          contentType !== 'application/octet-stream')
      ) {
        if (expectedMimePrefix === 'video/') {
          setMp4Status({ checked: true, available: false, sizeMb: null });
          setDownloadMessage(
            'File video MP4 versi terbaru belum dirender. Periksa dulu tampilan 3D di Live 3D Stage, lalu render cepat via Google Colab GPU (colab/render_reels_gpu.ipynb).',
          );
        } else {
          setDownloadMessage('File gambar belum tersedia di folder output.');
        }
        return;
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    } catch {
      setDownloadMessage('Gagal mengunduh file. Coba muat ulang halaman.');
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleHeaderDownloadClick = () => {
    if (mp4Status.available) {
      handleVerifiedDownload(
        'mp4',
        '/output/reels-server-sekolah.mp4',
        'reels-server-sekolah-edtekno.mp4',
        'video/',
      );
    } else {
      setIsPlaying(false);
      audioRef.current?.pause();
      setActiveTab('video');
      setDownloadMessage(
        'File MP4 belum dirender untuk desain kampus terbaru. Silakan cek detail 3D di Live 3D Stage atau render 1–2 menit lewat Google Colab GPU.',
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar: strict 3-zone contract */}
      <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-8">
        <span className="text-base font-extrabold tracking-tight text-[#0F2044] whitespace-nowrap shrink-0">
          Edtekno Reels Studio
        </span>

        <nav className="flex items-center gap-6 text-sm font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('stage')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'stage'
                ? 'border-[#6D28D9] text-[#0F2044]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Live 3D Stage
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              audioRef.current?.pause();
              setActiveTab('video');
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'video'
                ? 'border-[#6D28D9] text-[#0F2044]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Render &amp; Unduh MP4
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              audioRef.current?.pause();
              setActiveTab('cover');
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'cover'
                ? 'border-[#6D28D9] text-[#0F2044]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Cover &amp; Audit QA
          </button>
        </nav>

        <button
          type="button"
          onClick={handleHeaderDownloadClick}
          disabled={downloadingKey === 'mp4'}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0F2044] hover:bg-[#1E3366] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {downloadingKey === 'mp4'
            ? 'Menyiapkan...'
            : mp4Status.available
              ? `Unduh MP4${mp4Status.sizeMb ? ` (${mp4Status.sizeMb})` : ''}`
              : 'Render MP4'}
        </button>
      </header>

      {/* Main Workspace: Live 3D Stage (Default) */}
      {activeTab === 'stage' && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-8 items-start">
          {/* Left Focal Anchor: Live 9:16 3D Diorama Preview */}
          <div className="flex flex-col items-center">
            <div className="w-full max-w-[380px] aspect-[9/16] rounded-2xl overflow-hidden shadow-lg border border-slate-200 bg-[#CBE8FF]">
              <ReelsViewport
                currentTime={currentTime}
                isPlaying={isPlaying}
                showSafeZone={showSafeZone}
                onTimeAdvance={(nextT) => {
                  setCurrentTime(nextT);
                  audioRef.current?.syncAtTime(nextT, false);
                }}
                onPlaybackEnded={() => {
                  setIsPlaying(false);
                  audioRef.current?.pause();
                }}
              />
            </div>

            {/* Compact Transport Control Dock */}
            <div className="w-full max-w-[380px] mt-4 bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Jeda animasi' : 'Putar animasi'}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {isPlaying ? 'Jeda' : 'Putar'}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Ulangi dari awal"
                    className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Nyalakan audio' : 'Bisukan audio'}
                    className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>

                <span className="font-mono-tabular text-xs font-semibold text-slate-600">
                  {formatTimecode(currentTime)} / {formatTimecode(TOTAL_DURATION)}
                </span>
              </div>

              <input
                type="range"
                aria-label="Timeline detik"
                min={0}
                max={TOTAL_DURATION}
                step={1 / FPS}
                value={currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="w-full accent-[#6D28D9] cursor-pointer"
              />

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>1080 × 1920 · 30 fps · 55 dtk</span>
                <button
                  type="button"
                  onClick={() => setShowSafeZone((v) => !v)}
                  className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-[#6D28D9] cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {showSafeZone ? 'Sembunyikan Safe Zone' : 'Safe Zone Reels'}
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: 12-Scene Storyboard & VO Timing Navigator */}
          <section className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0F2044]">
                Server Lokal Sekolah — CBT, e-Rapor &amp; Dapodik
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Diorama kampus sekolah Indonesia low-poly dengan detail atap limasan bertingkat,
                jendela berkanopi hujan, tangga luar lantai 2, pos satpam, kantin, lapangan basket,
                ruang server lengkap, dan karakter boxy chibi berdetail seragam OSIS.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                <span>Adegan aktif: {activeScene.index}/12</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  Kamera ({camInfo.position.map((v) => v.toFixed(1)).join(', ')})
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {collisionHit ? `Tabrakan: ${collisionHit}` : 'Kamera bebas objek'}
                </span>
                {camInfo.isIndoor && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      Indoor z = {camInfo.position[2].toFixed(1)} (&le; 120)
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
              {SCENES.map((sc) => {
                const isActive = sc.id === activeScene.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleSeek(sc.start + 0.15)}
                    className={`w-full text-left px-4 py-3 flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                      isActive ? 'bg-violet-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-xs font-bold text-[#6D28D9]">
                          {String(sc.index).padStart(2, '0')}
                        </span>
                        <span className="text-sm font-bold text-[#0F2044] truncate">
                          {sc.name}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{sc.voCue}</p>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
                      {sc.start.toFixed(1)}s – {sc.end.toFixed(1)}s
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </main>
      )}

      {/* Tab 2: Rendered MP4 Video Playback, Safe Verified Downloads & Colab GPU Workflow */}
      {activeTab === 'video' && (
        <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-[360px_1fr] gap-8 items-start">
          <div className="w-full max-w-[360px] mx-auto aspect-[9/16] rounded-2xl overflow-hidden shadow-lg border border-slate-200 bg-slate-900 relative">
            {mp4Status.available ? (
              <video
                controls
                playsInline
                preload="metadata"
                poster="/output/reels-cover.png"
                src="/output/reels-server-sekolah.mp4"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full relative">
                <img
                  src="/output/reels-cover.png"
                  alt="Preview Cover Reels Server Sekolah"
                  className="w-full h-full object-cover opacity-90"
                />
                <div className="absolute inset-x-4 bottom-4 bg-slate-900/90 text-white rounded-xl p-4 space-y-2 border border-white/15">
                  <div className="text-xs font-bold uppercase tracking-wide text-violet-300">
                    MP4 Belum Dirender Ulang
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Cek semua 12 adegan kampus terbaru secara instan di tab Live 3D Stage, lalu
                    render MP4 penuh dalam 1–2 menit lewat Google Colab GPU.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('stage')}
                    className="w-full mt-1 py-2 px-3 text-xs font-bold bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-lg transition-colors cursor-pointer"
                  >
                    Buka Live 3D Stage
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold text-[#0F2044]">
                Render &amp; Unduh MP4 (Puppeteer + FFmpeg)
              </h1>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Video dirender frame demi frame pada resolusi penuh 1080×1920 (30 fps, 1.650 frame)
                bersama audio VO mulai detik ke-1 dan backsound ambient hangat ber-ducking otomatis.
                Tombol unduh memverifikasi tipe file video agar tidak pernah mengunduh HTML.
              </p>
            </div>

            {downloadMessage && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 flex items-start gap-3 text-xs leading-relaxed">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{downloadMessage}</span>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Resolusi &amp; Rasio</div>
                <div className="font-mono-tabular font-bold text-[#0F2044] mt-0.5">
                  1080 × 1920 (9:16)
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Frame Rate &amp; Durasi</div>
                <div className="font-mono-tabular font-bold text-[#0F2044] mt-0.5">
                  30 fps · 55,0 detik
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Sinkronisasi VO</div>
                <div className="font-mono-tabular font-bold text-[#0F2044] mt-0.5">
                  Mulai {VO_START_TIME.toFixed(1)}s – {(VO_START_TIME + VO_DURATION).toFixed(2)}s
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Status File MP4</div>
                <div className="font-mono-tabular font-bold text-[#0F2044] mt-0.5">
                  {!mp4Status.checked
                    ? 'Memeriksa...'
                    : mp4Status.available
                      ? `Siap diunduh${mp4Status.sizeMb ? ` (${mp4Status.sizeMb})` : ''}`
                      : 'Belum dirender'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!mp4Status.available || downloadingKey === 'mp4'}
                onClick={() =>
                  handleVerifiedDownload(
                    'mp4',
                    '/output/reels-server-sekolah.mp4',
                    'reels-server-sekolah-edtekno.mp4',
                    'video/',
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#6D28D9] hover:bg-[#5B21B6] disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
              >
                <Film className="w-4 h-4" />
                {downloadingKey === 'mp4'
                  ? 'Mengunduh MP4...'
                  : mp4Status.available
                    ? `Unduh Video MP4${mp4Status.sizeMb ? ` (${mp4Status.sizeMb})` : ''}`
                    : 'Video MP4 Belum Tersedia'}
              </button>

              <button
                type="button"
                disabled={downloadingKey === 'cover'}
                onClick={() =>
                  handleVerifiedDownload(
                    'cover',
                    '/output/reels-cover.png',
                    'reels-cover-edtekno.png',
                    'image/',
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-[#0F2044] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                {downloadingKey === 'cover' ? 'Mengunduh...' : 'Unduh Cover PNG'}
              </button>
            </div>

            {/* Google Colab T4 GPU Workflow Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F2044]">
                <Sparkles className="w-4 h-4 text-[#6D28D9]" />
                Render Cepat 1–2 Menit via Google Colab GPU T4 + Google Drive
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Notebook siap pakai sudah tersedia di{' '}
                <code className="font-mono-tabular bg-slate-100 px-1.5 py-0.5 rounded text-[#0F2044]">
                  colab/render_reels_gpu.ipynb
                </code>
                . Alur kerja cepatnya:
              </p>
              <ol className="text-xs text-slate-700 space-y-1.5 list-decimal list-inside leading-relaxed">
                <li>Sync project ini ke GitHub (tombol GitHub di kanan atas AI Studio).</li>
                <li>
                  Buka <code className="font-mono-tabular">colab/render_reels_gpu.ipynb</code> di
                  Google Colab lalu pilih Runtime <strong>T4 GPU</strong>.
                </li>
                <li>
                  Jalankan semua cell — skrip otomatis memakai flag{' '}
                  <code className="font-mono-tabular">--gpu</code> (4 worker WebGL GPU) dan menyimpan
                  MP4 + Cover langsung ke Google Drive Anda.
                </li>
              </ol>
            </div>
          </div>
        </main>
      )}

      {/* Tab 3: Cover Image, 12-Scene Contact Sheet & Post-Render QA Report */}
      {activeTab === 'cover' && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-8 items-start">
            <div className="w-full max-w-[320px] mx-auto rounded-2xl overflow-hidden shadow-lg border border-slate-200 bg-white">
              <img
                src="/output/reels-cover.png"
                alt="Cover Instagram Reels Edtekno Server Sekolah"
                className="w-full h-auto block"
              />
            </div>

            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0F2044]">
                  Cover Reels &amp; Laporan Audit QA
                </h1>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Pemeriksaan otomatis dan visual dilakukan terhadap detail bangunan sekolah,
                  karakter boxy chibi, teks overlay, lintasan kamera, serta kesesuaian timing VO.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {[
                  {
                    title: 'Detail Kampus & Bangunan Sekolah Indonesia',
                    detail:
                      'Atap limasan dengan lisplang bertingkat, jurai & mahkota atap, jendela berkanopi hujan & ventilasi atas, pintu panel berplakat kelas, tangga luar lantai 2, pos satpam, kantin, parkir motor, ring basket, lampu taman, bangku, tempat sampah pilah, dan ruang server ber-UPS + kabel tray + APAR.',
                  },
                  {
                    title: 'Detail Karakter Boxy Chibi',
                    detail:
                      'Seragam putih-abu lengkap dengan kerah kemeja, badge OSIS, papan nama, sabuk ber-gesper, kaos kaki putih, sepatu bersol putih, tas ransel berstrap, hijab tipis proporsional (skala 0.94), lanyard guru/kepsek, rompi reflektif teknisi, dan HP tampilan soal CBT.',
                  },
                  {
                    title: 'Kamera & Bebas Tembus Objek',
                    detail:
                      '1.650 frame diuji terhadap seluruh AABB gedung, dinding, atap, dan rak server. Seluruh kamera dalam ruangan memenuhi z <= 120 dan bebas getaran.',
                  },
                  {
                    title: 'Timing VO & Audio Mix',
                    detail:
                      'VO dimulai tepat di detik 1,00 (selesai 51,73s), backsound ambient hangat otomatis turun (sidechain ducking) saat VO aktif, lalu end card ditahan 3,15 detik tanpa fade putih.',
                  },
                ].map((item) => (
                  <div key={item.title} className="p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-[#0F2044]">{item.title}</div>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0F2044]">
                  Contact Sheet QA — 12 Adegan Terbaru
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tangkapan layar otomatis dari seluruh 12 adegan untuk memeriksa kualitas bangunan,
                  karakter, dan teks overlay sebelum render MP4 penuh.
                </p>
              </div>
              <button
                type="button"
                disabled={downloadingKey === 'qa'}
                onClick={() =>
                  handleVerifiedDownload(
                    'qa',
                    '/output/qa-contact-sheet.png',
                    'qa-contact-sheet-edtekno.png',
                    'image/',
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#0F2044] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingKey === 'qa' ? 'Mengunduh...' : 'Unduh Contact Sheet PNG'}
              </button>
            </div>
            <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src="/output/qa-contact-sheet.png"
                alt="QA Contact Sheet 12 Adegan Kampus Sekolah"
                className="w-full h-auto block"
              />
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
