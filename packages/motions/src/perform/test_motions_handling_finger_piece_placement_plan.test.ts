import {
  AutoMovieArchetypeBanknote,
  AutoMovieArchetypePlayingCard,
} from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFingerActs,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the landing and release of each already-held tabletop piece.
 *
 * Scenarios:
 * 1. A dealt card and a counted note keep their grip through a short dwell.
 * 2. A counted coin lands and releases together using its origin.
 * 3. Each piece meets the same static mark in shuffled reads. The free hand refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the held pieces and the timing boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Public templates and pose readers run on one prepared body and small props.
 * @evidence contracts/development/testing.md#independent-expectations The fixture supplies exact clock cues and an independent world-space bearing mark.
 */
export async function test_motions_handling_finger_piece_placement_plan(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture =
    motionActionContext(body, {}).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing,
    joints: {
      ...standing.joints,
      rightUpperArm: [35, 22, 0],
      rightLowerArm: [75, 0, 0],
    },
  };
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const opened: IAutoMoviePose = display(posture);
  const grip: IAutoMovieVector3 =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip")(opened)
      .point;
  const card: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "card",
    AutoMovieArchetypePlayingCard.create(),
    { at: grip, yaw: 0 },
  );
  const note: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "note",
    AutoMovieArchetypeBanknote.create(),
    { at: grip, yaw: 0 },
  );
  const coin: IAutoMovieMotionHumanProp = {
    subject: "coin",
    frame: { position: grip, rotation: AutoMovieEngineQuaternion.identity() },
    points: {},
  };
  const target: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: {
      position: { ...grip, z: grip.z + 0.025 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const wrist: ReturnType<typeof body.poseResolution.prepareBones> =
    body.poseResolution.prepareBones(["rightHand"]);

  /** Read the displayed hand frame that carries the piece through release. */
  function hand(pose: IAutoMoviePose): IAutoMovieRigidTransform {
    const bone: IAutoMovieResolvedBone =
      wrist.map(pose)[AutoMovieEngineBoneIndex.rightHand]!;
    return { position: bone.worldPosition, rotation: bone.worldRotation };
  }

  const { countMoney, dealCard } = AutoMovieMotionHumanFingerActs;
  for (const [piece, bearing, template, landed, released, hold, release] of [
    [card, "base", dealCard, "cardLanded", "cardDealt", 0.125, 0.625],
    [note, "base", countMoney, "pieceLanded", "pieceCounted", 0.125, 0.625],
    [coin, undefined, countMoney, "pieceLanded", "pieceCounted", 0, 0.5],
  ] as const) {
    const params: AutoMovieMotionHumanFingerActs.IPiecePlacement = {
      piece: piece.subject,
      side: "right",
      ...(bearing === undefined ? {} : { bearing }),
      target,
      approach: 0.5,
      hold,
      recover: 0.375,
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IPiecePlacement> =
      motionActionContext(body, params, {
        posture,
        props: [piece],
        holds: { right: piece.subject },
      });
    const plan: IAutoMovieMotionHumanPrepared = template(context);
    TestValidator.equals(
      piece.subject + " cues",
      plan.events.map(({ name }) => name),
      [landed, released],
    );
    TestValidator.equals(
      piece.subject + " decisive cue",
      plan.decisive,
      released,
    );
    TestValidator.predicate(
      piece.subject + " keeps authored event seconds and cuts",
      nclose(plan.events[0]!.time, 0.5, 1e-12) &&
        nclose(plan.events[1]!.time, release, 1e-12) &&
        plan.interrupts.stand?.[0]?.window.start === released &&
        plan.interrupts.walk?.[0]?.window.start === released,
    );
    TestValidator.predicate(
      piece.subject + " stays in the placing grip up to release",
      plan.holds.length === 0 && plan.contacts.some((contact) =>
        contact.kind === "grip" &&
        contact.part === "rightHand" &&
        contact.support.kind === "prop" &&
        contact.support.subject === piece.subject &&
        nclose(contact.start, 0, 1e-12) &&
        nclose(contact.end * plan.end, release, 1e-12),
      ),
    );
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const local: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(
      hand(context.entry.pose),
    )(piece.frame);
    for (const time of [release, 0.5, release]) {
      const pose: IAutoMoviePose = display(read(time, [], undefined, posture));
      const site: IAutoMovieRigidTransform =
        AutoMovieEngineRigidTransform.prepareCompose(hand(pose))(local);
      TestValidator.predicate(
        piece.subject + " bears at its mark at " + time + " s",
        vclose(
          site.position,
          target.transform.position,
          AutoMovieEngineFilmTolerance.SITE,
        ),
      );
    }
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => template({ ...context, params: { ...params, side: "left" } }),
    );
    TestValidator.equals(
      piece.subject + " refuses a free hand",
      [refusal?.kind, refusal?.axis],
      ["affordance", "prop"],
    );
  }
}
