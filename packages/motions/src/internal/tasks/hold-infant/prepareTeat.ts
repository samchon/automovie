import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, AutoMovieHumanSide, IAutoMovieMotionHumanHeld, IAutoMovieQuaternion, IAutoMovieVector3, IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanHand } from "@automovie/interface";
import { holdInfantBasis } from "../holdInfantBasis";

import { refuse as holdInfantRefuse } from "./refuse";
import { UP } from "../../reference-frames/UP";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * The bottle's teat at the mouth, its base above toward the feet, from the
 * other hand.
 */
export function prepareTeat(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
  bottle: IAutoMovieMotionHumanHeld.IHeld,
  infant: IAutoMovieQuaternion,
): (mouth: IAutoMovieVector3) => IAutoMovieHumanLimbGoal {
  const tip: IAutoMovieVector3 =
    bottle.affordances.find((a): boolean => a.id === "teat")?.frame
      .translation ?? holdInfantRefuse("bottle", `${bottle.prop} declares no teat`);
  // The bottle's line from its base to its teat points into the mouth,
  // from above the face and toward the feet.
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.add(
      AutoMovieEngineQuaternion.rotateVector(infant, {
        x: 0,
        y: 0,
        z: -0.8,
      }),
      AutoMovieEngineQuaternion.rotateVector(infant, {
        x: 0,
        y: 0.6,
        z: 0,
      }),
    ),
  );
  const rotation: IAutoMovieQuaternion = holdInfantBasis(down, UP);
  const tipOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    tip,
  );
  const hand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    rotation,
    AutoMovieEngineQuaternion.inverse(bottle.frame.rotation),
  );
  const baseOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hand,
    bottle.frame.position,
  );
  const grip: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side,
    "grip",
  )();
  const gripOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hand,
    grip.point,
  );
  return (mouth: IAutoMovieVector3): IAutoMovieHumanLimbGoal => {
    const position: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      mouth,
      tipOffset,
    );
    const socket: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      position,
      baseOffset,
    );
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      socket,
      gripOffset,
    );
    return {
      point: wrist,
      rotation: hand,
      contact: grip.point,
      bend: AutoMovieEngineVector3.add(wrist, { x: 0, y: -0.2, z: 0 }),
    };
  };
}
