import run from "./shiba_walk.json";

/** The saved prototype run, read from its output file. No value here is typed by hand. */
const { report, boxes } = run;

const seenAt = new Map<number, readonly string[]>(
  report.picture.timeline.map((entry) => [entry.at_s, entry.behaviours]),
);

const frames = boxes.map((frame) => ({
  dogFound: frame.dogs.length > 0,
  behaviour: seenAt.get(Math.round(frame.t * 10) / 10)?.[0] ?? null,
}));

const countOf = (behaviour: string) =>
  report.picture.timeline.filter((e) => (e.behaviours as readonly string[]).includes(behaviour)).length;

export const demo = {
  framesLookedAt: report.picture.frames_looked_at,
  framesWithDog: report.picture.frames_with_dog,
  frames,
  bark: report.dog_sound_scores.bark,
  sitFrames: countOf("sit"),
  standFrames: countOf("stand"),
  answer: report.meaning.sentence,
} as const;
