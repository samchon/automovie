import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareStrikingFootRotation } from "../striking-body/prepareStrikingFootRotation";

/** Place the leg target for the checked contact while retaining the stance geometry. */
export function prepareStrikingDefenceCheck(
  incoming: IAutoMovieVector3,
  sideways: IAutoMovieVector3,
  thigh: number,
  shank: number,
): (hip: IAutoMovieVector3) => IAutoMovieHumanLimbGoal {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: -incoming.x,
    y: 0,
    z: -incoming.z,
  });
  // The thigh and shank's steps from the hip and from the knee, and the
  // elbow hint's, which the hip does not change.
  const lift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(forward, -0.55),
          AutoMovieEngineVector3.scale(up, 0.7),
        ),
        AutoMovieEngineVector3.scale(sideways, -0.35),
      ),
    ),
    thigh,
  );
  const hang: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(up, -0.9),
        AutoMovieEngineVector3.scale(forward, -0.2),
      ),
    ),
    shank,
  );
  const behind: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    forward,
    -0.2,
  );
  const rotation: IAutoMovieQuaternion = prepareStrikingFootRotation()(
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(forward, -0.6),
        AutoMovieEngineVector3.scale(up, 0.8),
      ),
    ),
    forward,
  );
  return (hip: IAutoMovieVector3): IAutoMovieHumanLimbGoal => {
    const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(hip, lift);
    return {
      point: AutoMovieEngineVector3.add(knee, hang),
      bend: AutoMovieEngineVector3.add(knee, behind),
      rotation: { ...rotation },
    };
  };
}
