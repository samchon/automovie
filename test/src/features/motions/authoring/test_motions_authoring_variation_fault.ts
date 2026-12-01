import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** A boxer's dropped guard: full for a novice, absent for an elite. */
const BOXING: IAutoMovieMotionHumanVariation.IDiscipline = {
  name: "boxing",
  ranges: [],
  faults: [
    {
      key: "guard.drop",
      weight: {
        key: "guard.drop",
        novice: 1,
        elite: 0,
        unit: "",
        source: { type: "cited", citation: "a test fault" },
        scatter: [0.1, 0.1],
      },
      chance: {
        key: "guard.drop.chance",
        novice: 0.8,
        elite: 0.2,
        unit: "",
        source: { type: "cited", citation: "a test chance" },
      },
    },
  ],
};

/** The seeds the fault is read over. */
const SEEDS: readonly string[] = Array.from(
  { length: 300 },
  (_: unknown, i: number): string => `seed-${i}`,
);

/**
 * A discipline's fault weighs its shape, a part of modifiers, by how strongly
 * the performer shows it and whether this instance does, and a phase length
 * can be a declared range or a free-space movement, both read through the
 * performer.
 *
 * Scenarios, a boxer's dropped guard (weight 1 to 0, chance 0.8 to 0.2):
 *
 * 1. The guard's modifier peak is scaled by the reported weight, which is
 *    within [0, 1], falls with skill on average, and is 0 (no modifier) at
 *    the elite.
 * 2. Over 300 seeds the novice shows the fault in about 80 % of instances.
 * 3. The same seed replays the same part.
 * 4. A key the discipline does not declare is refused on `key`, a part with
 *    a primitive on `part`, alike for two seeds.
 * 5. A phase of a declared range in seconds lasts the range's value at the
 *    skill and reports it; a free-space phase lasts the performer's
 *    transport time; both appear in the phases' `uses`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the weight, the chance, determinism, the refusals and the ranged and free-space lengths.
 * @evidence contracts/development/testing.md#behavioral-verification Weighs a probe fault part through performers' contexts and builds phases with ranged and transported lengths.
 * @evidence contracts/development/testing.md#independent-expectations The weight bounds and the chance are the declared ranges' values; the ranged phase's seconds are the range read without scatter.
 */
export async function test_motions_authoring_variation_fault(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = (
    p: number,
    seed: string = "unit",
  ): IAutoMovieMotionHumanActionContext => ({
    ...motionActionContext(body, {}, { seed }),
    skill: HumanSkill.resolve({ type: "continuous", p }, seed),
    discipline: BOXING,
  });
  const guard: IAutoMovieMotionHumanModifier = {
    name: "guard",
    stage: "reach",
    channels: ["rightArm"],
    influence: { from: 0.2, to: 0.8, rise: 0.1, fall: 0.1, peak: 1 },
    write: (
      props: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => props.posture,
  };
  const shape: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanAuthoring.part({ modifiers: [guard] });
  const weigh = (p: number, seed: string): IAutoMovieMotionHumanAuthoring.IPart =>
    AutoMovieMotionHumanVariation.fault(context(p, seed), {
      key: "guard.drop",
      part: shape,
    });
  const weight = (part: IAutoMovieMotionHumanAuthoring.IPart): number =>
    part.variations!.find((u) => u.key === "guard.drop.weight")!.value;

  let scaled: boolean = true;
  let novice: number = 0;
  let amateur: number = 0;
  let shown: number = 0;
  for (const seed of SEEDS) {
    const a = weigh(0, seed);
    const b = weigh(0.4, seed);
    const w: number = weight(a);
    scaled &&=
      w >= 0 &&
      w <= 1 &&
      (w === 0
        ? a.modifiers.length === 0
        : nclose(a.modifiers[0]!.influence.peak, w));
    novice += w;
    amateur += weight(b);
    if (w > 0) ++shown;
  }
  TestValidator.predicate(
    "the peak is scaled by a weight in [0, 1] that falls with skill",
    scaled &&
      novice > amateur &&
      weigh(1, "e").modifiers.length === 0 &&
      weight(weigh(1, "e")) === 0,
  );
  TestValidator.predicate(
    "the novice shows the fault in about its chance of instances",
    Math.abs(shown / SEEDS.length - 0.8) < 0.07,
  );
  TestValidator.equals(
    "the same seed replays the part",
    JSON.stringify(weigh(0.3, "r")),
    JSON.stringify(weigh(0.3, "r")),
  );

  const refused = (run: () => unknown): string | undefined => {
    try {
      run();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal)
        return (error as IAutoMovieMotionHumanRefusal).axis;
      throw error;
    }
    return undefined;
  };
  const axes = (seed: string): (string | undefined)[] => [
    refused(() =>
      AutoMovieMotionHumanVariation.fault(context(0, seed), {
        key: "guard.high",
        part: shape,
      }),
    ),
    refused(() =>
      AutoMovieMotionHumanVariation.fault(context(0, seed), {
        key: "guard.drop",
        part: {
          ...shape,
          primitives: [
            {
              channels: ["head"],
              from: 0,
              to: 1,
              write: (posture: IAutoMovieMotionHumanPosture) => posture,
            },
          ],
        },
      }),
    ),
  ];
  TestValidator.equals("refusals on key and part", axes("a"), ["key", "part"]);
  TestValidator.equals("refusals do not depend on the seed", axes("b"), axes("a"));

  const hold: IAutoMovieMotionHumanVariation.IRange = {
    key: "hold.seconds",
    novice: 0.6,
    elite: 0.3,
    unit: "s",
    source: { type: "cited", citation: "a test hold" },
    axis: "timing",
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context(0), {
    phases: [
      { name: "hold", length: { type: "range", range: hold } },
      { name: "swing", length: { type: "transport", reach: 0.5 }, fixed: true },
    ],
  });
  const transport: number = AutoMovieMotionHumanVariation.transport(context(0), {
    distance: 0.5,
    target: 0,
  }).seconds;
  TestValidator.predicate(
    "a ranged phase lasts its range at the skill; a free-space phase the performer's time",
    nclose(phases.at("swing") - phases.at("hold"), 0.6) &&
      nclose(phases.duration - phases.at("swing"), transport) &&
      phases.uses?.some((u) => u.key === "hold.seconds" && nclose(u.value, 0.6)) === true &&
      phases.uses?.some((u) => u.key === "variation.slope") === true,
  );
}
