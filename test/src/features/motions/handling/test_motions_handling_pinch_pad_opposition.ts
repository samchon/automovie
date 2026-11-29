import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { FamilyCaseKit } from "../../../../../packages/motions/src/executable/cases/FamilyCaseKit";
import { HumanGrip } from "../../../../../packages/motions/src/handling/internal/HumanGrip";
import { prepareZipperPinch } from "../../../../../packages/motions/src/handling/internal/prepareZipperPinch";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The precision pinch's seed opposes the thumb and index pads along one axis.
 *
 * Scenarios:
 *
 * 1. Seed each hand's pinch on a 2 mm tab and on a 16 mm box
 *    (`prepareZipperPinch`).
 * 2. Pose the seed's joints and read the thumb and index pads as the body
 *    places them.
 * 3. The two pad normals oppose each other and each lies along the line
 *    between the pads, the pads lie the width apart, and the seed's contact
 *    and axis are that midpoint and that line in the wrist's frame.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the pad-opposition seed, its two widths and the readings it must keep.
 * @evidence contracts/development/testing.md#behavioral-verification Seeds the product's pinch on a stored body's hands and reads its displayed pad regions.
 * @evidence contracts/development/testing.md#independent-expectations Two pads on the parallel faces of an item of the width oppose along the faces' common normal, the width apart; a pad tilted by an angle from its face meets it at the distal radius times the angle's sine from the pad, so the pad itself touches only within the arcsine of the 1 mm contact tolerance over that radius.
 */
export function test_motions_handling_pinch_pad_opposition(): void {
  const { body } = FamilyCaseKit.body("m-average");
  for (const side of ["left", "right"] as const)
    for (const width of [0.002, 0.016]) {
      const seed: ReturnType<typeof prepareZipperPinch> = prepareZipperPinch(
        body,
        side,
        width,
      );
      const pose: IAutoMoviePose = {
        skeleton: body.skeleton.id,
        root: null,
        joints: (Object.keys(seed.joints) as AutoMovieHumanoidBone[]).map(
          (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
            const [flexion, abduction, twist] = seed.joints[bone]!;
            return { bone, flexion, abduction, twist };
          },
        ),
      };
      const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        poseBones(body, pose);
      const thumb: IPad = pad(body, bones, side, "Thumb");
      const index: IPad = pad(body, bones, side, "Index");
      const between: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        thumb.point,
        index.point,
      );
      const apart: number = AutoMovieEngineVector3.length(between);
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        between,
        1 / apart,
      );
      const limit: number = Math.cos(
        Math.asin(CONTACT / Math.max(thumb.radius, index.radius)),
      );
      const tag: string = `${side} ${width * 1000} mm`;
      TestValidator.predicate(
        `${tag}: pads oppose`,
        -AutoMovieEngineVector3.dot(thumb.normal, index.normal) >= limit,
      );
      TestValidator.predicate(
        `${tag}: the index pad faces the thumb along the axis`,
        AutoMovieEngineVector3.dot(index.normal, axis) >= limit,
      );
      TestValidator.predicate(
        `${tag}: the thumb pad faces the index along the axis`,
        -AutoMovieEngineVector3.dot(thumb.normal, axis) >= limit,
      );
      TestValidator.predicate(
        `${tag}: pads the width apart`,
        nclose(apart, width, CONTACT),
      );
      const wrist: IAutoMovieResolvedBone = bones.get(`${side}Hand`)!;
      const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(wrist.worldRotation);
      TestValidator.predicate(
        `${tag}: the seed's contact is the pads' midpoint`,
        vclose(
          seed.contact,
          AutoMovieEngineQuaternion.rotateVector(
            unturn,
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.lerp(thumb.point, index.point, 0.5),
              wrist.worldPosition,
            ),
          ),
          CONTACT,
        ),
      );
      TestValidator.predicate(
        `${tag}: the seed's axis runs from the index pad to the thumb pad`,
        AutoMovieEngineVector3.dot(
          seed.normal,
          AutoMovieEngineQuaternion.rotateVector(unturn, axis),
        ) >= limit,
      );
    }
}

interface IPad {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  radius: number;
}

function pad(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  side: AutoMovieHumanSide,
  digit: "Thumb" | "Index",
): IPad {
  const region: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions[
    `${digit.toLowerCase()}Pad${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion
  ];
  const placed: ReturnType<
    typeof AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
    region,
    bones.get(region.bone)!,
  );
  return {
    point: placed.point,
    normal: AutoMovieEngineVector3.normalize(placed.normal),
    radius: HumanGrip.chain(body, side, digit).radii[2],
  };
}

const CONTACT: number = 0.001;
