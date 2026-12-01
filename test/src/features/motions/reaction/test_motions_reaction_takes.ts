import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanFall,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * The shipped reactions played through the public chain: an m-average
 * performer at the origin facing +Z stands 0.3 s and reacts.
 *
 * Scenarios, one take each:
 *
 * 1. `flinch` at full intensity.
 * 2. `give` of the head and of the trunk.
 * 3. `stagger` from a 0.5 m/s push from ahead.
 * 4. `knockdown` and a forward `collapse`.
 * 5. `perturb` with no push on the body, absorbed, and as a stated fall.
 *
 * Each take plays the reaction as a segment and passes the take verdicts.
 */
export async function test_motions_reaction_takes(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const play = (
    label: string,
    name: AutoMovieMotionHumanActionName,
    params: object,
  ): void => {
    const take: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: label,
        performers: [
          {
            subject: "a",
            body,
            at: { x: 0, y: 0, z: 0 },
            yaw: 0,
            proficiency: { level: "trained" },
          },
        ],
        // `collapse` is not in the default vocabulary; the take registers it.
        laws: [AutoMovieMotionHumanFall.collapse as IAutoMovieMotionHumanActionLaw],
        composition: AutoMovieMotionHumanChain.subject("a")
          .stand({ hold: 0.3, sway: 0 })
          .registered(name, params).node,
      });
    TestValidator.predicate(
      `${label} plays as a segment`,
      take
        .segments("a")
        .some((segment: IAutoMovieMotionHumanSegment): boolean => segment.name === name),
    );
    assertTakeClean(label, take);
  };

  // Every take is played before any failure is reported, so one fault does not
  // hide another.
  const takes: [string, AutoMovieMotionHumanActionName, object][] = [
    // 1. The flinch.
    ["flinch", "flinch", { intensity: 1 }],
    // 2. The gives.
    ["give head", "give", { part: "head" }],
    ["give trunk", "give", { part: "trunk" }],
    // 3. The stagger.
    ["stagger", "stagger", { speed: 0.5 }],
    // 4. The falls.
    ["knockdown", "knockdown", {}],
    ["collapse forward", "collapse", { direction: "forward" }],
    // 5. The perturbations.
    ["perturb absorbed", "perturb", {}],
    ["perturb fall", "perturb", { outcome: "fall" }],
  ];
  const faults: string[] = takes.flatMap(
    ([label, name, params]: [string, AutoMovieMotionHumanActionName, object]): string[] => {
      try {
        play(label, name, params);
        return [];
      } catch (error) {
        return [error instanceof Error ? error.message : String(error)];
      }
    },
  );
  TestValidator.equals("every reaction take is clean", faults, []);
}
