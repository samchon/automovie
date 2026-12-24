import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPublication,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlayedModel } from "./IPlayedModel";
import { mandatoryTimes } from "./mandatoryTimes";

/**
 * Play a declared movement of any model that is no person: an animal, a car, a
 * machine. The model and the movement are the only inputs.
 *
 * @param duration Seconds of the movement to show, from its start.
 */
export function playEntity(
  compiler: AutoMovieCompiler,
  declaration: IAutoMovieModelDeclaration,
  movement: IAutoMovieMotionMovement,
  duration: number,
): playEntity.IPlayed {
  const submitted = compiler.replace([declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const built = compiler.model.compile(declaration);
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  const scene = compiler.model.product(built.value, { type: "scene" });
  if (!scene.success) assert.fail(JSON.stringify(scene.errors));
  const reader = compiler.model.prepare(built.value, {
    tables: ["entityPose"],
    sites: [],
  });
  if (!reader.success) assert.fail(JSON.stringify(reader.errors));
  const model: IAutoMovieModel = scene.value;
  const { location } = declaration;
  const program = compiler.motion.author.program({
    type: "program",
    id: "movement",
    location,
    parameters: [{ type: "movement", name: "movement" }],
    commands: [
      {
        type: "solve",
        id: "move",
        location,
        law: { type: "movement", movement: "movement" },
      },
    ],
    outputs: ["move"],
  });
  if (!program.success) assert.fail(JSON.stringify(program.errors));
  const bound = program.value.bind([
    { type: "movement", name: "movement", value: movement },
  ]);
  if (!bound.success) assert.fail(JSON.stringify(bound.errors));
  const output = bound.value[0];
  assert.ok(output?.type === "movement");
  if (!output.value.success) assert.fail(JSON.stringify(output.value.errors));
  const body: IAutoMovieMotionMoved.IBody | undefined = output.value.value.bodies.at(
    -1,
  );
  assert.ok(body);
  assert.ok(
    body.end - body.start >= duration,
    `The movement ends ${body.end - body.start} s after its start.`,
  );
  return {
    model,
    built: built.value.model,
    body,
    duration,
    times: mandatoryTimes(
      duration,
      body.instants.map(({ time }): number => time - body.start),
    ),
    read(seconds: number): IPlayedModel.IFrame {
      const posed = reader.value.read({
        type: "entityPose",
        pose: body.pose(body.start + seconds),
      });
      if (!posed.success) assert.fail(JSON.stringify(posed.errors));
      return { root: posed.value.placement, parts: posed.value.parts };
    },
  };
}

/** The result of {@link playEntity}. */
export declare namespace playEntity {
  /** The moving model with what its declaration and its movement publish. */
  export interface IPlayed extends IPlayedModel {
    /** The compiled declaration at rest, with its parts and affordances. */
    readonly built: IAutoMovieModelPublication.IRest;

    /** The body that moves, on the movement's own clock. */
    readonly body: IAutoMovieMotionMoved.IBody;
  }
}
