// Play the bake's jobs afresh and hold each against the bake's contracts.
//
//   pnpm run qualify:motions [--part <n>/<count>] [<id> ...]
//
// Without an id every scene and motion the bake takes is played. `--part 2/8`
// plays the second of eight equal parts, so several processes share the work.
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePerformanceReader,
  IAutoMovieTransform,
} from "@automovie/interface";
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";

import { BakedTake, SCENE_FPS, type ITake } from "@automovie/gallery";
import { checkEntityTakeSurfaces, compareBakedTake } from "@automovie/gallery/checks";
import {
  PlaygroundBodies,
  SceneStatus,
  TakeCompute,
} from "@automovie/gallery/compute";
import { BakeJobs } from "../src/baked/BakeJobs";
import type { IBakeJob } from "../src/baked/IBakeJob";
import { drawBakeStill } from "../src/baked/drawBakeStill";

/**
 * The jobs the arguments select, of those the bake takes.
 *
 * @param args The program's arguments.
 * @returns The jobs in the bake's order.
 * @throws {AssertionError} When the bake takes no job of a given id.
 */
function select(args: readonly string[]): IBakeJob[] {
  const at: number = args.indexOf("--part");
  const ids: string[] = args.filter(
    (_: string, index: number): boolean => at === -1 || (index !== at && index !== at + 1),
  );
  const catalog: IBakeJob[] = BakeJobs.list();
  for (const id of ids) assert(catalog.some((job): boolean => job.id === id), `The bake takes no ${id}`);
  const chosen: IBakeJob[] = ids.length === 0 ? catalog : catalog.filter(({ id }): boolean => ids.includes(id));
  if (at === -1) return chosen;
  const [part, count]: number[] = (args[at + 1] ?? "").split("/").map(Number);
  assert(
    Number.isInteger(part) && Number.isInteger(count) && part! >= 1 && part! <= count!,
    "--part requires a part and a count, such as 2/8",
  );
  return chosen.filter((_: IBakeJob, index: number): boolean => index % count! === part! - 1);
}

/** Read one performer's world hips frame from a retained performance reader. */
function readHips(
  built: IAutoMoviePerformanceReader,
  subjects: readonly string[],
  at: number,
): IAutoMovieTransform[] {
  const sample = built.read({ filmSecond: at });
  assert(
    sample.success,
    sample.success ? undefined : sample.errors.map(({ reason }) => reason).join("\n"),
  );
  return subjects.map((subject: string): IAutoMovieTransform => {
    const actor = sample.value.performers.find(({ id }) => id === subject);
    assert(actor, `${subject} is missing from the sample at ${at} s`);
    const hips = actor.frames.find(
      (frame) =>
        frame.type === "joint" &&
        frame.performer === subject &&
        frame.path.length === 1 &&
        frame.path[0] === "hips",
    );
    assert(hips, `${subject} has no displayed hips at ${at} s`);
    return hips.world;
  });
}

/**
 * Read one real join with its neighbors and a separate off-grid time, then
 * repeat those samples out of order. This exercises seeking in the same SDK
 * performance that produced the baked track. The motion law tests check the
 * physical limits of specific supports, strikes and joins.
 */
function seek(
  built: IAutoMoviePerformanceReader,
  subjects: readonly string[],
): number {
  const end: number = built.interval.end;
  const boundary: number | undefined = built.actions
    .slice(1)
    .find(({ entry }): boolean => entry > 0 && entry < end)?.entry;
  const between: number = end * 0.617;
  const times: number[] =
    boundary === undefined
      ? [between, end]
      : [
          Math.max(0, boundary - 0.0001),
          boundary,
          Math.min(end, boundary + 0.0001),
          between,
        ].sort((a: number, b: number): number => a - b);
  const start: number = performance.now();
  const ordered: IAutoMovieTransform[][] = times.map((at: number) =>
    readHips(built, subjects, at),
  );
  for (let index: number = times.length - 1; index >= 0; --index)
    assert.deepEqual(
      readHips(built, subjects, times[index]!),
      ordered[index],
      `seek at ${times[index]} s`,
    );
  return performance.now() - start;
}

