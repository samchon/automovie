import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "../internal/digest.ts";
import { loadCast } from "../internal/loadCast.ts";
import { measure } from "../internal/measure.ts";
import { measureFrames } from "../internal/measureFrames.ts";
import { playbackTimes } from "../internal/playbackTimes.ts";
import { verifySeekOrder } from "../internal/verifySeekOrder.ts";
import { withCompiler } from "../internal/withCompiler.ts";

type Actor = Render.AutoMovieRenderHumanPolygon.IInstancedActorInput;
type Level = Render.AutoMovieRenderHumanPolygon.TrackDetailLevel;

interface ISource extends loadCast.ISource {
  readonly render: typeof Render;
  readonly bodies: Readonly<Record<string, IAutoMovieHumanInput>>;
}

const LOCATION: IAutoMovieCompilerLocation = {
  file: "test/src/benchmarks/motion/workloads/instancedTracks.ts",
  line: 1,
  column: 1,
};
const FPS = 60;

/** Numbers of one row of a track. */
const ROW = 8;

/** The most a drawn part may stand from the performance at a sampled frame, metres and quaternion parts. */
const DRAWN = 1e-4;

/** The bodies that walk, and the detail each is drawn in, in turn through the cast. */
const COHORTS: Readonly<Record<string, readonly { readonly body: string; readonly level: Level }[]>> = {
  uniform: [{ body: "man", level: "full" }],
  reduced: [{ body: "man", level: "body" }],
  mixed: [
    { body: "man", level: "full" },
    { body: "woman", level: "body" },
    { body: "man", level: "distant" },
  ],
};

/**
 * A walking cast played from packed tracks: reading the performance into them,
 * building the instanced batch, and moving it on.
 *
 * @todo Waits for `render` to take tracks of any rig, a list of its joints and
 *   the reader of a staged motion. Then `createCast` gives people, dogs and cars
 *   here, and the performance and the packing below go.
 * @todo Waits for `render` to choose the joints of a level from how far each
 *   moves the skin on the picture, instead of by human bone names.
 */
