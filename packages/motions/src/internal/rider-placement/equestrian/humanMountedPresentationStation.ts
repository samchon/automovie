import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountedPresentationStation } from "./IHumanMountedPresentationStation";
import { prepareHumanMountedPresentationTurn } from "./prepareHumanMountedPresentationTurn";
import { humanMountedPresentationBearing } from "./humanMountedPresentationBearing";

/**
 * Where a seated arm presents toward a target: the trunk turned by `turn`
 * about the seat's vertical through the root, the arm's shoulder on it, and
 * the hand `reach` along the line from that shoulder to the target.
 * Parameter measure: The rider's measures.
 * Parameter root: The seated root, seat-frame metres (forward `+Z`, left `+X`, up
 * `+Y`).
 * Parameter side: The presenting arm.
 * Parameter target: The target, seat-frame metres.
 * Parameter reach: How far along the line the hand lies, metres.
 * Parameter axis: The refused parameter's name.
 * Returns: The station.
 * As `turn` does, on the target's bearing from the
 * root.
 */
export function humanMountedPresentationStation(
  measure: IAutoMovieBodyMeasure,
  root: IAutoMovieVector3,
  side: AutoMovieHumanSide,
  target: IAutoMovieVector3,
  reach: number,
  axis: string,
): IHumanMountedPresentationStation {
  const trunk: number = prepareHumanMountedPresentationTurn(side, axis)(humanMountedPresentationBearing(0, root, target), 0);
  const shoulder: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    root,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(trunk),
      {
        x: (side === "left" ? 1 : -1) * measure.shoulderHalfWidth,
        y: measure.shoulderHeight - measure.hipHeight,
        z: 0,
      },
    ),
  );
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    target,
    shoulder,
  );
  if (AutoMovieEngineVector3.length(line) === 0)
    throw new Error("A mounted station's target lies at its shoulder");
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(line);
  return {
    turn: trunk,
    shoulder,
    grip: AutoMovieEngineVector3.add(
      shoulder,
      AutoMovieEngineVector3.scale(along, reach),
    ),
    axis: along,
  };
}
