// Gentle procedural Web Audio music box playing cozy winter chimes (zero external MP3 dependencies).

const MELODY_NOTES: Array<{ freq: number; beats: number }> = [
  // Gentle music-box arrangement inspired by "We Wish You a Merry Christmas" & "Silent Night"
  { freq: 392.0, beats: 1 }, // G4
  { freq: 523.25, beats: 1 }, // C5
  { freq: 523.25, beats: 0.5 }, // C5
  { freq: 587.33, beats: 0.5 }, // D5
  { freq: 523.25, beats: 0.5 }, // C5
  { freq: 493.88, beats: 0.5 }, // B4
  { freq: 440.0, beats: 1 }, // A4
  { freq: 440.0, beats: 1 }, // A4
  { freq: 440.0, beats: 1 }, // A4
  { freq: 587.33, beats: 1 }, // D5
  { freq: 587.33, beats: 0.5 }, // D5
  { freq: 659.25, beats: 0.5 }, // E5
  { freq: 587.33, beats: 0.5 }, // D5
  { freq: 523.25, beats: 0.5 }, // C5
  { freq: 493.88, beats: 1 }, // B4
  { freq: 392.0, beats: 1 }, // G4
  { freq: 392.0, beats: 1 }, // G4
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 0.5 }, // E5
  { freq: 698.46, beats: 0.5 }, // F5
  { freq: 659.25, beats: 0.5 }, // E5
  { freq: 587.33, beats: 0.5 }, // D5
  { freq: 523.25, beats: 1 }, // C5
  { freq: 440.0, beats: 1 }, // A4
  { freq: 392.0, beats: 0.5 }, // G4
  { freq: 392.0, beats: 0.5 }, // G4
  { freq: 440.0, beats: 1 }, // A4
  { freq: 587.33, beats: 1 }, // D5
  { freq: 493.88, beats: 1 }, // B4
  { freq: 523.25, beats: 2 }, // C5
  { freq: 0, beats: 1 }, // Rest
];

export class CozyAudioBox {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private noteTimer: number | null = null;
  private noteIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public toggleMusic(): boolean {
    if (this.isPlaying) {
      this.stopMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  public startMusic(): void {
    if (this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.isPlaying = true;
    this.scheduleNextNote();
  }

  public stopMusic(): void {
    this.isPlaying = false;
    if (this.noteTimer !== null) {
      window.clearTimeout(this.noteTimer);
      this.noteTimer = null;
    }
  }

  private scheduleNextNote(): void {
    if (!this.isPlaying) return;
    const ctx = this.ctx;
    if (!ctx) return;

    const note = MELODY_NOTES[this.noteIndex % MELODY_NOTES.length];
    this.noteIndex = (this.noteIndex + 1) % MELODY_NOTES.length;

    const beatMs = 460;
    if (note.freq > 0) {
      this.playBellTone(note.freq, 0.048, (note.beats * beatMs) / 1000 + 0.55);
      // Soft octave shimmer
      this.playBellTone(note.freq * 2, 0.012, 0.45);
    }

    this.noteTimer = window.setTimeout(() => {
      this.scheduleNextNote();
    }, note.beats * beatMs);
  }

  private playBellTone(freq: number, volume: number, durationSec: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  public playHugChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      window.setTimeout(() => this.playBellTone(f, 0.045, 0.8), idx * 75);
    });
  }

  public playFireworkPop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(0.9, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
