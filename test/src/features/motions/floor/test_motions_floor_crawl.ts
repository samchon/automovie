import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { crawlCourse } from "../../../../../packages/motions/src/floor/internal/crawlCourse";
import { crawlDownTiming } from "../../../../../packages/motions/src/floor/internal/crawlDownTiming";
import { crawlUnder } from "../../../../../packages/motions/src/floor/internal/crawlUnder";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

namespace part_crawl_course {
  /** Rounding of one minimum-jerk share and one parabola, metres. */
  const ROUNDING: number = 1e-12;

  /** The minimum-jerk share at a quarter, `10/64 - 15/256 + 6/1024`. */
  const QUARTER: number = 10 / 64 - 15 / 256 + 6 / 1024;

  /**
   * `crawlCourse` carries each limb from print to print over its swing on the
   * minimum-jerk share of the swing's time (Flash and Hogan 1985), lifted on
   * the parabola `4 h p (1 - p)`, and holds it on its print between swings.
   *
   * The left hand here has prints 0.3 m apart along x, swings of 0.4 s lifting
   * at 1 and 2 s, and a 5 cm lift; the left knee lifts 2 cm.
   *
   * Scenarios:
   *
   * 1. Before its first swing a limb is on its entry print.
   * 2. Half way through a swing it is half way and at its full lift.
   * 3. A quarter through the second swing it is at `0.3 + 0.3 s(1/4)` and `4 h
   *    (1/4)(3/4)` high.
   * 4. At a touchdown and after the last swing it is on the print it reached.
   * 5. A knee lifts by the knee's height.
   */
  export function verify(): void {
    const place: (
      limb: IAutoMovieMotionHumanCrawl.Limb,
      seconds: number,
    ) => IAutoMovieVector3 = crawlCourse({
      limbs: ["leftHand", "leftKnee"],
      cycles: 2,
      print: (
        _limb: IAutoMovieMotionHumanCrawl.Limb,
        k: number,
      ): IAutoMovieVector3 => ({
        x: 0.3 * k,
        y: 0,
        z: 0,
      }),
      lift: (_limb: IAutoMovieMotionHumanCrawl.Limb, k: number): number => k,
      swing: 0.4,
      handLift: 0.05,
      kneeLift: 0.02,
    });

    // 1. On the entry print.
    TestValidator.predicate(
      "before the first swing",
      vclose(place("leftHand", 0.5), { x: 0, y: 0, z: 0 }, ROUNDING),
    );

    // 2. Half way and fully lifted.
    TestValidator.predicate(
      "half way through a swing",
      vclose(place("leftHand", 1.2), { x: 0.15, y: 0.05, z: 0 }, ROUNDING),
    );

    // 3. A quarter through the second swing.
    TestValidator.predicate(
      "a quarter through the second swing",
      vclose(
        place("leftHand", 2.1),
        { x: 0.3 + 0.3 * QUARTER, y: 4 * 0.05 * 0.25 * 0.75, z: 0 },
        ROUNDING,
      ),
    );

    // 4. On the reached print.
    TestValidator.predicate(
      "at a touchdown",
      vclose(place("leftHand", 1.4), { x: 0.3, y: 0, z: 0 }, ROUNDING),
    );
    TestValidator.predicate(
      "after the last swing",
      vclose(place("leftHand", 5), { x: 0.6, y: 0, z: 0 }, ROUNDING),
    );

    // 5. The knee's own lift.
    TestValidator.predicate(
      "a knee's lift",
      vclose(place("leftKnee", 1.2), { x: 0.15, y: 0.02, z: 0 }, ROUNDING),
    );
  }
}

namespace part_crawl_down_timing {
  /** Rounding of a sum of forward-kinematics distances, seconds. */
  const ROUNDING: number = 1e-9;

  /**
   * `crawlDownTiming` times the keys of a way down to the floor by how far the
   * limbs travel between them: the first key at 0, the second at `sit`, and
   * each later one at `sit` times its summed limb travel over the first
   * stretch's.
   *
   * The body is built whole (`humanFixtureBody`): the keys are posed by forward
   * kinematics over the rig.
   *
   * Scenarios, the average man upright, the keys his posture moved along +X by
   * 0, 0.1 and 0.3 m, so every limb bone travels 0.1 and then 0.2 m:
   *
   * 1. With `sit` 0.8 s the keys fall at 0, 0.8 and 0.8 x 3 = 2.4 s.
   */
  export async function verify(): Promise<void> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    function at(x: number): IAutoMovieMotionHumanPosture {
      return {
        root: { x, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      };
    }
    const times: number[] = crawlDownTiming(
      body,
      [at(0), at(0.1), at(0.3)],
      0.8,
    );
    TestValidator.predicate(
      "the times",
      times.length === 3 &&
        nclose(times[0]!, 0, ROUNDING) &&
        nclose(times[1]!, 0.8, ROUNDING) &&
        nclose(times[2]!, 2.4, ROUNDING),
    );
  }
}

