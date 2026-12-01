import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanActionRow,
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanActions,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { sdkAssertTake } from "./internal/sdkAssertTake";
import { sdkBody } from "./internal/sdkBody";

/**
 * An SDK consumer authors new motions from the public authoring commands and
 * engine primitives through the package entries alone, then registers and
 * performs them beside shipped ones.
 *
 * Scenarios:
 *
 * 1. `pressBell`, the `AutoMovieMotionHumanAuthoring.law` JSDoc example with a
 *    head look at the bell over the act (`AutoMovieMotionHumanLook.at`), and
 *    `quiet`, a row of the shipped stand with its sway fixed at 0
 *    (`AutoMovieMotionHumanActionRow.of`), are registered in the performance's
 *    `laws` and called through `AutoMovieMotionHumanChain.extend` and
 *    `registered`. The bell lies 0.45 m ahead and 0.15 m right of a performer
 *    turned 30 degrees, 1.25 m up, placed with the engine's quaternion and
 *    vector primitives. The segments are `quiet`, `pressBell`, `quiet`; the
 *    plan's decisive instant is `press`; at the press the right index distal
 *    phalanx lies within 4 cm of the bell.
 * 2. Every pose read at 30 fps is the same in forward, reverse and shuffled
 *    order, the shipped verdict report is clean, and the real-time ratio is
 *    printed.
 * 3. The same law registered twice refuses the performance.
 * 4. `pressBell` checks its press hold with the public
 *    `AutoMovieMotionHumanRefusal.Bound.within` (0.05 to 2 s), so a 5 s hold
 *    is refused as a shipped law refuses a parameter: kind `parameter` on axis
 *    `hold`, the value, the accepted range and the fix, located on performer
 *    `a`'s first `pressBell`.
 */
