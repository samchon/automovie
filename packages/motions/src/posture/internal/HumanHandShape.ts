import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "./preparePoseBones";
import { prepareHumanColliderPlacement } from "./prepareHumanColliderPlacement";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import type { HumanSideLabel } from "./HumanSideLabel";

/*
 * The finger joints of a hand shape, clinical degrees.
 * Parameter side: The hand.
 * Parameter form: The shape.
 * Returns: Angles for every finger and thumb segment of that hand.
 */
export function HumanHandShape(
  side: AutoMovieHumanSide,
  form: IAutoMovieMotionHumanHand.Shape,
): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
  // The position of rest on a finger whose zero is straight: the body's rest
  // pose no longer carries a curl of its own.
  const open: Finger =
    form === "relaxed" ? [35, 30, 20] : form === "fist" ? CURLED : [0, 0, 0];
  const others: Finger = form === "point" ? CURLED : open;
  const folded: boolean = form === "fist" || form === "point";
  // A flat hand lays the thumb in the palm's plane beside the forefinger:
  // the rig's rest thumb stands palmar of the knuckles' plane (its neutral
  // stops where its skin clears the hand's), and carrying it back by
  // `FLAT_THUMB` degrees of retroposition brings its tip to within 3 mm of
  // that plane on the small woman and the average man, so a palm laid flat
  // on a floor or a face does not sink its thumb. A bridge keeps the thumb
  // at that neutral, palmar of the knuckles and spread from the
  // forefinger, so it reaches the line beside the forefinger's tip.
  const metacarpal: number = form === "flat" ? FLAT_THUMB : 0;
  const proximal: number = folded ? 40 : form === "relaxed" ? 25 : 0;
  const distal: number = folded ? 50 : form === "relaxed" ? 25 : 0;
  return side === "left"
    ? {
        leftIndexProximal: [open[0], 0, 0],
        leftIndexIntermediate: [open[1], 0, 0],
        leftIndexDistal: [open[2], 0, 0],
        leftMiddleProximal: [others[0], 0, 0],
        leftMiddleIntermediate: [others[1], 0, 0],
        leftMiddleDistal: [others[2], 0, 0],
        leftRingProximal: [others[0], 0, 0],
        leftRingIntermediate: [others[1], 0, 0],
        leftRingDistal: [others[2], 0, 0],
        leftLittleProximal: [others[0], 0, 0],
        leftLittleIntermediate: [others[1], 0, 0],
        leftLittleDistal: [others[2], 0, 0],
        leftThumbMetacarpal: [metacarpal, 0, 0],
        leftThumbProximal: [proximal, 0, 0],
        leftThumbDistal: [distal, 0, 0],
      }
    : {
        rightIndexProximal: [open[0], 0, 0],
        rightIndexIntermediate: [open[1], 0, 0],
        rightIndexDistal: [open[2], 0, 0],
        rightMiddleProximal: [others[0], 0, 0],
        rightMiddleIntermediate: [others[1], 0, 0],
        rightMiddleDistal: [others[2], 0, 0],
        rightRingProximal: [others[0], 0, 0],
        rightRingIntermediate: [others[1], 0, 0],
        rightRingDistal: [others[2], 0, 0],
        rightLittleProximal: [others[0], 0, 0],
        rightLittleIntermediate: [others[1], 0, 0],
        rightLittleDistal: [others[2], 0, 0],
        rightThumbMetacarpal: [metacarpal, 0, 0],
        rightThumbProximal: [proximal, 0, 0],
        rightThumbDistal: [distal, 0, 0],
      };
}

/*
 * A finger's flexion at its three joints, degrees, from the knuckle on.
 */
type Finger = readonly [number, number, number];

/*
 * A finger curled into the fist.
 */
const CURLED: Finger = [85, 95, 90];

/*
 * The emblem shapes of Emblem, as data.
 */
export const HUMAN_HAND_SHAPE_EMBLEMS = [
  "thumbUp",
  "ok",
  "victory",
  "crossed",
  "count1",
  "count2",
  "count3",
  "count4",
  "count5",
  "snap",
  "quotes",
] as const satisfies readonly NonNullable<IAutoMovieMotionHumanHandShape.Emblem>[];

