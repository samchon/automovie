import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRitual,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRitual,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * The devotional acts play as their shipped touch, kneel and gesture actions,
 * in the rite's order, and pass the take verdicts.
 *
 * Scenarios, a performer at the origin facing +Z on an m-average body:
 *
 * 1. A Latin sign of the cross, a stand of 0.3 s and then four fingertip touches,
 *    passes the verdicts and touches the forehead, the sternum, the left
 *    shoulder and the right shoulder in that order.
 * 2. A Byzantine sign of the cross touches the right shoulder before the left.
 * 3. A genuflection with the cross signed first plays the four touches and then
 *    one kneel on the right knee, and passes the verdicts.
 * 4. A kneeling prayer of 2 s plays one kneel with a palms-together gesture of
 *    the same hold placed over it, and passes the verdicts.
 */
export async function test_motions_ritual_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const take = (
    seed: string,
    act: (chain: AutoMovieMotionHumanChain) => AutoMovieMotionHumanChain,
  ): AutoMovieMotionHumanPerformance =>
    new AutoMovieMotionHumanPerformance({
      seed,
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: act(AutoMovieMotionHumanChain.subject("a").stand({ hold: 0.3 }))
        .node,
    });
  const regions = (
    performance: AutoMovieMotionHumanPerformance,
  ): IAutoMovieMotionHumanRitual.ICrossRegion[] =>
    performance
      .segments("a")
      .filter(
        (segment: IAutoMovieMotionHumanSegment): boolean =>
          segment.law.name === "touch",
      )
      .map(
        (segment: IAutoMovieMotionHumanSegment) =>
          (segment.params as { target: { region: IAutoMovieMotionHumanRitual.ICrossRegion } })
            .target.region,
      );
  const laws = (performance: AutoMovieMotionHumanPerformance): string[] =>
    performance
      .segments("a")
      .map((segment: IAutoMovieMotionHumanSegment): string => segment.law.name);

  const latin: AutoMovieMotionHumanPerformance = take("ritual-latin", (chain) =>
    AutoMovieMotionHumanRitual.signOfCross(chain, {}),
  );
  TestValidator.equals("latin order", regions(latin), [
    "forehead",
    "sternum",
    "shoulderLeft",
    "shoulderRight",
  ]);
  assertTakeClean("latin sign of the cross", latin);

  const byzantine: AutoMovieMotionHumanPerformance = take(
    "ritual-byzantine",
    (chain) =>
      AutoMovieMotionHumanRitual.signOfCross(chain, { rite: "byzantine" }),
  );
  TestValidator.equals("byzantine order", regions(byzantine), [
    "forehead",
    "sternum",
    "shoulderRight",
    "shoulderLeft",
  ]);

  const genuflect: AutoMovieMotionHumanPerformance = take(
    "ritual-genuflect",
    (chain) => AutoMovieMotionHumanRitual.genuflect(chain, { cross: true }),
  );
  TestValidator.equals("genuflect laws", laws(genuflect), [
    "stand",
    "touch",
    "touch",
    "touch",
    "touch",
    "kneel",
  ]);
  assertTakeClean("genuflection", genuflect);

  const prayer: AutoMovieMotionHumanPerformance = take("ritual-prayer", (chain) =>
    AutoMovieMotionHumanRitual.kneelingPrayer(chain, { hold: 2 }),
  );
  TestValidator.equals("prayer laws", laws(prayer), ["stand", "kneel"]);
  TestValidator.equals(
    "prayer gesture",
    prayer
      .overlays("a")
      .map((segment: IAutoMovieMotionHumanSegment) => [
        segment.law.name,
        (segment.params as { kind: string; hold: number }).kind,
        (segment.params as { kind: string; hold: number }).hold,
      ]),
    [["gesture", "palmsTogether", 2]],
  );
  assertTakeClean("kneeling prayer", prayer);
}
