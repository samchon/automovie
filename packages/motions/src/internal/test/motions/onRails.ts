import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Lead any model along a course, with nobody at the helm.
 *
 * @param model The model.
 * @param location The declaration that owns it.
 * @param frame Where it stands at film second zero.
 * @param course Its way.
 * @returns The model and the performer that it is, whose id is the model's.
 */
export function onRails(
  model: IAutoMovieModelDeclaration,
  location: IAutoMovieCompilerLocation | undefined,
  frame: IAutoMovieRigidTransform,
  course: IAutoMovieMotionMovementEntity["course"],
): onRails.IStage {
  const reference = { type: "reference", target: "model", id: model.id, location } as const;
  return {
    model,
    rig: {
      id: model.id, location, source: { type: "spawn", subject: reference, frame },
      actions: [{
        id: "goes", location,
        program: {
          type: "program", id: "go", location, parameters: [{ type: "movement", name: "path" }],
          commands: [{ type: "solve", id: "pose", location, law: { type: "movement", movement: "path" } }], outputs: ["pose"],
        },
        bindings: [{ type: "movement", name: "path", value: { type: "entity", model: reference, course } }],
      }],
    },
  };
}

export namespace onRails {
  /** A model and what leads it. */
  export interface IStage {
    model: IAutoMovieModelDeclaration;
    rig: IAutoMovieMotionPerformance.IPerformer;
  }
}
