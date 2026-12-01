import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanClearance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVariation,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * The shortfall `keep` leaves, metres: it restores until the worst pair lies
 * within the 0.1 mm shift its gradient is read over.
 */
const SHORTFALL: number = 1e-4;

/**
 * `AutoMovieMotionHumanClearance.keep` is a `clear`-stage modifier that turns
 * only a part's free joints, by the least change that brings it back to its
 * margin, inside its window, and refuses what it cannot keep.
 *
 * The average man stands upright facing +Z; a wall rises from the floor 0.15 m
 * ahead of his head's joint. Fixed phases `a` (0.5 s), `b` (1 s) and `c`
 * (0.5 s) give the window from 0.5 to 1.5 s.
 *
 * Scenarios:
 *
 * 1. Kept 30 mm farther than he stands, the head's distance to the wall read by
 *    `query` on the composed posture is at least that margin, less the
 *    shortfall, inside the window, and only the trunk and head channels are
 *    declared.
 * 2. Outside the window the composed posture is the base's own, exactly.
 * 3. A margin smaller than the gap he stands at leaves the posture as it is.
 * 4. Refusals: an arm's bone on `parts` (`parameter`), the hips on `parts`
 *    (`parameter`), and a margin of 2 m, beyond any reach of the spine, on
 *    `parts` (`reach`) when the second is read.
 * 5. The same act composed twice reads the same posture at every sampled
 *    second, read forward and backward.
 * 6. A margin given as a skill range (8 cm for a novice, 2 cm for an elite)
 *    draws more for a novice than an elite, reports the reading under its
 *    key in the part's variations, and the same seed replays it.
 * 7. A draw below the nominal margin keeps the nominal distance. A reachable
 *    increase opens the gap further and an increase beyond the spine's reach
 *    leaves the nominal posture in place.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the kept margin, the window's identity outside, the untouched clear posture, each refusal and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the owner's part into an act on a stored body with a scene obstacle and reads the plan's posture and the owner's query.
 * @evidence contracts/development/testing.md#independent-expectations The margin is the measured gap plus 30 mm, the window's seconds are the fixed phase sums, and outside it the base plan's own posture is the oracle.
 */