namespace part_crawl_under {
  /** Rounding of one subtraction per component, metres. */
  const ROUNDING: number = 1e-12;

  /**
   * `crawlUnder` lays a palm on the floor under its shoulder: the shoulder's
   * floor point less the wrist's offset from the palm, so the wrist stands over
   * the place the palm takes, at floor height.
   *
   * Scenarios:
   *
   * 1. A left shoulder at (0.18, 1.4, 0.05) over a wrist offset (0.01, 0.03,
   *    -0.04) lays its palm at (0.17, 0, 0.09).
   * 2. The right side reads its own shoulder and wrist.
   */
  export function verify(): void {
    const shoulders: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>> =
      {
        leftUpperArm: { x: 0.18, y: 1.4, z: 0.05 },
        rightUpperArm: { x: -0.18, y: 1.4, z: 0.05 },
      };
    const under: (side: AutoMovieHumanSide) => IAutoMovieVector3 = crawlUnder({
      local: (bone: AutoMovieHumanoidBone): IAutoMovieVector3 =>
        shoulders[bone]!,
      wrists: {
        left: { x: 0.01, y: 0.03, z: -0.04 },
        right: { x: -0.01, y: 0.03, z: -0.04 },
      },
    });
    TestValidator.predicate(
      "the left palm",
      vclose(under("left"), { x: 0.17, y: 0, z: 0.09 }, ROUNDING),
    );
    TestValidator.predicate(
      "the right palm",
      vclose(under("right"), { x: -0.17, y: 0, z: 0.09 }, ROUNDING),
    );
  }
}

/**
 * Check ground-crawl plants, lowering time, palm placement and the published
 * base command.
 *
 * Scenarios:
 *
 * 1. Follow 0.3 m hand strides through holds, swing midpoints, a quarter swing,
 *    touchdown and the terminal plant. The knee midpoint rises 0.02 m.
 * 2. With lowering keys at x = 0, 0.1 and 0.3 m, report 0, 0.8 and 2.4 s.
 * 3. Set mirrored palms at floor height, x = +/-0.17 m and z = 0.09 m.
 * 4. A one-cycle bear crawl ends crouched with diagonal hand and toe plants. Its
 *    plan publishes the requested hips balance. The stock law produces the same
 *    event records. A leaning entry is refused at `base`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the swing, lowering and shoulder-relative placement cases.
 * @evidence contracts/development/testing.md#behavioral-verification The fixtures exercise the crawl's course, lowering timing and mirrored palm projection.
 * @evidence contracts/development/testing.md#independent-expectations Expected points use the independent minimum-jerk polynomial and parabola, distance ratios between the lowering keys, and shoulder minus wrist offset.
 */
export async function test_motions_floor_crawl(): Promise<void> {
  part_crawl_course.verify();
  await part_crawl_down_timing.verify();
  part_crawl_under.verify();
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const props: IAutoMovieMotionHumanCrawl.IParams = {
    kind: "bear",
    count: 1,
    balance: { by: "hips", from: { event: "start" }, to: { event: "down" } },
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams> =
    motionActionContext(body, props);
  const base: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.crawl(
    { ...context, params: {} },
    props,
  );
  const stock: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanFloor.crawl.plan(context);
  TestValidator.equals("stock event records", stock.events, base.events);
  TestValidator.equals("arrival base", "crouched", base.base?.kind);
  TestValidator.equals("hips balance", "hips", base.balanceWindow?.by);
  TestValidator.predicate(
    "the bear crawl plants four limbs and bears on neither knee",
    base.contacts.length === 8 &&
      base.contacts.every((contact) => contact.kind === "plant"),
  );
  const pair: IAutoMovieMotionEvent[] = base.events.filter(
    (event: IAutoMovieMotionEvent): boolean =>
      event.name === "leftHandLiftoff1" || event.name === "rightKneeLiftoff1",
  );
  TestValidator.predicate(
    "the diagonal pair leaves together",
    pair.length === 2 && nclose(pair[0]!.share, pair[1]!.share, 1e-12),
  );
  try {
    AutoMovieMotionHumanBase.crawl(
      { ...context, entry: { ...context.entry, base: { kind: "leaning" } } },
      props,
    );
    throw new Error("Crawl accepted a leaning entry.");
  } catch (error) {
    TestValidator.predicate(
      "the wrong entry is refused at the base",
      error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "base",
    );
  }
}
