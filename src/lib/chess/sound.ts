export type ChessSoundType = "move" | "capture" | "check" | "castle" | "promote" | "gameOver" | "illegal";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playChessSound(type: ChessSoundType, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freqStart: number,
    freqEnd: number,
    duration: number,
    oscType: OscillatorType = "triangle",
    gainPeak = 0.18,
    delay = 0
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = oscType;
    osc.frequency.setValueAtTime(freqStart, now + delay);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + delay + duration);

    gain.gain.setValueAtTime(0.001, now + delay);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + delay + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.02);
  };

  switch (type) {
    case "move":
      playTone(210, 110, 0.08, "triangle", 0.2);
      break;
    case "capture":
      playTone(340, 120, 0.11, "sawtooth", 0.22);
      break;
    case "castle":
      playTone(220, 130, 0.07, "triangle", 0.18, 0);
      playTone(260, 140, 0.08, "triangle", 0.18, 0.07);
      break;
    case "promote":
      playTone(440, 660, 0.12, "sine", 0.16, 0);
      playTone(660, 880, 0.14, "sine", 0.16, 0.09);
      break;
    case "check":
      playTone(620, 480, 0.16, "triangle", 0.24);
      break;
    case "gameOver":
      playTone(392, 392, 0.14, "sine", 0.18, 0);
      playTone(493.88, 493.88, 0.14, "sine", 0.18, 0.12);
      playTone(587.33, 587.33, 0.28, "sine", 0.2, 0.24);
      break;
    case "illegal":
      playTone(150, 95, 0.12, "square", 0.12);
      break;
  }
}
