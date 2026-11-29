import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSkill,
  IAutoMovieProficiency,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanRide } from "../../../../../packages/motions/src/lexicon/internal/HumanRide";
import { humanRideReach } from "../../../../../packages/motions/src/lexicon/internal/humanRideReach";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";

/**
 * A ride's hands reach their grips by skill and seed within the 0.6 s take. The
 * seed and novice takes of the stock scooter and motorcycle rides were
 * byte-identical to the scene because the ride read neither, and this guards
 * that.
 *
 * With a 0.6 s take, an elite rider's hands set off together and reach in about
 * 0.55 x 0.6 = 0.33 s, so both hold at 0.45 s. A novice's second hand waits
 * 0.25 x 0.6 = 0.15 s and then reaches in about 0.65 x 0.6 = 0.39 s, so it has
 * not left at 0.149 s and does not yet hold at 0.40 s; a hand reaching alone,
 * as on a car's wheel, sets off at once. At every seed and both levels, both
 * hands are free at the start and hold at the take, and the trunk leans no
 * further than the hand furthest behind. Across seeds each reach's time
 * changes.
 */
export function test_motions_lexicon_ride_reach(): void {
  const seeds: string[] = Array.from(
    { length: 16 },
    (_: unknown, i: number): string => `ride-${i}`,
  );
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  function reach(
    level: IAutoMovieProficiency.Level,
    seed: string,
    reaching: readonly AutoMovieHumanSide[] = sides,
  ): humanRideReach.IReach {
    const skill: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
      { level },
      seed,
    );
    const context: Pick<
      IAutoMovieMotionHumanActionContext,
      "skill" | "random"
    > = {
      skill,
      random: (channel: string) =>
        HumanSkill.stream(skill, "rider", "ride", 0, channel),
    };
    return humanRideReach(context, HumanRide.TAKE, reaching);
  }

  for (const seed of seeds)
    for (const level of ["novice", "elite"] as const) {
      const hands: humanRideReach.IReach = reach(level, seed);
      TestValidator.predicate(
        `${level} ${seed}: both hands start free and hold by the take`,
        sides.every(
          (side: AutoMovieHumanSide): boolean =>
            hands.share(side, 0) === 0 &&
            hands.share(side, HumanRide.TAKE) === 1,
        ) && hands.lean(HumanRide.TAKE) === 1,
      );
      TestValidator.predicate(
        `${level} ${seed}: the trunk leans no further than the hand behind`,
        [0.05, 0.1, 0.2, 0.3, 0.4, 0.5].every(
          (at: number): boolean =>
            hands.lean(at) ===
            Math.min(hands.share("left", at), hands.share("right", at)),
        ),
      );
    }

  for (const seed of seeds) {
    const elite: humanRideReach.IReach = reach("elite", seed);
    TestValidator.predicate(
      `elite ${seed}: both hands set off together and hold by 0.45 s`,
      sides.every(
        (side: AutoMovieHumanSide): boolean =>
          elite.share(side, 0.01) > 0 && elite.share(side, 0.45) === 1,
      ),
    );
    const novice: humanRideReach.IReach = reach("novice", seed);
    TestValidator.predicate(
      `novice ${seed}: the left grip is taken and then the right`,
      novice.share("left", 0.149) > 0 &&
        novice.share("right", 0.149) === 0 &&
        novice.share("right", 0.151) > 0 &&
        novice.share("right", 0.4) < 1,
    );
    const alone: humanRideReach.IReach = reach("novice", seed, ["right"]);
    TestValidator.predicate(
      `novice ${seed}: a hand reaching alone sets off at once and leads the lean`,
      alone.share("right", 0.01) > 0 &&
        alone.lean(0.2) === alone.share("right", 0.2),
    );
  }

  const timed: Set<number> = new Set(
    seeds.map((seed: string): number =>
      reach("elite", seed).share("left", 0.2),
    ),
  );
  TestValidator.predicate(
    "the seed varies each reach",
    timed.size === seeds.length,
  );
}
