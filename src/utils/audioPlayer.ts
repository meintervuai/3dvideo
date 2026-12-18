/**
 * Synchronized VO + Warm Ambient BGM Audio Engine for Live Interactive Preview
 * - Plays `/assets/aistudio/vo_reels_4_new_f24fa96a.wav` starting at t = 1.00s
 * - Synthesizes a warm cozy ambient pad progression (Cmaj9 -> Am9 -> Fmaj7 -> G6)
 *   whose gain smoothly ducks while VO is playing and gently swells on the End Card.
 */
import { VO_DURATION, VO_START_TIME } from '../scene/timeline.js';

export class ReelsAudioController {
  private ctx: AudioContext | null = null;
  private voEl: HTMLAudioElement | null = null;
  private bgmGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private isPlaying = false;
  private muted = false;
  private chordIdx = 0;

  private readonly chords = [
    [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
    [220.0, 261.63, 329.63, 392.0, 493.88],  // Am9
    [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj7
    [196.0, 246.94, 293.66, 329.63, 440.0],  // G6
  ];

  private ensureInit() {
    if (!this.voEl) {
      this.voEl = new Audio('/assets/aistudio/vo_reels_4_new_f24fa96a.wav');
      this.voEl.preload = 'auto';
    }
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.masterGain.connect(this.ctx.destination);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = 0.16;
        this.bgmGain.connect(this.masterGain);
      }
    }
  }

  private playWarmChord() {
    if (!this.ctx || !this.bgmGain || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const notes = this.chords[this.chordIdx % this.chords.length];
    this.chordIdx += 1;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.connect(this.bgmGain);

    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * (i === 0 ? 0.5 : 1), now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.065, now + 0.45);
      g.gain.exponentialRampToValueAtTime(0.001, now + 3.6);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 3.7);
    });
  }

  public start(videoTimeSec: number) {
    this.ensureInit();
    this.isPlaying = true;
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.syncAtTime(videoTimeSec, true);
    this.playWarmChord();
    if (this.chordTimer !== null) window.clearInterval(this.chordTimer);
    this.chordTimer = window.setInterval(() => this.playWarmChord(), 3200);
  }

  public syncAtTime(videoTimeSec: number, forceSeek = false) {
    if (!this.isPlaying) return;
    const voActive = videoTimeSec >= VO_START_TIME && videoTimeSec < VO_START_TIME + VO_DURATION;

    if (this.bgmGain && this.ctx) {
      // Smooth ducking while VO speaks
      const targetBgm = this.muted ? 0 : voActive ? 0.065 : 0.18;
      this.bgmGain.gain.setTargetAtTime(targetBgm, this.ctx.currentTime, 0.12);
    }

    if (this.voEl) {
      this.voEl.muted = this.muted;
      if (voActive) {
        const desiredVoTime = videoTimeSec - VO_START_TIME;
        if (forceSeek || Math.abs(this.voEl.currentTime - desiredVoTime) > 0.35) {
          this.voEl.currentTime = Math.max(0, desiredVoTime);
        }
        if (this.voEl.paused) {
          this.voEl.play().catch(() => {});
        }
      } else if (!this.voEl.paused) {
        this.voEl.pause();
      }
    }
  }

  public pause() {
    this.isPlaying = false;
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.voEl && !this.voEl.paused) {
      this.voEl.pause();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
    }
    if (this.voEl) {
      this.voEl.muted = muted;
    }
  }

  public dispose() {
    this.pause();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