/*
 * The finger joints of an emblem shape, clinical degrees (every angle
 * provisional: set from the shape's description, no measured source read).
 * Parameter side: The hand.
 * Parameter form: The shape.
 * Returns: Angles for every finger and thumb segment of that hand.
 */
export function humanHandEmblem(
  side: AutoMovieHumanSide,
  form: IAutoMovieMotionHumanHandShape.Emblem,
): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
  const out: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = {};
  const digits: readonly string[] = ["Index", "Middle", "Ring", "Little"];

  // How many fingers stand straight, from the forefinger on.
  const straight: number =
    form === "thumbUp" || form === "snap"
      ? 0
      : form === "ok"
        ? 4
        : form === "victory" || form === "crossed" || form === "quotes"
          ? 2
          : form === "count5"
            ? 4
            : Number(form.slice(5));
  digits.forEach((digit: string, index: number): void => {
    const open: boolean = index < straight;
    for (const segment of ["Proximal", "Intermediate", "Distal"]) {
      const bone: AutoMovieHumanoidBone =
        `${side}${digit}${segment}` as AutoMovieHumanoidBone;

      // A spread or a crossing turns the two straight fingers' knuckles.
      const lean: number =
        segment !== "Proximal" || index > 1
          ? 0
          : (form === "victory" ? 10 : form === "crossed" ? -8 : 0) *
            (index === 0 ? -1 : 1);
      const hooked: number =
        form === "quotes" && open
          ? segment === "Proximal"
            ? 10
            : segment === "Intermediate"
              ? 70
              : 40
          : form === "ok" && index === 0
            ? segment === "Proximal"
              ? 60
              : segment === "Intermediate"
                ? 70
                : 30
            : form === "snap" && index === 1
              ? segment === "Distal"
                ? 20
                : 60
              : open
                ? 0
                : segment === "Proximal"
                  ? 85
                  : segment === "Intermediate"
                    ? 95
                    : 90;
      out[bone] = [hooked, lean, 0];
    }
  });

  // The thumb: straight for a thumbs up and a five, bent to the ring or the
  // middle finger's tip, folded over the fingers otherwise.
  const thumb: readonly [number, number] =
    form === "thumbUp" || form === "count5"
      ? [0, 0]
      : form === "ok" || form === "snap"
        ? [30, 25]
        : [40, 50];
  out[`${side}ThumbMetacarpal` as AutoMovieHumanoidBone] = [0, 0, 0];
  out[`${side}ThumbProximal` as AutoMovieHumanoidBone] = [thumb[0], 0, 0];
  out[`${side}ThumbDistal` as AutoMovieHumanoidBone] = [thumb[1], 0, 0];
  return out;
}

/*
 * A digit's own direction under a set of finger angles: from its first joint
 * (the knuckle of a finger, the thumb's middle joint) to its last, in the
 * hand's rest frame. A shape's straight digit does not lie along the hand's
 * own axes: the forefinger leans off the knuckle line toward the thumb, and a
 * straight thumb stands about 35 degrees off it, so a request that means a
 * digit to point somewhere aims this direction, not an axis of the hand.
 * Parameter body: The body, whose rig places the digit's joints.
 * Parameter side: The hand.
 * Parameter name: The digit: the thumb or the forefinger.
 * Returns: The reader of the unit direction at the finger angles, clinical
 * degrees by bone; a bone left out stands at rest.
 */
export function prepareHumanHandDigit(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  name: DigitName,
): (
  joints: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  >,
) => IAutoMovieVector3 {
  const hand: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const [proximal, distal]: readonly [number, number] =
    side === "left"
      ? name === "Thumb"
        ? [
            AutoMovieEngineBoneIndex.leftThumbProximal,
            AutoMovieEngineBoneIndex.leftThumbDistal,
          ]
        : [
            AutoMovieEngineBoneIndex.leftIndexProximal,
            AutoMovieEngineBoneIndex.leftIndexDistal,
          ]
      : name === "Thumb"
        ? [
            AutoMovieEngineBoneIndex.rightThumbProximal,
            AutoMovieEngineBoneIndex.rightThumbDistal,
          ]
        : [
            AutoMovieEngineBoneIndex.rightIndexProximal,
            AutoMovieEngineBoneIndex.rightIndexDistal,
          ];
  const posing: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  return (
    joints: Partial<
      Record<AutoMovieHumanoidBone, readonly [number, number, number]>
    >,
  ): IAutoMovieVector3 => {
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: (
      Object.entries(joints) as [
        AutoMovieHumanoidBone,
        readonly [number, number, number],
      ][]
    ).map(
      ([bone, a]: [
        AutoMovieHumanoidBone,
        readonly [number, number, number],
      ]): IAutoMovieJointPose => ({
        bone,
        flexion: a[0],
        abduction: a[1],
        twist: a[2],
      }),
    ),
  };
  const bones: IAutoMovieResolvedBones = posing(pose);
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(bones[hand]!.worldRotation),
      AutoMovieEngineVector3.subtract(
        bones[distal]!.worldPosition,
        bones[proximal]!.worldPosition,
      ),
    ),
  );
  };
}