export async function test_motions_authoring_clearance_keep(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const head: number = poseBones(body, resolveHumanPosture(body, standing).pose).get(
    "head",
  )!.worldPosition.z;
  const near: number = head + 0.15;
  const wall: IAutoMovieMotionHumanObstacle = {
    subject: "wall",
    footprint: [
      { x: -1, y: 0, z: near },
      { x: 1, y: 0, z: near },
      { x: 1, y: 0, z: near + 0.2 },
      { x: -1, y: 0, z: near + 0.2 },
    ],
    bottom: 0,
    top: 3,
  };
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    obstacles: (): readonly IAutoMovieMotionHumanObstacle[] => [wall],
  };
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "a", length: 0.5, fixed: true, event: false },
        { name: "b", length: 1, fixed: true, event: false },
        { name: "c", length: 0.5, fixed: true, event: false },
      ],
    },
  );
  const base: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({
    duration: 2,
    posture: standing,
  });
  const subjects: readonly IAutoMovieMotionHumanClearance.ISubject[] = [
    { type: "obstacles" },
  ];
  const gap = (posture: IAutoMovieMotionHumanPosture, seconds: number): number =>
    AutoMovieMotionHumanClearance.query(context, {
      parts: ["head"],
      subjects,
      posture,
      seconds,
    })[0]!.distance;
  const standingGap: number = gap(standing, 1);
  const keep = (
    props: Partial<IAutoMovieMotionHumanClearance.IKeep<string>>,
  ): IAutoMovieMotionHumanAuthoring.IPart =>
    AutoMovieMotionHumanClearance.keep(context, {
      phases,
      parts: ["head"],
      subjects,
      from: "b",
      to: "c",
      ...props,
    });
  const act = (part: IAutoMovieMotionHumanAuthoring.IPart): IAutoMovieMotionHumanActionPlan =>
    AutoMovieMotionHumanAuthoring.act(context, { phases, base, parts: [part] });

  // 1. The margin is kept inside the window.
  const margin: number = standingGap + 0.03;
  const part: IAutoMovieMotionHumanAuthoring.IPart = keep({ margin });
  const plan: IAutoMovieMotionHumanActionPlan = act(part);
  const inside: number[] = [0.5, 1, 1.5];
  TestValidator.predicate(
    "the head keeps its margin inside the window, writing only the trunk and the head",
    standingGap > 0 &&
      inside.every(
        (s: number): boolean => gap(plan.posture(s), s) >= margin - SHORTFALL,
      ) &&
      part.modifiers[0]!.channels.length === 2 &&
      part.modifiers[0]!.channels.includes("head") &&
      part.modifiers[0]!.channels.includes("trunk"),
  );

  // 2. Outside the window, the base's own posture.
  TestValidator.predicate(
    "outside the window the posture is the base's",
    [0, 0.25, 1.75, 2].every(
      (s: number): boolean =>
        JSON.stringify(plan.posture(s)) === JSON.stringify(base.posture(s)),
    ),
  );

  // 3. Already clear.
  const clear: IAutoMovieMotionHumanActionPlan = act(keep({ margin: standingGap / 2 }));
  TestValidator.predicate(
    "a posture already clear is left as it is",
    JSON.stringify(clear.posture(1)) === JSON.stringify(base.posture(1)),
  );

  // 4. Refusals.
  const refused = (task: () => unknown): AutoMovieMotionHumanRefusal | null =>
    captureRefusal(AutoMovieMotionHumanRefusal, task);
  const arm: AutoMovieMotionHumanRefusal | null = refused(() =>
    keep({ parts: ["leftLowerArm"] }),
  );
  const hips: AutoMovieMotionHumanRefusal | null = refused(() => keep({ parts: ["hips"] }));
  const far: IAutoMovieMotionHumanActionPlan = act(keep({ margin: 2 }));
  const unreachable: AutoMovieMotionHumanRefusal | null = refused(() => far.posture(1));
  TestValidator.predicate(
    "an arm and the hips are refused on parts",
    arm?.kind === "parameter" &&
      arm.axis === "parts" &&
      hips?.kind === "parameter" &&
      hips.axis === "parts",
  );
  TestValidator.predicate(
    "a margin beyond the spine's reach is refused on parts when read",
    unreachable?.kind === "reach" && unreachable.axis === "parts",
  );

  // 6. A skill range: a novice keeps more than an elite, the reading is
  // reported, and the same seed replays it.
  const range: IAutoMovieMotionHumanVariation.IRange = {
    key: "clearance.test",
    novice: 0.08,
    elite: 0.02,
    unit: "m",
    source: { type: "provisional", missing: "a test's own range" },
    scatter: [0.2, 0.05],
  };
  const at = (level: "novice" | "elite"): IAutoMovieMotionHumanAuthoring.IPart =>
    AutoMovieMotionHumanClearance.keep(
      { ...context, skill: HumanSkill.resolve({ type: "level", level }, "unit") },
      { phases, parts: ["head"], subjects, from: "b", to: "c", margin: range },
    );
  const novice: number | undefined = at("novice").variations?.[0]?.value;
  const elite: number | undefined = at("elite").variations?.[0]?.value;
  TestValidator.predicate(
    "a novice's drawn margin exceeds an elite's, reported and replayed",
    novice !== undefined &&
      elite !== undefined &&
      novice > elite &&
      at("novice").variations?.[0]?.key === "clearance.test" &&
      at("novice").variations?.[0]?.value === novice,
  );

  function sampled(
    minimum: number,
    spread: number,
    select: (value: number) => boolean,
  ): {
    context: IAutoMovieMotionHumanActionContext;
    range: IAutoMovieMotionHumanVariation.IRange;
    draw: number;
  } {
    const varied: IAutoMovieMotionHumanVariation.IRange = {
      ...range,
      novice: minimum,
      elite: minimum,
      scatter: [spread, spread],
      style: 0,
    };
    for (const seed of ["a", "b", "c", "d", "e", "f", "g", "h"]) {
      const trial: IAutoMovieMotionHumanActionContext = {
        ...motionActionContext(body, {}, { seed }),
        obstacles: context.obstacles,
      };
      const draw: number = AutoMovieMotionHumanVariation.quantity(trial, {
        range: varied,
      }).value;
      if (select(draw)) return { context: trial, range: varied, draw };
    }
    throw new Error("The fixture needs a seed with the requested margin draw");
  }
  function variedPosture(trial: ReturnType<typeof sampled>): IAutoMovieMotionHumanPosture {
    return AutoMovieMotionHumanAuthoring.act(trial.context, {
      phases,
      base,
      parts: [
        AutoMovieMotionHumanClearance.keep(trial.context, {
          phases,
          parts: ["head"],
          subjects,
          from: "b",
          to: "c",
          margin: trial.range,
        }),
      ],
    }).posture(1);
  }
  const below = sampled(margin, 0.35, (value: number): boolean => value < margin - 0.01);
  TestValidator.predicate(
    "downward scatter leaves the authored minimum in force",
    gap(variedPosture(below), 1) >= margin - SHORTFALL,
  );
  const above = sampled(margin, 0.15, (value: number): boolean =>
    value > margin + 0.002 && value < margin + 0.025,
  );
  TestValidator.predicate(
    "reachable upward scatter opens the gap beyond its fixed minimum",
    gap(variedPosture(above), 1) >= above.draw - SHORTFALL,
  );
  const excessive = sampled(margin, 100, (value: number): boolean => value > 2);
  TestValidator.equals(
    "an unreachable extra margin returns the minimum-clearance posture",
    JSON.stringify(variedPosture(excessive)),
    JSON.stringify(plan.posture(1)),
  );

  // 5. Determinism and sample order.
  const again: IAutoMovieMotionHumanActionPlan = act(keep({ margin }));
  const forward: string[] = inside.map((s: number): string => JSON.stringify(plan.posture(s)));
  const backward: string[] = [...inside]
    .reverse()
    .map((s: number): string => JSON.stringify(again.posture(s)))
    .reverse();
  TestValidator.predicate(
    "the same act reads the same postures in either order",
    forward.every((text: string, i: number): boolean => text === backward[i]),
  );
}
