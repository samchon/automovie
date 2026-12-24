import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMovementModel } from "./entity/playMovement";
import { movementRig } from "./movementRig";

/** Hold an independently submitted test rig at its entry frame for a fixed interval. */
export function placedRig(
  location: IAutoMovieCompilerLocation | undefined,
  id: string,
  model: IMovementModel,
  seconds: number,
  frame: IAutoMovieRigidTransform = movementRig.ORIGIN,
): IAutoMovieMotionPerformance.IPerformer {
  return {
    id,
    location,
    source: { type: "spawn", subject: model.reference, frame },
    actions: [{
      id: "hold",
      location,
      program: {
        type: "program",
        id: "rest",
        location,
        parameters: [{ type: "movement", name: "rig" }],
        commands: [{
          type: "solve",
          id: "pose",
          location,
          law: { type: "movement", movement: "rig" },
        }],
        outputs: ["pose"],
      },
      bindings: [{
        type: "movement",
        name: "rig",
        value: { type: "entity", model: model.reference, start: 0, end: seconds },
      }],
    }],
  };
}
