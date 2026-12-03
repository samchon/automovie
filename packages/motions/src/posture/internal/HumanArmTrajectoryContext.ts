import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanArmFrame } from "./prepareHumanArmFrame";
import { prepareHumanArmPartContacts } from "./prepareHumanArmPartContacts";
import { HUMAN_ARM_DIMENSIONS } from "./HUMAN_ARM_DIMENSIONS";
import { prepareEncodeHumanArm } from "./prepareEncodeHumanArm";
import { prepareHumanArmSetup } from "./prepareHumanArmSetup";
import { HumanArmTrajectoryAllowances } from "./HumanArmTrajectoryAllowances";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { prepareHumanArmTrajectoryWaypoint } from "./prepareHumanArmTrajectoryWaypoint";
import type { IHumanArmTrajectoryContextProblem } from "./IHumanArmTrajectoryContextProblem";
import type { IHumanArmTrajectoryWaypoint } from "./IHumanArmTrajectoryWaypoint";
import type { IHumanArmTrajectoryAllowancesReaders } from "./IHumanArmTrajectoryAllowancesReaders";
import type { IHumanAngleRange } from "./IHumanAngleRange";
import type { IHumanArmBase } from "./IHumanArmBase";

/* Bones of the exact owned base reused by a static pair. */
interface IStaticArmBase {
  readonly base: IHumanArmBase;
  readonly bones: IAutoMovieResolvedBones;
}

/*
 * The contexts of one body's arms' problems: each arm's setup, frames and
 * bounds are prepared once for the body and the arms.
 * Parameter body: The body.
 * Parameter sides: The arms.
 * Returns: The reader of the context of a problem of these arms, at the problem
 * and the context of the same arms on other waypoints, an earlier reading of
 * the trajectory a refinement splits, whose speed bound and beyond reading the
 * new context keeps. An owned static base may lend its one resolved skeleton.
 */
