import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../../internal/arm-trajectory/timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "./HUMAN_ARM_COORDINATE_RATES";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "./HUMAN_ARM_TRAJECTORY_SPEED";
import { HumanArmTrajectoryKnots } from "./HumanArmTrajectoryKnots";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IHumanMinimumJerkSplineDerivatives } from "../../internal/posture-curves/IHumanMinimumJerkSplineDerivatives";
import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import type { IHumanPathParameterizationResult } from "./IHumanPathParameterizationResult";
import type { IHumanPathParameterizationTimed } from "./IHumanPathParameterizationTimed";
import { parametrizeHumanPath } from "./parametrizeHumanPath";
import {
  prepareHumanMinimumJerkSplineDerivatives,
} from "../../internal/posture-curves/prepareHumanMinimumJerkSplineDerivatives";
import { preparePlaceHumanArm } from "./preparePlaceHumanArm";
import { prepareReadHumanArmPaceSlower } from "../../internal/arm-trajectory/timing/prepareReadHumanArmPaceSlower";
import { timeHumanPath } from "./timeHumanPath";

/*
 * A laid trajectory's time-optimal timing along its own path, and the trajectory
 * retimed on it: TOPP-RA (`parametrizeHumanPath`, Pham and Pham 2018) on
 * the path the trajectory plays, its parameter the trajectory's own seconds. The joints
 * stay within their velocity and acceleration limits, and each probe against
 * its base within the law's own pace (`HumanArmTrajectoryModel.IContext.speed`). The path's
 * derivatives at the gridpoints are those of the bounded quintic path the
 * trajectory plays (`HumanArmTrajectoryKnots.bounded`). The paper's premise is a
 * fixed path: a retimed trajectory is read again in full, so whatever moves around
 * it in time is read at the new instants.
 *
 * A held site moves with the clock, so a hold's waypoints are pinned to their
 * instants and only the transports between them are retimed
 * (`prepareTransports`): each transport is laid rest to rest on the minimum-jerk law
 * (`HumanArmTrajectoryLay`), so it is one TOPP-RA problem at rest at both ends
 * over its own span: TOPP-RA from a path velocity of zero to zero
 * (`parametrizeHumanPath`'s `start` and `end`, ported from
 * hungpham2511/toppra 8a2a925, MIT, cpp/src/toppra/algorithm/toppra.cpp).
 */