/**
 * The fastest a hip travels in any shipped action, metres a second: a sprint's
 * top speed, about 12.4 m/s (Bolt 2009), rounded up. A join that moves the hips
 * faster across a tenth of a millisecond is a jump in the take, not motion.
 */
const JOIN_SPEED: number = 13;

/** Half the span a join is read across, seconds. */
const JOIN_HALF: number = 0.0001;

/**
 * Read every performer's hips across each of its joins, the legal cuts and
 * blends between actions: a join keeps the body where it was. Returns the joins
 * read.
 *
 * @todo Waits for the compiler's audit to compare value and velocity on both
 *   sides of every join, for every channel of every subject. Then its findings
 *   replace this reading, `readHips` and `JOIN_SPEED`.
 */
function joins(
  built: IAutoMoviePerformanceReader,
  subjects: readonly string[],
): number {
  const end: number = built.interval.end;
  let read: number = 0;
  for (const subject of subjects) {
    for (const { entry, action } of built.actions
      .filter(({ performer }) => performer === subject)
      .slice(1)) {
      if (entry <= JOIN_HALF || entry >= end - JOIN_HALF) continue;
      const a: IAutoMovieTransform = readHips(built, [subject], entry - JOIN_HALF)[0]!;
      const b: IAutoMovieTransform = readHips(built, [subject], entry + JOIN_HALF)[0]!;
      const moved: number = Math.hypot(
        b.translation.x - a.translation.x,
        b.translation.y - a.translation.y,
        b.translation.z - a.translation.z,
      );
      assert(
        moved <= JOIN_SPEED * 2 * JOIN_HALF + 1e-6,
        `${subject}'s hips jump ${(moved * 1000).toFixed(2)} mm into ${action} at ${entry} s`,
      );
      ++read;
    }
  }
  return read;
}

/**
 * The latency of reading every performer's displayed bones at seconds no frame
 * of the take sampled, in shuffled order: the 95th percentile and the slowest,
 * milliseconds.
 */
function latency(
  built: IAutoMoviePerformanceReader,
  fps: number,
): { p95: number; max: number } {
  const end: number = built.interval.end;
  const count: number = 24;
  const times: number[] = Array.from(
    { length: count },
    (_: unknown, k: number): number =>
      Math.min(end, ((((k * 7) % count) + 0.5) / count) * end + 0.37 / fps),
  );
  const spent: number[] = times.map((at: number): number => {
    const start: number = performance.now();
    const sample = built.read({ filmSecond: at });
    assert(sample.success, sample.success ? undefined : sample.errors.map(({ reason }) => reason).join("\n"));
    return performance.now() - start;
  });
  spent.sort((a: number, b: number): number => a - b);
  return {
    p95: spent[Math.min(count - 1, Math.ceil(0.95 * count) - 1)]!,
    max: spent[count - 1]!,
  };
}

