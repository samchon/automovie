import type { IHumanPathParameterizationResult } from "./IHumanPathParameterizationResult";
import type { IHumanPathParameterizationTimed } from "./IHumanPathParameterizationTimed";
import { parametrizeHumanPath } from "./parametrizeHumanPath";
import { timeHumanPath } from "./timeHumanPath";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "./HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "./HUMAN_ARM_COORDINATE_RATES";
import { HUMAN_ARM_DIMENSIONS } from "./HUMAN_ARM_DIMENSIONS";
import { placeHumanArm } from "./placeHumanArm";
import { HumanArmTrajectoryKnots } from "./HumanArmTrajectoryKnots";
import { HumanArmTrajectoryPace } from "./HumanArmTrajectoryPace";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "./HUMAN_ARM_TRAJECTORY_SPEED";
import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";
import { humanMinimumJerkSplineDerivatives } from "./humanMinimumJerkSplineDerivatives";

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
 * (`transports`): each transport is laid rest to rest on the minimum-jerk law
 * (`HumanArmTrajectoryLay`), so it is one TOPP-RA problem at rest at both ends
 * over its own span: TOPP-RA from a path velocity of zero to zero
 * (`parametrizeHumanPath`'s `start` and `end`, ported from
 * hungpham2511/toppra 8a2a925, MIT, cpp/src/toppra/algorithm/toppra.cpp).
 */
