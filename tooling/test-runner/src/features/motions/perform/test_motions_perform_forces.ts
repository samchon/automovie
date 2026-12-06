import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSustainedForce,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanRefusal } from "../../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import { resolve as humanPerformanceForcesResolve } from "../../../../../../packages/motions/src/internal/performance-state/human-performance-forces/resolve";
import { prepareAt as humanForcePrepareAt } from "../../../../../../packages/motions/src/internal/force-exchange/human-force/prepareAt";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/** A 120 N forward pull on the partner's right wrist, 0.4 to 1.4 s of the act. */
const PULL: IAutoMovieMotionHumanForceSustainedInput = {
  kind: "sustained",
  subject: "uke",
  at: "wristRight",
  start: 0.4,
  end: 1.4,
  force: { x: 0, y: 0, z: 120 },
};

/** A pull growing 100 N per second of the act, from 1.5 s to 3 s of it. */
const GROWING: IAutoMovieMotionHumanForceSustainedInput = {
  kind: "sustained",
  subject: "uke",
  at: "wristLeft",
  start: 1.5,
  end: 3,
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
export async function test_motions_perform_forces(): Promise<void> {
  const { state: standing } = await standingPerformanceState();
  const actor = standing.people[0]!;
  const tori: IAutoMovieMotionHumanSegment.IPerson = {
    ...actor,
    performer: { ...actor.performer, subject: "tori" },
    overlays: [],
  };
  const uke: IAutoMovieMotionHumanSegment.IPerson = {
    ...actor,
    performer: { ...actor.performer, subject: "uke" },
    segments: [],
    overlays: [],
  };
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "unit",
    performers: [tori.performer, uke.performer],
    composition: { type: "sequence", parts: [] },
  };
  function state(
    forces: readonly IAutoMovieMotionHumanForceSustainedInput[],
  ): IHumanPerformanceState {
    const stand = actor.segments[0]!;
    const throwing: IAutoMovieMotionHumanSegment = {
      ...stand,
      name: "throw",
      offset: 2,
      entryTime: 2,
      end: 4,
      motion: { ...stand.motion, end: 2, forces },
    };
    return { ...standing, people: [{ ...tori, segments: [throwing] }, uke] };
  }
  const given: (readonly IAutoMovieMotionHumanForce[])[] = [];
  humanPerformanceForcesResolve(input, (exerted) => {
    given.push(exerted);
    return state([]);
  });
  TestValidator.predicate(
    "no force: the people are placed once",
    given.length === 1 && given[0]!.length === 0,
  );

  given.length = 0;
  humanPerformanceForcesResolve(input, (exerted) => {
    given.push(exerted);
    return state([PULL, GROWING, { ...PULL, start: 2.5, end: 3 }]);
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
      Math.abs(second[0]!.start - 2.4) < 1e-12 &&
      Math.abs(second[0]!.end - 3.4) < 1e-12 &&
      humanForcePrepareAt(second[0]!)(3).z === 120 &&
      Math.abs(second[1]!.start - 3.5) < 1e-12 &&
      second[1]!.end === 4 &&
      Math.abs(humanForcePrepareAt(second[1]!)(3.5).z - 150) < 1e-9,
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
    humanPerformanceForcesResolve(input, () =>
      state([{ ...PULL, end: 1 + ++pass * 0.1 }]),
    ),
  );
  const stray = refusal(() =>
    humanPerformanceForcesResolve(input, () =>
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
    humanPerformanceForcesResolve(input, (exerted) => {
      placements.push(exerted);
      return state([PULL, GROWING]);
    });
    return JSON.stringify(
      placements.map((forces: readonly IAutoMovieMotionHumanForce[]) =>
        (forces as readonly IAutoMovieMotionHumanSustainedForce[]).map(
          (f: IAutoMovieMotionHumanSustainedForce) => [
            f.subject,
            f.at,
            f.start,
            f.end,
            humanForcePrepareAt(f)((f.start + f.end) / 2),
          ],
        ),
      ),
    );
  };
  TestValidator.equals("the delivery replays", delivered(), delivered());
}
