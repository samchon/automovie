import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { HumanWorldFrameKey } from "./HumanWorldFrameKey";

/*
 * Read a hand surface using its actual body-declared digit region bone.
 * HumanHand owns surface classification and local offset construction.
 */
export function prepareReadHumanHandFrame(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  offset: () => IAutoMovieMotionHumanHand.IFrame,
  digital: boolean,
): (bones: Bones) => IAutoMovieMotionHumanHand.IFrame {
  const wrist: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const held = holdOffset(offset);
  if ("refused" in held)
    return (): IAutoMovieMotionHumanHand.IFrame => {
      throw held.refused;
    };
  const { local } = held;
  const normal = prepareTurn(local.normal);
  const forward = prepareTurn(local.forward);
  if (!digital) {
    const point = prepareWorldPoint(local.point);
    return (bones: Bones): IAutoMovieMotionHumanHand.IFrame => {
      const hand: WorldBone = bones[wrist]!;
      return {
        point: point(hand.worldPosition, hand.worldRotation),
        normal: normal(hand.worldRotation),
        forward: forward(hand.worldRotation),
      };
    };
  }
  const actual: IAutoMovieHumanoidSurfaces.IFrame = region(body, side, surface);
  const digit: number = AutoMovieEngineBoneIndex[actual.bone];
  return (bones: Bones): IAutoMovieMotionHumanHand.IFrame => {
    const placed: ReturnType<
      typeof AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace
    > = AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      actual,
      bones[digit]!,
    );
    return {
      point: placed.point,
      normal: placed.normal,
      forward: forward(bones[wrist]!.worldRotation),
    };
  };
}

/*
 * A surface's offset on the hand, or its refusal, which the reads throw.
 */
function holdOffset(
  offset: () => IAutoMovieMotionHumanHand.IFrame,
): { local: IAutoMovieMotionHumanHand.IFrame } | { refused: unknown } {
  try {
    return { local: offset() };
  } catch (refused) {
    return { refused };
  }
}

/*
 * A direction of the hand's frame under its turn.
 */
function prepareTurn(
  v: IAutoMovieVector3,
): (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 {
  return (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(rotation, v);
}

/*
 * Prepare a point-only read for fixed admitted body/side/surface/form
 * geometry: each actual bones map produces one fresh world point through the
 * same cold numerical owner. No normal/forward world rotations run. Digital
 * surfaces retain the complete original frame path, including the actual
 * region's custom bone and hand-forward behavior. Release this fixed
 * local-point reader with its owner; it keeps no pose, bones map, queried time,
 * world point or result history.
 */
export function prepareHumanHandFramePoint(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  offset: () => IAutoMovieMotionHumanHand.IFrame,
  digital: boolean,
): (bones: Bones) => IAutoMovieVector3 {
  if (digital) {
    const frame = prepareReadHumanHandFrame(body, side, surface, offset, true);
    return (bones: Bones): IAutoMovieVector3 => frame(bones).point;
  }
  const wrist: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const held = holdOffset(offset);
  if ("refused" in held)
    return (): IAutoMovieVector3 => {
      throw held.refused;
    };
  const point = prepareWorldPoint({ ...held.local.point });
  return (bones: Bones): IAutoMovieVector3 => {
    const hand: WorldBone = bones[wrist]!;
    return point(hand.worldPosition, hand.worldRotation);
  };
}

/*
 * Request precisely the frames the same surface read consumes.
 *
 * The boolean is HumanHand.digital's result for this surface; output is a
 * fresh set containing hand and any actual digital-region bone. The returned
 * dependency names mirror the numerical frame reader's actual map lookups.
 * One hand insertion and the same optional region lookup avoid duplicating
 * region-bone policy in consumers. No pose, guessed distal bone, default
 * region or unrelated body frame substitutes for declared geometry. Constant
 * lookup and at most two set entries without FK or a body traversal. The
 * query coordinates no retained work. Returns a fresh caller-owned set and
 * retains no body or metadata.
 */
export function humanHandFrameBones(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  digital: boolean,
): readonly AutoMovieHumanoidBone[] {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const digit: AutoMovieHumanoidBone = region(body, side, surface).bone;
  return digital && digit !== hand ? [hand, digit] : [hand];
}

/*
 * Current rigid world frames read by both complete and point-only hand queries.
 */
type Bones = readonly (WorldBone | undefined)[];

/*
 * The two current world transform values used by hand-surface seating.
 */
type WorldBone = Pick<IAutoMovieResolvedBone, HumanWorldFrameKey>;

/*
 * Preserve cold point arithmetic.
 */
function prepareWorldPoint(
  point: IAutoMovieVector3,
): (
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  return (
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      position,
      AutoMovieEngineQuaternion.rotateVector(rotation, point),
    );
}

/*
 * Preserve the original body-owned digital surface key and its actual bone.
 */
function region(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
): IAutoMovieHumanoidSurfaces.IFrame {
  return body.surfaces.regions[
    `${surface}${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion
  ];
}
