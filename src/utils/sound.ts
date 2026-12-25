// Real audio playback for hover & click using Web Audio API for zero-latency re-triggering.
// Uses relative ./audio/*.wav paths so it works in both Vite dev server and Electron file:// dist builds.
let audioCtx: AudioContext | null = null;
let hoverBuffer: AudioBuffer | null = null;
let clickBuffer: AudioBuffer | null = null;
let loadPromise: Promise<void> | null = null;
let lastHoverTime = 0;
let lastClickTime = 0;
let lastStepTime = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

async function ensureBuffersLoaded(): Promise<void> {
  if (hoverBuffer && clickBuffer) return;
  if (loadPromise) return loadPromise;

  const ctx = getCtx();
  if (!ctx) return;

  loadPromise = (async () => {
    const loadOne = async (url: string): Promise<AudioBuffer | null> => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        return await ctx.decodeAudioData(arr);
      } catch {
        return null;
      }
    };

    const [h, c] = await Promise.all([loadOne('./audio/hover.wav'), loadOne('./audio/click.wav')]);
    hoverBuffer = h;
    clickBuffer = c;
  })();

  return loadPromise;
}

function playBuffer(buffer: AudioBuffer | null, fallbackUrl: string, volume: number) {
  const ctx = getCtx();
  if (ctx && buffer) {
    try {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buffer;
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return;
    } catch {
      // Fall through to HTMLAudioElement
    }
  }

  try {
    const el = new Audio(fallbackUrl);
    el.volume = volume;
    el.play().catch(() => {});
  } catch {
    // Ignore autoplay restrictions before user gesture
  }
}

export function playHoverTick(enabled: boolean) {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastHoverTime < 45) return;
  lastHoverTime = nowMs;

  if (!hoverBuffer) {
    ensureBuffersLoaded().then(() => {
      playBuffer(hoverBuffer, './audio/hover.wav', 0.31);
    });
    return;
  }
  playBuffer(hoverBuffer, './audio/hover.wav', 0.31);
}

export function playClickDetent(enabled: boolean) {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastClickTime < 45) return;
  lastClickTime = nowMs;
  if (!clickBuffer) {
    ensureBuffersLoaded().then(() => {
      playBuffer(clickBuffer, './audio/click.wav', 0.65);
    });
    return;
  }
  playBuffer(clickBuffer, './audio/click.wav', 0.65);
}

export function playToggleChime(enabled: boolean, _turnedOn: boolean) {
  if (!enabled) return;
  playClickDetent(enabled);
}

/** Crisp, throttled mechanical detent click as sliders cross steps in the Type Controller. */
export function playStepTick(enabled: boolean) {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastStepTime < 50) return;
  lastStepTime = nowMs;

  if (!clickBuffer) {
    ensureBuffersLoaded().then(() => {
      playBuffer(clickBuffer, './audio/click.wav', 0.28);
    });
    return;
  }
  playBuffer(clickBuffer, './audio/click.wav', 0.28);
}
