import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieJointRotationDomain,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import "../../exercise-keys";


/**
 * Prepare the two-handed bar path when the exercise has no prop.
 */
export function prepareWorkoutEmptyBar(
  body: IAutoMovieMotionHumanBody,
  kind: "snatch" | "cleanAndJerk",
): (
  key: IAutoMovieMotionHumanExerciseKey.IKey,
) => IAutoMovieMotionHumanExerciseKey.IKey {
  const snatch: boolean = kind === "snatch";
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const arms = (["left", "right"] as const).map((side) => {
    const bone: "leftUpperArm" | "rightUpperArm" =
      side === "left" ? "leftUpperArm" : "rightUpperArm";
    const axes = AutoMovieEngineHumanoidJointAxes[bone]!;
    const frame = AutoMovieEngineHumanoidRestFrame[bone];
    const direction = { x: side === "left" ? 1 : -1, y: 0, z: 0 };
    const compose =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        axes,
        frame,
      );
    const domain: IAutoMovieJointRotationDomain = (side === "left"
      ? body.chains.leftArm
      : body.chains.rightArm
    )?.upperDomain ?? {
      bone,
      constraint: AutoMovieEngineDefaultHumanoidRom[bone] ?? null,
    };
    const decompose =
      AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
        axes,
        frame,
        domain,
      );
    return { bone, direction, compose, decompose };
  });
  return (key) => {
    const joints: IAutoMovieMotionHumanExerciseKey.IKey["joints"] = {
      ...key.joints,
    };
    for (const { bone, direction, compose, decompose } of arms) {
      const [flexion, spread, twist] = key.joints[bone]!;
      // Keep the clean's rack. Bring its modest outboard grip in over the jerk drive.
      const weight: number = snatch ? 1 : share((flexion - 85) / 45);
      if (weight === 0) continue;
      const f: number = (flexion * Math.PI) / 180;
      const a: number = (spread * Math.PI) / 180;
      const width: number =
        ((snatch ? spread : Math.min(8, spread)) * Math.PI) / 180;
      const turn = compose({ flexion, abduction: spread, twist });
      // Swing the arm around the bar's lateral axis. Canonical abduction
      // alone makes the outboard direction reverse past shoulder height.
      const aimed = AutoMovieEngineMath.rotationBetween(
        AutoMovieEngineQuaternion.rotateVector(turn, direction),
        {
          x:
            direction.x *
            ((1 - weight) * Math.max(0, Math.sin(a) * Math.cos(f)) +
              weight * Math.sin(width)),
          y:
            -Math.cos(f) *
            ((1 - weight) * Math.cos(a) + weight * Math.cos(width)),
          z: Math.sin(f) * (1 - weight + weight * Math.cos(width)),
        },
      );
      // Retain the keyed arm's axial rotation so the elbow does not flip at turnover.
      const angles = decompose(
        AutoMovieEngineQuaternion.multiply(aimed, turn),
      );
      joints[bone] = [angles.flexion, angles.abduction, angles.twist];
    }
    return { ...key, joints };
  };
}
