import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the glove goal with the wrist behind the knuckles and the given elbow hint. */
export function prepareStrikingGloveGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (fist: IAutoMovieVector3, elbow: IAutoMovieVector3) => IAutoMovieHumanLimbGoal {
  const reach: number = AutoMovieEngineVector3.length(
    body.surfaces.sockets[side === "left" ? "fistLeft" : "fistRight"].point,
  );
  return (
    fist: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(fist, elbow),
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        fist,
        AutoMovieEngineVector3.scale(along, reach),
      ),
      bend: elbow,
    };
  };
}
