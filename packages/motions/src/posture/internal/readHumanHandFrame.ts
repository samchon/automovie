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

/** Bind the surface's geometry and the bones that carry it. */
export function prepareReadHumanHandFrame(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  offset: () => IAutoMovieMotionHumanHand.IFrame,
  digital: boolean,
): IHumanHandFrameRead {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const wrist: number = AutoMovieEngineBoneIndex[hand];
  if (!digital) {
    const local: IAutoMovieMotionHumanHand.IFrame = offset();
    const point = prepareWorldPoint(local.point);
    const normal = prepareTurn(local.normal);
    const forward = prepareTurn(local.forward);
    return {
      requiredBones: () => [hand],
      read: (bones: Bones): IAutoMovieMotionHumanHand.IFrame => {
        const posed: WorldBone = bones[wrist]!;
        return {
          point: point(posed.worldPosition, posed.worldRotation),
          normal: normal(posed.worldRotation),
          forward: forward(posed.worldRotation),
        };
      },
    };
  }
  const actual: IAutoMovieHumanoidSurfaces.IFrame = region(body, side, surface);
  const bone: AutoMovieHumanoidBone = actual.bone;
  const digit: number = AutoMovieEngineBoneIndex[bone];
  const missing: AutoMovieHumanoidBone | undefined =
    body.rest[digit] === undefined
      ? bone
      : body.rest[wrist] === undefined
        ? hand
        : undefined;
  if (missing !== undefined)
    throw new TypeError(`Cannot prepare ${side} ${surface}: missing ${missing} bone`);
  const place =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      actual,
    );
  const palm: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
  const forward = prepareTurn(palm.normal);
  return {
    requiredBones: () => requiredBones(hand, bone),
    read: (bones: Bones): IAutoMovieMotionHumanHand.IFrame => ({
      ...place(bones[digit]!),
      forward: forward(bones[wrist]!.worldRotation),
    }),
  };
}

/** The fixed demand and projection for one surface. */
interface IHumanHandFrameRead {
  requiredBones(): readonly AutoMovieHumanoidBone[];
  read(bones: Bones): IAutoMovieMotionHumanHand.IFrame;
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

/** Bind the local point of a surface carried by the hand bone. */
export function prepareHumanHandFramePoint(
  side: AutoMovieHumanSide,
  offset: () => IAutoMovieMotionHumanHand.IFrame,
): (bones: Bones) => IAutoMovieVector3 {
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

/** List the hand and any additional bone that carries a digit region. */
export function humanHandFrameBones(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  digital: boolean,
): readonly AutoMovieHumanoidBone[] {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  return digital ? requiredBones(hand, region(body, side, surface).bone) : [hand];
}

/** Include the hand's slot only once if it also carries the region. */
function requiredBones(
  hand: AutoMovieHumanoidBone,
  digit: AutoMovieHumanoidBone,
): readonly AutoMovieHumanoidBone[] {
  return digit === hand ? [hand] : [hand, digit];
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
  const key =
    `${surface}${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion;
  const frame: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    body.surfaces.regions[key];
  if (frame === undefined)
    throw new TypeError(
      `Cannot prepare ${side} ${surface}: missing region ${key}`,
    );
  return frame;
}
