import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { HUMAN_ARM_CHART_SCALE } from "./HUMAN_ARM_CHART_SCALE";
import { preparePlaceHumanArm } from "./placeHumanArm";
import type { IHumanArmExcess } from "./IHumanArmExcess";
import { prepareHumanArmTrajectoryLimits } from "./HumanArmTrajectoryLimits";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "./HUMAN_ARM_TRAJECTORY_SKIN";
import { prepareNameArmTrajectoryPair } from "./nameArmTrajectoryPair";
import { HumanArmTrajectoryOverlap } from "./HumanArmTrajectoryOverlap";
import type { IHumanArmViolation } from "./IHumanArmViolation";

/*
 * How far the arms' configuration at a waypoint passes the tangle audit's
 * clearance (with the skin `evaluate` refuses past) or a joint's range: the
 * configuration is valid where this is within `TOLERANCE`. One reading serves
 * the path planner's validity and the trajectory's refusal.
 * Parameter c: The context.
 * Returns: The preparation of a waypoint's reading, at the waypoint whose base
 * and allowances it is read against; whether a conservative interval bound
 * already proves the arm's forward surface probes clear, only that reading then
 * spared (reverse corners, crossings and joint ranges are always read at this
 * waypoint), false when absent; and whether the hold's task points (its site's
 * limits and skin distance) are read, true for the hold itself, as when absent,
 * and false for a path planner's approach state read at the hold's waypoint,
 * which keeps its contact allowances but not the task points that bind only the
 * hold. It gives the reader of the largest excess, millimetres or coordinate
 * units, and what it is, at each arm's coordinates and the receiver of every
 * bound the pair readings settle a probe or a corner by (`IHumanArmExcess`), the
 * margin a reading leaves for conservative advancement (`HumanArmMotionBound`).
 */
