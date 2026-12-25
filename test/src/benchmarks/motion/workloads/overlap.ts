import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration, IAutoMovieStaging } from "@automovie/interface";
import type * as Physics from "@automovie/physics";
import assert from "node:assert/strict";

import type { IMotionEvent } from "../IMotionEvent.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { compareEvents } from "../internal/compareEvents.ts";
import { digest } from "../internal/digest.ts";
import { loadCast } from "../internal/loadCast.ts";
import { measure } from "../internal/measure.ts";
import { withCompiler } from "../internal/withCompiler.ts";

interface ISource extends loadCast.ISource {
  readonly physics: typeof Physics;
}

/** The two subjects. */
const [LEFT, RIGHT] = ["left", "right"] as const;

/** Metres of the radius of each, and from the middle of the way to where each begins. */
const RADIUS = 0.11;
const AWAY = 1;

/** Metres per second at which each goes toward the other, and seconds until they stand side by side. */
const SPEED = 1;
const MIDDLE: number = AWAY / SPEED;

/**
 * Two balls that pass each other so closely that they overlap by a known depth.
 *
 * Nothing leads them aside, so the compiled motion has the overlap, and its report must tell it: a
 * finding that names both balls and an instant. The balls overlap while their middles are nearer
 * than two radii, and the declared ways give that time in closed form. An instant outside of
 * it fails the case, and so does another depth.
 */
export const overlap: IMotionWorkload<ISource> = {
  name: "overlap",
  inputs: [{ depth: ["0.01", "0.1"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    ...loadCast(read),
    physics: read<typeof Physics>("@automovie/physics"),
  }),
  async run(
    source: ISource,
    { input, report, observe }: IMotionWorkload.ITrial,
  ): Promise<void> {
    report(withCompiler(source.compiler, (compiler: AutoMovieCompiler): IMotionWorkload.IReport => {
      if ((compiler as Partial<AutoMovieCompiler>).staging === undefined)
        return { outcome: "unsupported", reason: "the compiler compiles no staging" };
      const depth: number = Number(input.depth);
      const aside: number = 2 * RADIUS - depth;
      const model: IAutoMovieModelDeclaration = source.archetypes.AutoMovieArchetypeBall.create({
        id: "ball", diameter: 2 * RADIUS, mass: 0.43,
      });
      const staging: IAutoMovieStaging = passBy(compiler, source, model, aside);
      const inputHash: string = digest([model, staging]);
      const { value: compiled, timing } = measure(() => compiler.staging.compile({ staging }));
      const findings: readonly unknown[] = compiled.success ? [] : compiled.errors;
      if (compiled.value === null) return { outcome: "refused", inputHash, errors: findings };

      const pair = compiled.value.report.pairs.find(({ a, b, answer }): boolean =>
        [a, b].includes(LEFT) && [a, b].includes(RIGHT) && answer.outcome.type === "nearest");
      const second: number | null | undefined = pair?.answer.worst;
      assert.ok(pair?.least && typeof second === "number", "The report does not tell the overlap");
      const half: number = Math.sqrt((2 * RADIUS) ** 2 - aside ** 2) / (2 * SPEED);
      const known = { start: MIDDLE - half, end: MIDDLE + half };
      assert.ok(
        known.start < second && second < known.end,
        `The overlap is told at ${second} s and lies between ${known.start} s and ${known.end} s`,
      );
      const found: number = -pair.least.value;
      assert.ok(
        Math.abs(found - depth) <= staging.tolerance.distance,
        `The overlap is told to be ${found} m deep and is ${depth} m deep`,
      );
      const told: string | undefined = [...findings as readonly { readonly reason: string }[], ...(compiled.warnings ?? [])]
        .map(({ reason }): string => reason)
        .find((reason: string): boolean => [LEFT, RIGHT, `${second} s`].every((part: string): boolean => reason.includes(part)));
      assert.ok(told !== undefined, "No finding names both subjects and the instant");
      return {
        outcome: "measured",
        inputHash,
        events: [{ second, kind: "deepest overlap", subject: LEFT, counterpart: RIGHT }] satisfies IMotionEvent[],
        eventTolerance: source.physics.AutoMoviePhysicsLooseSimulation.SAME_INSTANT,
        known,
        found,
        told,
        compile: timing,
        ...(findings.length === 0 ? {} : { findings }),
      };
    }, observe));
  },
  required: () => ["events", "found", "told", "compile"],
  compare: compareEvents,
};

/** Send both balls past each other in the air, their middles so many metres aside. */
function passBy(
  compiler: AutoMovieCompiler,
  { sdkCruise, sdkFrames, sdkStage }: ISource,
  model: IAutoMovieModelDeclaration,
  aside: number,
): IAutoMovieStaging {
  const seconds: number = 2 * MIDDLE;
  return sdkCruise(
    sdkStage(compiler, {
      id: "overlap",
      things: [
        { id: LEFT, model, at: { x: -aside / 2, y: 1, z: -AWAY } },
        { id: RIGHT, model, at: { x: aside / 2, y: 1, z: AWAY } },
      ],
      end: sdkFrames.moment("start", seconds),
      statements: [{
        // They shall not enter each other, and still nothing changes how they go.
        type: "meeting",
        id: "both are solid",
        during: { type: "interval", from: sdkFrames.moment("start"), to: null },
        a: { bodies: [LEFT] },
        b: { bodies: [RIGHT] },
        law: { type: "solid", depth: 0, moves: "none" },
      }],
    }),
    [
      { body: LEFT, speed: SPEED, seconds },
      { body: RIGHT, speed: -SPEED, seconds },
    ],
  );
}