export const instancedTracks: IMotionWorkload<ISource> = {
  name: "instanced-tracks",
  inputs: [{ cohort: Object.keys(COHORTS), count: ["1", "12", "100", "300"] }],
  load(read: IMotionWorkload.IRead): ISource {
    const source: loadCast.ISource = loadCast(read);
    return {
      ...source,
      render: read<typeof Render>("@automovie/render"),
      bodies: read<{ crowdBodies(): Readonly<Record<string, IAutoMovieHumanInput>> }>(
        "./internal/crowdBodies.ts",
      ).crowdBodies(),
    };
  },
  async run(
    source: ISource,
    { input, seed, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const polygon: Partial<typeof Render.AutoMovieRenderHumanPolygon> = source.render.AutoMovieRenderHumanPolygon;
    const { build, buildInstancedTracks, evaluateTrackPose, filterTrackBones } = polygon;
    if (build === undefined || buildInstancedTracks === undefined || evaluateTrackPose === undefined ||
        filterTrackBones === undefined) {
      report({ outcome: "unsupported", reason: "render builds no instanced tracks with levels of detail" });
      return;
    }
    const cohort = COHORTS[input.cohort!]!;
    const { AutoMovieMotionHumanChain, AutoMovieMotionHumanGait } = source.motions;
    const member = (index: number): typeof cohort[number] => cohort[index % cohort.length]!;
    // Each walks 1.25 m, in rows of 20.
    const performers = Array.from({ length: Number(input.count) }, (
      _: unknown,
      index: number,
    ): IAutoMovieMotionPerformance.IPerformer => {
      const id: string = `person-${index}`;
      const position = { x: 1.5 * (index % 20), y: 0, z: 4 * Math.floor(index / 20) };
      return {
        id, location: LOCATION, seed: `${seed}-${index}`,
        source: { type: "spawn", subject: source.bodies[member(index).body]!, frame: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: AutoMovieMotionHumanChain.subject(id).play({
          id: "walk", location: LOCATION, ...AutoMovieMotionHumanGait.walk({ to: { ...position, z: position.z + 1.25 } }),
        }).actions,
      };
    });
    const declaration: IAutoMovieMotionPerformance = { type: "performance", id: "cast", location: LOCATION, performers };
    const { reader, binds } = withCompiler(source.compiler, (
      compiler: AutoMovieCompiler,
    ) => {
      const prepared = compiler.motion.author.prepare(
        declaration, { polygon: performers.map(({ id }) => id) },
      );
      if (!prepared.success) throw new Error(JSON.stringify(prepared.errors));
      return {
        reader: prepared.value,
        binds: new Map([...new Set(cohort.map(({ body }) => body))].map((
          body: string,
        ) => {
          const bind = compiler.model.product(source.bodies[body]!, { type: "polygonBind" });
          if (!bind.success) throw new Error(JSON.stringify(bind.errors));
          return [body, bind.value] as const;
        })),
      };
    });
    const duration: number = reader.interval.end;
    const opening: readonly (readonly IAutoMovieHumanBonePlacement[])[] = placements(reader, 0);
    const actors: Actor[] = performers.map(({ id }, index) => {
      const { body, level } = member(index);
      const bones: IAutoMovieHumanBindBone[] = [...binds.get(body)!];
      const posed: IAutoMovieHumanBonePlacement[] = [...opening[index]!];
      const drawing = build({ bones, posed });
      const kept = filterTrackBones([...drawing.parts.keys()] as string[], level);
      drawing.dispose();
      const rate: number = Math.max(1, Math.round(FPS / kept.rateDivisor));
      const frames: number = Math.floor(duration * rate + 1e-9) + 1;
      return {
        id, geometryKey: body, opening: { bones, posed }, detailLevel: level,
        track: {
          rate, start: 0, frames, duration: (frames - 1) / rate, offsets: [0], order: kept.bones,
          values: new Float32Array(frames * (kept.bones.length + 1) * ROW),
        },
      };
    });
    const pack = measure((): void => {
      for (
        const { rate, frames } of
        new Map(actors.map(({ track }) => [track.rate, track])).values()
      )
        for (let frame: number = 0; frame < frames; ++frame) {
          const read = placements(reader, frame / rate);
          for (const [index, { track }] of actors.entries())
            if (track.rate === rate) write(track, frame, read[index]!);
        }
    });
    const built = measure(() => buildInstancedTracks(actors));
    const handle = built.value;
    try {
      assert.equal(handle.stats.actors, actors.length);
      const sample: measureFrames.IFrameTiming =
        measureFrames((time: number): void => handle.update(time), playbackTimes(duration, FPS));
      const verify = measure(() => verifySeekOrder(
        (time: number): string => {
          handle.update(time);
          return digest(actors.map(({ track }) => evaluateTrackPose(track, time)));
        },
        duration,
        [],
        seed,
      ));
      for (const { track } of actors.slice(0, cohort.length)) {
        const at: number = Math.floor(track.frames / 2);
        const read = placements(reader, at / track.rate)[actors.findIndex((
          actor,
        ) => actor.track === track)]!;
        for (
          const { bone, position, rotation } of
          evaluateTrackPose(track, at / track.rate).parts
        ) {
          const { position: p, rotation: q } = read.find((place) => place.bone === bone)!;
          for (const [index, value] of [...position, ...rotation].entries())
            assert.ok(
              Math.abs(value - [p.x, p.y, p.z, q.x, q.y, q.z, q.w][index]!) <= DRAWN,
              `${bone} is drawn apart from the performance`,
            );
        }
      }
      report({
        outcome: "measured",
        inputHash: digest(declaration),
        outputHash: verify.value,
        fps: FPS,
        duration,
        mode: handle.stats.mode,
        drawCalls: handle.stats.drawCalls,
        cpuPartWrites: handle.stats.cpuPartWrites,
        pageCount: handle.stats.pageCount,
        totalTextureBytes: handle.stats.totalTextureBytes,
        bytesPerActorSecond: handle.stats.bytesPerActorSecond,
        pack: pack.timing,
        build: built.timing,
        sample,
        verify: verify.timing,
      });
    } finally {
      handle.dispose();
    }
  },
  required: () => [
    "outputHash", "pack", "build", "sample", "verify", "drawCalls", "cpuPartWrites", "totalTextureBytes",
  ],
};

/** Where every part of each performer stands, in the order of the cast. */
function placements(
  reader: IAutoMoviePerformanceReader,
  filmSecond: number,
): readonly (readonly IAutoMovieHumanBonePlacement[])[] {
  const sample = reader.read({ filmSecond });
  if (!sample.success) throw new Error(JSON.stringify(sample.errors));
  return sample.value.performers.map(({ id, polygon }) => {
    if (polygon === null) throw new Error(`No parts of ${id} at ${filmSecond}`);
    return polygon;
  });
}

/** Put one frame into a track. The reader has already placed the performer, so its root stays. */
function write(
  track: Actor["track"],
  frame: number,
  read: readonly IAutoMovieHumanBonePlacement[],
): void {
  const places: ReadonlyMap<string, IAutoMovieHumanBonePlacement> =
    new Map(read.map((place) => [place.bone as string, place]));
  const base: number = frame * (track.order.length + 1) * ROW;
  for (const [row, bone] of track.order.entries()) {
    const { position: p, rotation: q } = places.get(bone)!;
    track.values.set([p.x, p.y, p.z, 0, q.x, q.y, q.z, q.w], base + row * ROW);
  }
  track.values.set([0, 0, 0, 0, 0, 0, 0, 1], base + track.order.length * ROW);
}
