import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import { staggerNearest } from "./staggerNearest";
import { prepareHumanFootSole } from "../../posture/internal/prepareHumanFootSole";
import { walkLegDorsal } from "../../compose/locomotion/walkLeg";
import type { staggerRecover } from "./staggerRecover";

/*
 * Prepare the reader of each planted foot's ankle dorsal limit in a stagger by the share of the
 * body's weight it bears (`walkLeg.dorsal`), the share read from where the
 * recovery's centre of pressure stands.
 *
 * A centre of pressure on a foot's outline is borne by that foot alone; one
 * between the two outlines is borne by both as by two supports of a beam, each
 * foot's share the centre of pressure's distance from the other foot's outline
 * over the sum of its distances from both (the lever rule of statics, the
 * supports taken at their outlines' nearest points). A foot planted alone bears
 * it all. The recovery's centre of pressure moves continuously
 * (`StaggerPendulum`) and reaches the stance foot's outline by a step's
 * lift-off, so each share, and the dorsal room it gives, runs continuously from
 * a foot's touch-down to its lift-off.
 * Parameter body: The body.
 * Returns: Each foot's planting preparation and the dorsal limit reader.
 */
export function prepareStaggerDorsal(
  body: IAutoMovieMotionHumanBody,
): IStaggerDorsal {
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  const full: number = walkLegDorsal(1);
  return {
    place: { left: preparePlant("left"), right: preparePlant("right") },
    read,
  };

  function preparePlant(side: AutoMovieHumanSide): PlantFoot {
    const sole: ReturnType<typeof prepareHumanFootSole> = prepareHumanFootSole(
      body,
      side,
    );
    return (placement: IAutoMovieMotionHumanFoot.IPlacement): IStaggerDorsalPlant => {
      const outline: IAutoMovieVector3[] = hullOf(
        sole(placement).map(
          (q: IAutoMovieVector3): IAutoMovieVector3 => ({ x: q.x, y: 0, z: q.z }),
        ),
      );
      const nearest: ReturnType<typeof staggerNearest.prepare> =
        staggerNearest.prepare(outline);
      return {
        placement,
        toes: 0,
        distance: (pressure: IAutoMovieVector3): number =>
          AutoMovieEngineVector3.distance(nearest(pressure), pressure),
      };
    };
  }

  function read(
    pressure: IAutoMovieVector3,
    feet: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalFoot>>,
  ): Partial<Record<AutoMovieHumanSide, number>> {
    const left: Distance | undefined = feet.left.distance;
    const right: Distance | undefined = feet.right.distance;
    if (left === undefined) return right === undefined ? {} : { right: full };
    if (right === undefined) return { left: full };
    const p: IAutoMovieVector3 = { x: pressure.x, y: 0, z: pressure.z };
    const awayLeft: number = left(p);
    const awayRight: number = right(p);
    const both: number = awayLeft + awayRight;
    const share: number = both > 0 ? awayLeft / both : 0.5;
    return { left: walkLegDorsal(1 - share), right: walkLegDorsal(share) };
  }
}

interface IStaggerDorsal {
  place: Readonly<Record<AutoMovieHumanSide, PlantFoot>>;
  read: (
    pressure: IAutoMovieVector3,
    feet: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalFoot>>,
  ) => Partial<Record<AutoMovieHumanSide, number>>;
}

type PlantFoot = (
  placement: IAutoMovieMotionHumanFoot.IPlacement,
) => IStaggerDorsalPlant;

type Distance = (pressure: IAutoMovieVector3) => number;

export type IStaggerDorsalFoot = IStaggerDorsalPlant | IStaggerDorsalSwing;

export interface IStaggerDorsalPlant extends IAutoMovieMotionHumanWalkFoot.IScheduled {
  swing?: never;
  distance: Distance;
}

export interface IStaggerDorsalSwing extends IAutoMovieMotionHumanWalkFoot.IScheduled {
  swing: NonNullable<IAutoMovieMotionHumanWalkFoot.IScheduled["swing"]>;
  /** The share of the whole step, including its initial foot rise. */
  ratio: number;
  step: staggerRecover.IStep;
  distance?: never;
}
