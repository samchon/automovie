import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve, IAutoMovieStagingReportLimit } from "@automovie/interface";

import type { IPlayedActs } from "./IPlayedActs";

/**
 * Show the first reported breach of each kind beside the pieces that were actually played.
 * The interval of a breach need not be the interval between the knots of its curve.
 */
export function traceActFailure({ motion, report }: IPlayedActs): string {
  const first = new Map<string, IAutoMovieStagingReportLimit>();
  for (const entry of report.limits) {
    const { limit: { field }, answer } = entry;
    if (answer.worst === null || answer.outcome.type === "met") continue;
    const previous = first.get(field);
    if (!previous || answer.interval.start < previous.answer.interval.start) first.set(field, entry);
  }
  const seen = Array.from(first.values(), ({ limit, answer }) => {
    const second = answer.worst!;
    const body = motion.bodies.find(({ id }) => id === limit.body);
    const axes = body?.rig.coordinates.flatMap(({ of, axis, unit }, index) => {
      if (limit.part !== of && limit.part !== `${of}.${axis}`) return [];
      const curve = motion.curves[body.coordinates[index]!];
      return [{ of, axis, unit, ...(curve ? { pieces: sides(curve, second) } : { still: body.still[index] }) }];
    });
    const roots = body?.placements.flatMap((one) =>
      one.type === "free" && one.interval.start <= second && second <= one.interval.end
        ? [{ interval: one.interval, pieces: sides(motion.curves[one.place]!, second) }] : []);
    const contacts = motion.relations.flatMap(({ interval, statement }) =>
      interval.start <= second && second <= interval.end ? [{ path: statement.path, interval }] : []);
    return { limit, answer, axes, roots, contacts };
  });
  // Every number is printed as text so open bounds cannot become JSON null.
  return JSON.stringify(seen, (_, value: unknown) => typeof value === "number" ? String(value) : value);
}

/** One-sided values and the rates and accelerations of each component in its own units. */
function sides({ times, coefficients, width, repeats }: IAutoMovieStagedCurve, at: number) {
  return (["left", "right"] as const).map((side: AutoMovieCompilerSide) => {
    const { piece, seconds, pass, outside } = Cubic.locateCurvePiece(times, at, side, repeats?.count);
    const start = Cubic.curveKnotSecond(times, piece, pass);
    const end = Cubic.curveKnotSecond(times, piece + 1, pass);
    const values = Array.from({ length: width }, (_, component) => {
      const offset = 4 * (width * piece + component);
      const value = (t: number) => Cubic.cubicValue(coefficients, offset, t) + pass * (repeats?.rise[component] ?? 0);
      return {
        from: value(0), to: value(times[piece + 1]! - times[piece]!), value: value(seconds),
        rate: outside ? 0 : Cubic.cubicRate(coefficients, offset, seconds),
        acceleration: outside ? 0 : Cubic.cubicAcceleration(coefficients, offset, seconds),
      };
    });
    return { side, start, end, outside, values };
  });
}
