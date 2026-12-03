import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

/*
 * The lead a leaded gait takes where no cue names one: the inside of the turn
 * the entity is in or comes to, as a horse canters on the inside lead on a
 * circle and is asked for the lead of the coming turn on a straight. Between
 * two turns of opposite sides the lead changes at the middle of the straight
 * that joins them, where a figure of eight changes rein. A trajectory without a
 * turn takes the left lead.
 */
export function prepareLeggedLead(
  plan: IAutoMovieMotionTrajectory.IPlan,
): (distance: number) => IAutoMovieMotionLegged.Lead {
  const regions: IRegion[] = bends(plan);
  const changes: number[] = regions.map(
    (region: IRegion, index: number): number => {
      const before: IRegion | undefined = regions[index - 1];
      return before === undefined || before.side === region.side
        ? -Infinity
        : (before.to + region.from) / 2;
    },
  );
  // The first stretch that starts after a distance, and the first that has not
  // ended before it: a stretch holds it when the second comes first.
  const nextBy: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      regions.length,
      (index: number): number => regions[index]!.from,
    );
  const holdingBy: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      regions.length,
      (index: number): number => regions[index]!.to,
    );
  return (distance: number): IAutoMovieMotionLegged.Lead => {
    const next: number = nextBy(distance);
    const holding: number = holdingBy(distance);
    if (holding < next) return regions[holding]!.side;
    const before: IRegion | undefined = regions[next - 1];
    const region: IRegion | undefined = regions[next];
    if (region === undefined) return before?.side ?? "left";
    return distance < changes[next]! ? before!.side : region.side;
  };
}

/*
 * The trajectory's bending stretches in path order, neighbours of one side
 * merged: a turn bends to the side of its angle, and a clothoid to the side
 * of the larger of its end curvature and the curvature it starts from.
 */
function bends(plan: IAutoMovieMotionTrajectory.IPlan): IRegion[] {
  // A trajectory of legs: the caller refuses a timed trajectory before reading leads.
  const legs: readonly IAutoMovieMotionTrajectory.ILeg[] = (
    plan.trajectory as IAutoMovieMotionTrajectory.ITrajectory
  ).legs;
  const regions: IRegion[] = [];
  let curvature: number = 0;
  legs.forEach(
    (leg: IAutoMovieMotionTrajectory.ILeg, index: number): void => {
      const span: IAutoMovieMotionTrajectory.ILegSpan = plan.legSpans[index]!;
      let bend: number = 0;
      if (leg.kind === "turn") {
        bend = Math.sign(leg.angle);
        curvature = bend / leg.radius;
      } else if (leg.kind === "clothoid") {
        bend = Math.sign(
          Math.abs(leg.curvature) >= Math.abs(curvature)
            ? leg.curvature
            : curvature,
        );
        curvature = leg.curvature;
      } else curvature = 0;
      if (bend === 0) return;
      const side: IAutoMovieMotionLegged.Lead = bend > 0 ? "left" : "right";
      const last: IRegion | undefined = regions[regions.length - 1];
      if (last !== undefined && last.side === side && last.to >= span.from)
        last.to = span.from + span.span;
      else regions.push({ from: span.from, to: span.from + span.span, side });
    },
  );
  return regions;
}

/* A stretch of the path that bends one way, metres along it. */
interface IRegion {
  from: number;
  to: number;
  side: IAutoMovieMotionLegged.Lead;
}
