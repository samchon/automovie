import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanWeaponHeld,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareResolveHumanTrunk } from "../../trunk-pose/prepareResolveHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanWeaponHeldRise } from "./humanWeaponHeldRise";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * The support hand's hold for a pose: a long gun's fore-end is a handle with
 * a length, so a hand whose arm cannot reach its middle takes it nearer, up
 * to half that length back; beyond that the pose is refused.
 * Parameter context: The action's context.
 * Parameter s: The setup.
 * Parameter pose: The shooting hand's frame in the pose.
 * Parameter posture: The posture the pose is taken in.
 * Returns: The support hand's hold, or null for none.
 * When the support arm cannot reach the fore-end.
 */
export function prepareHumanWeaponHeldSupported(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  s: IAutoMovieMotionHumanWeaponHeld.ISetup,
): (
  pose: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanStrikingBlade.ISupport | null {
  if (s.support === null || !s.long)
    return (): IAutoMovieMotionHumanStrikingBlade.ISupport | null =>
      s.support;
  const support: IAutoMovieMotionHumanStrikingBlade.ISupport = s.support;
  const other: AutoMovieHumanSide = s.tool.side === "left" ? "right" : "left";
  const upper: number =
    other === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
  const offset: IAutoMovieVector3 = support.offset;
  // The support's place in the hand's frame, fixed by the setup.
  const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(s.tool.axis, offset.x),
      AutoMovieEngineVector3.scale(s.tool.edge, offset.y),
    ),
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.cross(s.tool.axis, s.tool.edge),
      offset.z,
    ),
  );
  // The support arm's own reach to its grip: straight, the grip's
  // distance from the wrist beyond it.
  const limit: number =
    s.arm +
    AutoMovieEngineVector3.length(
      humanHandPrepareOffset(context.body, other, "grip")().point,
    );
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(context.body);
  return (
    pose: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanStrikingBlade.ISupport | null => {
    const shoulder: IAutoMovieVector3 = trunk(posture)[upper]!.worldPosition;
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      pose.rotation,
      s.tool.axis,
    );
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pose.point,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, grip),
    );
    const far = (back: number): number =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.subtract(
            middle,
            AutoMovieEngineVector3.scale(axis, back),
          ),
          shoulder,
        ),
      );
    // The least slide back along the fore-end that brings the grip within
    // the arm's reach, in closed form (`rise`).
    const back: number | undefined = humanWeaponHeldRise(
      AutoMovieEngineVector3.subtract(middle, shoulder),
      AutoMovieEngineVector3.scale(axis, -1),
      limit,
    );
    if (back !== undefined && back <= s.slide)
      return { ...support, offset: { ...offset, x: offset.x - back } };
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "gun",
      value: far(s.slide),
      feasible: { kind: "range", minimum: 0, maximum: limit, unit: "m" },
      reason: `the fore-end's nearest hold is ${far(s.slide).toFixed(3)} m from the ${other} shoulder, beyond the ${limit.toFixed(3)} m that arm holds at`,
      fix: "present a shorter weapon, or a handgun",
    });
  };
}
