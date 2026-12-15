import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareAuthoredHumanTrunkBow } from "./prepareAuthoredHumanTrunkBow";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("prepareAuthoredHumanTrunkBow", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = requireMotionValue(AutoMovieMotionHumanPhases.of(context, {
    approach: 0.5,
    hold: 0.4,
    release: 0.5,
  }));
  const contact: number = phases.time("contact");

  const hipsAt = (posture: IAutoMovieMotionHumanPosture) =>
    AutoMovieCoreVector3.add(
      posture.root,
      AutoMovieCoreQuaternion.rotateVector(
        humanPostureHeading(posture),
        body.rest[AutoMovieCoreBoneIndex.hips]!,
      ),
    );

  test("hinges forward from the hips by the stated angle and shifts hips back while keeping feet planted", () => {
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(prepareAuthoredHumanTrunkBow(context, {
      phases,
      start: "start",
      end: "end",
      angle: 15,
      back: 0.06,
    }));
    assert.deepEqual(part.defaults, []);
    assert.deepEqual(part.events, []);

    const read = AutoMovieMotionHumanEvaluator.prepareRead(
      body,
      requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base: prepareHumanPart({}),
        parts: [part],
      })),
    );
    const bowed = read(contact, [], undefined, entry);
    assert.ok(nclose(bowed.pitch - entry.pitch, 15, 1e-6));
    assert.equal(bowed.joints.spine?.[0] ?? 0, entry.joints.spine?.[0] ?? 0);
    assert.equal(bowed.joints.chest?.[0] ?? 0, entry.joints.chest?.[0] ?? 0);
    assert.ok(nclose(hipsAt(bowed).z - hipsAt(entry).z, -0.06, 1e-6));

    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const feet = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
    const beforeFeet = feet.map(display(entry));
    const afterFeet = feet.map(display(bowed));
    for (const foot of ["leftFoot", "rightFoot"] as const) {
      const idx: number = AutoMovieCoreBoneIndex[foot];
      assert.ok(
        vclose(afterFeet[idx]!.worldPosition, beforeFeet[idx]!.worldPosition, 1e-4),
      );
    }
  });

  test("refuses non-positive angles and angles exceeding remaining hip flexion room", () => {
    for (const invalid of [0, -10]) {
      const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(
        prepareAuthoredHumanTrunkBow(context, { phases, start: "start", end: "end", angle: invalid }),
      );
      assert.deepEqual([refusal.axis, refusal.value], ["angle", invalid]);
    }
    const limited: ReturnType<typeof readMotionFinding> = readMotionFinding(
      prepareAuthoredHumanTrunkBow(context, { phases, start: "start", end: "end", angle: 175 }),
    );
    assert.ok(limited.axis === "angle" &&
      limited.feasible?.kind === "range" &&
      limited.feasible.maximum !== null &&
      limited.feasible.maximum > 0 &&
      limited.feasible.maximum < 175);
  });
});