export function prepareHumanArmTrajectoryInvalid(
  c: HumanArmTrajectoryModel.IContext,
): (
  k: number,
  forwardCertified?: boolean,
  tasks?: boolean,
) => (
  q: readonly (readonly number[])[],
  excess?: IHumanArmExcess,
) => IHumanArmViolation {
  const coordinates: readonly ReturnType<
    typeof prepareHumanArmCoordinateExcess
  >[] = c.setups.map(
    (
      _: IAutoMovieMotionHumanArmGeometry.ISetup,
      a: number,
    ): ReturnType<typeof prepareHumanArmCoordinateExcess> =>
      prepareHumanArmCoordinateExcess(c, a),
  );
  const placing: readonly ReturnType<typeof preparePlaceHumanArm>[] =
    c.setups.map(
      (
        setup: IAutoMovieMotionHumanArmGeometry.ISetup,
      ): ReturnType<typeof preparePlaceHumanArm> =>
        preparePlaceHumanArm(setup),
    );
  return (
    k: number,
    forwardCertified: boolean = false,
    tasks: boolean = true,
  ): ((
    q: readonly (readonly number[])[],
    excess?: IHumanArmExcess,
  ) => IHumanArmViolation) => {
    // Each arm's task points here, where they are read.
    const held: readonly (ITask | undefined)[] = c.sites.map(
      (
        sites: readonly (HumanArmTrajectoryModel.ISite | undefined)[],
        a: number,
      ): ITask | undefined => {
        const site: HumanArmTrajectoryModel.ISite | undefined = sites[k];
        return tasks &&
          site !== undefined &&
          (site.limits !== undefined || site.skinDistance !== undefined)
          ? {
              site,
              limits: prepareHumanArmTrajectoryLimits(site, c.frames[a]![k]!),
              locate: HumanArmTrajectoryPairs.prepareLocated(c, a)(k, site),
            }
          : undefined;
      },
    );
    // Each arm placed in this waypoint's frame, and what its pairs, its
    // embedded corners and the arms' crossings are read by.
    const placeAt: readonly ReturnType<
      ReturnType<typeof preparePlaceHumanArm>
    >[] = placing.map(
      (
        place: ReturnType<typeof preparePlaceHumanArm>,
        a: number,
      ): ReturnType<ReturnType<typeof preparePlaceHumanArm>> =>
        place(c.frames[a]![k]!),
    );
    const deepest: readonly (
      | ReturnType<ReturnType<typeof HumanArmTrajectoryPairs.prepareDeepest>>
      | undefined
    )[] = c.setups.map(
      (
        _: IAutoMovieMotionHumanArmGeometry.ISetup,
        a: number,
      ):
        | ReturnType<ReturnType<typeof HumanArmTrajectoryPairs.prepareDeepest>>
        | undefined =>
        forwardCertified
          ? undefined
          : HumanArmTrajectoryPairs.prepareDeepest(c, a, 0)(k),
    );
    const embedded: readonly ReturnType<
      ReturnType<typeof HumanArmTrajectoryOverlap.prepareEmbedded>
    >[] = c.setups.map(
      (
        _: IAutoMovieMotionHumanArmGeometry.ISetup,
        a: number,
      ): ReturnType<
        ReturnType<typeof HumanArmTrajectoryOverlap.prepareEmbedded>
      > => HumanArmTrajectoryOverlap.prepareEmbedded(c, a, 0)(k),
    );
    const crossing:
      | ReturnType<ReturnType<typeof HumanArmTrajectoryOverlap.prepareCrossing>>
      | undefined =
      c.setups.length === 2
        ? HumanArmTrajectoryOverlap.prepareCrossing(c, 0)(k)
        : undefined;
    return (
      q: readonly (readonly number[])[],
      excess?: IHumanArmExcess,
    ): IHumanArmViolation => {
      const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[] = q.map(
        (
          v: readonly number[],
          a: number,
        ): IAutoMovieMotionHumanArmGeometry.IPlaced => placeAt[a]!(v),
      );
      let worst: IHumanArmViolation = { value: -Infinity, what: "" };
      for (let a: number = 0; a < q.length; ++a) {
        const task: ITask | undefined = held[a];
        if (task !== undefined)
          for (const limit of task.limits(
            task.locate(
              (arm: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
                placed[arm]!,
            ),
            placed[a]!,
          ))
            worst = worse(
              worst,
              limit.distance - limit.allowance,
              () =>
                `a task point lies ${limit.distance.toFixed(1)} mm from its goal`,
            );
        if (!forwardCertified)
          // Only a pair its bounds cannot show clear is read exactly: a
          // validity reads past the bound alone (`HumanArmTrajectoryPairs.CUT`).
          for (const pair of deepest[a]!(placed[a]!, undefined, excess))
            worst = worse(
              worst,
              pair.short - HUMAN_ARM_TRAJECTORY_SKIN,
              () =>
                `${prepareNameArmTrajectoryPair(c, a, k)(pair.probe, pair.shape)} ${pair.short.toFixed(1)} mm deep`,
            );
        for (const pair of embedded[a]!(placed[a]!, excess))
          worst = worse(
            worst,
            pair.short - HUMAN_ARM_TRAJECTORY_SKIN,
            () =>
              `the body's ${pair.bone} ${pair.short.toFixed(1)} mm inside the arm's ${pair.shape.bone}`,
          );
        for (const term of coordinates[a]!(q[a]!))
          worst = worse(worst, term.value, () => term.what);
      }
      if (q.length === 2)
        for (const pair of crossing!(placed[0]!, placed[1]!, excess))
          worst = worse(
            worst,
            pair.short - HUMAN_ARM_TRAJECTORY_SKIN,
            () =>
              `probe ${pair.probe} of the ${pair.a === 0 ? "first" : "second"} arm ${pair.short.toFixed(1)} mm inside the other's ${pair.bone}`,
          );
      return worst;
    };
  };
}

/*
 * An arm's task points at a hold waypoint.
 */
interface ITask {
  /*
   * The site that names them.
   */
  site: HumanArmTrajectoryModel.ISite;

  /*
   * Their readings.
   */
  limits: ReturnType<typeof prepareHumanArmTrajectoryLimits>;

  /*
   * The site as the arms placed put it.
   */
  locate: ReturnType<ReturnType<typeof HumanArmTrajectoryPairs.prepareLocated>>;
}

/*
 * The larger of a violation and a term, the violation where they are equal.
 */
function worse(
  worst: IHumanArmViolation,
  value: number,
  what: () => string,
): IHumanArmViolation {
  return value > worst.value ? { value, what: what() } : worst;
}

/*
 * The coordinate terms of the reading, in its order: each free coordinate's
 * excess over its hard range, then the chart's swing past its disc. They
 * read the coordinates alone, so a state certified clear by its motion from
 * another reading (`HumanArmMotionBound`) still reads them itself.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Returns: The reader of each term, coordinate units, and what it is, at the
 * arm's coordinates.
 */
export function prepareHumanArmCoordinateExcess(
  c: Pick<
    HumanArmTrajectoryModel.IContext,
    "free" | "bounds" | "rest" | "back"
  >,
  a: number,
): (v: readonly number[]) => IHumanArmViolation[] {
  const boxed: readonly IBoxed[] = c.free[a]!.flatMap(
    (d: number): IBoxed[] => {
      const bound: [number, number] | null | undefined = c.bounds[a]![d];
      return bound === null || bound === undefined
        ? []
        : [
            {
              coordinate: d,
              least: bound[0],
              greatest: bound[1],
              what: `coordinate ${d} out of its range`,
            },
          ];
    },
  );
  const radius: number = humanArmSwingRadius(c, a);
  return (v: readonly number[]): IHumanArmViolation[] => [
    ...boxed.map(
      ({ coordinate, least, greatest, what }: IBoxed): IHumanArmViolation => ({
        value: Math.max(least - v[coordinate]!, v[coordinate]! - greatest),
        what,
      }),
    ),
    {
      value: Math.hypot(v[0]!, v[1]!) - radius,
      what: "the swing out of its chart",
    },
  ];
}

/*
 * A free coordinate with a hard range.
 */
interface IBoxed {
  /*
   * The coordinate.
   */
  coordinate: number;

  /*
   * Its least value.
   */
  least: number;

  /*
   * Its greatest value.
   */
  greatest: number;

  /*
   * What its excess is.
   */
  what: string;
}

/*
 * The radius of an arm's chart disc in coordinate units: the chart's unit
 * disc, widened to the rest and the back arm's own swing.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Returns: The radius.
 */
export function humanArmSwingRadius(
  c: Pick<HumanArmTrajectoryModel.IContext, "rest" | "back">,
  a: number,
): number {
  return Math.max(
    HUMAN_ARM_CHART_SCALE,
    Math.hypot(c.rest[a]![0]!, c.rest[a]![1]!),
    Math.hypot(c.back[a]![0]!, c.back[a]![1]!),
  );
}