/*
 * A hand's world rotation turned by the least rotation that points one of its
 * digits straight at the world's up or down: the digit's own direction
 * (`digit`) carried by the rotation is turned onto the vertical about their
 * common normal, so the hand keeps as much of its attitude as the aim
 * allows.
 * Parameter digit: The digit's own direction in the hand's rest frame (`digit`).
 * Parameter toward: Up or down.
 * Returns: The reader of the turned rotation at the hand's world rotation from
 * rest.
 */
export function prepareAimHumanHand(
  digit: IAutoMovieVector3,
  toward: AimToward,
): (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  const to: IAutoMovieVector3 = { x: 0, y: toward === "up" ? 1 : -1, z: 0 };
  return (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion => {
  const from: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(rotation, digit),
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
  const cos: number = Math.max(
    -1,
    Math.min(1, AutoMovieEngineVector3.dot(from, to)),
  );
  const arc: IAutoMovieQuaternion =
    AutoMovieEngineVector3.length(axis) > 1e-9
      ? AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
          (Math.atan2(AutoMovieEngineVector3.length(axis), cos) * 180) /
            Math.PI,
        )
      : cos > 0
        ? AutoMovieEngineQuaternion.identity()
        : AutoMovieEngineQuaternion.prepareAxisAngle(
            AutoMovieEngineVector3.cross(
              from,
              Math.abs(from.x) < 0.9
                ? { x: 1, y: 0, z: 0 }
                : { x: 0, y: 0, z: 1 },
            ),
          )(180);
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(arc, rotation),
  );
  };
}

/*
 * A digit's tip or pad frame from the wrist under a hand shape with its
 * fingers curled by a further flexion, in the hand's rest frame, by forward
 * kinematics of that hand alone: the frame a touch lays on its region when
 * its kind curls the fingers (`AutoMovieMotionHumanTouchForm`), as the hand
 * is displayed. A scratch's 30 degrees draw the index tip 76 mm back from
 * where it lies flat and turn its pad 90 degrees.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter form: The hand shape.
 * Parameter surface: The digit surface; the index fingertip when omitted.
 * Returns: The reader of the frame, its point measured from the wrist joint, at
 * the extra flexion of the fingers over the shape, degrees; the thumb keeps its
 * own.
 */