/** Run one uncached take through the website's sample and bake contracts. */
function qualify(item: IBakeJob): void {
  const { id }: IBakeJob = item;
  const missing: string[] = SceneStatus.lacks(item.composition);
  if (missing.length !== 0) {
    process.exitCode = 1;
    console.error(JSON.stringify({ id, missing }));
    return;
  }
  let preparationMs: number = 0;
  let samplingMs: number = 0;
  let packingMs: number = 0;
  let built: IAutoMoviePerformanceReader | undefined;
  const setupStart: number = performance.now();
  for (const performer of item.composition.performers)
    PlaygroundBodies.source(performer.body, performer.subject);
  const setupMs: number = performance.now() - setupStart;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const made: ReturnType<typeof TakeCompute.take> = TakeCompute.take(
      item.composition,
      SCENE_FPS,
      (result, prepared, sampled, packed): void => {
        built = result;
        preparationMs = prepared;
        samplingMs = sampled;
        packingMs = packed;
      },
      undefined,
      undefined,
      undefined,
      compiler,
    );
    if (!("track" in made) && BakeJobs.needsScene(item, made.kind)) {
      console.log(JSON.stringify({ id, needsScene: made.act }));
      return;
    }
    assert("track" in made, "message" in made ? made.message : undefined);
    const start: number = performance.now();
    const encoded: Uint8Array = BakedTake.encode(made);
    const compressed: Buffer = gzipSync(encoded, { level: 9 });
    const poster: string = drawBakeStill(item, made, compiler);
    const bakeMs: number = performance.now() - start;
    const decoded: ITake = BakedTake.decode(gunzipSync(compressed));
    assert(poster.startsWith("<svg"), "the take has no SVG poster");
    assert.equal(compareBakedTake(made, decoded), null);
    const endToEndMs: number = preparationMs + samplingMs + packingMs;
    const timing = {
      id,
      frames: made.track.frames,
      setupMs: Math.round(setupMs),
      preparationMs: Math.round(preparationMs),
      samplingMs: Math.round(samplingMs),
      packingMs: Math.round(packingMs),
      bakeMs: Math.round(bakeMs),
      endToEndMs: Math.round(endToEndMs),
      take: createHash("sha256").update(encoded).digest("hex"),
    };
    if (built === undefined) {
      assert(item.composition.entityMotion !== undefined);
      checkEntityTakeSurfaces(item.composition.entityMotion, decoded);
      console.log(JSON.stringify({
        ...timing,
        encodedBytes: encoded.byteLength,
        compressedBytes: compressed.byteLength,
      }));
      return;
    }
    const film: IAutoMoviePerformanceReader = built;
    const subjects: string[] = item.composition.performers.map(({ subject }) => subject);
    const seekMs: number = seek(film, subjects);
    const joined: number = joins(film, subjects);
    const frame: { p95: number; max: number } = latency(film, SCENE_FPS);
    // The physical witnesses of support, contact and continuity the compiler
    // reads of any performance.
    const assessed = compiler.motion.audit.humanVerdicts(film, {
      numerator: SCENE_FPS,
      denominator: 1,
    });
    assert(
      assessed.success,
      assessed.success ? undefined : assessed.errors.map(({ reason }) => reason).join("\n"),
    );
    const verdicts: IAutoMovieMotionHumanVerdicts.IReport = assessed.value;
    console.log(
      JSON.stringify({
        ...timing,
        seekMs: Math.round(seekMs),
        frameP95Ms: Number(frame.p95.toFixed(2)),
        frameMaxMs: Number(frame.max.toFixed(2)),
        joins: joined,
        verdicts: {
          clean: verdicts.clean,
          ...(verdicts.errors === undefined ? {} : { errors: verdicts.errors }),
          findings: verdicts.findings.map(
            ({
              check,
              subject,
              act,
              value,
            }: IAutoMovieMotionHumanVerdicts.IFinding) => ({
              check,
              subject,
              act,
              value,
            }),
          ),
        },
      }),
    );
    // A gallery take that plays must also hold its physical witnesses.
    assert(
      verdicts.clean,
      `${id} fails its motion verdicts: ${verdicts.findings
        .map(
          ({ check, subject }: IAutoMovieMotionHumanVerdicts.IFinding): string =>
            `${check} (${subject})`,
        )
        .join(", ")}`,
    );
  } finally {
    compiler.close();
  }
}

console.log(
  JSON.stringify({
    revision: execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim(),
    trackedChanges:
      execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], {
        encoding: "utf8",
      }).trim() !== "",
    node: process.version,
    fps: SCENE_FPS,
  }),
);
const args: string[] = process.argv
  .slice(2)
  .filter((arg: string): boolean => arg !== "--");
for (const job of select(args)) {
  try {
    qualify(job);
  } catch (error: unknown) {
    process.exitCode = 1;
    console.error(JSON.stringify({ id: job.id, error: String(error) }));
  }
}
