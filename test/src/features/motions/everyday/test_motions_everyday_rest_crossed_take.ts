import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { rest } from "../../../../../packages/motions/src/internal/rest-placement/rest";
import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * Crossed rest lifts the wrists to either side before folding them in,
 * within the film's 10 mm self-penetration limit.
 *
 * Scenarios:
 * 1. An m-average performer at the origin facing +Z cuts from a 0.3 s stand
 *    into crossed rest. Both forearms swing forward beside the torso before
 *    folding in. The right hand takes the forward route over the left fingers.
 *    Each palm clears the opposite forearm, and the two forearms clear
 *    each other as they fold. The right thumb clears the other upper arm
 *    through the fold, wrap and hold. The action finishes 1.5 s after
 *    placement.
 * 2. An f-small performer repeats the same cut, approach and hold. Both
 *    bodies must pass the displayed take verdicts at 24 Hz.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the entry, bodies, staging, crossed-hand order, timing, display sample rate and self-clearance limit.
 * @evidence contracts/development/testing.md#behavioral-verification Plays the stand and the same rest template used by the everyday fixture, then reads the realized cut, rest cues, displayed collider pairs and take verdicts.
 * @evidence contracts/development/testing.md#independent-expectations The cut and hold lengths come from the authored seconds. The wrists stay on their own sides and ahead of their elbows at the lift, with the crossing wrist farther forward. The film's self-penetration limit bounds the displayed forearms, each palm against the opposite forearm, the thumb against the opposite upper arm, and the little finger against the opposite palm. The checks sample the phase joins and midpoints and the 24 Hz grid through crossed rest.
 */
export async function test_motions_everyday_rest_crossed_take(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "rest-crossed",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3 },
        })
        .play({
          name: "rest",
          template: rest,
          params: { left: "crossed", right: "crossed", hold: 1.5 },
        }).node,
    });
    const [stand, crossed]: readonly IAutoMovieMotionHumanSegment[] =
      take.segments("a");
    TestValidator.predicate(
      `${name} cuts from stand to crossed rest at 0.3 s`,
      stand?.name === "stand" &&
        crossed?.name === "rest" &&
        nclose(stand.end, 0.3) &&
        nclose(crossed.entryTime, 0.3),
    );
    const events = take.schedule.entries.find(
      ({ index }) => index === crossed?.entry,
    )?.events;
    const lifted: number | undefined = events?.find(
      ({ name: event }) => event === "lifted",
    )?.time;
    const placed: number | undefined = events?.find(
      ({ name: event }) => event === "placed",
    )?.time;
    const wrapped: number | undefined = events?.find(
      ({ name: event }) => event === "wrapped",
    )?.time;
    const closed = events?.filter(({ name: event }) => event === "gripClosed");
    const bonesAt: (t: number) => IAutoMovieResolvedBones = take.bones("a");
    const bones: IAutoMovieResolvedBones | undefined =
      lifted === undefined ? undefined : bonesAt(lifted);
    TestValidator.predicate(
      `${name} lifts both wrists on their own side with the right wrist farther forward`,
      bones !== undefined &&
        bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition.x >
          bones[AutoMovieEngineBoneIndex.spine]!.worldPosition.x &&
        bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition.x <
          bones[AutoMovieEngineBoneIndex.spine]!.worldPosition.x &&
        bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition.z >
          bones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition.z &&
        bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition.z >
          bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition.z &&
        bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition.z >
          bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition.z,
    );
    TestValidator.predicate(
      `${name} wraps after placement within the authored 1.5 s hold`,
      crossed !== undefined &&
        lifted !== undefined &&
        placed !== undefined &&
        wrapped !== undefined &&
        crossed.entryTime < lifted &&
        lifted < placed &&
        placed < wrapped &&
        wrapped < crossed.end &&
        closed?.length === 1 &&
        nclose(closed[0]!.time, wrapped) &&
        nclose(crossed.end - placed, 1.5),
    );
    const firstFrame: number = Math.ceil(crossed!.entryTime * 24);
    const times: readonly number[] = [
      crossed!.entryTime,
      // The 24 Hz take audit starts a tenth of a second before the cut.
      crossed!.entryTime - 0.1 + 4 / 24,
      (crossed!.entryTime + lifted!) / 2,
      lifted!,
      lifted! + 0.3 * (placed! - lifted!),
      (lifted! + placed!) / 2,
      ...Array.from(
        { length: Math.ceil(crossed!.end * 24) - firstFrame },
        (_, frame: number): number => (firstFrame + frame) / 24,
      ),
      placed!,
      (placed! + wrapped!) / 2,
      wrapped!,
      (wrapped! + crossed!.end) / 2,
      crossed!.end,
    ];
    for (const [from, to] of [
      ["leftMiddleDistal", "leftUpperLeg"],
      ["rightThumbDistal", "leftUpperArm"],
      ["leftLittleProximal", "rightHand"],
      ["leftLittleIntermediate", "rightLowerArm"],
      ["leftRingDistal", "rightLowerArm"],
      ["leftHand", "rightLowerArm"],
      ["rightHand", "leftLowerArm"],
      ["rightLowerArm", "leftLowerArm"],
    ] as const) {
      const first: IAutoMovieMotionHumanColliders.ISegment =
        body.colliders.segments.find(({ bone }) => bone === from)!;
      const second: IAutoMovieMotionHumanColliders.ISegment =
        body.colliders.segments.find(({ bone }) => bone === to)!;
      const contacts: ReturnType<
        typeof AutoMovieEnginePhysics.prepareShapePairContact
      >[] = first.shapes.flatMap((a) =>
        second.shapes.map((b) =>
          AutoMovieEnginePhysics.prepareShapePairContact(a, b),
        ),
      );
      for (const time of times) {
        const displayed: IAutoMovieResolvedBones = bonesAt(time);
        const a: IAutoMovieRigidTransform = colliderFrame(
          displayed[AutoMovieEngineBoneIndex[from]]!,
          first,
        );
        const b: IAutoMovieRigidTransform = colliderFrame(
          displayed[AutoMovieEngineBoneIndex[to]]!,
          second,
        );
        const closest: IAutoMoviePhysicalShapePairContact = contacts
          .map((contact) => contact(a, b))
          .reduce((a, b) => (a.distance <= b.distance ? a : b));
        TestValidator.predicate(
          `${name} ${from} to ${to} at ${time.toFixed(3)} s: ${(closest.distance * 1000).toFixed(1)} mm signed gap (world normal ${JSON.stringify(closest.normal)}, lift ${lifted!.toFixed(3)} s, placement ${placed!.toFixed(3)} s)`,
          closest.distance >= -AutoMovieEngineFilmTolerance.SELF,
        );
      }
    }
    assertTakeClean(`${name} arms crossed`, take);
  }
}

/** Place a neutral profile segment in the displayed frame of its bone. */
function colliderFrame(
  bone: IAutoMovieResolvedBone,
  segment: IAutoMovieMotionHumanColliders.ISegment,
): IAutoMovieRigidTransform {
  return AutoMovieEngineRigidTransform.prepareCompose({
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  })({ position: segment.offset, rotation: segment.rotation });
}
