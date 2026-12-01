import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSustainedForce,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { HumanForce } from "../../../../../packages/motions/src/perform/internal/HumanForce";
import { HumanPerformanceForces } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceForces";

/** A 120 N forward pull on the partner's right wrist, 0.4 to 1.4 s of the act. */
const PULL: IAutoMovieMotionHumanForceSustainedInput = {
  kind: "sustained",
  subject: "uke",
  at: "wristRight",
  from: 0.4,
  to: 1.4,
  force: { x: 0, y: 0, z: 120 },
};

/** A pull growing 100 N per second of the act, from 1.5 s to 3 s of it. */
const GROWING: IAutoMovieMotionHumanForceSustainedInput = {
  kind: "sustained",
  subject: "uke",
  at: "wristLeft",
  from: 1.5,
  to: 3,
  force: (seconds: number) => ({ x: 0, y: 0, z: 100 * seconds }),
};

/**
 * The forces a person's actions exert on another reach that person: the
 * people are placed again with them, in film seconds, beside the scene's, and
 * a pull may not depend on its own effect.
 *
 * Scenarios, a thrower `tori` whose placed action starts at film second 2,
 * plays from 2 to 4, and pulls the partner `uke`:
 *
 * 1. With no force, the people are placed once, with no exerted force.
 * 2. With the constant pull at 0.4 to 1.4 s of the act and the growing pull at
 *    1.5 to 3 s, the people are placed twice; the second placement gets the
 *    constant pull at film seconds 2.4 to 3.4 on `uke`'s right wrist, and the
 *    growing pull at 3.5 to 4, clipped to the action's end, reading 150 N at
 *    film second 3.5, its act's second 1.5.
 * 3. A pull wholly past the seconds the action plays is dropped.
 * 4. When the second placement exerts other forces, the performance is
 *    refused as `participant` on `forces`.
 * 5. A force on a subject the performance does not perform is refused as
 *    `participant` on `forces[0].subject`, naming the performer and action.
 * 6. Resolving the same performance twice delivers the same forces to each
 *    placement, in the same order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the two placements, the film-second window, the clipping, the rule's clock and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves a probe placement through the delivery and reads the forces each placement receives and the refusals.
 * @evidence contracts/development/testing.md#independent-expectations The windows are the action's start plus each force's seconds, clipped to the action's 2 to 4 s by hand; the rule's value is 100 N per second at the act's 1.5 s.
 */
export function test_motions_perform_forces(): void {
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "unit",
    performers: [{ subject: "tori" } as never, { subject: "uke" } as never],
    composition: { nodes: [] } as never,
  };
  const given: (readonly IAutoMovieMotionHumanForce[])[] = [];
  HumanPerformanceForces.resolve(input, (exerted) => {
    given.push(exerted);
    return state([]);
  });
  TestValidator.predicate(
    "no force: the people are placed once",
    given.length === 1 && given[0]!.length === 0,
  );

  given.length = 0;
  HumanPerformanceForces.resolve(input, (exerted) => {
    given.push(exerted);
    return state([PULL, GROWING, { ...PULL, from: 2.5, to: 3 }]);
  });
  const second = given[1] as readonly IAutoMovieMotionHumanSustainedForce[];
  TestValidator.predicate(
    "the forces reach the second placement in film seconds, clipped to the action",
    given.length === 2 &&
      given[0]!.length === 0 &&
      second.length === 2 &&
      second[0]!.subject === "uke" &&
      JSON.stringify(second[0]!.at) ===
        JSON.stringify({ type: "region", region: "wristRight" }) &&
      Math.abs(second[0]!.from - 2.4) < 1e-12 &&
      Math.abs(second[0]!.to - 3.4) < 1e-12 &&
      HumanForce.at(second[0]!, 3).z === 120 &&
      Math.abs(second[1]!.from - 3.5) < 1e-12 &&
      second[1]!.to === 4 &&
      Math.abs(HumanForce.at(second[1]!, 3.5).z - 150) < 1e-9,
  );

  const refusal = (run: () => unknown): IAutoMovieMotionHumanRefusal | null => {
    try {
      run();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
      throw error;
    }
    return null;
  };
  let pass: number = 0;
  const shifting = refusal(() =>
    HumanPerformanceForces.resolve(input, () =>
      state([{ ...PULL, to: 1 + ++pass * 0.1 }]),
    ),
  );
  const stray = refusal(() =>
    HumanPerformanceForces.resolve(input, () =>
      state([{ ...PULL, subject: "referee" }]),
    ),
  );
  TestValidator.equals(
    "each refusal on its axis",
    [
      [shifting?.kind, shifting?.axis],
      [stray?.kind, stray?.axis, stray?.performer, stray?.act],
    ],
    [
      ["participant", "forces"],
      ["participant", "forces[0].subject", "tori", "throw"],
    ],
  );

  const delivered = (): string => {
    const placements: (readonly IAutoMovieMotionHumanForce[])[] = [];
    HumanPerformanceForces.resolve(input, (exerted) => {
      placements.push(exerted);
      return state([PULL, GROWING]);
    });
    return JSON.stringify(
      placements.map((forces: readonly IAutoMovieMotionHumanForce[]) =>
        (forces as readonly IAutoMovieMotionHumanSustainedForce[]).map(
          (f: IAutoMovieMotionHumanSustainedForce) => [
            f.subject,
            f.at,
            f.from,
            f.to,
            HumanForce.at(f, (f.from + f.to) / 2),
          ],
        ),
      ),
    );
  };
  TestValidator.equals("the delivery replays", delivered(), delivered());
}

/*
 * A placed state whose thrower performed one `throw` from film second 2 to 4,
 * exerting the forces.
 */
function state(
  forces: readonly IAutoMovieMotionHumanForceSustainedInput[],
): IAutoMovieMotionHumanPerformanceState {
  return {
    people: new Map([
      [
        "tori",
        {
          performer: { subject: "tori", body: {} },
          segments: [
            { name: "throw", start: 2, entryTime: 2, end: 4, plan: { forces } },
          ],
          overlays: [],
        },
      ],
      [
        "uke",
        {
          performer: { subject: "uke", body: {} },
          segments: [],
          overlays: [],
        },
      ],
    ]),
  } as unknown as IAutoMovieMotionHumanPerformanceState;
}
