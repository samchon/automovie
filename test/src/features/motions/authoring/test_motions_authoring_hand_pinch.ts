import {
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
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
  IAutoMovieMotionHumanHand,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanHand } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanHand";
import { humanGripBones } from "../../../../../packages/motions/src/compose/internal/humanGripBones";
import { humanGripChain } from "../../../../../packages/motions/src/compose/internal/humanGripChain";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { prepareHumanCollidersPlaced } from "../../../../../packages/motions/src/posture/internal/prepareHumanCollidersPlaced";

/**
 * `AutoMovieMotionHumanHand.pinch` opposes the thumb and index pads across a
 * box's x faces, places the box on them and takes a resting box above its
 * support.
 *
 * Scenarios:
 *
 * 1. Over two bodies, both hands and four widths (2, 8, 16 and 24 mm), pinch a
 *    box in the air: each pad lies on its x face within the contact tolerance,
 *    faces against that face within the tilt at which the face still touches
 *    the pad itself, and the two hands' results mirror each other.
 * 2. The same call twice gives the same result.
 * 3. Pinch a 16 mm cube resting on its −y face: every hand collider lies the
 *    contact tolerance above that face, the pads stay on the x faces, and the
 *    box is lowered within the pinch by no more than the faces allow.
 * 4. Two faces 3 mm apart give the pads' midpoint and axis and no box.
 * 5. A 70 mm width refuses on `item`; a support face along x refuses on
 *    `support`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the pinch's contacts, its mirror and determinism relations and its refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Pinches stored bodies' hands through the public owner and reads the displayed pad regions and the hand's placed colliders.
 * @evidence contracts/development/testing.md#independent-expectations Two pads on parallel faces lie on them and face against their normals; a pad tilted by an angle from its face meets it at the distal radius times the angle's sine from the pad, so the pad itself touches only within the arcsine of the 1 mm contact tolerance over that radius; the mirror of a left pinch is the right one (x negated in the hand's rest frame); a hand above a plane by the tolerance has its lowest collider point that far along the plane's normal.
 */
export async function test_motions_authoring_hand_pinch(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    for (const width of [0.002, 0.008, 0.016, 0.024]) {
      const box: IAutoMoviePhysicalShapeBox = cube(width);
      const left: IAutoMovieMotionHumanHand.IPinched =
        AutoMovieMotionHumanHand.pinch(body, {
          side: "left",
          item: { type: "box", box },
        });
      const right: IAutoMovieMotionHumanHand.IPinched =
        AutoMovieMotionHumanHand.pinch(body, {
          side: "right",
          item: { type: "box", box },
        });
      for (const [side, pinched] of [
        ["left", left],
        ["right", right],
      ] as const)
        onFaces(`${name} ${side} ${width * 1000} mm`, body, side, box, pinched);
      // The rest body is symmetric about x = 0, so the right box's world
      // centre is the left one's mirror.
      TestValidator.predicate(
        `${name} ${width * 1000} mm: the right pinch mirrors the left`,
        vclose(
          boxFrame("right", posedBones(body, right), right, box).position,
          mirror(boxFrame("left", posedBones(body, left), left, box).position),
          CONTACT,
        ),
      );
    }
    const again: IAutoMovieMotionHumanHand.IPinched =
      AutoMovieMotionHumanHand.pinch(body, {
        side: "right",
        item: { type: "box", box: cube(0.016) },
      });
    const first: IAutoMovieMotionHumanHand.IPinched =
      AutoMovieMotionHumanHand.pinch(body, {
        side: "right",
        item: { type: "box", box: cube(0.016) },
      });
    TestValidator.predicate(
      `${name}: the pinch is deterministic`,
      JSON.stringify(first) === JSON.stringify(again),
    );

    // Two faces 3 mm apart: the pads' midpoint and line, and no box.
    for (const side of ["left", "right"] as const) {
      const tab: IAutoMovieMotionHumanHand.IPinched =
        AutoMovieMotionHumanHand.pinch(body, {
          side,
          item: { type: "width", width: 0.003 },
        });
      const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        posedBones(body, tab);
      const wrist: IAutoMovieResolvedBone = bones.get(`${side}Hand`)!;
      const thumb: IPad = padOf(body, bones, side, "thumb");
      const index: IPad = padOf(body, bones, side, "index");
      const between: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        thumb.point,
        index.point,
      );
      TestValidator.predicate(
        `${name} ${side} on a 3 mm tab: the pads 3 mm apart along the axis, no box`,
        tab.item === undefined &&
          nclose(AutoMovieEngineVector3.length(between), 0.003, CONTACT) &&
          vclose(
            AutoMovieEngineQuaternion.rotateVector(wrist.worldRotation, tab.axis),
            AutoMovieEngineVector3.normalize(between),
            0.02,
          ) &&
          vclose(
            AutoMovieEngineVector3.add(
              wrist.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(
                wrist.worldRotation,
                tab.contact,
              ),
            ),
            AutoMovieEngineVector3.lerp(thumb.point, index.point, 0.5),
            CONTACT,
          ),
      );
    }

    // A cube resting on its −y face.
    const resting: IAutoMovieMotionHumanHand.IPlane = {
      point: { x: 0, y: -0.008, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
    };
    for (const side of ["left", "right"] as const) {
      const box: IAutoMoviePhysicalShapeBox = cube(0.016);
      const pinched: IAutoMovieMotionHumanHand.IPinched =
        AutoMovieMotionHumanHand.pinch(body, {
          side,
          item: { type: "box", box, support: resting },
        });
      const tag: string = `${name} ${side} on a support`;
      onFaces(tag, body, side, box, pinched);
      const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        posedBones(body, pinched);
      const shape: IAutoMovieRigidTransform = boxFrame(side, bones, pinched, box);
      const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        shape.rotation,
        resting.normal,
      );
      const plane: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.add(
          shape.position,
          AutoMovieEngineQuaternion.rotateVector(shape.rotation, resting.point),
        ),
        up,
      );
      let lowest: number = Infinity;
      for (const placed of prepareHumanCollidersPlaced(
        body,
        handBones(side),
      )(bones))
        for (const solid of placed.shapes)
          lowest = Math.min(
            lowest,
            AutoMovieEnginePhysics.physicalShapeSpan(placed.pose, solid, up)[0],
          );
      TestValidator.predicate(
        `${tag}: every hand collider clears the support by the tolerance (${((lowest - plane) * 1000).toFixed(3)} mm)`,
        lowest - plane >= CONTACT - EPSILON,
      );
    }

    TestValidator.equals(
      `${name}: a 70 mm width refuses on the item`,
      refusal(
        (): unknown =>
          AutoMovieMotionHumanHand.pinch(body, {
            side: "right",
            item: { type: "box", box: cube(0.07) },
          }),
      ),
      ["affordance", "item"],
    );
    TestValidator.equals(
      `${name}: a support on a pinched face refuses on the support`,
      refusal(
        (): unknown =>
          AutoMovieMotionHumanHand.pinch(body, {
            side: "right",
            item: {
              type: "box",
              box: cube(0.016),
              support: {
                point: { x: -0.008, y: 0, z: 0 },
                normal: { x: 1, y: 0, z: 0 },
              },
            },
          }),
      ),
      ["parameter", "support"],
    );
  }
}

