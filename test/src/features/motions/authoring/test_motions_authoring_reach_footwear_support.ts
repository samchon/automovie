import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { motionHumanHeld } from "../../../../../packages/motions/src/compose/internal/motionHumanHeld";
import { planHumanAction } from "../../../../../packages/motions/src/compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../../../../../packages/motions/src/compose/prepared/prepareHumanPlan";
import { wardrobeFootPassage } from "../../../../../packages/motions/src/dressing/internal/wardrobeFootPassage";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { wardrobeTemplatePlanFixtures } from "../dressing/wardrobeTemplatePlanFixtures";

/**
 * Reproduce the placed footwear support read separately from its hand trajectory.
 *
 * Scenarios:
 * 1. Enter the stock seated cross-body donning from the displayed chair and shoe.
 * 2. Read the support during the approach at 1.0776 placed seconds, corresponding
 *    to .898 natural seconds, on the admitted presentation with the most pitch.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the isolated seated passage and the placed diagnostic instant.
 * @evidence contracts/development/testing.md#behavioral-verification Passes the actual lower-body plan through the prepared posture and goal tracks.
 * @evidence contracts/development/testing.md#independent-expectations Compares the displayed seat, ankle, heel and ball with their independently read entry positions.
 */
export async function test_motions_authoring_reach_footwear_support(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const down = AutoMovieMotionHumanPhases.sequence(standing, {
    phases: [
      { name: "lower", length: 3.2, fixed: true, event: false },
      { name: "touch", length: 2.5, fixed: true, event: false },
      { name: "settle", length: 1, fixed: true, event: false },
    ],
  });
  const sit = AutoMovieMotionHumanAuthoring.prepare(standing, {
    phases: down,
    base: AutoMovieMotionHumanBase.sitDown(standing, {
      phases: down,
      times: { contact: "touch", seated: "settle" },
      seat: {
        at: {
          x: 0,
          y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
          z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
        },
        yaw: 0,
        depth: 0.45,
      },
    }),
    parts: [],
  });
  assert.ok(sit.ends);
  const seated: IAutoMovieMotionHumanPosture =
    AutoMovieMotionHumanEvaluator.prepareRead(body, sit)(
      down.time("settle"), [], undefined, standing.entry.posture,
    );
  const { shoe, held } = wardrobeTemplatePlanFixtures.stagedWardrobeShoe(body, seated);
  const context = {
    ...motionActionContext(body, { prop: shoe.subject }, {
      posture: held, base: sit.ends, props: [shoe], holds: { left: shoe.subject },
      supports: sit.contacts.filter(({ end }) => end === 1),
    }),
    settled: true as const,
  };
  const grip = motionHumanHeld(context, "left", shoe.subject);
  const passage = wardrobeFootPassage(
    context, "right", "left", false,
    AutoMovieEngineRigidTransform.prepareParent(grip.frame),
  );
  const at: number = 0.898;
  let deepest: IAutoMovieMotionHumanActionPlan | undefined;
  let pitch: number = -Infinity;
  for (const option of wardrobeFootPassage.presentations("right", "left")) {
    try {
      const { plan } = passage(option);
      const next: number = plan.posture(at).pitch;
      if (next <= pitch) continue;
      deepest = plan;
      pitch = next;
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
        throw error;
    }
  }
  assert.ok(deepest, "expected an admitted support and wrist geometry");
  const natural: IAutoMovieMotionHumanActionPlan = deepest;
  const opening: number = 1.796;
  const clear: number = 2.3;
  const placedOpening: number = 1.2 * opening;
  const placedClear: number = placedOpening + 1.4 * (clear - opening);
  const end: number = placedClear + natural.end - clear;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: placedOpening, fixed: true, event: false },
      { name: "insert", length: placedClear - placedOpening, fixed: true, event: false },
      { name: "seated", length: natural.end - clear, fixed: true, event: false },
    ],
  });
  const placed: IAutoMovieMotionHumanActionPlan = {
    ...natural,
    end,
    events: natural.events.map(({ name, time }) => ({
      name,
      time: time < opening ? 1.2 * time : time < clear
        ? placedOpening + 1.4 * (time - opening)
        : placedClear + time - clear,
    })),
    posture: (time: number): IAutoMovieMotionHumanPosture => {
      const t: number = time < placedOpening ? time / 1.2 : time < placedClear
        ? opening + (time - placedOpening) / 1.4
        : clear + time - placedClear;
      const { limbs, digits: _digits, ...posture } = natural.posture(t);
      return {
        ...posture,
        limbs: { leftLeg: limbs.leftLeg!, rightLeg: limbs.rightLeg! },
      };
    },
  };
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: prepareHumanPlan(planHumanAction(placed, context), {
      name: "thread.rightLeg",
      channels: ["root", "trunk", "leftLeg", "rightLeg", "leftArm", "rightArm"],
      start: 0,
      end,
    }),
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = motionActionContext.prepareDisplay(body);
  const entry: IAutoMovieResolvedBones = body.poseResolution.resolveMap(context.entry.pose);
  const t: number = 1.2 * at;
  const shown: IAutoMovieResolvedBones =
    display(read(t, [], undefined, held)).bones;
  const { seat, heelLeft, ballLeft } = body.surfaces.sockets;
  const { RIGID, SITE, SLIP } = AutoMovieEngineFilmTolerance;
  check("support ankle", (bones) => bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition, RIGID);
  check("seat", socketPoint(seat), SITE);
  check("support heel", socketPoint(heelLeft), SLIP);
  check("support ball", socketPoint(ballLeft), SLIP);

  function check(
    label: string,
    point: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3,
    tolerance: number,
  ): void {
    const anchor: IAutoMovieVector3 = point(entry);
    const error: number = AutoMovieEngineVector3.distance(point(shown), anchor);
    assert.ok(
      error <= tolerance,
      `${label} drifted ${error} m at ${t} s (limit ${tolerance} m)`,
    );
  }
}

/** Read a material point in the displayed skeleton. */
function socketPoint(
  socket: IAutoMovieHumanoidSurfaces.IFrame,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const point = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket);
  const index: number = AutoMovieEngineBoneIndex[socket.bone];
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => point(bones[index]!);
}