export namespace HumanArmTrajectoryRetime {
  /*
   * The time-optimal timing of a trajectory along its path, at rest at both ends.
   * Parameter c: The context at the trajectory's instants.
   * Returns: The reader of the parameterisation and its time map, at each arm's
   * coordinates at each instant; the map's last time is the least duration that
   * keeps every limit.
   */
  export function prepareTiming(
    c: IPath,
  ): (x: readonly (readonly (readonly number[])[])[]) => ITiming {
    const s: readonly number[] = c.times;
    const bounded: ReturnType<typeof HumanArmTrajectoryKnots.prepareBounded> =
      HumanArmTrajectoryKnots.prepareBounded(c);
    const bases: readonly (readonly IBase[])[] = c.setups.map(
      (
        setup: IAutoMovieMotionHumanArmGeometry.ISetup,
        a: number,
      ): readonly IBase[] => {
        const place: ReturnType<typeof preparePlaceHumanArm> =
          preparePlaceHumanArm(setup, false);
        return s.map((_t: number, k: number): IBase => {
          const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
            c.frames[a]![k]!;
          return {
            frame,
            turn: AutoMovieEngineQuaternion.inverse(frame.parent.rotation),
            place: place(frame),
          };
        });
      },
    );
    const speeds: readonly number[] = s.map((t: number): number => c.speed(t));
    const highest: readonly number[] = c.setups.flatMap(
      () => HUMAN_ARM_COORDINATE_RATES,
    );
    const hardest: readonly number[] = c.setups.flatMap(
      () => HUMAN_ARM_COORDINATE_ACCELERATIONS,
    );
    const ranges: Pick<IVelocity, "lower" | "upper"> = {
      lower: s.map((): number[] => highest.map((v: number): number => -v)),
      upper: s.map((): number[] => [...highest]),
    };
    const paces: Pick<IVelocity, "lower" | "upper"> = {
      lower: speeds.map((speed: number): number[] =>
        c.setups.flatMap(() =>
          HUMAN_ARM_TRAJECTORY_SPEED.map((): number => -speed),
        ),
      ),
      upper: speeds.map((speed: number): number[] =>
        c.setups.flatMap(() =>
          HUMAN_ARM_TRAJECTORY_SPEED.map((): number => speed),
        ),
      ),
    };
    const accelerations: IHumanPathParameterizationProblem["accelerations"] = [
      {
        lower: hardest.map((v: number): number => -v),
        upper: [...hardest],
      },
    ];
    const derivatives = prepareHumanMinimumJerkSplineDerivatives(s);
    return (x: readonly (readonly (readonly number[])[])[]): ITiming => {
      const rates: HumanArmTrajectoryKnots.IRates = bounded(x);
      const first: number[][] = s.map((_, k: number): number[] =>
        rates.velocities.flatMap((arm: number[][]): number[] => arm[k]!),
      );
      const second: number[][] = s.map((_, k: number): number[] =>
        rates.accelerations.flatMap((arm: number[][]): number[] => arm[k]!),
      );

    // Each speed-bounded probe's place against its base at each instant, and
    // that place's path derivative.
      const probes: number[][] = s.map((): number[] => []);
      x.forEach((arm: readonly (readonly number[])[], a: number): void => {
      const local: number[][][] = HUMAN_ARM_TRAJECTORY_SPEED.map(
        (): number[][] => [],
      );
      s.forEach((_: number, k: number): void => {
        const { frame, turn, place }: IBase = bases[a]![k]!;
        const placed: IAutoMovieMotionHumanArmGeometry.IPlaced = place(arm[k]!);
        HUMAN_ARM_TRAJECTORY_SPEED.forEach((p: number, i: number): void => {
          const at: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.subtract(
              placed.probes[p]![0],
              frame.parent.position,
            ),
          );
          local[i]!.push([at.x, at.y, at.z]);
        });
      });
      for (const trajectory of local) {
        const rate: readonly IHumanMinimumJerkSplineDerivatives[] = derivatives(
          trajectory,
        );
        s.forEach((_: number, k: number): void => {
          probes[k]!.push(Math.hypot(...rate[k]!.velocity));
        });
      }
    });

      const parametrization: IHumanPathParameterizationResult = parametrizeHumanPath(
        {
          path: {
            gridpoints: s,
            first,
            second,
          },
          velocities: [
            { first, ...ranges },
            { first: probes, ...paces },
          ],
          accelerations,
          start: 0,
          end: 0,
        },
      );
      return {
        status: parametrization.status,
        timed: timeHumanPath(s, parametrization.parametrization),
      };
    };
  }

  /*
   * A trajectory retimed onto a span no shorter than its least: the time map slowed
   * uniformly to the span (Hollerbach 1984, every rate divided by the span's
   * ratio to the least, so every limit still holds), read at the context's own
   * instants on the trajectory's path (`ConstAccel::evalParams`).
   * Parameter c: The context at the trajectory's instants.
   * Parameter span: The span to fill, seconds.
   * Returns: The reader of each arm's coordinates at each of the context's
   * instants, at each arm's coordinates at each instant and the trajectory's
   * time map (`prepareTiming`).
   */
  export function prepareRetimed(
    c: IPath,
    span: number,
  ): (
    x: readonly (readonly (readonly number[])[])[],
    timed: IHumanPathParameterizationTimed,
  ) => number[][][] {
    const s: readonly number[] = c.times;
    const bounded: ReturnType<typeof HumanArmTrajectoryKnots.prepareBounded> =
      HumanArmTrajectoryKnots.prepareBounded(c);
    const curves: ReturnType<typeof HumanArmTrajectoryKnots.preparePositions> =
      HumanArmTrajectoryKnots.preparePositions(s);
    return (
      x: readonly (readonly (readonly number[])[])[],
      timed: IHumanPathParameterizationTimed,
    ): number[][][] => {
      const least: number = timed.times[timed.times.length - 1]!;
      const ratio: number = least / span;
    // The times every arm will sample, after the scale t' = (t - s0) · ratio.
      const segment: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        timed.times.length,
        (index: number): number => timed.times[index]!,
        "next",
      );
      const at: number[] = s.map((t: number): number => {
      const tau: number = (t - s[0]!) * ratio;
      const interval: number = segment(tau);
      const dt: number = tau - timed.times[interval]!;
      return (
        s[interval]! +
        dt * timed.velocities[interval]! +
        0.5 * dt * dt * timed.accelerations[interval]!
      );
    });
      const rates: HumanArmTrajectoryKnots.IRates = bounded(x);
      return x.map(
      (arm: readonly (readonly number[])[], a: number): number[][] => {
        const positions: (t: number) => HumanArmTrajectoryKnots.IPosition =
          curves(arm, rates.velocities[a]!, rates.accelerations[a]!);
        return at.map((t: number): number[] => positions(t).coordinates);
      },
    );
    };
  }

  /*
   * The trajectory's transports that take part in a failing reading, each retimed
   * on its own path between the two waypoints that pin it in time: the
   * trajectory's first and last waypoints, and every waypoint where an arm holds
   * a site, whose state its instant fixes. Each such transport's least
   * duration is its time-optimal timing at rest at both ends (`prepareTiming`),
   * and where it fits the transport's span, the transport is slowed onto that
   * span (`prepareRetimed`); the held waypoints keep their instants and
   * coordinates.
   * Parameter c: The context at the trajectory's instants.
   * Returns: The reader, at each arm's coordinates at each instant and whether
   * each waypoint takes part in a failing reading, of the trajectory with each
   * fitting transport retimed, and the largest ratio of a failing transport's
   * least duration to its span: at most one when every failing transport fits
   * its span.
   */
  export function prepareTransports(
    c: HumanArmTrajectoryModel.IContext,
  ): (
    x: readonly (readonly (readonly number[])[])[],
    failing: readonly boolean[],
  ) => ITransports {
    const pinned: (k: number) => boolean = preparePinned(c);
    const ends: number[] = [0];
    for (let k: number = 1; k < c.n; ++k)
      if (k === c.n - 1 || pinned(k)) ends.push(k);
    const legs: readonly ITransport[] = ends
      .slice(1)
      .map((to: number, i: number): ITransport => {
        const from: number = ends[i]!;
        const path: IPath = {
          ...c,
          n: to - from + 1,
          open: false,
          times: c.times.slice(from, to + 1),
          frames: c.frames.map(
            (
              arm: IAutoMovieMotionHumanArmGeometry.IFrame[],
            ): IAutoMovieMotionHumanArmGeometry.IFrame[] =>
              arm.slice(from, to + 1),
          ),
        };
        const span: number = c.times[to]! - c.times[from]!;
        return {
          from,
          to,
          path,
          span,
          timing: prepareTiming(path),
          retimed: prepareRetimed(path, span),
          slower:
            to - from === 1 ? prepareReadHumanArmPaceSlower(path) : undefined,
        };
      });
    return (
      x: readonly (readonly (readonly number[])[])[],
      failing: readonly boolean[],
    ): ITransports => {
      const out: number[][][] = x.map(
        (arm: readonly (readonly number[])[]): number[][] =>
          arm.map((q: readonly number[]): number[] => [...q]),
      );
      let ratio: number = 0;
      for (const { from, to, span, timing, retimed, slower } of legs) {
        let fails: boolean = false;
        for (let k: number = from; k <= to; ++k) if (failing[k]) fails = true;
        if (fails) {
          const own: number[][][] = out.map((arm: number[][]): number[][] =>
            arm.slice(from, to + 1),
          );
          if (to - from === 1) {
          // One interval between pinned waypoints, a hold's step: no path is
          // left to retime, and the span its probes need is their speed over
          // the pace (`prepareReadHumanArmPaceSlower`).
            ratio = Math.max(ratio, slower!(own));
            continue;
          }
          const timed: ITiming = timing(own);
          const least: number =
          timed.timed.times[timed.timed.times.length - 1]!;
          if (timed.status !== "ok" || least === Infinity)
          return { ratio: Infinity, x: out };
          ratio = Math.max(ratio, least / span);
          if (least <= span) {
            const slowed: number[][][] = retimed(own, timed.timed);
            out.forEach((arm: number[][], a: number): void => {
            for (let k: number = from + 1; k < to; ++k)
              arm[k] = slowed[a]![k - from]!;
          });
          }
        }
      }
      return { ratio, x: out };
    };
  }

  /*
   * What a trajectory's timing reads: its instants, its arms' frames and setups,
   * its coordinate ranges and the law's own pace.
   */
  export type IPath = Pick<
    HumanArmTrajectoryModel.IContext,
    | "times"
    | "n"
    | "open"
    | "free"
    | "bounds"
    | "rest"
    | "back"
    | "frames"
    | "setups"
    | "speed"
  >;

  /*
   * A trajectory's transports retimed apart (`transports`).
   */
  export interface ITransports {
    /*
     * The largest ratio of a failing transport's least duration to its span;
     * infinite where TOPP-RA found no timing.
     */
    ratio: number;

    /*
     * Each arm's coordinates at each instant, every fitting failing transport
     * retimed.
     */
    x: number[][][];
  }

  /*
   * A trajectory's timing.
   */
  export interface ITiming {
    /*
     * How TOPP-RA ended.
     */
    status: IHumanPathParameterizationResult["status"];

    /*
     * Its time map.
     */
    timed: IHumanPathParameterizationTimed;
  }
}

