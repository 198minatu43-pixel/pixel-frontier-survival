import { AnimalType, GameSettings } from './types';
import { BlockMaterialSound } from './voxel/types3d';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private masterVol = 0.75;
  private sfxVol = 0.85;
  private musicVol = 0.45;
  private combatVol = 0.9;
  private muted = false;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicMode: 'none' | 'menu' | 'day' | 'night' = 'none';

  public init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.createNoiseBuffer();
      this.applyVolumes();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public updateSettings(
    settings: Pick<GameSettings, 'masterVolume' | 'sfxVolume' | 'musicVolume' | 'muted'> & {
      combatVolume?: number;
    }
  ) {
    this.masterVol = settings.masterVolume;
    this.sfxVol = settings.sfxVolume;
    this.musicVol = settings.musicVolume;
    if (typeof settings.combatVolume === 'number') {
      this.combatVol = settings.combatVolume;
    }
    this.muted = settings.muted;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const master = this.muted ? 0 : this.masterVol;
    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this.musicVol * 0.42, now, 0.05);
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 1.0;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.25,
    endFreq?: number,
    delay = 0,
    target: 'sfx' | 'music' = 'sfx'
  ) {
    if (!this.ctx || !this.sfxGain || !this.musicGain || this.muted) return;
    if (this.ctx.state === 'suspended') return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(target === 'sfx' ? this.sfxGain : this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType = 'bandpass',
    gainVal = 0.18,
    delay = 0
  ) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    if (this.ctx.state === 'suspended') return;

    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.5, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  // --- Specific SFX ---

  public playUiClick() {
    this.init();
    this.playTone(540, 0.06, 'triangle', 0.14, 720);
  }

  public playUiToggle() {
    this.init();
    this.playTone(420, 0.05, 'sine', 0.14, 580);
  }

  public playTapStart() {
    this.init();
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => this.playTone(n, 0.35, 'triangle', 0.18, undefined, i * 0.07));
  }

  public playIntroLogo() {
    this.init();
    this.playTone(329.63, 0.25, 'sine', 0.14, undefined, 0);
    this.playTone(440, 0.3, 'sine', 0.14, undefined, 0.12);
    this.playTone(659.25, 0.45, 'triangle', 0.16, undefined, 0.24);
  }

  public playStep() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const freq = 140 + Math.random() * 50;
    this.playNoise(0.045, 750 + Math.random() * 250, 'lowpass', 0.07);
    this.playTone(freq, 0.04, 'sine', 0.04, freq * 0.65);
  }

  public playJump() {
    this.init();
    this.playTone(210, 0.11, 'sine', 0.12, 390);
  }

  public playDoor(open: boolean) {
    this.init();
    if (open) {
      this.playTone(220, 0.09, 'triangle', 0.16, 330);
    } else {
      this.playTone(280, 0.09, 'triangle', 0.16, 170);
    }
    this.playNoise(0.06, 800, 'lowpass', 0.12);
  }

  public playEat() {
    this.init();
    this.playNoise(0.06, 1100, 'bandpass', 0.14);
    this.playTone(320, 0.06, 'triangle', 0.1, 240, 0.04);
    this.playTone(360, 0.07, 'triangle', 0.11, 280, 0.11);
  }

  public playSplash() {
    this.init();
    this.playNoise(0.26, 1400, 'bandpass', 0.2);
    this.playTone(340, 0.12, 'sine', 0.1, 560);
  }

  public playMaterialHit(material: BlockMaterialSound, wrongTool = false) {
    this.init();
    const pitchDrop = wrongTool ? 0.68 : 1.0;
    if (material === 'grass' || material === 'dirt' || material === 'leaves') {
      this.playNoise(0.055, material === 'leaves' ? 1800 : 620, 'lowpass', 0.12);
      this.playTone(170 * pitchDrop, 0.045, 'sine', 0.08, 110 * pitchDrop);
    } else if (material === 'wood') {
      this.playNoise(0.06, 950, 'bandpass', 0.14);
      this.playTone(230 * pitchDrop, 0.055, 'triangle', 0.11, 140 * pitchDrop);
    } else if (material === 'glass') {
      this.playTone(1350 * pitchDrop, 0.06, 'sine', 0.12, 1680 * pitchDrop);
      this.playNoise(0.04, 3400, 'highpass', 0.09);
    } else if (material === 'metal') {
      this.playTone(760 * pitchDrop, 0.09, 'triangle', 0.14, 520 * pitchDrop);
      this.playTone(1140 * pitchDrop, 0.07, 'sine', 0.08, 860 * pitchDrop, 0.015);
    } else if (material === 'crystal') {
      this.playTone(1046 * pitchDrop, 0.11, 'sine', 0.13, 1318 * pitchDrop);
      this.playTone(1568 * pitchDrop, 0.09, 'triangle', 0.09, 1760 * pitchDrop, 0.02);
    } else {
      // stone
      this.playNoise(0.05, 1900, 'bandpass', 0.13);
      this.playTone(540 * pitchDrop, 0.06, 'triangle', 0.11, 310 * pitchDrop);
    }
  }

  public playToolBreak() {
    this.init();
    this.playNoise(0.16, 1500, 'bandpass', 0.25);
    this.playTone(420, 0.12, 'sawtooth', 0.18, 120);
    this.playTone(240, 0.2, 'square', 0.14, 70, 0.07);
  }

  public playRepair() {
    this.init();
    this.playTone(520, 0.08, 'triangle', 0.18, 660, 0);
    this.playTone(780, 0.1, 'triangle', 0.18, 980, 0.08);
    this.playTone(1046, 0.18, 'sine', 0.16, undefined, 0.16);
  }

  public playPreview(kind: 'sfx' | 'music') {
    this.init();
    if (kind === 'sfx') {
      this.playTone(587.33, 0.12, 'triangle', 0.22, 880, 0, 'sfx');
      this.playTone(880, 0.16, 'sine', 0.18, undefined, 0.1, 'sfx');
    } else {
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((n, i) => this.playTone(n, 0.28, 'sine', 0.25, undefined, i * 0.1, 'music'));
    }
  }

  public playHoe() {
    this.playNoise(0.09, 420, 'lowpass', 0.22);
    this.playTone(130, 0.09, 'triangle', 0.2, 65);
  }

  public playPlant() {
    this.playTone(340, 0.07, 'sine', 0.16, 520);
    this.playTone(480, 0.06, 'triangle', 0.1, 640, 0.03);
  }

  public playWater() {
    this.playNoise(0.24, 1800, 'bandpass', 0.16);
    this.playTone(460, 0.1, 'sine', 0.08, 680, 0.02);
    this.playTone(580, 0.12, 'sine', 0.08, 820, 0.09);
  }

  public playScythe() {
    this.playNoise(0.11, 2400, 'highpass', 0.16);
    this.playTone(620, 0.09, 'sawtooth', 0.07, 260);
  }

  public playHarvest(rare = false) {
    if (rare) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => this.playTone(n, 0.22, 'triangle', 0.16, undefined, idx * 0.055));
    } else {
      this.playTone(523.25, 0.1, 'triangle', 0.15, undefined, 0);
      this.playTone(659.25, 0.15, 'triangle', 0.16, undefined, 0.06);
    }
  }

  public playChop() {
    this.playNoise(0.07, 900, 'bandpass', 0.2);
    this.playTone(165, 0.08, 'square', 0.12, 85);
  }

  public playMine() {
    this.playTone(980, 0.09, 'triangle', 0.16, 620);
    this.playNoise(0.06, 2200, 'highpass', 0.14);
  }

  public playSword() {
    this.playSwordSwing(1);
  }

  public playSwordSwing(tier = 1) {
    this.init();
    const cv = this.combatVol;
    if (cv <= 0.01) return;
    const baseFreq = 390 + tier * 35;
    this.playNoise(0.11, 1750 + tier * 140, 'bandpass', 0.2 * cv);
    this.playTone(baseFreq, 0.095, 'sawtooth', 0.1 * cv, baseFreq * 0.35);
  }

  public playAxeCleave() {
    this.init();
    const cv = this.combatVol;
    if (cv <= 0.01) return;
    this.playNoise(0.15, 780, 'lowpass', 0.24 * cv);
    this.playTone(230, 0.14, 'triangle', 0.16 * cv, 95);
  }

  public playBowDraw() {
    this.init();
    const cv = this.combatVol;
    if (cv <= 0.01) return;
    this.playNoise(0.09, 950, 'bandpass', 0.08 * cv);
    this.playTone(210, 0.1, 'triangle', 0.07 * cv, 290);
  }

  public playBowShoot() {
    this.init();
    const cv = this.combatVol;
    if (cv <= 0.01) return;
    this.playNoise(0.08, 2500, 'highpass', 0.14 * cv);
    this.playTone(540, 0.09, 'triangle', 0.14 * cv, 190);
  }

  public playCritHit() {
    this.init();
    const cv = this.combatVol;
    if (cv <= 0.01) return;
    this.playNoise(0.1, 1100, 'bandpass', 0.28 * cv);
    this.playTone(260, 0.1, 'square', 0.18 * cv, 90);
    this.playTone(760, 0.08, 'triangle', 0.14 * cv, 1120, 0.02);
  }

  public playHitMonster() {
    this.init();
    const cv = this.combatVol;
    if (cv <= 0.01) return;
    this.playNoise(0.08, 600, 'lowpass', 0.24 * cv);
    this.playTone(180, 0.1, 'square', 0.16 * cv, 70);
  }

  public playMonsterDie() {
    this.init();
    const cv = this.combatVol;
    if (cv <= 0.01) return;
    this.playTone(300, 0.12, 'sawtooth', 0.15 * cv, 110);
    this.playTone(210, 0.18, 'triangle', 0.15 * cv, 55, 0.07);
    this.playNoise(0.14, 1100, 'bandpass', 0.14 * cv, 0.04);
  }

  public playPlayerHurt() {
    this.init();
    const cv = this.combatVol;
    if (cv <= 0.01) return;
    this.playTone(155, 0.18, 'sawtooth', 0.22 * cv, 65);
    this.playNoise(0.1, 450, 'lowpass', 0.2 * cv);
  }

  public playArrow() {
    const cv = this.combatVol;
    if (cv <= 0.01) return;
    this.playTone(720, 0.08, 'triangle', 0.09 * cv, 320);
    this.playNoise(0.05, 2800, 'highpass', 0.08 * cv);
  }

  public playAnimalSound(type: AnimalType) {
    if (type === 'cow') {
      this.playTone(135, 0.42, 'sawtooth', 0.11, 108, 0);
      this.playTone(138, 0.42, 'triangle', 0.12, 112, 0.02);
    } else if (type === 'goat') {
      this.playTone(340, 0.11, 'sawtooth', 0.1, 300, 0);
      this.playTone(320, 0.12, 'sawtooth', 0.1, 270, 0.12);
    } else {
      this.playTone(540, 0.055, 'triangle', 0.12, 420, 0);
      this.playTone(620, 0.06, 'triangle', 0.12, 460, 0.08);
    }
  }

  public playFeed() {
    this.playNoise(0.08, 1200, 'bandpass', 0.14);
    this.playTone(440, 0.11, 'sine', 0.14, undefined, 0.06);
    this.playTone(587.33, 0.16, 'sine', 0.15, undefined, 0.14);
  }

  public playCoin() {
    this.playTone(987.77, 0.08, 'sine', 0.16, undefined, 0);
    this.playTone(1318.51, 0.18, 'sine', 0.17, undefined, 0.065);
  }

  public playBuild() {
    this.playTone(200, 0.09, 'square', 0.14, 120, 0);
    this.playTone(280, 0.11, 'triangle', 0.16, 180, 0.08);
    this.playTone(420, 0.15, 'triangle', 0.14, undefined, 0.16);
  }

  public playHeal() {
    this.playTone(523.25, 0.14, 'sine', 0.14, undefined, 0);
    this.playTone(659.25, 0.14, 'sine', 0.14, undefined, 0.08);
    this.playTone(783.99, 0.22, 'sine', 0.16, undefined, 0.16);
  }

  public playDawn() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => this.playTone(n, 0.28, 'triangle', 0.15, undefined, i * 0.09));
  }

  public playNightWarning() {
    this.playTone(220, 0.35, 'sawtooth', 0.12, 196, 0);
    this.playTone(174.61, 0.48, 'triangle', 0.16, 146.83, 0.25);
  }

  public playGameOver() {
    const notes = [329.63, 293.66, 261.63, 196];
    notes.forEach((n, i) => this.playTone(n, 0.34, 'triangle', 0.16, undefined, i * 0.16));
  }

  // --- Ambient Music Sequencer ---

  public setMusicMode(mode: 'none' | 'menu' | 'day' | 'night') {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (mode === 'none') return;

    this.musicStep = 0;
    const tempoMs = mode === 'night' ? 420 : mode === 'menu' ? 480 : 440;

    const dayMelody = [523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0, 440, 523.25, 587.33, 0, 392, 0];
    const dayBass = [130.81, 0, 0, 0, 164.81, 0, 0, 0, 110, 0, 0, 0, 146.83, 0, 196, 0];

    const nightMelody = [329.63, 0, 392, 0, 311.13, 0, 293.66, 0, 261.63, 0, 293.66, 329.63, 246.94, 0, 220, 0];
    const nightBass = [110, 0, 110, 0, 98, 0, 98, 0, 87.31, 0, 87.31, 0, 82.41, 0, 82.41, 0];

    const menuMelody = [392, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 0, 440, 523.25, 587.33, 0, 392, 0, 293.66, 0];

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.musicVol <= 0.01) return;
      const idx = this.musicStep % 16;
      if (this.musicMode === 'day') {
        const m = dayMelody[idx];
        const b = dayBass[idx];
        if (m) this.playTone(m, 0.34, 'triangle', 0.14, undefined, 0, 'music');
        if (b) this.playTone(b, 0.5, 'sine', 0.18, undefined, 0, 'music');
      } else if (this.musicMode === 'night') {
        const m = nightMelody[idx];
        const b = nightBass[idx];
        if (m) this.playTone(m, 0.36, 'sine', 0.13, undefined, 0, 'music');
        if (b) this.playTone(b, 0.38, 'triangle', 0.16, undefined, 0, 'music');
      } else if (this.musicMode === 'menu') {
        const m = menuMelody[idx];
        if (m) this.playTone(m, 0.42, 'sine', 0.14, undefined, 0, 'music');
        if (idx % 4 === 0) {
          this.playTone(196, 0.65, 'sine', 0.12, undefined, 0, 'music');
        }
      }
      this.musicStep++;
    }, tempoMs);
  }
}

export const soundEngine = new SoundEngine();
