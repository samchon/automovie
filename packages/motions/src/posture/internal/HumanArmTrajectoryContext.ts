import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmFrame } from "./HumanArmFrame";
import { HumanArmGeometry } from "./HumanArmGeometry";
import { HumanArmTrajectoryAllowances } from "./HumanArmTrajectoryAllowances";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryWaypoint } from "./HumanArmTrajectoryWaypoint";

/*
 * The context of a problem.
 * Parameter problem: The problem.
 * Parameter previous: The context of the same arms on other waypoints, an earlier
 * reading of the trajectory a refinement splits, whose speed bound and beyond
 * reading the new context keeps.
 * Returns: The context.
 */
export function HumanArmTrajectoryContext(
  problem: HumanArmTrajectoryContext.IProblem,
  previous?: HumanArmTrajectoryModel.IContext,
): HumanArmTrajectoryModel.IContext {
  return built(problem, previous);
}

/*
 * What an arms' trajectory reads, built once per problem
 * (`HumanArmTrajectoryModel.IContext`): each arm's setup and frames, its
 * variables, its hard bounds, every probe's allowance against every shape, and
 * each site's touched collider and normal.
 */
export namespace HumanArmTrajectoryContext {
  /*
   * What the context is built from: the trajectory's problem, or a still
   * configuration of it.
   */
  export interface IProblem {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The waypoints' seconds.
     */
    times: readonly number[];

    /*
     * What every arm is read against at each waypoint.
     */
    bases: readonly HumanArmGeometry.IBase[];
    /*
     * Native body geometry for the authored hand support, when present.
     */
    material?: HumanArmTrajectoryModel.IMaterialSource;

    /*
     * The arms.
     */
    arms: readonly IProblemArmsItem[];

    /*
     * Whether the problem is a still configuration
     * (`HumanArmTrajectoryModel.IContext.still`).
     */
    still?: boolean;

    /*
     * The share of the reach made at a second, 0 at rest and 1 on the hold
     * (`HumanArmTrajectory.IProblem.share`); a grasp's closing and parting keep
     * its depth on the hold by it. Nothing is kept when absent.
     * Parameter seconds: Seconds of the problem.
     * Returns: The share, 0 to 1.
     */
    share?: (seconds: number) => number;
  }

  /*
   * Bind genuine arm setup metadata for one unchanged-body trajectory
   * operation.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    sides: readonly AutoMovieHumanSide[],
  ): (problem: IProblem, previous?: HumanArmTrajectoryModel.IContext) => HumanArmTrajectoryModel.IContext {
    const names: readonly AutoMovieHumanSide[] = [...sides];
    const setups: IAutoMovieMotionHumanArmGeometry.ISetup[] = names.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanArmGeometry.ISetup =>
        HumanArmGeometry.prepare(body, side),
    );
    return (problem: IProblem, previous?: HumanArmTrajectoryModel.IContext): HumanArmTrajectoryModel.IContext =>
      built(
        problem,
        previous,
        problem.body === body &&
          problem.arms.length === names.length &&
          names.every(
            (side: AutoMovieHumanSide, index: number): boolean =>
              problem.arms[index]!.side === side,
          )
          ? setups
          : undefined,
      );
  }

  /*
   * Project prepared waypoint geometry and pair allowances onto a window of
   * the same physical frames. The last fixed waypoint may read the return
   * arm instead of the rest arm. A window that changes that reference at any
   * waypoint needs a fresh reading.
   * Parameter context: The original trajectory's prepared context.
   * Parameter frames: The window's waypoint indices in that context, in order.
   * Parameter still: Whether the window omits speeds and sweeps.
   * Returns: The same geometry on the selected clock, if its references agree.
   */
  export function window(
    context: HumanArmTrajectoryModel.IContext,
    frames: readonly number[],
    still: boolean,
  ): HumanArmTrajectoryModel.IContext | undefined {
    const last: number = frames.length - 1;
    // A window ending on the context's fixed last waypoint stays fixed there,
    // whatever holds there.
    const open: boolean =
      !still &&
      last > 0 &&
      (context.open || frames[last] !== context.n - 1) &&
      context.sites.every(
        (sites: readonly (HumanArmTrajectoryModel.ISite | undefined)[]): boolean =>
          sites[frames[last]!] !== undefined,
      );
    const back: number = context.open ? -1 : context.n - 1;
    if (
      frames.some(
        (source: number, k: number): boolean =>
          (source === back) !== (k === last && !open),
      )
    )
      return undefined;

    /*
     * Read the same waypoint fields in the window's order.
     */
    function rows<T>(fields: readonly (readonly T[])[]): T[][] {
      return fields.map((field: readonly T[]): T[] =>
        frames.map((source: number): T => field[source]!),
      );
    }

    return {
      ...context,
      n: frames.length,
      still,
      open,
      times: frames.map((source: number): number => context.times[source]!),
      frames: rows(context.frames),
      sites: rows(context.sites),
      normals: rows(context.normals),
      touched: rows(context.touched),
      siteHeights: rows(context.siteHeights),
      reachable: rows(context.reachable),
      allowed: (a: number, k: number, probe: number, shape: number): number =>
        context.allowed(a, frames[k]!, probe, shape),
      between: (a: number, k: number, probe: number, shape: number): number =>
        context.between(a, frames[k]!, probe, shape),
      grasped: (
        a: number,
        k: number,
        own: HumanArmTrajectoryModel.Segment,
        other: HumanArmTrajectoryModel.Segment,
        shape: number,
      ): number | undefined =>
        context.grasped(a, frames[k]!, own, other, shape),
      inside: (a: number, k: number, at: number, shape: number): number =>
        context.inside(a, frames[k]!, at, shape),
      lying: (a: number, k: number, own: HumanArmTrajectoryModel.Segment, bone: string): boolean =>
        context.lying(a, frames[k]!, own, bone),
      rested: (a: number, k: number, probe: number, bone: string): boolean =>
        context.rested(a, frames[k]!, probe, bone),
    };
  }
}