/*
 * Prepare whether a waypoint is pinned to its instant: an arm holds a site
 * there.
 */
function preparePinned(
  c: Pick<HumanArmTrajectoryModel.IContext, "sites">,
): (k: number) => boolean {
  return (k: number): boolean =>
    c.sites.some(
      (sites: readonly (HumanArmTrajectoryModel.ISite | undefined)[]): boolean => sites[k] !== undefined,
    );
}

/*
 * An arm's base at an instant: its frame and the turn into it.
 */
interface IBase {
  frame: IAutoMovieMotionHumanArmGeometry.IFrame;
  turn: IAutoMovieQuaternion;
  place: ReturnType<ReturnType<typeof preparePlaceHumanArm>>;
}

/*
 * A transport between two pinned waypoints, with what its timing is prepared
 * by.
 */
interface ITransport {
  from: number;
  to: number;
  path: HumanArmTrajectoryRetime.IPath;
  span: number;
  timing: ReturnType<typeof HumanArmTrajectoryRetime.prepareTiming>;
  retimed: ReturnType<typeof HumanArmTrajectoryRetime.prepareRetimed>;
  slower: ReturnType<typeof prepareReadHumanArmPaceSlower> | undefined;
}

type IVelocity = IHumanPathParameterizationProblem["velocities"][number];
