import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerReference,
  IAutoMovieEntity,
  IAutoMovieError,
  IAutoMovieModelDeclaration,
  IAutoMovieModelProducts,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieResult,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished } from "vitest";

export interface IMovementModel {
  readonly reference: IAutoMovieCompilerReference<"model" | "supplied-model">;
  readonly declaration: IAutoMovieModelDeclaration | IAutoMovieSuppliedModel;
}

export function movementModel(
  model: IAutoMovieEntity | IAutoMovieModelDeclaration | IAutoMovieSuppliedModel,
  runningGear?: IAutoMovieSuppliedModel["runningGear"],
): IMovementModel {
  let declaration: IAutoMovieModelDeclaration | IAutoMovieSuppliedModel;
  if ("type" in model) declaration = model;
  else {
    const { id, ...entity } = model;
    declaration = {
      type: "supplied-model",
      id,
      location: { file: "playMovement.ts", line: 26, column: 7 },
      source: { type: "rig", entity },
      ...(runningGear === undefined ? {} : { runningGear }),
    };
  }
  return {
    declaration,
    reference: {
      type: "reference",
      target: declaration.type,
      id: declaration.id,
      location: { file: "playMovement.ts", line: 34, column: 7 },
    },
  };
}

/** Ask for the archetype's measured rest dimensions without playing a motion. */
export function movementDimensions(
  model: IMovementModel,
): IAutoMovieModelProducts["dimensions"] {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const dimensions = compiler.model.product(model.declaration, { type: "dimensions" });
  if (!dimensions.success) assert.fail(JSON.stringify(dimensions.errors));
  return dimensions.value;
}

/**
 * Compile a declared movement through the motion compiler, the way every
 * production plays it.
 *
 * @param movement What a motion primitive returned.
 * @param models Rest assets referenced by the movement.
 * @returns The bodies and surfaces, or the findings with whatever can play.
 */
export function playMovement(
  movement: IAutoMovieMotionMovement,
  ...models: IMovementModel[]
): IAutoMovieResult<IAutoMovieMotionMoved, IAutoMovieError, IAutoMovieMotionMoved | null> {
  return playPlacedMovement(movement, {}, ...models);
}

/** Bind a movement in the placement that supplies its named participants. */
export function playPlacedMovement(
  movement: IAutoMovieMotionMovement,
  placement: IAutoMovieMotionPlan.IProps,
  ...models: IMovementModel[]
): IAutoMovieResult<IAutoMovieMotionMoved, IAutoMovieError, IAutoMovieMotionMoved | null> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const submitted: ReturnType<AutoMovieCompiler["replace"]> = compiler.replace(
    models.map(({ declaration }) => declaration),
  );
  if (!submitted.success) return submitted;
  const program: ReturnType<AutoMovieCompiler["motion"]["author"]["program"]> = compiler.motion.author.program({
    type: "program",
    id: "movement",
    location: { file: "playMovement.ts", line: 57, column: 5 },
    parameters: [{ type: "movement", name: "movement" }],
    commands: [{
      type: "solve",
      id: "move",
      location: { file: "playMovement.ts", line: 62, column: 7 },
      source: "move",
      law: { type: "movement", movement: "movement" },
    }],
    outputs: ["move"],
  });
  if (!program.success) return program;
  const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = program.value.bind([
    { type: "movement", name: "movement", value: movement },
  ], placement);
  if (!bound.success) return { ...bound, value: null };
  const outcome: IAutoMovieMotionOutput | undefined = bound.value[0];
  assert.ok(outcome?.type === "movement", "the movement program lost its outcome");
  return outcome.value;
}

/** The movement, compiled and required to play; the moved rig's plan. */
export function playMovementRig(
  movement: IAutoMovieMotionMovement,
  ...models: IMovementModel[]
): IAutoMovieMotionEntityPlan & IAutoMovieMotionMoved.IBody {
  const moved: ReturnType<typeof playMovement> = playMovement(movement, ...models);
  if (!moved.success)
    assert.fail(moved.errors.map((error) => JSON.stringify(error)).join("\n"));
  const plan: IAutoMovieMotionMoved.IBody | undefined = moved.value.bodies.at(-1);
  requireRig(plan);
  return plan;
}

function requireRig(
  plan: IAutoMovieMotionMoved.IBody | undefined,
): asserts plan is IAutoMovieMotionEntityPlan & IAutoMovieMotionMoved.IBody {
  assert.ok(plan?.entity, "the movement shows no terminal rig");
}
