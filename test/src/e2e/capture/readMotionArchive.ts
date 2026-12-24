import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { firstDifference } from "../../internal/firstDifference";
import { archivePerformance } from "./archivePerformance";

/** Read only exact archived times, including backwards and absent samples. */
export async function readMotionArchive(
  url: string,
): Promise<readonly (boolean | number)[]> {
  const entry: { default: readonly IAutoMovieCompilerMotion.IDecoded[] } = await import(
    url
  );
  const decoded: IAutoMovieCompilerMotion.IDecoded = entry.default[0]!;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const source = archivePerformance();
    const submitted = compiler.replace([source]);
    if (!submitted.success) throw new Error(JSON.stringify(submitted.errors));
    const replay = compiler.motion.query.replay(source.id, decoded);
    if (!replay.success) {
      const local = compiler.motion.query.record(source.id, [decoded.rate]);
      if (!local.success) throw new Error(JSON.stringify(local.errors));
      const expected = local.value.decoded[0]!;
      // Compare the payload before the source digest, which also covers the binding.
      const { source: _hostSource, ...host } = decoded;
      const { source: _browserSource, ...browser } = expected;
      const difference: string | undefined = firstDifference(host, browser, 0);
      throw new Error(
        JSON.stringify({
          errors: replay.errors,
          browserSource: expected.source,
          difference: difference ?? "identical decoded payload",
        }),
      );
    }
    const interval = { start: 0.25, end: 0.5 };
    const live = compiler.motion.author.prepare(source.id, { interval });
    if (!live.success) throw new Error(JSON.stringify(live.errors));
    if (live.value.read({ filmSecond: interval.start + 0.26 }).success)
      throw new Error("Accepted a sample outside the selected interval");
    const track = decoded.tracks.find(({ performer, joint }) =>
      performer === "ball" && joint === "root");
    if (!track) throw new Error("Missing the ball track");
    const times = track.filmSeconds.filter(
      (t) => interval.start <= t && t <= interval.end,
    );
    const read = (reader: IAutoMoviePerformanceReader, filmSecond: number) => {
      const sample = reader.read({ filmSecond });
      if (!sample.success) throw new Error(JSON.stringify(sample.errors));
      return sample.value.performers;
    };
    const audit = compiler.motion.audit.check(replay.value, decoded.rate);
    if (!audit.success) throw new Error(JSON.stringify(audit.errors));
    for (const filmSecond of [interval.start, interval.end]) {
      const actor = (row: IAutoMoviePerformanceReader.ISubject): boolean => row.id ===
        "actor";
      const reference = read(live.value, filmSecond).find(actor)?.motion?.pose;
      const pose = read(replay.value, filmSecond).find(actor)?.motion?.pose;
      if (!reference?.joints.length)
        throw new Error("The actor shows no pose at " + filmSecond);
      const difference: string | undefined = firstDifference(
        reference,
        pose,
        ENGINE_ROUNDING,
      );
      if (difference !== undefined)
        throw new Error("Archived actor pose differs at " + filmSecond + ": " + difference);
    }
    const recorded: number[] = [0.25, 0, 0.25].map((offset: number): number => {
      const filmSecond: number = interval.start + offset;
      const index: number = track.filmSeconds.indexOf(filmSecond);
      if (index < 0)
        throw new Error("No exact recorded frame at " + filmSecond);
      const expected: number = track.frames[index]!.position.x;
      const ball = read(replay.value, filmSecond).find(
        ({ id }) => id === "ball",
      );
      if (!ball || ball.root.position.x !== expected)
        throw new Error("Ball replay differs");
      ball.root.position.x = 99;
      if (track.frames[index]!.position.x !== expected)
        throw new Error("Shared archive buffer");
      return expected;
    });
    return [
      times.length,
      audit.value.some(
        ({ condition }) => condition[0] === "human-balance" && condition[1] === "actor",
      ),
      decoded.tracks.some(
        ({ performer, joint }) => performer === "actor" && joint !== "root",
      ),
      !track.filmSeconds.includes(interval.start + 0.125),
      ...recorded,
    ];
  } finally {
    compiler.close();
  }
}

/**
 * How far one number of a pose may lie apart between Node and a browser. The
 * language leaves the last digits of sine, cosine and their like open, and the
 * two engines round them differently.
 *
 * @todo Set this to zero when `geometry` computes these functions itself, as
 *   it computes powers, so that both engines give the same bits.
 */
const ENGINE_ROUNDING: number = 1e-12;
