/**
 * AudioContext-based success/failure chimes (D-16).
 *
 * Uses the Web Audio API to synthesize two-tone alerts without
 * any external audio files. Respects the muteSound flag from
 * GM storage. AudioContext is created lazily on first call to
 * avoid autoplay policy restrictions.
 *
 * @threat T-02-08: AudioContext errors caught and logged; sound
 *   failures never block FSM execution.
 */

let audioCtx: AudioContext | null = null;

/**
 * Initialize (or return existing) AudioContext.
 * Lazy-init avoids browser autoplay policy restrictions.
 */
export function initAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function isMuted(): boolean {
  try {
    return GM_getValue("muteSound", false) as boolean;
  } catch {
    return false;
  }
}

function playTone(
  startFreq: number,
  endFreq: number,
  durationMs: number,
): void {
  if (isMuted()) return;

  try {
    const ctx = initAudioContext();
    if (ctx.state === "closed") return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(endFreq, ctx.currentTime + durationMs / 1000);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.01);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + durationMs / 1000);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + durationMs / 1000 + 0.01);
  } catch (err) {
    console.error("[Snipe] Sound play failed:", err);
  }
}

/**
 * Play ascending two-tone success chime.
 * 800Hz for 250ms, then 1200Hz for 250ms.
 */
export function playSuccessChime(): void {
  if (isMuted()) return;
  playTone(800, 1200, 250);
  setTimeout(() => {
    if (!isMuted()) playTone(1200, 1200, 250);
  }, 260);
}

/**
 * Play descending two-tone failure tone.
 * 600Hz for 250ms, then 300Hz for 250ms.
 */
export function playFailureTone(): void {
  if (isMuted()) return;
  playTone(600, 300, 250);
  setTimeout(() => {
    if (!isMuted()) playTone(300, 300, 250);
  }, 260);
}

/** Stop and close the AudioContext, releasing resources. */
export function stopAll(): void {
  if (audioCtx) {
    try {
      audioCtx.close().catch(() => {});
    } catch {}
    audioCtx = null;
  }
}

declare function GM_getValue(key: string, defaultValue?: unknown): unknown;
