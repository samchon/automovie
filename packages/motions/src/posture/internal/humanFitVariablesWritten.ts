import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * The posture the variables write over another.
 * Parameter variables: The variables.
 * Parameter posture: The posture written over.
 * Parameter x: The values.
 * Returns: The posture with the values written, by its joint angles alone.
 */
export function humanFitVariablesWritten(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  posture: IAutoMovieMotionHumanPosture,
  x: Float64Array,
): IAutoMovieMotionHumanPosture {
  const root: IWrittenRoot = { ...posture.root };
  const heading: IWrittenHeading = {
    yaw: posture.yaw,
    pitch: posture.pitch,
    roll: posture.roll,
  };
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
  };
  let changed:
    | Partial<Record<AutoMovieHumanoidBone, [number, number, number]>>
    | undefined;
  variables.forEach(
    (v: IAutoMovieMotionHumanJacobian.IVariable, i: number): void => {
      if (v.kind === "place") root[v.axis] = x[i]!;
      else if (v.kind === "heading") heading[v.axis] = x[i]!;
      else {
        let set: [number, number, number] | undefined = changed?.[v.bone];
        if (set === undefined) {
          const was: readonly [number, number, number] =
            joints[v.bone] ?? ZERO_JOINT;
          set = [was[0], was[1], was[2]];
          (changed ??= {})[v.bone] = set;
        }
        set[v.axis] = x[i]!;
        joints[v.bone] = set;
      }
    },
  );
  return { ...posture, root, ...heading, joints, limbs: {} };
}

/*
 * The existing absent-joint clinical zero, borrowed only while constructing a
 * fresh owned tuple.
 */
const ZERO_JOINT: readonly [number, number, number] = [0, 0, 0];

type IWrittenHeading = { yaw: number; pitch: number; roll: number };

type IWrittenRoot = { x: number; y: number; z: number };
