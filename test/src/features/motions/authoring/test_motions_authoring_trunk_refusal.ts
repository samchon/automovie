import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Every documented trunk refusal names its kind and axis, gives a range where
 * one exists, and says its fix in one sentence.
 *
 * On a trained m-average performer standing facing +Z, over a reach's phases
 * from `start` to `end`:
 *
 * 1. A lean of 0 degrees is refused on `angle`, open above 0.
 * 2. A lean with `toward` and no `angle` is refused on `angle`; one with an
 *    `angle` and no `toward` on `toward`.
 * 3. A lean with no direction, no angle and no goal is refused on `toward`.
 * 4. A spine-share lean of 120 degrees forward, past the lumbar and thoracic
 *    joints' flexion, is refused on `angle` with a positive feasible maximum
 *    below 120.
 * 4b. An `ankles`-share tip of 80 degrees forward, past the planted ankles'
 *    dorsiflexion, is refused on `angle` with that room as the feasible
 *    maximum.
 * 5. A crouch with a negative depth is refused on `depth`, and one with a
 *    negative pitch on `pitch`. A knee crouch of 175 degrees with flat heels,
 *    whose thigh passes the hip's flexion range, is refused on
 *    `depth.degrees` with a feasible maximum below 175, and a knee crouch with
 *    a travel back on `back`.
 * 6. A bow of 0 degrees is refused on `angle`; a bow of 170 degrees, past the
 *    hip flexion the planted legs leave, is refused on `angle` with a
 *    feasible maximum below 170.
 * 7. The act's lean for a foot goal is refused on `leans[0].goal.effector`.
 * 8. The act's lean for a hand goal 3 m away is refused as `reach` on
 *    `leans[0].goal.target`, with `value` 0 and a feasible offset along the
 *    goal's line open below and negative: the goal must come nearer.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each refusal's kind, axis and range.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the refused parts through the owner and reads the refusals.
 * @evidence contracts/development/testing.md#independent-expectations Each request lies outside the documented domain by construction: a non-positive angle, a missing pair, past a joint's range, or beyond the arm.
 */
export async function test_motions_authoring_trunk_refusal(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;
  const window = { phases, from: "start", to: "end" } as const;

  // Builds the part and prepares every writer it holds, as `act` does.
  function prepared(build: () => ReturnType<typeof AutoMovieMotionHumanTrunk.lean>): void {
    const part = build();
    for (const primitive of part.primitives) primitive.prepare?.(before);
    for (const modifier of part.modifiers) modifier.prepare?.({ before });
  }
  function refused(
    title: string,
    build: () => ReturnType<typeof AutoMovieMotionHumanTrunk.lean>,
    kind: string,
    axis: string,
    below?: number,
    short?: true,
  ): void {
    const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => prepared(build),
    );
    TestValidator.equals(title, [error?.kind, error?.axis], [kind, axis]);
    TestValidator.predicate(
      `${title}: one fix sentence and the feasible range`,
      error !== null &&
        error.fix.length > 0 &&
        !error.fix.includes(". ") &&
        (below === undefined ||
          (error.feasible?.kind === "range" &&
            error.feasible.maximum !== null &&
            error.feasible.maximum > 0 &&
            error.feasible.maximum < below)) &&
        (short === undefined ||
          (error.value === 0 &&
            error.feasible?.kind === "range" &&
            error.feasible.minimum === null &&
            error.feasible.maximum !== null &&
            error.feasible.maximum < 0)),
    );
  }
  const forward = { type: "heading", azimuth: 0 } as const;

  refused(
    "a lean of 0 degrees is refused on angle",
    () => AutoMovieMotionHumanTrunk.lean(context, { ...window, toward: forward, angle: 0 }),
    "parameter",
    "angle",
  );
  refused(
    "a direction without an angle is refused on angle",
    () => AutoMovieMotionHumanTrunk.lean(context, { ...window, toward: forward }),
    "parameter",
    "angle",
  );
  refused(
    "an angle without a direction is refused on toward",
    () => AutoMovieMotionHumanTrunk.lean(context, { ...window, angle: 10 }),
    "parameter",
    "toward",
  );
  refused(
    "a lean with nothing to lean by is refused on toward",
    () => AutoMovieMotionHumanTrunk.lean(context, { ...window }),
    "parameter",
    "toward",
  );
  refused(
    "a spine lean past the spinal joints' flexion is refused on angle with its range",
    () =>
      AutoMovieMotionHumanTrunk.lean(context, {
        ...window,
        toward: forward,
        angle: 120,
        share: "spine",
      }),
    "parameter",
    "angle",
    120,
  );
  refused(
    "a tip about the ankles past their dorsiflexion is refused on angle with its room",
    () =>
      AutoMovieMotionHumanTrunk.lean(context, {
        ...window,
        toward: forward,
        angle: 80,
        share: "ankles",
      }),
    "parameter",
    "angle",
    80,
  );
  refused(
    "a negative crouch depth is refused on depth",
    () => AutoMovieMotionHumanTrunk.crouch(context, { ...window, depth: -0.1, pitch: 10 }),
    "parameter",
    "depth",
  );
  refused(
    "a negative crouch pitch is refused on pitch",
    () => AutoMovieMotionHumanTrunk.crouch(context, { ...window, depth: 0.1, pitch: -10 }),
    "parameter",
    "pitch",
  );
  refused(
    "a knee crouch past the hip's flexion range is refused on depth.degrees with the deepest knee flexion",
    () =>
      AutoMovieMotionHumanTrunk.crouch(context, {
        ...window,
        depth: { type: "knee", degrees: 175 },
        pitch: 0,
      }),
    "parameter",
    "depth.degrees",
    175,
  );
  refused(
    "a knee crouch with a travel back is refused on back",
    () =>
      AutoMovieMotionHumanTrunk.crouch(context, {
        ...window,
        depth: { type: "knee", degrees: 100 },
        pitch: 0,
        back: 0.05,
      }),
    "parameter",
    "back",
  );
  refused(
    "a bow of 0 degrees is refused on angle",
    () => AutoMovieMotionHumanTrunk.bow(context, { ...window, angle: 0 }),
    "parameter",
    "angle",
  );
  refused(
    "a bow past the hips' flexion is refused on angle with its range",
    () => AutoMovieMotionHumanTrunk.bow(context, { ...window, angle: 170 }),
    "parameter",
    "angle",
    170,
  );
  const world = (x: number, y: number, z: number) =>
    ({
      type: "world",
      transform: {
        position: { x, y, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    }) as const;
  refused(
    "the act's lean for a foot goal is refused on the effector",
    () =>
      AutoMovieMotionHumanTrunk.within(context, {
        leans: [
          {
            goal: { effector: { type: "foot", side: "right" }, target: world(0, 0, 0.5) },
            from: 0.2,
            at: 0.6,
            to: 1.4,
          },
        ],
      }),
    "parameter",
    "leans[0].goal.effector",
  );
  refused(
    "the act's lean for a hand goal beyond any hinge is refused as reach",
    () =>
      AutoMovieMotionHumanTrunk.within(context, {
        leans: [
          {
            goal: { effector: { type: "hand", side: "right" }, target: world(0, 1.2, 3) },
            from: 0.2,
            at: 0.6,
            to: 1.4,
          },
        ],
      }),
    "reach",
    "leans[0].goal.target",
    undefined,
    true,
  );
}