/*
 * Share only explicitly fixed native setups; all current waypoint geometry
 * remains actual.
 */
function built(
  problem: HumanArmTrajectoryContext.IProblem,
  previous?: HumanArmTrajectoryModel.IContext,
  prepared?: IAutoMovieMotionHumanArmGeometry.ISetup[],
): HumanArmTrajectoryModel.IContext {
  const n: number = problem.times.length;
  const alone: boolean = problem.arms.length === 1;
  const setups: IAutoMovieMotionHumanArmGeometry.ISetup[] =
    prepared ??
    problem.arms.map(
      (
        arm: HumanArmTrajectoryContext.IProblem["arms"][number],
      ): IAutoMovieMotionHumanArmGeometry.ISetup =>
        HumanArmGeometry.prepare(problem.body, arm.side),
    );
  const rest: number[][] = problem.arms.map(
    (
      arm: HumanArmTrajectoryContext.IProblem["arms"][number],
      a: number,
    ): number[] => HumanArmGeometry.encode(setups[a]!, arm.rest),
  );
  const back: number[][] = problem.arms.map(
    (
      arm: HumanArmTrajectoryContext.IProblem["arms"][number],
      a: number,
    ): number[] => HumanArmGeometry.encode(setups[a]!, arm.end ?? arm.back ?? arm.rest),
  );
  const free: number[][] = setups.map(
    (setup: IAutoMovieMotionHumanArmGeometry.ISetup): number[] => {
      const out: number[] = [];
      for (let d: number = 0; d < HumanArmGeometry.DIMENSIONS; ++d)
        if (setup.free[d]!) out.push(d);
      return out;
    },
  );
  const offset: number[] = [];
  let width: number = 0;
  for (const f of free) {
    offset.push(width);
    width += f.length;
  }
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
    problem.body.tangle;

  // A hold that lasts to the end leaves the last waypoint to be solved,
  // unless the law fixes every arm's there (`end`): a boundary condition, as
  // drake's `KinematicTrajectoryOptimization` fixes a boundary position by a
  // path position constraint at s = 1 with equal bounds; a still
  // configuration keeps both its ends.
  const open: boolean =
    problem.still !== true &&
    n > 1 &&
    problem.arms.every(
      (arm: HumanArmTrajectoryContext.IProblem["arms"][number]): boolean =>
        arm.sites[n - 1] !== undefined,
    ) &&
    !problem.arms.every(
      (arm: HumanArmTrajectoryContext.IProblem["arms"][number]): boolean =>
        arm.end !== undefined,
    );

  // Each waypoint's record. A fixed last waypoint holds the arm the action
  // leaves to, so the arm resting there is that one.
  const points: HumanArmTrajectoryWaypoint.IWaypoint[] = problem.times.map(
    (_: number, k: number): HumanArmTrajectoryWaypoint.IWaypoint => {
      const prepared:
        | ReturnType<typeof AutoMovieEngineKinematics.preparePoseResolution>
        | undefined =
        setups.length > 1
          ? AutoMovieEngineKinematics.preparePoseResolution()
          : undefined;
      // Each arm reads its own view of the base where it has one
      // (`IBase.arms`): its own rests, never the other hand's.
      const base: HumanArmTrajectoryContext.IProblem["bases"][number] =
        problem.bases[k]!;
      const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] = setups.map(
        (
          setup: IAutoMovieMotionHumanArmGeometry.ISetup,
          a: number,
        ): IAutoMovieMotionHumanArmGeometry.IFrame =>
          HumanArmFrame(setup, base.arms?.[a] ?? base, alone, prepared),
      );
      const sites: (HumanArmTrajectoryModel.ISite | undefined)[] = problem.arms.map(
        (
          arm: HumanArmTrajectoryContext.IProblem["arms"][number],
        ): HumanArmTrajectoryModel.ISite | undefined => arm.sites[k],
      );
      return HumanArmTrajectoryWaypoint(
        problem,
        setups,
        k === n - 1 && !open ? back : rest,
        frames,
        sites,
      );
    },
  );
  const frames: IAutoMovieMotionHumanArmGeometry.IFrame[][] = setups.map(
    (
      _: IAutoMovieMotionHumanArmGeometry.ISetup,
      a: number,
    ): IAutoMovieMotionHumanArmGeometry.IFrame[] =>
      points.map(
        (p: HumanArmTrajectoryWaypoint.IWaypoint): IAutoMovieMotionHumanArmGeometry.IFrame =>
          p.frames[a]!,
      ),
  );
  const sites: (HumanArmTrajectoryModel.ISite | undefined)[][] = setups.map(
    (
      _: IAutoMovieMotionHumanArmGeometry.ISetup,
      a: number,
    ): (HumanArmTrajectoryModel.ISite | undefined)[] =>
      points.map((p: HumanArmTrajectoryWaypoint.IWaypoint): HumanArmTrajectoryModel.ISite | undefined => p.sites[a]),
  );

  const readers: HumanArmTrajectoryAllowances.IReaders =
    HumanArmTrajectoryAllowances({
      problem,
      setups,
      model,
      points,
      frames,
      sites,
    });

  const context: HumanArmTrajectoryModel.IContext = {
    ...(problem.material === undefined
      ? {}
      : {
          material: {
            parts: problem.material.bones.map((bone) =>
              model.parts.findIndex((part) => part.bone === bone),
            ),
            frame: (
              a: number,
              seconds: number,
            ): IAutoMovieMotionHumanArmGeometry.IFrame => {
              const base: HumanArmTrajectoryContext.IProblem["bases"][number] =
                problem.material!.at(seconds);
              return HumanArmFrame(setups[a]!, base.arms?.[a] ?? base, alone);
            },
          },
        }),
    n,
    still: problem.still === true,
    open,
    ...(problem.arms.some(
      (arm: HumanArmTrajectoryContext.IProblem["arms"][number]): boolean =>
        arm.anchor !== undefined,
    )
      ? {
          anchor: problem.arms.map(
            (
              arm: HumanArmTrajectoryContext.IProblem["arms"][number],
              a: number,
            ): number[] | undefined =>
              arm.anchor === undefined
                ? undefined
                : HumanArmGeometry.encode(setups[a]!, arm.anchor),
          ),
        }
      : {}),
    times: problem.times,
    // The law's pace the laid trajectory sets (`HumanArmTrajectoryLaid`), kept
    // by a refinement of the same arms; none read yet bounds nothing.
    speed: previous?.speed ?? ((): number => Infinity),
    // A stretch's trajectory beyond its ends, kept by the contexts of the same
    // stretch.
    ...(previous?.beyond === undefined ? {} : { beyond: previous.beyond }),
    setups,
    frames,
    linkPlacements: new WeakMap(),
    sites,
    rest,
    back,
    free,
    offset,
    width,
    bounds: setups.map(
      (
        setup: IAutoMovieMotionHumanArmGeometry.ISetup,
        a: number,
      ): ([number, number] | null)[] => boxes(setup, rest[a]!, back[a]!),
    ),
    allowed: readers.allowed,
    between: readers.between,
    grasped: readers.grasped,
    inside: readers.inside,
    lying: readers.lying,
    normals: setups.map(
      (
        _: IAutoMovieMotionHumanArmGeometry.ISetup,
        a: number,
      ): (IAutoMovieVector3 | undefined)[] =>
        points.map(
          (p: HumanArmTrajectoryWaypoint.IWaypoint): IAutoMovieVector3 | undefined => p.normals[a],
        ),
    ),
    touched: setups.map(
      (_: IAutoMovieMotionHumanArmGeometry.ISetup, a: number): number[] =>
        points.map((p: HumanArmTrajectoryWaypoint.IWaypoint): number => p.touched[a]!),
    ),
    siteHeights: setups.map(
      (
        _: IAutoMovieMotionHumanArmGeometry.ISetup,
        a: number,
      ): (number | undefined)[] =>
        points.map((p: HumanArmTrajectoryWaypoint.IWaypoint): number | undefined => p.heights[a]),
    ),
    reachable: setups.map(
      (_: IAutoMovieMotionHumanArmGeometry.ISetup, a: number): number[][] =>
        points.map((p: HumanArmTrajectoryWaypoint.IWaypoint): number[] => p.reachable[a]!),
    ),
    rested: readers.rested,
  };
  return context;
}

