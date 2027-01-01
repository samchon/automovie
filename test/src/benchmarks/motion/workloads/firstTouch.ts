import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Geometry from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieRigLink,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";
import type * as Physics from "@automovie/physics";
import assert from "node:assert/strict";

import type { IMotionEvent } from "../IMotionEvent.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { TOUCH_CASES } from "../internal/TOUCH_CASES.ts";
import { TOUCH_STEP } from "../internal/TOUCH_STEP.ts";
import { compareEvents } from "../internal/compareEvents.ts";
import { createTouchStage } from "../internal/createTouchStage.ts";
import { digest } from "../internal/digest.ts";
import { loadCast } from "../internal/loadCast.ts";
import { measure } from "../internal/measure.ts";
import { playbackTimes } from "../internal/playbackTimes.ts";
import type { sdkStand } from "../internal/sdkStand.ts";
import { searchTouch } from "../internal/searchTouch.ts";
import { withCompiler } from "../internal/withCompiler.ts";

interface ISource extends createTouchStage.IModules, searchTouch.ISource {}

type ITouch = IAutoMovieCompilerEnvironment.ITouch;
type ITraveller = IAutoMovieCompilerEnvironment.ITraveller;

/** Pictures per second between which every link runs straight and turns evenly. */
const FPS = 60;

/** Metres within which two solids count as touching. */
const MARGIN = 1e-6;

/**
 * The first touch of all solids of a subject with something in its way, as the subject moves in
 * a compiled staging: a person, a ball or a door.
 *
 * The search is timed alone. What it finds must agree with a search at every hundred thousandth
 * of a second, else the case fails.
 */
export const firstTouch: IMotionWorkload<ISource> = {
  name: "first-touch",
  inputs: [{ case: Object.keys(TOUCH_CASES) }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    ...loadCast(read),
    ...read<{ sdkStand: typeof sdkStand }>("./internal/sdkStand.ts"),
    geometry: read<typeof Geometry>("@automovie/geometry"),
    physics: read<typeof Physics>("@automovie/physics"),
  }),
  async run(
    source: ISource,
    { input, report, observe, workSinceLast }: IMotionWorkload.ITrial,
  ): Promise<void> {
    report(withCompiler(source.compiler, (
      compiler: AutoMovieCompiler,
    ): IMotionWorkload.IReport => {
      // An older version compiles no staging, or follows no solids.
      if ((compiler as Partial<AutoMovieCompiler>).staging === undefined ||
        (compiler.environment as Partial<IAutoMovieCompilerEnvironment>).firstTouch === undefined)
        return { outcome: "unsupported", reason: "the compiler finds no touch in a staging" };
      const stage: createTouchStage.IStage = createTouchStage(compiler, source, input.case!);
      const inputHash: string = digest([stage, FPS, MARGIN]);
      const compiled = compiler.staging.compile({ staging: stage.staging });
      const findings: unknown[] = [...(compiled.success ? [] : compiled.errors), ...(compiled.warnings ?? [])];
      if (compiled.value === null)
        return { outcome: "refused", inputHash, errors: findings };

      const { motion } = compiled.value;
      const travels: ReadonlyMap<string, readonly ITraveller[]> = follow(source, motion, findings);
      const [body, others] = [travels.get(stage.subject)!, travels.get(stage.counterpart)!];
      // The row holds the work of the search alone, without the staging before it.
      workSinceLast?.();
      const search: measure.IMeasured<ITouch | null> = measure((): ITouch | null =>
        body.reduce((best: ITouch | null, link: ITraveller): ITouch | null => {
          const found = compiler.environment.firstTouch({ body: link, others, margin: MARGIN });
          assert.ok(found.success, found.success ? "" : JSON.stringify(found.errors));
          if (found.warnings) findings.push(...found.warnings);
          return found.value !== null && (best === null || found.value.time < best.time) ? found.value : best;
        }, null));
      const work = workSinceLast?.();
      const reference: number | null = searchTouch(source, { body, others, margin: MARGIN });
      const second: number | undefined = search.value?.time;
      assert.ok(second !== undefined && reference !== null, "The subject does not come to what is in its way");
      assert.ok(second > motion.interval.start, "The subject touches what is in its way from the begin on");
      assert.ok(
        Math.abs(second - reference) <= TOUCH_STEP,
        `The touch is found at ${second} s, and the reference finds it at ${reference} s`,
      );
      return {
        outcome: "measured",
        inputHash,
        events: [{
          second, kind: "first touch", subject: stage.subject, counterpart: stage.counterpart,
        }] satisfies IMotionEvent[],
        fps: FPS,
        margin: MARGIN,
        links: body.length,
        reference,
        search: search.timing,
        ...(work && { work }),
        ...(findings.length === 0 ? {} : { findings }),
      };
    }, observe));
  },
  required: () => ["events", "search"],
  exact: true,
  compare: compareEvents,
};

/** The way of every link with solids, by the id of its body, as pictures of the motion show it. */
function follow(
  { kinematics }: ISource,
  motion: IAutoMovieStagedMotion,
  findings: unknown[],
): ReadonlyMap<string, readonly ITraveller[]> {
  const reader = kinematics.AutoMovieKinematicsMotionPlaying.prepare({
    motion,
  });
  assert.ok(
    reader.success,
    reader.success ? "" : JSON.stringify(reader.errors),
  );
  if (reader.warnings) findings.push(...reader.warnings);
  const samples: readonly IAutoMovieStagedSample[] = playbackTimes(motion.interval.end, FPS).map(
    (second: number): IAutoMovieStagedSample => reader.value.read({ second }),
  );
  return new Map(
    motion.bodies.map(({ id, rig: { links, rig } }, number: number) => {
      const declared: ReadonlyMap<string, IAutoMovieRigLink> = new Map(
        rig.links.map((link: IAutoMovieRigLink) => [link.id, link]),
      );
      return [
        id,
        links.flatMap((link, index: number): ITraveller[] => {
          const { solids } = declared.get(link.id)!;
          return solids.length === 0
            ? []
            : [
                {
                  id: `${id}/${link.id}`,
                  solids,
                  stops: samples.map(
                    (
                      { second, bodies }: IAutoMovieStagedSample,
                    ): IAutoMovieCompilerEnvironment.ITravelStop => {
                      const state = bodies[number]!;
                      assert.ok(
                        state.type === "present",
                        `${id} is not there at ${second} s`,
                      );
                      const [x, y, z, a, b, c, d] = state.frames.subarray(
                        7 * index,
                        7 * index + 7,
                      );
                      return {
                        time: second,
                        place: {
                          position: { x: x!, y: y!, z: z! },
                          rotation: { x: a!, y: b!, z: c!, w: d! },
                        },
                      };
                    },
                  ),
                },
              ];
        }),
      ];
    }),
  );
}
