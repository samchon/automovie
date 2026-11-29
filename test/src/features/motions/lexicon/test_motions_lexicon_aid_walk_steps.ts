import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSkill,
  IAutoMovieProficiency,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanAidWalkSteps } from "../../../../../packages/motions/src/lexicon/internal/humanAidWalkSteps";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { nclose } from "../../internal/nclose";

/**
 * An aided walk spends each station's authored seconds by skill and seed. The
 * seed and novice takes of the stock cane and crutch walks were byte-identical
 * to the scene because the walk read neither, and this guards that.
 *
 * In a 0.9 s station a novice cane walker stands 0.15 x 0.9 = 0.135 s on both
 * feet while the cane leads, and an elite one steps at once. A walker keeps
 * three 0.3 s thirds at every skill, since the frame already leads its steps.
 * The steps always fill the station exactly, the lead step within half again of
 * half the rest. A 0.18 m step over 0.45 s swings for 0.3 s, so its landing
 * scatter's spread is 0.012 x 0.18 / 0.3 = 7.2 mm for a novice and a third of
 * that for an elite, on the same seeded disc of at most two spreads.
 */
export function test_motions_lexicon_aid_walk_steps(): void {
  function context(
    level: IAutoMovieProficiency.Level,
    seed: string,
  ): Pick<IAutoMovieMotionHumanActionContext, "skill" | "random"> {
    const skill: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
      { level },
      seed,
    );
    return {
      skill,
      random: (channel: string) =>
        HumanSkill.stream(skill, "walker", "aidWalk", 0, channel),
    };
  }
  const seeds: string[] = Array.from(
    { length: 16 },
    (_: unknown, i: number): string => `aid-${i}`,
  );

  for (const seed of seeds)
    for (const [walker, level, settle] of [
      [false, "novice", 0.135],
      [false, "elite", 0],
      [true, "novice", 0.3],
      [true, "elite", 0.3],
    ] as const) {
      const steps: humanAidWalkSteps.ISteps = humanAidWalkSteps(
        context(level, seed),
        walker,
        1,
        0.9,
      );
      const half: number = (0.9 - settle) / 2;
      TestValidator.predicate(
        `${walker ? "walker" : "cane"} ${level} ${seed} fills its station`,
        nclose(steps.settle, settle, 1e-12) &&
          nclose(steps.settle + steps.lead + steps.trail, 0.9, 1e-12) &&
          steps.lead >= 0.5 * half &&
          steps.lead <= 1.5 * half &&
          steps.trail > 0,
      );
    }
  const leads: Set<number> = new Set(
    seeds.map(
      (seed: string): number =>
        humanAidWalkSteps(context("trained", seed), false, 1, 0.9).lead,
    ),
  );
  TestValidator.predicate(
    "the seed varies how the steps share a station",
    leads.size === seeds.length,
  );

  const from: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const to: IAutoMovieVector3 = { x: 0, y: 0, z: 0.18 };
  function offset(level: IAutoMovieProficiency.Level, seed: string): number[] {
    const landed: IAutoMovieVector3 = humanAidWalkSteps.land(
      context(level, seed),
      1,
      "left",
      from,
      to,
      0.45,
    );
    return [landed.x - to.x, landed.y - to.y, landed.z - to.z];
  }
  for (const seed of seeds) {
    const [nx, ny, nz] = offset("novice", seed) as [number, number, number];
    const [ex, ey, ez] = offset("elite", seed) as [number, number, number];
    TestValidator.predicate(
      `landing ${seed} stays on the floor within two spreads, a novice's three times an elite's`,
      ny === 0 &&
        ey === 0 &&
        Math.hypot(nx, nz) <= 2 * 0.0072 + 1e-12 &&
        nclose(nx, 3 * ex, 1e-12) &&
        nclose(nz, 3 * ez, 1e-12),
    );
  }
  const landings: Set<string> = new Set(
    seeds.map((seed: string): string => offset("trained", seed).join()),
  );
  TestValidator.predicate(
    "the seed varies where a foot lands",
    landings.size === seeds.length,
  );
}
