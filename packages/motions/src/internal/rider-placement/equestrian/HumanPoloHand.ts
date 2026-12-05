import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanPoloHandHand } from "./IHumanPoloHandHand";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * Read a held tool in the hand's rest frame.
 * Parameter body: The body.
 * Parameter side: The holding hand.
 * Parameter tool: The held tool.
 * Returns: The hand frame and the working point in it.
 */
export function HumanPoloHand(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
): IHumanPoloHandHand {
  const asked: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const fingers: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(
      prepareRotation(side)({
        fingers: asked,
        palm: { x: 0, y: -1, z: 0 },
      }),
    ),
    asked,
  );
  const shaft: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      tool.axis,
      AutoMovieEngineVector3.scale(
        fingers,
        AutoMovieEngineVector3.dot(tool.axis, fingers),
      ),
    ),
  );
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    humanHandPrepareOffset(body, side, "grip")().point,
    tool.tip,
  );
  return {
    fingers,
    shaft,
    along: AutoMovieEngineVector3.dot(point, fingers),
    out: AutoMovieEngineVector3.dot(point, shaft),
    across: AutoMovieEngineVector3.dot(
      point,
      AutoMovieEngineVector3.cross(fingers, shaft),
    ),
  };
}

export type { IHumanPoloHandHand } from "./IHumanPoloHandHand";

export type { IHumanPoloHandStation } from "./IHumanPoloHandStation";

export type { IHumanPoloHandPlane } from "./IHumanPoloHandPlane";

export { prepareHumanPoloHandPlace } from "./prepareHumanPoloHandPlace";

export type { IHumanPoloHandPlanar } from "./IHumanPoloHandPlanar";

export { humanPoloHandPlanar } from "./humanPoloHandPlanar";

export { humanPoloHandDeviation } from "./humanPoloHandDeviation";