export function prepareHumanArmTrajectoryContext(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
): (
  problem: IHumanArmTrajectoryContextProblem,
  previous?: HumanArmTrajectoryModel.IContext,
  placed?: IStaticArmBase,
) => HumanArmTrajectoryModel.IContext {
  const alone: boolean = sides.length === 1;
  const setups: IAutoMovieMotionHumanArmGeometry.ISetup[] = sides.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanArmGeometry.ISetup =>
      prepareHumanArmSetup(body, side),
  );
  const framers: readonly ReturnType<typeof prepareHumanArmFrame>[] =
    setups.map(
      (
        setup: IAutoMovieMotionHumanArmGeometry.ISetup,
      ): ReturnType<typeof prepareHumanArmFrame> =>
        prepareHumanArmFrame(setup, alone),
    );
  const bounds: readonly ReturnType<typeof prepareBoxes>[] =
    setups.map(prepareBoxes);
  const encoders: readonly ReturnType<typeof prepareEncodeHumanArm>[] =
    setups.map(
      (
        setup: IAutoMovieMotionHumanArmGeometry.ISetup,
      ): ReturnType<typeof prepareEncodeHumanArm> =>
        prepareEncodeHumanArm(setup),
    );
  const free: number[][] = setups.map(
    (setup: IAutoMovieMotionHumanArmGeometry.ISetup): number[] => {
      const out: number[] = [];
      for (let d: number = 0; d < HUMAN_ARM_DIMENSIONS; ++d)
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
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const partContacts: ReturnType<typeof prepareHumanArmPartContacts> =
    prepareHumanArmPartContacts(model, sides);
  return (
    problem: IHumanArmTrajectoryContextProblem,
    previous?: HumanArmTrajectoryModel.IContext,
    placed?: IStaticArmBase,
  ): HumanArmTrajectoryModel.IContext => {
    // Another body's problem, or other arms', is read on its own setups.
    if (
      problem.body !== body ||
      problem.arms.length !== sides.length ||
      sides.some(
        (side: AutoMovieHumanSide, a: number): boolean =>
          problem.arms[a]!.side !== side,
      )
    )
      return prepareHumanArmTrajectoryContext(
        problem.body,
        problem.arms.map(
          (
            arm: IHumanArmTrajectoryContextProblem["arms"][number],
          ): AutoMovieHumanSide => arm.side,
        ),
      )(problem, previous);
    const preceding: HumanArmTrajectoryModel.IContext | undefined =
      previous?.setups.length === setups.length &&
      setups.every((setup, a): boolean =>
        previous.setups[a]!.body === setup.body &&
        previous.setups[a]!.bones.upper === setup.bones.upper,
      )
        ? previous
        : undefined;
    const n: number = problem.times.length;
    const rest: number[][] = problem.arms.map(
      (
        arm: IHumanArmTrajectoryContextProblem["arms"][number],
        a: number,
      ): number[] => encoders[a]!(arm.rest),
    );
    const back: number[][] = problem.arms.map(
      (
        arm: IHumanArmTrajectoryContextProblem["arms"][number],
        a: number,
      ): number[] => encoders[a]!(arm.end ?? arm.back ?? arm.rest),
    );

    // A hold that lasts to the end leaves the last waypoint to be solved,
    // unless the law fixes every arm's there (`end`): a boundary condition, as
    // drake's `KinematicTrajectoryOptimization` fixes a boundary position by a
    // path position constraint at s = 1 with equal bounds; a still
    // configuration keeps both its ends.
    const open: boolean =
      problem.still !== true &&
      n > 1 &&
      problem.arms.every(
        (arm: IHumanArmTrajectoryContextProblem["arms"][number]): boolean =>
          arm.sites[n - 1] !== undefined,
      ) &&
      !problem.arms.every(
        (arm: IHumanArmTrajectoryContextProblem["arms"][number]): boolean =>
          arm.end !== undefined,
      );

    // Each waypoint's record. A fixed last waypoint holds the arm the action
    // leaves to, so the arm resting there is that one.
    const waypoint: ReturnType<typeof prepareHumanArmTrajectoryWaypoint> =
      prepareHumanArmTrajectoryWaypoint(problem, setups);
    const points: IHumanArmTrajectoryWaypoint[] = problem.times.map(
      (_: number, k: number): IHumanArmTrajectoryWaypoint => {
        // Each arm reads its own view of the base where it has one
        // (`IBase.arms`): its own rests, never the other hand's.
        const base: IHumanArmTrajectoryContextProblem["bases"][number] =
          problem.bases[k]!;
        return waypoint(
          k === n - 1 && !open ? back : rest,
          framers.map(
            (
              frame: ReturnType<typeof prepareHumanArmFrame>,
              a: number,
            ): IAutoMovieMotionHumanArmGeometry.IFrame => {
              const view: IHumanArmBase = base.arms?.[a] ?? base;
              return frame(
                view,
                placed !== undefined && view === placed.base
                  ? placed.bones
                  : undefined,
              );
            },
          ),
          problem.arms.map(
            (
              arm: IHumanArmTrajectoryContextProblem["arms"][number],
            ): HumanArmTrajectoryModel.ISite | undefined => arm.sites[k],
          ),
        );
      },
    );

    /*
     * One of the waypoints' fields by arm, then by waypoint.
     */
    function columns<T>(
      field: (point: IHumanArmTrajectoryWaypoint) => readonly T[],
    ): T[][] {
      return setups.map(
        (_: IAutoMovieMotionHumanArmGeometry.ISetup, a: number): T[] =>
          points.map((point: IHumanArmTrajectoryWaypoint): T => field(point)[a]!),
      );
    }
    const frames: IAutoMovieMotionHumanArmGeometry.IFrame[][] = columns(
      (point: IHumanArmTrajectoryWaypoint) => point.frames,
    );
    const sites: (HumanArmTrajectoryModel.ISite | undefined)[][] = columns(
      (point: IHumanArmTrajectoryWaypoint) => point.sites,
    );
    const readers: IHumanArmTrajectoryAllowancesReaders =
      HumanArmTrajectoryAllowances({
        problem,
        setups,
        model,
        points,
        frames,
        sites,
      });
    const { material }: IHumanArmTrajectoryContextProblem = problem;
    return {
      ...(material === undefined
        ? {}
        : {
            material: {
              parts: material.bones.map((bone) =>
                model.parts.findIndex((part) => part.bone === bone),
              ),
              frame: (
                a: number,
                t: number,
              ): IAutoMovieMotionHumanArmGeometry.IFrame => {
                const base: IHumanArmTrajectoryContextProblem["bases"][number] =
                  material.at(t);
                return framers[a]!(base.arms?.[a] ?? base);
              },
            },
          }),
      n,
      still: problem.still === true,
      open,
      ...(problem.arms.some(
        (arm: IHumanArmTrajectoryContextProblem["arms"][number]): boolean =>
          arm.anchor !== undefined,
      )
        ? {
            anchor: problem.arms.map(
              (
                arm: IHumanArmTrajectoryContextProblem["arms"][number],
                a: number,
              ): number[] | undefined =>
                arm.anchor === undefined
                  ? undefined
                  : encoders[a]!(arm.anchor),
            ),
          }
        : {}),
      times: problem.times,
      // The law's pace the laid trajectory sets (`HumanArmTrajectoryLaid`), kept
      // by a refinement of the same arms; none read yet bounds nothing.
      speed: preceding?.speed ?? ((): number => Infinity),
      // A stretch's trajectory beyond its ends, kept by the contexts of the same
      // stretch.
      ...(preceding?.beyond === undefined ? {} : { beyond: preceding.beyond }),
      setups,
      partContacts,
      frames,
      sites,
      rest,
      back,
      free,
      offset,
      width,
      bounds: bounds.map(
        (
          boxes: ReturnType<typeof prepareBoxes>,
          a: number,
        ): ([number, number] | null)[] => boxes(rest[a]!, back[a]!),
      ),
      allowed: readers.allowed,
      between: readers.between,
      grasped: readers.grasped,
      inside: readers.inside,
      lying: readers.lying,
      normals: columns((point: IHumanArmTrajectoryWaypoint) => point.normals),
      touched: columns((point: IHumanArmTrajectoryWaypoint) => point.touched),
      siteHeights: columns(
        (point: IHumanArmTrajectoryWaypoint) => point.heights,
      ),
      reachable: columns(
        (point: IHumanArmTrajectoryWaypoint) => point.reachable,
      ),
      rested: readers.rested,
    };
  };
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
export function windowHumanArmTrajectoryContext(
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

/*
 * Each coordinate's hard bounds, every QP's box constraints as in TrajOpt: the
 * twist interval and the elbow's and wrist's ranges of the skeleton, not
 * widened, so no iterate leaves the range forward kinematics clamps to; the
 * rest and the back arm enter clamped (`prepareEncodeHumanArm`). The
 * shoulder's twist stays widened to the rest and the back arm's chart reading,
 * which a clamped clinical triple meets only to its rounding. None for the
 * chart's two, which the chart's disc bounds.
 */
function prepareBoxes(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (
  rest: readonly number[],
  back: readonly number[],
) => ([number, number] | null)[] {
  const { upper, lower, hand }: IAutoMovieMotionHumanArmGeometry.ISetup["constraint"] =
    setup.constraint;
  const twist: IHumanAngleRange = upper.swingTwist!.twist;
  const distal: readonly ([number, number] | null)[] = [
    lower?.flexion,
    lower?.abduction,
    lower?.twist,
    hand?.flexion,
    hand?.abduction,
    hand?.twist,
  ].map(
    (range: IHumanAngleRange | null | undefined): [number, number] | null =>
      range === null || range === undefined ? null : [range.min, range.max],
  );
  return (
    rest: readonly number[],
    back: readonly number[],
  ): ([number, number] | null)[] => [
    null,
    null,
    [
      Math.min(twist.min, rest[2]!, back[2]!),
      Math.max(twist.max, rest[2]!, back[2]!),
    ],
    ...distal,
  ];
}

/*
 * The record of `IProblemArmsItem`'s site.
 */
export type IProblemArmsItem = {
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