/*
 * Each coordinate's hard bounds, every QP's box constraints as in TrajOpt: the
 * twist interval and the elbow's and wrist's ranges of the skeleton, not
 * widened, so no iterate leaves the range forward kinematics clamps to; the
 * rest and the back arm enter clamped (`HumanArmGeometry.encode`). The
 * shoulder's twist stays widened to the rest and the back arm's chart reading,
 * which a clamped clinical triple meets only to its rounding. None for the
 * chart's two, which the chart's disc bounds.
 */
function boxes(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  rest: readonly number[],
  back: readonly number[],
): ([number, number] | null)[] {
  const out: ([number, number] | null)[] = new Array(HumanArmGeometry.DIMENSIONS).fill(null);
  const twist: IBoxesTwist = setup.constraint.upper.swingTwist!.twist;
  out[2] = [
    Math.min(twist.min, rest[2]!, back[2]!),
    Math.max(twist.max, rest[2]!, back[2]!),
  ];
  const axes: readonly BoxesKey[] = ["flexion", "abduction", "twist"];
  const distal: readonly (readonly [
    IAutoMovieMotionHumanArmGeometry.ISetup["constraint"]["lower"],
    number,
  ])[] = [
    [setup.constraint.lower, 3],
    [setup.constraint.hand, 6],
  ];
  axes.forEach((key: BoxesKey, i: number): void => {
    for (const [constraint, o] of distal) {
      const r: IBoxesR | null | undefined = constraint?.[key];
      if (r !== null && r !== undefined) out[o + i] = [r.min, r.max];
    }
  });
  return out;
}

