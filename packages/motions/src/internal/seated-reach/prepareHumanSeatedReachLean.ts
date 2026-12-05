import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionHumanSeatedReach,
  IAutoMovieVector3,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * Fixed role/chain geometry for one synchronous search; every share still
 * performs its actual ordered turns.
 */
export function prepareHumanSeatedReachLean(
  role: Pick<IAutoMovieMotionMeetingRole, PrepareLeanRole>,
  joints: readonly IAutoMovieMotionHumanSeatedReach.IJoint[],
  point: IAutoMovieVector3,
): (ratio: number) => IAutoMovieVector3 {
  // The body's left on the floor, from its heading: +X when it faces +Z.
  const yaw: number = (role.posture.yaw * Math.PI) / 180;
  const left: IAutoMovieVector3 = {
    x: Math.cos(yaw),
    y: 0,
    z: -Math.sin(yaw),
  };
  const original: IAutoMovieVector3[] = joints.map(
    (j: IAutoMovieMotionHumanSeatedReach.IJoint): IAutoMovieVector3 =>
      role.bones[AutoMovieEngineBoneIndex[j.bone]]!.worldPosition,
  );
  // The turn about the body's left, the same axis for every ratio.
  const turnAbout: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(left);
  return (ratio: number): IAutoMovieVector3 => {
    let moved: IAutoMovieVector3 = point;
    const pivots: IAutoMovieVector3[] = [...original];
    joints.forEach(
      (j: IAutoMovieMotionHumanSeatedReach.IJoint, k: number): void => {
        const turn: IAutoMovieQuaternion = turnAbout(ratio * j.room);
        const about: IAutoMovieVector3 = pivots[k]!;
        function carry(p: IAutoMovieVector3): IAutoMovieVector3 {
          return AutoMovieEngineVector3.add(
            about,
            AutoMovieEngineQuaternion.rotateVector(
              turn,
              AutoMovieEngineVector3.subtract(p, about),
            ),
          );
        }
        moved = carry(moved);
        for (let above: number = k + 1; above < pivots.length; above++)
          pivots[above] = carry(pivots[above]!);
      },
    );
    return moved;
  };
}

/**
 * The alternatives of `PrepareLeanRole`'s site.
 */
type PrepareLeanRole = "bones" | "posture";
