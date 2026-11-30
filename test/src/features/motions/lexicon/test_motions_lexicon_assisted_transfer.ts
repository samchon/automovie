import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCarryPerson,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** The refusal a call throws, or null. */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}

/** The seven contact events, in order. */
const EVENTS: readonly string[] = [
  "sourceSupported",
  "clasped",
  "standingTogether",
  "leadingFoot",
  "destinationFeet",
  "destinationSupported",
  "released",
];

/** A chair with no seat affordance, standing beside the helped person. */
const BARE: IAutoMovieMotionHumanProp = {
  subject: "chair",
  frame: {
    position: { x: 0.5, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  points: {},
  fixed: true,
  affordances: [],
};

/**
 * A helped transfer from one seat to another
 * (`AutoMovieMotionHumanCarryPerson.assistedTransfer`, the per-role law under the
 * mutual record): seven contact phases of `seconds` each, the helper holding
 * the helped person's reached palm from `clasped` to `destinationSupported`.
 *
 * An average man helps another, who stands 0.7 m before him facing him and
 * holds still with the right wrist at the clasp, 1 m up between them.
 *
 * Scenarios:
 *
 * 1. The helper's role over 0.55 s phases lasts 3.85 s, with the seven events
 *    at shares 1/7 to 7/7 in order.
 * 2. The helper's right hand grips the helped person's right palm from
 *    `clasped` (2/7) to `destinationSupported` (6/7).
 * 3. Planned twice, the helper's samples agree.
 * 4. Phases of no length are refused on `seconds`; a helped person whose source
 *    prop declares no seat is refused on `from`.
 */
export async function test_motions_lexicon_assisted_transfer(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const law: IAutoMovieMotionHumanAssistedTransfer.ILaw =
    AutoMovieMotionHumanCarryPerson.assistedTransfer;
  // The helped person's right wrist held at the clasp point, as its own role
  // reaches it.
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(
    body,
    {},
    { at: { x: 0, y: 0, z: 0.7 }, yaw: 180, subject: "b" },
  ).entry.posture;
  const helped: IAutoMovieMotionHumanPosture = {
    ...standing,
    limbs: {
      ...standing.limbs,
      // Facing -Z, its right lies toward +X; the elbow bends down and out.
      rightArm: {
        point: { x: 0, y: 1, z: 0.4 },
        bend: { x: 0.3, y: 0.7, z: 0.6 },
      },
    },
  };
  const still: IAutoMovieMotionHumanActionPlan = {
    duration: 10,
    events: [],
    contacts: [],
    posture: (): IAutoMovieMotionHumanPosture => helped,
  };
  const params: IAutoMovieMotionHumanAssistedTransfer.IRoleParams = {
    from: { prop: "chair", point: "seat" },
    to: { prop: "bed", point: "seat" },
    clasp: { x: 0, y: 1, z: 0.35 },
    role: "helper",
    partner: "b",
  };
  const helper = (
    given: IAutoMovieMotionHumanAssistedTransfer.IRoleParams,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAssistedTransfer.IRoleParams> =>
    motionActionContext(body, given, {
      partners: [{ subject: "b", body, plan: still }],
    });
  const plan: IAutoMovieMotionHumanActionPlan = law.plan(helper(params));

  // 1. Seven phases.
  const shares: number[] = EVENTS.map(
    (name: string): number =>
      plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)
        ?.share ?? Number.NaN,
  );
  TestValidator.predicate(
    "seven phases of 0.55 s, each event at its seventh",
    nclose(plan.duration, 7 * 0.55, 1e-12) &&
      shares.every((s: number, i: number): boolean =>
        nclose(s, (i + 1) / 7, 1e-12),
      ),
  );

  // 2. The helper holds the helped palm.
  const grip: IAutoMovieMotionHumanContactWindow | undefined =
    plan.contacts.find(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        w.part === "rightHand" && w.kind === "grip",
    );
  TestValidator.predicate(
    "the helper grips the helped right palm from clasped to destinationSupported",
    grip !== undefined &&
      grip.support.kind === "person" &&
      grip.support.subject === "b" &&
      nclose(grip.from, 2 / 7, 1e-12) &&
      nclose(grip.to, 6 / 7, 1e-12),
  );

  // 3. Determinism.
  const again: IAutoMovieMotionHumanActionPlan = law.plan(helper(params));
  const times: number[] = [0, 0.8, 1.6, 2.4, 3.2, 3.85];
  TestValidator.predicate(
    "planned twice, the samples agree",
    JSON.stringify(times.map((t: number) => plan.posture(t))) ===
      JSON.stringify(times.map((t: number) => again.posture(t))),
  );

  // 4. Refusals.
  TestValidator.predicate(
    "phases of no length and a source with no seat are refused on their axes",
    refusal(() => law.plan(helper({ ...params, seconds: 0 })))?.axis ===
      "seconds" &&
      refusal(() =>
        law.plan(
          motionActionContext(
            body,
            { ...params, role: "helped" as const },
            { props: [BARE] },
          ),
        ),
      )?.axis === "from",
  );
}
