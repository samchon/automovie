import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A hang carries the body from stance to stance on the act's clock: each
 * stance's holds bear from its instant, the last stance holds until the
 * phases' end, and malformed stances are refused before any solve.
 *
 * An m-average performer stands at the origin facing +Z before a fixed
 * ladder 0.3 m ahead whose rungs are bar affordances: the foot rung at 0.3 m
 * and the hand rungs at 1.4 m and 1.7 m, each hold a fixed offset along its
 * rung from the middle.
 *
 * Scenarios:
 *
 * 1. Two stances (both hands on the 1.4 m rung and both feet on the foot rung
 *    at `on`; the right hand moved to the 1.7 m rung at `up`) give a plan as
 *    long as the phases, ending 0.5 s after `up`.
 * 2. The left hand grips its rung and both feet stand on theirs from `on` to
 *    the end; the right hand leaves the low rung at `on` (the move into the
 *    next stance opens there) and grips the high rung by `up`.
 * 3. The left toes stand on their rung point within 1 cm at `on` and at the
 *    end, and each wrist lies within 12 cm, a palm's length, of its hold.
 * 4. No stance is refused on `stances`.
 * 5. A stance whose instant does not fall after the one before is refused on
 *    `stances[1].at`.
 * 6. A stance with no hold is refused on `stances[0].holds`.
 * 7. A hold on the performer's own body is refused on
 *    `stances[0].holds[0].target`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the stance clock, the windows and every refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans hangs through the base owner on a typed ladder prop and reads the plan's duration and windows.
 * @evidence contracts/development/testing.md#independent-expectations The duration is the phases' own, the windows' shares are the stance instants over that duration, and each refusal axis is the props path at fault.
 */
