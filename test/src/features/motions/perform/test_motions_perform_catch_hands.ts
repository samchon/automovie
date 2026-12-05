import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanPerformanceBones,
} from "../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceBones";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import type { IApproach as IHumanPropCatchHandsApproach } from "../../../../../packages/motions/src/internal/prop-interception/human-prop-catch-hands/IApproach";
import { forLaunch as humanPropCatchHandsForLaunch } from "../../../../../packages/motions/src/internal/prop-interception/human-prop-catch-hands/forLaunch";
import { prepareOmit as humanPropCatchHandsPrepareOmit } from "../../../../../packages/motions/src/internal/prop-interception/human-prop-catch-hands/prepareOmit";
import { prepareCloses as humanPropCatchHandsPrepareCloses } from "../../../../../packages/motions/src/internal/prop-interception/human-prop-catch-hands/prepareCloses";

/** A point at the origin in the sphere and fixture frames. */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** The fixture's directions coincide with the world directions. */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Hands assigned to receive a moving animated prop belong to the capture only
 * during its fitted approach. Every other collider stays in the sweep.
 *
 * Scenarios:
 *
 * 1. Only the exact launch and capture second reserve the hand. A release without
 *    a sphere, or a capture without a fitted approach, reserves none.
 * 2. A left-hand approach omits the hand and its fingers from its start until
 *    capture. The forearm and right hand remain. Before the window and at
 *    capture every bone participates.
 * 3. The capture accepts a sphere within hand reach and refuses one far away. A
 *    grip without a fitted approach does not request a hand collision test.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The capture cases cover eligible reservation, inclusive collider omission and reach, alongside the ordinary noncapture path.
 * @evidence contracts/development/testing.md#behavioral-verification Direct calls exercise launch-to-grip matching, filter actual named bones with the resulting approach, and invoke the close gate with near and far sphere samples.
 * @evidence contracts/development/testing.md#independent-expectations The declared approach reserves only the left hand and fingers from 0.75 through 1 s inclusive. The left forearm and right hand remain. A missing sphere or capture time has no reservation, and a fitted grip's far sphere fails its reach check.
 */
export async function test_motions_perform_catch_hands(): Promise<void> {
  const ball: IAutoMovieMotionPropLaunch = {
    prop: "ball",
    point: ZERO,
    velocity: ZERO,
    time: 0,
    sphere: { centre: ZERO, radius: 0.1 },
  };
  const grip: IAutoMovieMotionHumanPerformanceState.IGrip = {
    subject: "actor",
    side: "left",
    start: 1,
    end: 2,
    caught: {
      launch: ball,
      handContactStart: 0.75,
      matches: (): boolean => true,
    },
  };
  const approach: readonly IHumanPropCatchHandsApproach[] =
    humanPropCatchHandsForLaunch(
      ball,
      [
        { ...grip, start: 0.875 },
        { ...grip, caught: { ...grip.caught!, launch: { ...ball } } },
        grip,
        { ...grip, caught: { launch: ball, matches: (): boolean => true } },
      ],
      1,
    );
  TestValidator.equals("only one exact reception is reserved", approach, [
    { subject: "actor", side: "left", start: 0.75, end: 1 },
  ]);
  const plain: IAutoMovieMotionPropLaunch = {
    prop: "ball",
    time: 0,
    point: ZERO,
    velocity: ZERO,
  };
  TestValidator.predicate(
    "only a spherical prop with a capture can reserve a hand",
    humanPropCatchHandsForLaunch(
      plain,
      [{ ...grip, caught: { ...grip.caught!, launch: plain } }],
      1,
    ).length === 0 &&
      humanPropCatchHandsForLaunch(ball, [grip], undefined).length === 0,
  );

  const names: readonly AutoMovieHumanoidBone[] = [
    "leftLowerArm",
    "leftHand",
    "leftRingProximal",
    "rightHand",
  ];
  const omit = humanPropCatchHandsPrepareOmit(approach);
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of names)
    bones[AutoMovieEngineBoneIndex[bone]] = {
      bone,
      localRotation: IDENTITY,
      worldRotation: IDENTITY,
      worldPosition: ZERO,
    };
  function kept(seconds: number): readonly AutoMovieHumanoidBone[] {
    const shown = omit(seconds, bones);
    return names.filter(
      (bone) => shown[AutoMovieEngineBoneIndex[bone]] !== undefined,
    );
  }
  const remaining: readonly AutoMovieHumanoidBone[] = [
    "leftLowerArm",
    "rightHand",
  ];
  TestValidator.equals(
    "the approach includes its start and ends at capture",
    [kept(0.625), kept(0.75), kept(1 - 1 / 1024), kept(1), kept(1.125)],
    [names, remaining, remaining, names, names],
  );

  const { state } = await standingPerformanceState();
  const point: IAutoMovieVector3 = prepareHumanPerformanceBones(
    state,
    "actor",
    ["leftHand"],
  )(grip.start)[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
  const near = { position: point, rotation: IDENTITY };
  const far = { ...near, position: { ...point, z: point.z + 2 } };
  const closes = humanPropCatchHandsPrepareCloses(state, grip);
  const ordinary = humanPropCatchHandsPrepareCloses(state, {
    subject: "actor",
    side: "left",
    start: 1,
    end: 2,
  });
  TestValidator.predicate(
    "only an observed sphere at the hand closes its fitted reception",
    closes(near) && !closes(far) && ordinary(far),
  );
}
