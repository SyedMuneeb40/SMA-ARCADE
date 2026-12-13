class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playShoot() {
    this.tone(680, 180, 0.08, 'square', 0.06);
  }

  playJump() {
    this.tone(240, 560, 0.12, 'triangle', 0.08);
  }

  playPickup() {
    this.tone(520, 980, 0.14, 'sine', 0.08);
  }

  playExplosion() {
    this.tone(140, 35, 0.24, 'sawtooth', 0.11);
  }

  playBoost() {
    this.tone(180, 420, 0.15, 'sawtooth', 0.05);
  }

  playCrash() {
    this.tone(110, 40, 0.2, 'sawtooth', 0.1);
  }

  playVictory() {
    this.tone(440, 880, 0.28, 'triangle', 0.09);
  }
}

export const arcadeSfx = new ArcadeSoundEngine();
