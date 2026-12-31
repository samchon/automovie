import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve, IAutoMovieStagingReportLimit } from "@automovie/interface";

import type { IPlayedActs } from "./IPlayedActs";
import { minimumAcceleration } from "./minimumAcceleration";

/**
 * Show the first reported breach of each kind beside the pieces that were actually played.
 * The interval of a breach need not be the interval between the knots of its curve.
 */
export function traceActFailure({ motion, report, reader }: IPlayedActs): string {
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
      const pieces = curve && sides(curve, second);
      // A continuous rate must bridge the secants over their mean duration.
      // A velocity jump or an interior sample does not meet that hypothesis.
      const [left, right] = pieces ?? [];
      const lower = left && right && !left.outside && !right.outside &&
        left.end === second && right.start === second && left.values[0]!.rate === right.values[0]!.rate
        ? 2 * Math.abs(secant(right) - secant(left)) / (right.end - left.start)
        : undefined;
      return [{ of, axis, unit, ...(pieces ? { pieces, lower } : { still: body.still[index] }) }];
    });
    const roots = body?.placements.flatMap((one) =>
      one.type === "free" && one.interval.start <= second && second <= one.interval.end
        ? [{ interval: one.interval, pieces: sides(motion.curves[one.place]!, second) }] : []);
    const contacts = motion.relations.flatMap(({ interval, statement }) =>
      interval.start <= second && second <= interval.end ? [{ path: statement.path, interval }] : []);
    // A boundary can have two different sets of bearers. Read the actual
    // frame of each fixed contact on this body from the corresponding side.
    const supports = body && reader ? (["left", "right"] as const).map((side) => {
      const sample = reader.read({ second, side, rates: true });
      const index = motion.bodies.indexOf(body);
      const own = sample.bodies[index];
      if (own?.type !== "present") return { side, absent: true };
      const points = Array.from(sample.relations).flatMap((number) => {
        const { a, b, statement } = motion.relations[number]!;
        return [a, b].flatMap((frame) => {
          if (frame.type !== "fixed" || frame.body !== index) return [];
          const offset = 7 * frame.link;
          const data = own.frames;
          const link = {
            position: { x: data[offset]!, y: data[offset + 1]!, z: data[offset + 2]! },
            rotation: { x: data[offset + 3]!, y: data[offset + 4]!, z: data[offset + 5]!, w: data[offset + 6]! },
          };
          const at = AutoMovieGeometryRigidTransform.prepareCompose(link)(frame.transform);
          const site = body.rig.rig.sites?.[frame.site];
          return [{
            path: statement.path, link: frame.link, site: frame.site, position: at.position, rotation: at.rotation,
            surface: site?.surface, on: site?.on,
          }];
        });
      });
      return { side, root: Array.from(own.frames.subarray(0, 7)),
        velocity: own.velocities && Array.from(own.velocities.subarray(0, 6)), points };
    }) : undefined;
    return { limit, answer, axes, roots, contacts, supports };
  });
  // Every number is printed as text so open bounds cannot become JSON null.
  return JSON.stringify(seen, (_, value: unknown) => typeof value === "number" ? String(value) : value);
}

function secant(piece: ReturnType<typeof sides>[number]): number {
  const { from, to } = piece.values[0]!;
  return (to - from) / (piece.end - piece.start);
}

/** One-sided values and the rates and accelerations of each component in its own units. */
function sides({ times, coefficients, width, repeats }: IAutoMovieStagedCurve, at: number) {
  return (["left", "right"] as const).map((side: AutoMovieCompilerSide) => {
    const { piece, seconds, pass, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, at, side, repeats?.count);
    const start = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece, pass);
    const end = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece + 1, pass);
    const values = Array.from({ length: width }, (_, component) => {
      const offset = 4 * (width * piece + component);
      const value = (t: number) => AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, offset, t) + pass * (repeats?.rise[component] ?? 0);
      const h = times[piece + 1]! - times[piece]!;
      const from = value(0);
      const to = value(h);
      const startRate = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, 0);
      const endRate = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, h);
      return {
        from, to, value: value(seconds), h, startRate, endRate,
        required: minimumAcceleration(h, from, to, startRate, endRate),
        rate: outside ? 0 : AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, seconds),
        acceleration: outside ? 0 : AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, offset, seconds),
      };
    });
    return { side, start, end, outside, values };
  });
}
