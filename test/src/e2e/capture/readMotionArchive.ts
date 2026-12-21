import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { archivePerformance } from "./archivePerformance";

/** Read only exact archived times, including backwards and absent samples. */
export async function readMotionArchive(
  url: string,
): Promise<readonly (boolean | number)[]> {
  const entry: { default: readonly IAutoMovieCompilerMotion.IDecoded[] } = await import(url);
  const decoded: IAutoMovieCompilerMotion.IDecoded = entry.default[0]!;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const source = archivePerformance();
    const submitted = compiler.replace([source]);
    if (!submitted.success) throw new Error(JSON.stringify(submitted.errors));
    const replay = compiler.motion.replay(source.id, decoded);
    if (!replay.success) {
      const local = compiler.motion.record(source.id, [decoded.rate]);
      if (!local.success) throw new Error(JSON.stringify(local.errors));
      const expected = local.value.decoded[0]!;
      // Compare the payload before the source digest, which also covers the binding.
      const difference = firstDifference(decoded, expected);
      throw new Error(JSON.stringify({ errors: replay.errors, browserSource: expected.source,
        difference: difference ?? "identical decoded payload" }));
    }
    const interval = { start: 0.25, end: 0.5 };
    const live = compiler.motion.prepare(source.id, { interval });
    if (!live.success) throw new Error(JSON.stringify(live.errors));
    if (live.value.read({ filmSecond: interval.start + 0.26 }).success)
      throw new Error("Accepted a sample outside the selected interval");
    const track = decoded.tracks.find(({ performer, joint }) =>
      performer === "ball" && joint === "root");
    if (!track) throw new Error("Missing the ball track");
    const times = track.filmSeconds.filter((t) => interval.start <= t && t <= interval.end);
    const read = (reader: IAutoMoviePerformanceReader, filmSecond: number) => {
      const sample = reader.read({ filmSecond });
      if (!sample.success) throw new Error(JSON.stringify(sample.errors));
      return sample.value.performers;
    };
    const audit = compiler.motion.audit(replay.value, decoded.rate);
    if (!audit.success) throw new Error(JSON.stringify(audit.errors));
    for (const filmSecond of [interval.start, interval.end]) {
      const actor = (row: IAutoMoviePerformanceReader.ISubject): boolean => row.id === "actor";
      const reference = read(live.value, filmSecond).find(actor)?.motion?.pose;
      const pose = read(replay.value, filmSecond).find(actor)?.motion?.pose;
      if (!pose?.joints.length || JSON.stringify(reference) !== JSON.stringify(pose))
        throw new Error("Archived actor pose differs at " + filmSecond);
    }
    const recorded: number[] = [0.25, 0, 0.25].map((offset: number): number => {
      const filmSecond: number = interval.start + offset;
      const index: number = track.filmSeconds.indexOf(filmSecond);
      if (index < 0) throw new Error("No exact recorded frame at " + filmSecond);
      const expected: number = track.frames[index]!.position.x;
      const ball = read(replay.value, filmSecond).find(({ id }) => id === "ball");
      if (!ball || ball.root.position.x !== expected) throw new Error("Ball replay differs");
      ball.root.position.x = 99;
      if (track.frames[index]!.position.x !== expected) throw new Error("Shared archive buffer");
      return expected;
    });
    return [
      times.length,
      audit.value.some(({ condition }) => condition[0] === "human-balance" && condition[1] === "actor"),
      decoded.tracks.some(({ performer, joint }) => performer === "actor" && joint !== "root"),
      !track.filmSeconds.includes(interval.start + 0.125),
      ...recorded,
    ];
  } finally {
    compiler.close();
  }
}

function firstDifference(host: IAutoMovieCompilerMotion.IDecoded, browser: IAutoMovieCompilerMotion.IDecoded): string | undefined {
  const show = (value: number): string => Object.is(value, -0) ? "-0" : String(value);
  for (const key of ["rate", "custody", "effects", "particles"] as const)
    if (JSON.stringify(host[key]) !== JSON.stringify(browser[key])) return key;
  if (host.tracks.length !== browser.tracks.length) return "tracks.length";
  for (const [index, track] of host.tracks.entries()) {
    const local = browser.tracks[index]!;
    const name = "tracks[" + index + "] " + track.performer + "/" + track.joint;
    for (const key of ["performer", "joint", "filmSeconds"] as const)
      if (JSON.stringify(track[key]) !== JSON.stringify(local[key])) return name + "." + key;
    if (track.frames.length !== local.frames.length) return name + ".frames.length";
    for (const [i, frame] of track.frames.entries()) {
      const other = local.frames[i]!;
      for (const part of ["position", "rotation"] as const) {
        const components = part === "rotation" ? ["x", "y", "z", "w"] as const : ["x", "y", "z"] as const;
        for (const axis of components) {
          const a = axis === "w" ? frame.rotation.w : frame[part][axis];
          const b = axis === "w" ? other.rotation.w : other[part][axis];
          if (!Object.is(a, b)) return name + ".frames[" + i + "]." + part + "." + axis +
            " host=" + show(a) + " browser=" + show(b);
        }
      }
    }
  }
  return undefined;
}