export namespace HumanArmTrajectoryRetime {
  /*
   * The time-optimal timing of a trajectory along its path, at rest at both ends.
   * Parameter c: The context at the trajectory's instants.
   * Parameter x: Each arm's coordinates at each instant.
   * Returns: The parameterisation and its time map; the map's last time is the
   * least duration that keeps every limit.
   */
  export function timing(
    c: IPath,
    x: readonly (readonly (readonly number[])[])[],
  ): ITiming {
    const s: readonly number[] = c.times;
    const coordinates: number[][] = s.map((_: number, k: number): number[] =>
      x.flatMap((arm: readonly (readonly number[])[]): number[] => [
        ...arm[k]!,
      ]),
    );
    const rates: HumanArmTrajectoryKnots.IRates = HumanArmTrajectoryKnots.bounded(c, x);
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
      const local: number[][][] = HUMAN_ARM_TRAJECTORY_SPEED.map((): number[][] => []);
      s.forEach((_: number, k: number): void => {
        const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
        const placed: IAutoMovieMotionHumanArmGeometry.IPlaced = placeHumanArm(
          c.setups[a]!,
          frame,
          arm[k]!,
          false,
        );
        HUMAN_ARM_TRAJECTORY_SPEED.forEach((p: number, i: number): void => {
          const at: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(frame.parent.rotation),
            AutoMovieEngineVector3.subtract(placed.probes[p]![0], frame.parent.position),
          );
          local[i]!.push([at.x, at.y, at.z]);
        });
      });
      for (const trajectory of local) {
        const rate: IHumanMinimumJerkSplineDerivatives = humanMinimumJerkSplineDerivatives(s, trajectory);
        s.forEach((_: number, k: number): void => {
          probes[k]!.push(Math.hypot(...rate.velocities[k]!));
        });
      }
    });

    const parametrization: IHumanPathParameterizationResult = parametrizeHumanPath({
      path: {
        gridpoints: s,
        first,
        second,
      },
      velocities: [
        {
          first,
          lower: s.map((): number[] =>
            coordinates[0]!.map((_: number, i: number): number => -rate(i)),
          ),
          upper: s.map((): number[] =>
            coordinates[0]!.map((_: number, i: number): number => rate(i)),
          ),
        },
        {
          first: probes,
          lower: s.map((t: number, k: number): number[] =>
            probes[k]!.map((): number => -c.speed(t)),
          ),
          upper: s.map((t: number, k: number): number[] =>
            probes[k]!.map((): number => c.speed(t)),
          ),
        },
      ],
      accelerations: [
        {
          lower: coordinates[0]!.map(
            (_: number, i: number): number => -HUMAN_ARM_COORDINATE_ACCELERATIONS[i % HUMAN_ARM_DIMENSIONS]!,
          ),
          upper: coordinates[0]!.map(
            (_: number, i: number): number => HUMAN_ARM_COORDINATE_ACCELERATIONS[i % HUMAN_ARM_DIMENSIONS]!,
          ),
        },
      ],
      start: 0,
      end: 0,
    });
    return {
      status: parametrization.status,
      timed: timeHumanPath(s, parametrization.parametrization),
    };
  }

  /*
   * A trajectory retimed onto a span no shorter than its least: the time map slowed
   * uniformly to the span (Hollerbach 1984, every rate divided by the span's
   * ratio to the least, so every limit still holds), read at the context's own
   * instants on the trajectory's path (`ConstAccel::evalParams`).
   * Parameter c: The context at the trajectory's instants.
   * Parameter x: Each arm's coordinates at each instant.
   * Parameter timed: The trajectory's time map (`timing`).
   * Parameter span: The span to fill, seconds.
   * Returns: Each arm's coordinates at each of the context's instants.
   */
  export function retimed(
    c: IPath,
    x: readonly (readonly (readonly number[])[])[],
    timed: IHumanPathParameterizationTimed,
    span: number,
  ): number[][][] {
    const s: readonly number[] = c.times;
    const least: number = timed.times[timed.times.length - 1]!;
    const ratio: number = least / span;
    // The slowed map runs in order. One traversal finds the times every arm
    // will sample, after the scale t' = (t - s0) · ratio.
    let interval: number = 0;
    const at: number[] = s.map((t: number): number => {
      const tau: number = (t - s[0]!) * ratio;
      while (
        interval + 2 < timed.times.length &&
        timed.times[interval + 1]! <= tau
      )
        ++interval;
      const dt: number = tau - timed.times[interval]!;
      return (
        s[interval]! +
        dt * timed.velocities[interval]! +
        0.5 * dt * dt * timed.accelerations[interval]!
      );
    });
    const rates: HumanArmTrajectoryKnots.IRates = HumanArmTrajectoryKnots.bounded(c, x);
    return x.map(
      (arm: readonly (readonly number[])[], a: number): number[][] => {
        const positions: (seconds: number) => HumanArmTrajectoryKnots.IPosition = HumanArmTrajectoryKnots.positions(
          s,
          arm,
          rates.velocities[a]!,
          rates.accelerations[a]!,
        );
        return at.map(
          (seconds: number): number[] => positions(seconds).coordinates,
        );
      },
    );
  }

  /*
   * The trajectory's transports that take part in a failing reading, each retimed
   * on its own path between the two waypoints that pin it in time: the
   * trajectory's first and last waypoints, and every waypoint where an arm holds
   * a site, whose state its instant fixes. Each such transport's least
   * duration is its time-optimal timing at rest at both ends (`timing`), and
   * where it fits the transport's span, the transport is slowed onto that span
   * (`retimed`); the held waypoints keep their instants and coordinates.
   * Parameter c: The context at the trajectory's instants.
   * Parameter x: Each arm's coordinates at each instant.
   * Parameter failing: Whether each waypoint takes part in a failing reading.
   * Returns: The trajectory with each fitting transport retimed, and the largest
   * ratio of a failing transport's least duration to its span: at most one
   * when every failing transport fits its span.
   */
  export function transports(
    c: HumanArmTrajectoryModel.IContext,
    x: readonly (readonly (readonly number[])[])[],
    failing: readonly boolean[],
  ): ITransports {
    const out: number[][][] = x.map(
      (arm: readonly (readonly number[])[]): number[][] =>
        arm.map((q: readonly number[]): number[] => [...q]),
    );
    let ratio: number = 0;
    let from: number = 0;
    for (let to: number = 1; to < c.n; ++to) {
      if (to < c.n - 1 && !pinned(c, to)) continue;
      let fails: boolean = false;
      for (let k: number = from; k <= to; ++k) if (failing[k]) fails = true;
      if (fails) {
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
        const own: number[][][] = out.map(
          (arm: number[][]): number[][] => arm.slice(from, to + 1),
        );
        const span: number = c.times[to]! - c.times[from]!;
        if (to - from === 1) {
          // One interval between pinned waypoints, a hold's step: no path is
          // left to retime, and the span its probes need is their speed over
          // the pace (`HumanArmTrajectoryPace.slower`).
          ratio = Math.max(ratio, HumanArmTrajectoryPace.slower(path, own));
          from = to;
          continue;
        }
        const timed: ITiming = timing(path, own);
        const least: number =
          timed.timed.times[timed.timed.times.length - 1]!;
        if (timed.status !== "ok" || least === Infinity)
          return { ratio: Infinity, x: out };
        ratio = Math.max(ratio, least / span);
        if (least <= span) {
          const slowed: number[][][] = retimed(path, own, timed.timed, span);
          out.forEach((arm: number[][], a: number): void => {
            for (let k: number = from + 1; k < to; ++k)
              arm[k] = slowed[a]![k - from]!;
          });
        }
      }
      from = to;
    }
    return { ratio, x: out };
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
 * Whether a waypoint is pinned to its instant: an arm holds a site there.
 */
function pinned(c: Pick<HumanArmTrajectoryModel.IContext, "sites">, k: number): boolean {
  return c.sites.some(
    (sites: readonly (HumanArmTrajectoryModel.ISite | undefined)[]): boolean => sites[k] !== undefined,
  );
}

/*
 * A coordinate's velocity limit, the arm's table read by coordinate.
 */
function rate(i: number): number {
  return HUMAN_ARM_COORDINATE_RATES[i % HUMAN_ARM_DIMENSIONS]!;
}