/* Each pad on its x face and facing against it. */
function onFaces(
  tag: string,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  box: IAutoMoviePhysicalShapeBox,
  pinched: IAutoMovieMotionHumanHand.IPinched,
): void {
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    posedBones(body, pinched);
  const shape: IAutoMovieRigidTransform = boxFrame(side, bones, pinched, box);
  const x: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    shape.rotation,
    { x: 1, y: 0, z: 0 },
  );
  for (const [digit, sign] of [
    ["thumb", 1],
    ["index", -1],
  ] as const) {
    const pad: IPad = padOf(body, bones, side, digit);
    const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(x, sign);
    const height: number =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(pad.point, shape.position),
        outward,
      ) - box.halfExtents.x;
    const limit: number = Math.cos(Math.asin(CONTACT / pad.radius));
    TestValidator.predicate(
      `${tag}: the ${digit} pad lies on its face (${(height * 1000).toFixed(3)} mm)`,
      nclose(height, 0, CONTACT),
    );
    TestValidator.predicate(
      `${tag}: the ${digit} pad faces against its face`,
      -AutoMovieEngineVector3.dot(pad.normal, outward) >= limit,
    );
  }
}

interface IPad {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  radius: number;
}

function padOf(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  side: AutoMovieHumanSide,
  digit: "thumb" | "index",
): IPad {
  const region: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[
      `${digit}Pad${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion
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
    radius: humanGripChain(body, side, digit === "thumb" ? "Thumb" : "Index")
      .radii[2],
  };
}

function posedBones(
  body: IAutoMovieMotionHumanBody,
  pinched: IAutoMovieMotionHumanHand.IPinched,
): ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  return poseBones(body, {
    skeleton: body.skeleton.id,
    root: null,
    joints: (Object.keys(pinched.joints) as AutoMovieHumanoidBone[]).map(
      (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
        const [flexion, abduction, twist] = pinched.joints[bone]!;
        return { bone, flexion, abduction, twist };
      },
    ),
  });
}

/* The box's own world frame: the wrist, the item, then the box's placement. */
function boxFrame(
  side: AutoMovieHumanSide,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  pinched: IAutoMovieMotionHumanHand.IPinched,
  box: IAutoMoviePhysicalShapeBox,
): IAutoMovieRigidTransform {
  const wrist: IAutoMovieResolvedBone = bones.get(`${side}Hand`)!;
  const item: IAutoMovieRigidTransform = compose(
    { position: wrist.worldPosition, rotation: wrist.worldRotation },
    pinched.item!,
  );
  return compose(item, box.transform);
}

function compose(
  parent: IAutoMovieRigidTransform,
  local: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.add(
      parent.position,
      AutoMovieEngineQuaternion.rotateVector(parent.rotation, local.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(parent.rotation, local.rotation),
  };
}

function handBones(side: AutoMovieHumanSide): ReadonlySet<AutoMovieHumanoidBone> {
  return new Set<AutoMovieHumanoidBone>([
    `${side}Hand`,
    ...(["Thumb", "Index", "Middle", "Ring", "Little"] as const).flatMap(
      (digit: "Thumb" | "Index" | "Middle" | "Ring" | "Little"): AutoMovieHumanoidBone[] =>
        humanGripBones(side, digit),
    ),
  ]);
}

function mirror(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: -v.x, y: v.y, z: v.z };
}

/* The kind and axis of the refusal a call throws; null when it returns. */
function refusal(run: () => unknown): readonly [string, string] | null {
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return refused === null ? null : [refused.kind, refused.axis];
}

function cube(width: number): IAutoMoviePhysicalShapeBox {
  return {
    id: "item",
    kind: "box",
    material: "wood",
    halfExtents: { x: width / 2, y: 0.008, z: 0.008 },
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

/* The contact tolerance, metres. */
const CONTACT: number = 0.001;
/* Rounding of the closed-form clearance, metres. */
const EPSILON: number = 1e-9;
