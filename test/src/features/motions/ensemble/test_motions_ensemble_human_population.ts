import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPopulation,
  IAutoMoviePose,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanPopulation } from "../../../../../packages/motions/src/internal/ensemble/HumanPopulation";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";
import { standing as humanPopulationStanding } from "../../../../../packages/motions/src/internal/ensemble/human-population/standing";
import { cycle as humanPopulationCycle } from "../../../../../packages/motions/src/internal/ensemble/human-population/cycle";
import type { ISegment as IHumanPopulationSegment } from "../../../../../packages/motions/src/internal/ensemble/human-population/ISegment";
import type { IPerformance as IHumanPopulationPerformance } from "../../../../../packages/motions/src/internal/ensemble/human-population/IPerformance";

/**
 * Check normalized standing and cycling templates sampled from a performed
 * track.
 *
 * Scenarios:
 *
 * 1. Hold the placed stand's settled pose at every phase. Normalize its heading
 *    and horizontal position, keep its 0.9 m root height, and report a
 *    two-second period with no stride.
 * 2. Admit settled at the terminal stand endpoint. Refuse invalid phase count, a
 *    missing active stand, walking, prop support and a successor occupying the
 *    settled instant.
 * 3. Use left heel strikes at 0.2 and 1.2 s for a one-second, one-metre cycle.
 *    Remove progression from each sampled pose and refuse a window without a
 *    whole stride.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases specify which settled endpoint and repeated foot strike qualify and how normalized poses read.
 * @evidence contracts/development/testing.md#behavioral-verification The public templates consume a typed schedule with deterministic displayed poses and explicit phase and support controls.
 * @evidence contracts/development/testing.md#independent-expectations The event times and the prescribed one-metre-per-second +X route give the stride, period and normalized root analytically.
 */
export async function test_motions_ensemble_human_population(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {});
  const entry: IAutoMovieMotionHumanEntryState = {
    ...context.entry,
    feet: {
      left: { ...context.entry.feet.left, planted: false },
      right: { ...context.entry.feet.right, planted: false },
    },
  };
  const east = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    90,
  );
  const asked: number[] = [];
  function pose(seconds: number): IAutoMoviePose {
    asked.push(seconds);
    return {
      skeleton: body.skeleton.id,
      root: {
        translation: { x: seconds, y: 0.9, z: 0 },
        rotation: east,
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [],
    };
  }
  function segment(
    props: Partial<ISegment> & Pick<ISegment, "offset" | "end">,
    events: ISegment["motion"]["events"],
    end: number,
    support: "ground" | "prop" = "ground",
  ): ISegment {
    return {
      index: 0,
      name: "stand",
      entryTime: props.offset,
      ...props,
      motion: {
        events,
        end,
        contacts: [
          {
            part: "leftFoot",
            kind: "plant",
            start: 0,
            end: 1,
            support:
              support === "ground"
                ? { kind: "ground" }
                : { kind: "prop", subject: "box" },
          },
        ],
      },
      context: { body, entry },
    };
  }
  function performance(segments: readonly ISegment[]): IPerformance {
    return {
      segments: () => segments,
      pose: () => pose,
    };
  }
  const settled = [{ name: "settled", time: 0.5 }];
  const stand: IPerformance = performance([
    segment({ offset: 1, end: 3 }, settled, 2),
  ]);
  const held: IAutoMovieMotionHumanPopulation.ICycle = humanPopulationStanding(
    stand,
    "t",
    1.2,
    3,
  );
  TestValidator.predicate(
    "a held stand",
    asked.at(-1) === 1.5 &&
      held.gait === "stand" &&
      held.period === 2 &&
      held.strideMeters === 0 &&
      held.poses.length === 3 &&
      held.poses.every(
        (p: IAutoMoviePose): boolean =>
          vclose(p.root!.translation, { x: 0, y: 0.9, z: 0 }, ROUNDING) &&
          qclose(p.root!.rotation, { x: 0, y: 0, z: 0, w: 1 }, ROUNDING),
      ),
  );
  TestValidator.equals(
    "settled at a short final stand's end",
    humanPopulationStanding(
      performance([
        segment({ offset: 0, end: 0.25 }, [{ name: "settled", time: 0.25 }], 0.25),
      ]),
      "t",
      0,
      1,
    ).period,
    0.25,
  );
  function refused(
    of: IPerformance,
    from: number,
    samples: number,
    take: "standing" | "cycle" = "standing",
  ): string | undefined {
    try {
      HumanPopulation[take](of, "t", from, samples);
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    }
    return undefined;
  }
  TestValidator.equals(
    "standing refusals",
    [
      refused(stand, 1.2, 0),
      refused(stand, 3.5, 3),
      refused(
        performance([segment({ offset: 1, end: 3, name: "walk" }, settled, 2)]),
        1.2,
        3,
      ),
      refused(
        performance([segment({ offset: 1, end: 3 }, settled, 2, "prop")]),
        1.2,
        3,
      ),
      refused(
        performance([
          segment({ offset: 1, end: 3 }, settled, 2),
          segment({ offset: 1.5, end: 3, index: 1 }, settled, 1.5),
        ]),
        1.2,
        3,
      ),
    ],
    ["samples", "standing", "standing", "standing", "standing"],
  );
  const walk: IPerformance = performance([
    segment(
      { offset: 0, end: 2, name: "walk" },
      [
        { name: "leftHeelStrike1", time: 0.2 },
        { name: "rightHeelStrike1", time: 0.7 },
        { name: "leftHeelStrike2", time: 1.2 },
      ],
      2,
    ),
  ]);
  const cycle: IAutoMovieMotionHumanPopulation.ICycle = humanPopulationCycle(
    walk,
    "t",
    0.1,
    4,
  );
  TestValidator.predicate(
    "a walk cycle",
    cycle.gait === "walk" &&
      Math.abs(cycle.period - 1) < ROUNDING &&
      Math.abs(cycle.strideMeters! - 1) < ROUNDING &&
      cycle.poses.length === 4 &&
      cycle.poses.every(
        (p: IAutoMoviePose): boolean =>
          vclose(p.root!.translation, { x: 0, y: 0.9, z: 0 }, ROUNDING) &&
          qclose(p.root!.rotation, { x: 0, y: 0, z: 0, w: 1 }, ROUNDING),
      ),
  );
  TestValidator.equals(
    "no whole stride",
    refused(walk, 0.8, 4, "cycle"),
    "cycle",
  );
}

/** A take's placed action. */
type ISegment = IHumanPopulationSegment;

/** A take's performance. */
type IPerformance = IHumanPopulationPerformance;

/** Rounding of a quarter turn taken out, metres and quaternion units. */
const ROUNDING: number = 1e-12;
