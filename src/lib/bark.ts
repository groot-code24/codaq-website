"use client";

/** The same pause as --bark in globals.css, so that the mouth moves with the sound. */
const leadSeconds = 0.35;

let audio: AudioContext | undefined;
let sound: Promise<AudioBuffer> | undefined;

/** Call this while the visitor presses something: phones only allow sound that starts from a press. */
export function prepareBark() {
  try {
    const context = (audio ??= new AudioContext());
    void context.resume().catch(() => undefined);
    sound ??= fetch("/clips/bark.mp3")
      .then((response) => response.arrayBuffer())
      .then((data) => context.decodeAudioData(data));
    sound.catch(() => (sound = undefined));
  } catch {
    // No sound here. The puppy still moves.
  }
}

/** Plays the bark in time with the puppy. Returns a function that stops it. */
export function bark(): () => void {
  let source: AudioBufferSourceNode | undefined;
  let stopped = false;
  const context = audio;
  const at = (context?.currentTime ?? 0) + leadSeconds;
  void sound
    ?.then((buffer) => {
      // Too late means out of step with the picture: then silence is better.
      if (!context || stopped || context.state !== "running" || context.currentTime > at) return;
      source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.start(at);
    })
    .catch(() => undefined);
  return () => {
    stopped = true;
    source?.stop();
  };
}
