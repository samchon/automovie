import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanMountedFrameContact } from "./prepareHumanMountedFrameContact";

/**
 * Where a figure's held contacts are at a film second, in the carrier frame
 * then: the points the hands must keep in reach.
 * Parameter support: The carrier.
 * Parameter figure: The figure.
 * Returns: A reader of the carrier frame at the second and film seconds,
 * giving each holding hand's contact point, in the carrier frame.
 */
export function prepareHumanMountedPathsGrips(
  support: IAutoMovieMotionHumanPropReader,
  figure: IAutoMovieMotionHumanMounted.IFigure,
): (
  now: IAutoMovieRigidTransform,
  t: number,
) => Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> {
  const left: string | undefined = figure.supports?.leftHand;
  const right: string | undefined = figure.supports?.rightHand;
  const leftContact =
    left === undefined
      ? undefined
      : prepareHumanMountedFrameContact(support, left);
  const rightContact =
    right === undefined
      ? undefined
      : prepareHumanMountedFrameContact(support, right);
  return (
    now: IAutoMovieRigidTransform,
    t: number,
  ): Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> => {
    const out: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
    const back = (
      contact: (t: number) => IAutoMovieVector3,
    ): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(now.rotation),
        AutoMovieEngineVector3.subtract(contact(t), now.position),
      );
    if (leftContact !== undefined) out.left = back(leftContact);
    if (rightContact !== undefined) out.right = back(rightContact);
    return out;
  };
}