export function test_sdk_motion_author(): void {
  const pressBell: IAutoMovieMotionHumanActionLaw<IPressBell> =
    AutoMovieMotionHumanAuthoring.law<IPressBell>({
      name: "pressBell",
      interrupts: {},
      plan: (context): IAutoMovieMotionHumanAuthoring.IAct => {
        const target: IAutoMovieMotionFrameTarget = {
          type: "world",
          transform: {
            position: context.aim(context.params.bell, context.start).point,
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        };
        // The press holds 0.3 s, the law's JSDoc example, unless the caller
        // asks for another hold inside 0.05 to 2 s.
        const hold: number = AutoMovieMotionHumanRefusal.Bound.within(
          "hold",
          context.params.hold ?? 0.3,
          0.05,
          2,
          "s",
        );
        // As the law's JSDoc example writes it: the instants are inferred
        // from the phase names.
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            {
              name: "reach",
              length: { type: "transport", reach: 0.5 },
              event: false,
            },
            { name: "press", length: hold, still: true },
            { name: "release", length: { type: "transport", reach: 0.5 } },
          ],
        });
        return {
          phases,
          base: AutoMovieMotionHumanBase.entered(context, { phases }),
          parts: [
            AutoMovieMotionHumanReach.arm(context, {
              phases,
              side: "right",
              stages: [
                {
                  type: "goal",
                  goal: {
                    effector: { type: "hand", side: "right", surface: "indexTip" },
                    target,
                  },
                  at: "press",
                  until: "release",
                },
              ],
              from: "start",
              back: "end",
            }),
            AutoMovieMotionHumanLook.at(context, {
              phases,
              from: "start",
              to: "end",
              target,
              recruit: "head",
            }),
          ],
          decisive: "press",
        };
      },
    });
  const quiet: IAutoMovieMotionHumanActionLaw<
    Omit<IAutoMovieMotionHumanStand.IParams, "sway">
  > = AutoMovieMotionHumanActionRow.of("quiet", AutoMovieMotionHumanActions.stand, {
    sway: 0,
  });

  // The performer stands at (0.4, 0, 0.2) turned 30 degrees about +Y; the
  // bell is 0.45 m ahead and 0.15 m to its right (-X), 1.25 m up.
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    30,
  );
  const bell: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { x: 0.4, y: 1.25, z: 0.2 },
    AutoMovieEngineQuaternion.rotateVector(yaw, { x: -0.15, y: 0, z: 0.45 }),
  );
  const target: IAutoMovieMotionTarget = { kind: "point", frame: "world", at: bell };

  const Chain = AutoMovieMotionHumanChain.extend({ pressBell, quiet });
  const body: IAutoMovieMotionHumanBody = sdkBody("a");
  const input = (
    laws: IAutoMovieMotionHumanPerformance.IInput["laws"],
    press: IPressBell = { bell: target },
  ): IAutoMovieMotionHumanPerformance.IInput => ({
    seed: "sdk-author",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0.4, y: 0, z: 0.2 },
        yaw: 30,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    laws,
    composition: Chain.subject("a")
      .quiet({ hold: 0.6 }, "settle")
      .pressBell(press, "ring")
      .registered("quiet", { hold: 0.4 }, "after").node,
  });

  const started: number = performance.now();
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance(input([pressBell, quiet]));
  const prepared: number = performance.now() - started;

  const segments: readonly IAutoMovieMotionHumanSegment[] = take.segments("a");
  TestValidator.equals(
    "the registered row and law play under their own names",
    segments.map((segment: IAutoMovieMotionHumanSegment): string => segment.name),
    ["quiet", "pressBell", "quiet"],
  );
  TestValidator.equals(
    "the authored plan's decisive instant is the press",
    segments[1]?.plan.contact,
    "press",
  );
  const press: number = take.instant({ of: "ring", event: "press" });
  const distal: IAutoMovieResolvedBone | undefined = take
    .bones("a", press)
    .get("rightIndexDistal" satisfies AutoMovieHumanoidBone);
  const gap: number =
    distal === undefined
      ? Number.POSITIVE_INFINITY
      : AutoMovieEngineVector3.distance(distal.worldPosition, bell);
  TestValidator.predicate(
    `the right index distal phalanx is within 4 cm of the bell at the press: ${(gap * 100).toFixed(1)} cm`,
    gap < 0.04,
  );
  sdkAssertTake("an authored law and row", take, prepared);

  let refusal: unknown = null;
  try {
    new AutoMovieMotionHumanPerformance(input([pressBell, pressBell]));
  } catch (error: unknown) {
    refusal = error;
  }
  TestValidator.predicate(
    `a law registered twice is refused: ${refusal instanceof Error ? refusal.message : String(refusal)}`,
    refusal instanceof Error,
  );

  let bounded: unknown = null;
  try {
    new AutoMovieMotionHumanPerformance(
      input([pressBell, quiet], { bell: target, hold: 5 }),
    );
  } catch (error: unknown) {
    bounded = error;
  }
  TestValidator.predicate(
    `an authored law refuses its parameter as a shipped one does: ${bounded instanceof AutoMovieMotionHumanRefusal ? `${bounded.kind} on ${bounded.axis} = ${String(bounded.value)} at ${bounded.performer} ${bounded.act}#${bounded.instance}, ${bounded.fix}` : String(bounded)}`,
    bounded instanceof AutoMovieMotionHumanRefusal &&
      bounded.kind === "parameter" &&
      bounded.axis === "hold" &&
      bounded.value === 5 &&
      bounded.feasible?.kind === "range" &&
      bounded.feasible.minimum === 0.05 &&
      bounded.feasible.maximum === 2 &&
      bounded.performer === "a" &&
      bounded.instance === 1 &&
      bounded.fix.includes("hold"),
  );
}

/** The bell-press law's parameters. */
interface IPressBell {
  /** What the right index fingertip presses. */
  bell: IAutoMovieMotionTarget;

  /** How long the fingertip stays on the bell, seconds; 0.3 when absent. */
  hold?: number;
}
