import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieCoreBoneIndex, AutoMovieCoreRigidTransform } from "@automovie/core";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
} from "../../../../index";
import assert from "node:assert/strict";

import { wardrobeTemplatePlanFixtures } from "./wardrobeTemplatePlanFixtures";
import { motionActionContext } from "../motionActionContext";
import { requireMotionValue } from "../requireMotionValue";
import { seatedAttachmentAbduction } from "../../../locomotion/human-seating/seatedAttachmentAbduction";

/** Prepare a supported seated entry with a displayed grip on the shoe. */
export function footwearEntryFixture(
  body: IAutoMovieMotionHumanBody,
  placement: "carrying" | "resting" = "carrying",
): {
  entry: IAutoMovieMotionHumanActionContext;
  shoe: IAutoMovieMotionHumanProp;
  held: IAutoMovieMotionHumanPosture;
} {
  const standing = motionActionContext(body, {});
  const down: IAutoMovieMotionHumanPhases<"start" | "end" | "lower" | "touch" | "settle"> = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(standing, {
    phases: [
      { name: "lower", length: 3.2, fixed: true, event: false },
      { name: "touch", length: 2.5, fixed: true, event: false },
      { name: "settle", length: 1, fixed: true, event: false },
    ],
  }));
  const sit: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(standing, {
    phases: down,
    base: requireMotionValue(AutoMovieMotionHumanBase.sitDown(standing, {
      phases: down,
      times: { contact: "touch", seated: "settle" },
      seat: {
        at: {
          x: 0,
          y:
            body.measure.ankleHeight +
            body.measure.shank -
            body.measure.thighRadius,
          z: body.rest[AutoMovieCoreBoneIndex.leftFoot]!.z - 0.1,
        },
        yaw: 0,
        depth: 0.45,
      },
    })),
    parts: [],
  }));
  assert.ok(sit.ends);
  const posture: IAutoMovieMotionHumanPosture =
    AutoMovieMotionHumanEvaluator.prepareRead(body, sit)(
      down.time("settle"),
      [],
      undefined,
      standing.entry.posture,
    );
  let { shoe, held } = wardrobeTemplatePlanFixtures.stagedWardrobeShoe(
    body,
    posture,
  );
  // The unladen sit settles the hand on the thigh. Place the attached
  // solids before publishing an entry, using the same shoulder freedom as
  // a sit that already carries its prop. Keep the resting pose as a control.
  if (placement === "carrying") {
    const display: ReturnType<typeof motionActionContext.prepareDisplay> =
      motionActionContext.prepareDisplay(body);
    const wrist = (at: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform =>
      AutoMovieCoreRigidTransform.bone(display(at).bones[AutoMovieCoreBoneIndex.leftHand]!);
    const attached: IAutoMovieRigidTransform =
      AutoMovieCoreRigidTransform.prepareRelative(wrist(held))(shoe.frame);
    const [flexion, abduction, twist] = held.joints.leftUpperArm!;
    const swing: number | undefined = seatedAttachmentAbduction(
      body, "left", held, { pose: attached, shapes: shoe.shapes! }, abduction, 0,
    );
    assert.ok(swing !== undefined);
    held = {
      ...held,
      joints: { ...held.joints, leftUpperArm: [flexion, abduction + swing, twist] },
    };
    shoe = { ...shoe, frame: AutoMovieCoreRigidTransform.prepareCompose(wrist(held))(attached) };
  }
  const entry = motionActionContext(
    body,
    {},
    {
      posture: held,
      base: sit.ends,
      props: [shoe],
      holds: { left: shoe.subject },
      supports: sit.contacts.filter(({ end }) => end === 1),
    },
  );
  return { entry, shoe, held };
}