export function prepareHumanHandTip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  form: IAutoMovieMotionHumanHand.Shape,
  surface: IAutoMovieMotionHumanHand.DigitSurface = "indexTip",
): (curl: number) => IAutoMovieMotionHumanHand.IFrame {
  const thumbs: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = HumanHandShape(side, form);
  const shaped: readonly IShaped[] = Object.entries(thumbs).map(
    ([bone, a]): IShaped => ({
      bone: bone as AutoMovieHumanoidBone,
      flexion: a![0],
      abduction: a![1],
      twist: a![2],
      curls: !bone.includes("Thumb"),
    }),
  );
  const skeleton: string = body.skeleton.id;
  const Side: HumanSideLabel = side === "left" ? "Left" : "Right";
  const region: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[`${surface}${Side}` as AutoMovieHumanoidRegion];
  const { normal: forward }: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[`palm${Side}` as AutoMovieHumanoidSocket];
  const rides: number = AutoMovieEngineBoneIndex[region.bone];
  const wrist: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      region,
    );
  const padOf: ReturnType<typeof preparePadOf> | undefined = surface.endsWith(
    "Pad",
  )
    ? preparePadOf(body, region.bone)
    : undefined;
  const posing: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  return (curl: number): IAutoMovieMotionHumanHand.IFrame => {
  const bones: IAutoMovieResolvedBones = posing({
    skeleton,
    root: null,
    joints: shaped.map(
      ({ bone, flexion, abduction, twist, curls }: IShaped) => ({
        bone,
        flexion: flexion + (curls ? curl : 0),
        abduction,
        twist,
      }),
    ),
  });
  const placed: ReturnType<typeof place> = place(bones[rides]!);
  // A pad is where its digit bears on a surface it lies on: the point of
  // the digit's own collider farthest along the pad's outward normal, the
  // point a support facing the pad meets, read from the posed digit as the
  // colliders place it (`HumanColliders`), so the pad a goal lays on a
  // surface and the collider the floor and contact audits read are one
  // geometry. The surface table's point lies on the modelled skin, which a
  // digit's collider does not follow.
  const point: IAutoMovieVector3 =
    padOf === undefined ? placed.point : padOf(bones, placed);
  const hand: IAutoMovieResolvedBone = bones[wrist]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.worldRotation,
  );
  return {
    point: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, hand.worldPosition),
    ),
    normal: AutoMovieEngineQuaternion.rotateVector(inverse, placed.normal),
    forward,
  };
  };
}

/*
 * A shape's joint, clinical degrees, and whether a curl flexes it.
 */
interface IShaped {
  bone: AutoMovieHumanoidBone;
  flexion: number;
  abduction: number;
  twist: number;
  curls: boolean;
}

/*
 * A digit pad's point: the support of the digit's collider along the pad's
 * outward normal (`physicalShapeSurfaceAnchor`), the shape that reaches
 * farthest along it where the bone carries more than one; the surface table's
 * point where the bone carries no collider.
 * Parameter body: The body.
 * Parameter bone: The digit bone the pad rides.
 * Returns: The reader of the pad's point, world metres, at the posed hand's
 * bones and the pad's surface frame on the posed bone, world metres.
 */
function preparePadOf(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): (
  bones: IAutoMovieResolvedBones,
  placed: Pick<IAutoMovieHumanoidSurfaces.IPlaceResult, "point" | "normal">,
) => IAutoMovieVector3 {
  const rides: number = AutoMovieEngineBoneIndex[bone];
  const place: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced[] = prepareHumanColliderPlacement(body);
  // The support readers of the shapes of the bone's segments, in their order.
  const anchors: readonly ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
  >[] = body.colliders.segments.flatMap(
    (segment): ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
    >[] =>
      segment.bone !== bone
        ? []
        : segment.shapes.map((shape) =>
            AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(shape),
          ),
  );
  return (
    bones: IAutoMovieResolvedBones,
    placed: Pick<IAutoMovieHumanoidSurfaces.IPlaceResult, "point" | "normal">,
  ): IAutoMovieVector3 => {
  let best: IAutoMovieVector3 = placed.point;
  let reach: number = -Infinity;
  const only: (IAutoMovieResolvedBone | undefined)[] = [];
  only[rides] = bones[rides];
  let next: number = 0;
  for (const collider of place(only)) {
    if (collider.bone !== bone) continue;
    const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(collider.pose.rotation),
      placed.normal,
    );
    for (let i: number = 0; i < collider.shapes.length; ++i) {
      const anchor: IAutoMovieVector3 = anchors[next++]!(
        collider.pose,
        outward,
      ).point;
      const along: number = AutoMovieEngineVector3.dot(anchor, placed.normal);
      if (along > reach) {
        reach = along;
        best = anchor;
      }
    }
  }
  return best;
  };
}

/*
 * The flat hand's thumb carpometacarpal flexion, degrees: the retroposition
 * that lays the rest thumb in the palm's plane (measured on the rig: the thumb
 * tip 22-26 mm palmar of the knuckles' plane at 0, 3 mm at this angle), inside
 * the joint's admitted -25 (`AutoMovieEngineDefaultHumanoidRom`).
 */
const FLAT_THUMB: number = -25;

/*
 * The alternatives of `AimToward`'s site.
 */
type AimToward = "up" | "down";


/*
 * The alternatives of `DigitName`'s site.
 */
type DigitName = "Thumb" | "Index";
