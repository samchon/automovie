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
    if (!replay.success) throw new Error(JSON.stringify(replay.errors));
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
