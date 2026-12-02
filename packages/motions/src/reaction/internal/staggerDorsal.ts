import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import { staggerNearest } from "./staggerNearest";
import { prepareHumanFootSole } from "../../posture/internal/prepareHumanFootSole";
import { walkLegDorsal } from "../../compose/locomotion/walkLeg";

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
 * Returns: The reader of the dorsal limit of each planted foot, degrees, by the
 * centre of pressure on the floor, world metres, and the feet as scheduled; a
 * foot with a swing bears nothing and gets no limit.
 */
export function prepareStaggerDorsal(
  body: IAutoMovieMotionHumanBody,
): (
  pressure: IAutoMovieVector3,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
  >,
) => Partial<Record<AutoMovieHumanSide, number>> {
  const soles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootSole>
  > = {
    left: prepareHumanFootSole(body, "left"),
    right: prepareHumanFootSole(body, "right"),
  };
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  return (
    pressure: IAutoMovieVector3,
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
    >,
  ): Partial<Record<AutoMovieHumanSide, number>> => {
    const left: boolean = feet.left.swing === undefined;
    const right: boolean = feet.right.swing === undefined;
    if (left !== right)
      return left ? { left: walkLegDorsal(1) } : { right: walkLegDorsal(1) };
    if (!left) return {};
    const p: IAutoMovieVector3 = { x: pressure.x, y: 0, z: pressure.z };
    function away(side: AutoMovieHumanSide): number {
      const outline: IAutoMovieVector3[] = hullOf(
        soles[side](feet[side].placement).map(
          (q: IAutoMovieVector3): IAutoMovieVector3 => ({
            x: q.x,
            y: 0,
            z: q.z,
          }),
        ),
      );
      return AutoMovieEngineVector3.distance(
        staggerNearest.prepare(outline)(p),
        p,
      );
    }
    const awayLeft: number = away("left");
    const awayRight: number = away("right");
    const both: number = awayLeft + awayRight;
    const share: number = both > 0 ? awayLeft / both : 0.5;
    return { left: walkLegDorsal(1 - share), right: walkLegDorsal(share) };
  };
}