/*
 * The record of `IProblemArmsItem`'s site.
 */
type IProblemArmsItem = {
  /*
   * The arm.
   */
  side: AutoMovieHumanSide;

  /*
   * The arm at the first waypoint, and the arm the allowances are read from at
   * every waypoint but a fixed last one.
   */
  rest: IAutoMovieMotionHumanArmClearance.IArm;

  /*
   * The arm at the last waypoint, which the allowances there are read from when
   * the waypoint is fixed; `rest` when absent.
   */
  back?: IAutoMovieMotionHumanArmClearance.IArm;

  /*
   * The arm at the last waypoint where the trajectory ends on a hold whose arm the
   * law fixes (`HumanArmTrajectory.IArm.end`): with every arm's given, that
   * waypoint is fixed there; none when absent.
   */
  end?: IAutoMovieMotionHumanArmClearance.IArm;

  /*
   * Its site at each waypoint, on the hold.
   */
  sites: readonly (HumanArmTrajectoryModel.ISite | undefined)[];

  /*
   * Its segments' declared rests over the hold.
   */
  rests?: readonly HumanArmTrajectoryModel.IRest[];

  /*
   * Its segments that grasp one object with the other arm over the action
   * (`HumanArmTrajectoryModel.IContext.grasped`); none when absent.
   */
  grasp?: readonly HumanArmTrajectoryModel.Segment[];

  /*
   * The arm the goal's own solution gives at the hold's start, whose grasping
   * pairs' depth the closing and the parting keep
   * (`HumanArmTrajectoryModel.IContext.grasped`); none when absent.
   */
  guess?: IAutoMovieMotionHumanArmClearance.IArm;

  /*
   * The arm a still configuration is drawn to, its distance from it the
   * objective's (`HumanArmTrajectoryModel.IContext.anchor`); none when absent.
   */
  anchor?: IAutoMovieMotionHumanArmClearance.IArm;
};

/*
 * The record of `IBoxesR`'s site.
 */
type IBoxesR = { min: number; max: number };

/*
 * The alternatives of `BoxesKey`'s site.
 */
type BoxesKey = "flexion" | "abduction" | "twist";

/*
 * The record of `IBoxesTwist`'s site.
 */
type IBoxesTwist = { min: number; max: number };
