class SoundEngine {
  private ctx: AudioContext | null = null
  private enabled = true

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
  }

  unlock(): void {
    if (!this.enabled) return
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return
      if (!this.ctx) {
        this.ctx = new AudioCtx()
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
    } catch {
      // Ignore audio unlock errors in restricted environments
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.11,
    delaySec = 0,
    endFreq?: number,
  ): void {
    if (!this.enabled) return
    this.unlock()
    if (!this.ctx) return

    try {
      const now = this.ctx.currentTime + delaySec
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now)
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + durationSec)
      }
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)

      osc.connect(gain)
      gain.connect(this.ctx.destination)
      osc.start(now)
      osc.stop(now + durationSec + 0.02)
    } catch {
      // Ignore Web Audio errors
    }
  }

  playTap(): void {
    this.playTone(540, 0.07, 'sine', 0.08, 0, 680)
  }

  playCoin(isVip = false): void {
    if (isVip) {
      this.playTone(784, 0.09, 'triangle', 0.12, 0)
      this.playTone(988, 0.09, 'triangle', 0.12, 0.06)
      this.playTone(1318, 0.18, 'triangle', 0.14, 0.12)
    } else {
      this.playTone(880, 0.07, 'sine', 0.09, 0)
      this.playTone(1174, 0.13, 'sine', 0.1, 0.05)
    }
  }

  playNetSwing(): void {
    this.playTone(340, 0.14, 'sine', 0.11, 0, 160)
  }

  playEggShake(step: number): void {
    const base = 360 + step * 55
    this.playTone(base, 0.08, 'triangle', 0.1, 0, base + 40)
  }

  playCatchSuccess(): void {
    this.playTone(523.25, 0.1, 'triangle', 0.13, 0)
    this.playTone(659.25, 0.1, 'triangle', 0.13, 0.09)
    this.playTone(783.99, 0.12, 'triangle', 0.13, 0.18)
    this.playTone(1046.5, 0.28, 'triangle', 0.15, 0.28)
  }

  playCatchFail(): void {
    this.playTone(330, 0.14, 'sawtooth', 0.07, 0, 250)
    this.playTone(240, 0.24, 'sawtooth', 0.07, 0.14, 175)
  }

  playWheelTick(speedRatio = 0.5): void {
    const pitch = 680 + speedRatio * 340
    this.playTone(pitch, 0.035, 'square', 0.055, 0, pitch * 0.75)
  }

  playHatchReveal(stars: number): void {
    const notes = [523.25, 659.25, 783.99, 987.77, 1318.5]
    for (let i = 0; i < Math.min(stars + 1, notes.length); i++) {
      this.playTone(notes[i], 0.18, 'triangle', 0.13, i * 0.09)
    }
  }

  playStarPop(index: number): void {
    this.playTone(660 + index * 120, 0.12, 'sine', 0.11, 0, 820 + index * 120)
  }

  playFeedHappy(isCarnivore: boolean): void {
    if (isCarnivore) {
      this.playTone(210, 0.14, 'sawtooth', 0.08, 0, 290)
      this.playTone(587, 0.15, 'triangle', 0.11, 0.12, 784)
    } else {
      this.playTone(493, 0.1, 'triangle', 0.11, 0, 659)
      this.playTone(784, 0.16, 'triangle', 0.11, 0.09, 987)
    }
  }

  playFeedWrong(): void {
    this.playTone(260, 0.11, 'square', 0.06, 0, 210)
    this.playTone(205, 0.14, 'square', 0.06, 0.11, 165)
  }

  playHatchReadyAlert(): void {
    this.playTone(740, 0.1, 'triangle', 0.1, 0)
    this.playTone(987, 0.18, 'triangle', 0.11, 0.1)
  }

  playVipArrive(): void {
    this.playTone(587, 0.09, 'triangle', 0.11, 0)
    this.playTone(740, 0.09, 'triangle', 0.11, 0.08)
    this.playTone(880, 0.11, 'triangle', 0.12, 0.16)
    this.playTone(1174, 0.24, 'triangle', 0.13, 0.25)
  }
}

export const soundEngine = new SoundEngine()
