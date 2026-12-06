import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/** Absolute bound for the closed-form checks, above rotation roundoff. */
const EPSILON: number = 1e-9;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER_ROLL: IAutoMovieQuaternion = {
  x: Math.SQRT1_2,
  y: 0,
  z: 0,
  w: Math.SQRT1_2,
};
const EIGHTH_ROLL: IAutoMovieQuaternion = {
  x: Math.sin(Math.PI / 8),
  y: 0,
  z: 0,
  w: Math.cos(Math.PI / 8),
};

/**
 * Verify the rigid prop fit and the displayed grip frames it consumes.
 *
 * Scenarios
 *
 * 1. Aligned hands center a bar on their midpoint with no rotation.
 * 2. Crossed axes align the bar's +X with world +Z.
 * 3. Swapped hands reverse the bar's +X and keep its up.
 * 4. A quarter roll in one hand produces an eighth roll in the bar.
 * 5. Unequal spacing and rotated offsets preserve the rigid midpoint.
 * 6. Coincident hands retain the blended turn.
 * 7. Perpendicular 10 µm lines still turn the bar by a quarter.
 * 8. A collapsed prop-local line retains the blended turn.
 * 9. A worn bone takes precedence over a supplied hand side.
 * 10. Editing a grip frame leaves later reads of either pose intact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases cover alignment, roll, off-center contacts, a degenerate socket line and both grip frame variants.
 * @evidence contracts/development/testing.md#behavioral-verification Public prepareHeld replays the first hand pose and snapshots its offsets. Public prepareGrip reads sparse canonical slots, including a later pose for the worn attachment.
 * @evidence contracts/development/testing.md#independent-expectations A quarter roll maps (x,y,z) to (x,-z,y) before adding the bone origin. A worn frame uses the bone's origin and rotation directly. Rotated offsets put the contacts at (0.2,0.2,0) and (1,0.2,0), so their midpoint requires world origin (-0.6,1,-0.2). A negative quarter yaw maps +X to +Z regardless of line length.
 */
export async function test_motions_perform_prop_hold(): Promise<void> {
  const leftHand: IAutoMovieVector3 = { x: -0.3, y: 1, z: 0 };
  const rightHand: IAutoMovieVector3 = { x: 0.3, y: 1, z: 0 };
  const middle: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const bar: ReturnType<typeof AutoMovieMotionHumanObject.prepareHeld> =
    AutoMovieMotionHumanObject.prepareHeld(offset(-0.3), offset(0.3));
  const yaw: IAutoMovieQuaternion = {
    x: 0,
    y: -Math.SQRT1_2,
    z: 0,
    w: Math.SQRT1_2,
  };

  expectFrame(
    "aligned hands center the bar",
    bar(hand(leftHand), hand(rightHand)),
    middle,
    IDENTITY,
  );
  expectFrame(
    "crossed axes turn +X to +Z",
    bar(hand({ x: 0, y: 1, z: -0.3 }), hand({ x: 0, y: 1, z: 0.3 })),
    middle,
    yaw,
  );
  expectFrame(
    "swapped hands turn the bar about +Y",
    bar(hand(rightHand), hand(leftHand)),
    middle,
    { x: 0, y: 1, z: 0, w: 0 },
  );
  expectFrame(
    "one hand contributes half its roll",
    bar(hand(leftHand), hand(rightHand, QUARTER_ROLL)),
    middle,
    EIGHTH_ROLL,
  );
  expectFrame(
    "coincident hands keep the blended turn",
    bar(hand(middle), hand(middle, QUARTER_ROLL)),
    middle,
    EIGHTH_ROLL,
  );
  expectFrame(
    "the same poses give the same fit after other reads",
    bar(hand(leftHand), hand(rightHand)),
    middle,
    IDENTITY,
  );

  const a: IAutoMovieRigidTransform = {
    position: { x: -0.2, y: 0, z: -0.2 },
    rotation: { ...QUARTER_ROLL },
  };
  const b: IAutoMovieRigidTransform = {
    position: { x: -1, y: 0, z: -0.2 },
    rotation: { ...QUARTER_ROLL },
  };
  const unequal: ReturnType<typeof AutoMovieMotionHumanObject.prepareHeld> =
    AutoMovieMotionHumanObject.prepareHeld(a, b);
  a.position.x = 5;
  b.rotation.x = 0;
  const shifted: IAutoMovieRigidTransform = unequal(
    hand(leftHand),
    hand(rightHand),
  );
  expectFrame(
    "the unequal-spacing fit owns its rotated offsets",
    shifted,
    { x: -0.6, y: 1, z: -0.2 },
    QUARTER_ROLL,
  );
  TestValidator.predicate(
    "rigid grip spacing leaves equal gaps on the socket line",
    nclose(shifted.position.x + 0.2 - leftHand.x, -0.1, EPSILON) &&
      nclose(shifted.position.x + 1 - rightHand.x, 0.1, EPSILON),
  );

  const tiny: number = 5e-6;
  const tinyFit: ReturnType<typeof AutoMovieMotionHumanObject.prepareHeld> =
    AutoMovieMotionHumanObject.prepareHeld(offset(-tiny), offset(tiny));
  expectFrame(
    "perpendicular 10 micrometre spans turn a quarter",
    tinyFit(hand({ x: 0, y: 1, z: -tiny }), hand({ x: 0, y: 1, z: tiny })),
    middle,
    yaw,
  );
  const collapsed: ReturnType<typeof AutoMovieMotionHumanObject.prepareHeld> =
    AutoMovieMotionHumanObject.prepareHeld(offset(0.2), offset(0.2));
  expectFrame(
    "a collapsed local line keeps the implied rotation",
    collapsed(
      hand({ x: 0, y: 1, z: -0.3 }),
      hand({ x: 0, y: 1, z: 0.3 }, QUARTER_ROLL),
    ),
    { x: -0.2, y: 1, z: 0 },
    EIGHTH_ROLL,
  );
  checkGripFrames(await humanFixtureBody("m-average"));
}

