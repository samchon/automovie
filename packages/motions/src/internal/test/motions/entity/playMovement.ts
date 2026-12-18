import type {
  IAutoMovieError,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";

/**
 * Compile a declared movement through the motion compiler, the way every
 * production plays it.
 *
 * One admitted program serves every declaration; each call binds its own.
 *
 * @param movement What a motion primitive returned.
 * @returns The bodies and surfaces, or the findings with whatever can play.
 */
export function playMovement(
  movement: IAutoMovieMotionMovement,
): IAutoMovieResult<IAutoMovieMotionMoved, IAutoMovieError, IAutoMovieMotionMoved | null> {
  program ??= AutoMovieMotionCompiler.compile({
    roots: [
      {
        name: "movement",
        parameters: [{ type: "movement", name: "movement" }],
        commands: [
          { type: "solve", source: "move", law: { type: "movement", movement: "movement" } },
        ],
        outputs: [0],
      },
    ],
  });
  if (!program.success) return { ...program, value: null };
  const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = program.value.bind([
    { type: "movement", name: "movement", generation: ++generation, value: movement },
  ]);
  if (!bound.success) return { ...bound, value: null };
  const outcome: IAutoMovieMotionOutput | undefined = bound.value[0];
  assert.ok(outcome?.type === "movement", "the movement program lost its outcome");
  return outcome.value;
}

/** The movement, compiled and required to play; the moved rig's plan. */
export function playMovementRig(
  movement: IAutoMovieMotionMovement,
): IAutoMovieMotionEntityPlan {
  const moved: ReturnType<typeof playMovement> = playMovement(movement);
  if (!moved.success)
    assert.fail(moved.errors.map((error) => JSON.stringify(error)).join("\n"));
  const plans: IAutoMovieMotionEntityPlan[] = moved.value.bodies.flatMap(
    ({ entity, ...body }) => (entity === undefined ? [] : [{ ...body, entity }]),
  );
  const plan: IAutoMovieMotionEntityPlan | undefined = plans.at(-1);
  assert.ok(plan !== undefined, "the movement shows no rig");
  return plan;
}

let program: ReturnType<typeof AutoMovieMotionCompiler.compile> | undefined;
let generation: number = 0;