export async function test_motions_authoring_base_hang(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // Each rung is a level bar affordance along the ladder's +X, its +Y up.
  const rung = (id: string, y: number): IAutoMovieAffordance => ({
    id,
    kind: "bar",
    extent: null,
    width: 0.5,
    frame: {
      translation: { x: 0, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  });
  const ladder: IAutoMovieMotionHumanProp = {
    subject: "ladder",
    frame: {
      position: { x: 0, y: 0, z: 0.3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    fixed: true,
    affordances: [rung("rung1", 0.3), rung("rung4", 1.4), rung("rung5", 1.7)],
  };
  const placed: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [ladder] },
  );
  // The ladder stands still, so a rung's world frame is the ladder's frame
  // translated to the rung (both rotations are the identity).
  const context: IAutoMovieMotionHumanActionContext = {
    ...placed,
    prop: (name: string): IAutoMovieMotionHumanPropReader => ({
      ...placed.prop(name),
      site: (id: string): IAutoMovieRigidTransform => ({
        position: AutoMovieEngineVector3.add(
          ladder.frame.position,
          ladder.affordances!.find(
            (a: IAutoMovieAffordance): boolean => a.id === id,
          )!.frame.translation,
        ),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }),
    }),
  };
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "climb" | "on" | "up" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "climb", length: 1 },
      { name: "on", length: 1 },
      { name: "up", length: 0.5 },
    ],
  });
  // A hold `across` metres along its rung from the middle, toward the
  // performer's left (+X) when positive.
  const hold = (
    effector: IAutoMovieMotionHumanBase.IHoldEffector,
    site: string,
    across: number,
  ): IAutoMovieMotionHumanBase.IHold => ({
    effector,
    target: {
      type: "offset",
      of: { type: "site", entity: "ladder", site },
      transform: {
        position: { x: across, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  });
  const feet: IAutoMovieMotionHumanBase.IHold[] = [
    hold({ type: "foot", side: "left" }, "rung1", 0.12),
    hold({ type: "foot", side: "right" }, "rung1", -0.12),
  ];
  const on: IAutoMovieMotionHumanBase.IHangStance<string> = {
    at: "on",
    holds: [
      hold({ type: "hand", side: "left" }, "rung4", 0.2),
      hold({ type: "hand", side: "right" }, "rung4", -0.2),
      ...feet,
    ],
  };
  const up: IAutoMovieMotionHumanBase.IHangStance<string> = {
    at: "up",
    holds: [
      hold({ type: "hand", side: "left" }, "rung4", 0.2),
      hold({ type: "hand", side: "right" }, "rung5", -0.2),
      ...feet,
    ],
  };

  const plan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.hang(
    context,
    { phases, stances: [on, up] },
  );
  TestValidator.predicate(
    "the hang lasts the phases, its last stance held 0.5 s past up",
    nclose(plan.duration, phases.duration, 1e-9) &&
      phases.duration - phases.at("up") > 0,
  );
  const windows = (
    part: IAutoMovieMotionHumanContactWindow["part"],
  ): IAutoMovieMotionHumanContactWindow[] =>
    plan.contacts.filter(
      (w: IAutoMovieMotionHumanContactWindow): boolean => w.part === part,
    );
  const share = (instant: "on" | "up"): number =>
    phases.at(instant) / phases.duration;
  function onSite(
    w: IAutoMovieMotionHumanContactWindow,
    site: string,
  ): boolean {
    return (
      w.support.kind === "prop" &&
      w.support.subject === "ladder" &&
      w.support.point?.startsWith(site + "@") === true
    );
  }
  TestValidator.predicate(
    "the left hand grips its rung and the feet stand on theirs from on to the end",
    windows("leftHand").some(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        onSite(w, "rung4") &&
        w.kind === "grip" &&
        nclose(w.from, share("on"), 1e-9) &&
        w.to === 1,
    ) &&
      (["leftFoot", "rightFoot"] as const).every((part: "leftFoot" | "rightFoot"): boolean =>
        windows(part).some(
          (w: IAutoMovieMotionHumanContactWindow): boolean =>
            onSite(w, "rung1") && nclose(w.from, share("on"), 1e-9) && w.to === 1,
        ),
      ),
  );
  TestValidator.predicate(
    "the right hand leaves the low rung at on and grips the high one by up",
    windows("rightHand").some(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        onSite(w, "rung4") && nclose(w.to, share("on"), 1e-9),
    ) &&
      windows("rightHand").some(
        (w: IAutoMovieMotionHumanContactWindow): boolean =>
          onSite(w, "rung5") &&
          w.kind === "grip" &&
          w.from > share("on") &&
          w.from <= share("up") &&
          w.to === 1,
      ),
  );

  // The support law sets a foot's toes and a hand's palm on the hold; the
  // wrist then lies about a palm's length from it.
  function joint(
    seconds: number,
    bone: "leftToes" | "leftHand" | "rightHand",
  ): IAutoMovieVector3 {
    return poseBones(body, resolveHumanPosture(body, plan.posture(seconds)).pose)
      .get(bone)!.worldPosition;
  }
  TestValidator.predicate(
    "the left toes stand on their rung at on and at the end",
    vclose(joint(phases.at("on"), "leftToes"), { x: 0.12, y: 0.3, z: 0.3 }, 0.01) &&
      vclose(joint(plan.duration, "leftToes"), { x: 0.12, y: 0.3, z: 0.3 }, 0.01),
  );
  TestValidator.predicate(
    "each wrist lies within a palm's length of its hold",
    AutoMovieEngineVector3.distance(joint(phases.at("on"), "leftHand"), {
      x: 0.2,
      y: 1.4,
      z: 0.3,
    }) < 0.12 &&
      AutoMovieEngineVector3.distance(joint(plan.duration, "rightHand"), {
        x: -0.2,
        y: 1.7,
        z: 0.3,
      }) < 0.12,
  );
  function refused(
    stances: readonly IAutoMovieMotionHumanBase.IHangStance<string>[],
    axis: string,
  ): boolean {
    const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => AutoMovieMotionHumanBase.hang(context, { phases, stances }),
    );
    return error?.kind === "parameter" && error.axis === axis;
  }
  TestValidator.predicate("no stance is refused", refused([], "stances"));
  TestValidator.predicate(
    "an instant out of order is refused",
    refused([up, on], "stances[1].at"),
  );
  TestValidator.predicate(
    "a stance with no hold is refused",
    refused([{ at: "on", holds: [] }], "stances[0].holds"),
  );
  TestValidator.predicate(
    "a hold on the performer's own body is refused",
    refused(
      [
        {
          at: "on",
          holds: [
            {
              effector: { type: "hand", side: "left" },
              target: { type: "site", site: "chest" },
            },
          ],
        },
      ],
      "stances[0].holds[0].target",
    ),
  );
}
