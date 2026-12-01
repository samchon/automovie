import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanMountRider } from "./HumanMountRider";

export namespace HumanHandrimStrokeData {
  /*
   * Carry a sampled grip from one chair placement into another.
   */
  export function prepareCarry(
    from: IAutoMovieRigidTransform,
  ): (grip: Grip, to: IAutoMovieRigidTransform) => Grip {
    const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      from.rotation,
    );
    return (grip: Grip, to: IAutoMovieRigidTransform): Grip => {
      const swing: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        to.rotation,
        back,
      );
      return {
        ...grip,
        point: AutoMovieEngineVector3.add(
          to.position,
          AutoMovieEngineQuaternion.rotateVector(
            swing,
            AutoMovieEngineVector3.subtract(grip.point, from.position),
          ),
        ),
        normal: AutoMovieEngineQuaternion.rotateVector(swing, grip.normal),
        axis: AutoMovieEngineQuaternion.rotateVector(swing, grip.axis!),
      };
    };
  }

  /*
   * The point and directions a rider uses to take the rim.
   */
  export type Grip = Parameters<typeof HumanMountRider.hold>[3];
}