/** Read hand sockets and worn bones into fresh world frames. */
function checkGripFrames(body: IAutoMovieMotionHumanBody): void {
  const { gripLeft, gripRight } = body.surfaces.sockets;
  const worn: ReturnType<typeof AutoMovieMotionHumanObject.prepareGrip> =
    AutoMovieMotionHumanObject.prepareGrip(body, {
      side: "right",
      bone: "head",
    });
  const left: ReturnType<typeof AutoMovieMotionHumanObject.prepareGrip> =
    AutoMovieMotionHumanObject.prepareGrip(body, { side: "left" });
  const right: ReturnType<typeof AutoMovieMotionHumanObject.prepareGrip> =
    AutoMovieMotionHumanObject.prepareGrip(body, { side: "right" });
  const head: IAutoMovieVector3 = { x: 0, y: 1, z: 2 };
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  bones[AutoMovieEngineBoneIndex.head] = bone("head", head, QUARTER_ROLL);
  bones[AutoMovieEngineBoneIndex[gripLeft.bone]] = bone(
    gripLeft.bone,
    { x: -1, y: 2, z: 3 },
    QUARTER_ROLL,
  );
  bones[AutoMovieEngineBoneIndex[gripRight.bone]] = bone(
    gripRight.bone,
    { x: 1, y: 3, z: 4 },
    QUARTER_ROLL,
  );
  const wornFrame: IAutoMovieRigidTransform = worn(bones);
  expectFrame("worn bone", wornFrame, head, QUARTER_ROLL);
  wornFrame.position.y = 5;
  wornFrame.rotation.w = 0;
  expectFrame(
    "worn frame owns both components",
    worn(bones),
    head,
    QUARTER_ROLL,
  );
  const otherHead: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
  const other: (IAutoMovieResolvedBone | undefined)[] = [];
  other[AutoMovieEngineBoneIndex.head] = bone("head", otherHead, IDENTITY);
  expectFrame(
    "worn frame reads a later pose",
    worn(other),
    otherHead,
    IDENTITY,
  );
  expectSocket("left grip", left(bones), gripLeft, { x: -1, y: 2, z: 3 });
  const rightFrame: IAutoMovieRigidTransform = right(bones);
  expectSocket("right grip", rightFrame, gripRight, { x: 1, y: 3, z: 4 });
  rightFrame.position.x = 5;
  rightFrame.rotation.w = 0;
  expectSocket("right frame owns both components", right(bones), gripRight, {
    x: 1,
    y: 3,
    z: 4,
  });
}

function hand(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieRigidTransform {
  return { position, rotation };
}

/** Place the prop origin in the aligned grip frame at prop-local X. */
function offset(contactX: number): IAutoMovieRigidTransform {
  return { position: { x: -contactX, y: 0, z: 0 }, rotation: IDENTITY };
}

function bone(
  bone: AutoMovieHumanoidBone,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone,
    worldPosition: { ...position },
    worldRotation: { ...rotation },
    localRotation: IDENTITY,
  };
}

/** Check unit length before comparing rotations up to quaternion sign. */
function expectFrame(
  name: string,
  actual: IAutoMovieRigidTransform,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): void {
  TestValidator.predicate(
    `${name} position`,
    vclose(actual.position, position, EPSILON),
  );
  TestValidator.predicate(
    `${name} rotation`,
    nclose(
      Math.hypot(
        actual.rotation.x,
        actual.rotation.y,
        actual.rotation.z,
        actual.rotation.w,
      ),
      1,
      EPSILON,
    ) && qclose(actual.rotation, rotation, EPSILON),
  );
}

/** Place the socket's local point under a quarter roll about +X. */
function expectSocket(
  name: string,
  actual: IAutoMovieRigidTransform,
  socket: IAutoMovieHumanoidSurfaces.IFrame,
  origin: IAutoMovieVector3,
): void {
  const { x, y, z } = socket.point;
  expectFrame(
    name,
    actual,
    { x: origin.x + x, y: origin.y - z, z: origin.z + y },
    QUARTER_ROLL,
  );
}
