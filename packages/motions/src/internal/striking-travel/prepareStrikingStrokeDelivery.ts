import { AutoMovieEngineMotionSampling, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingStroke,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";
import { readStrikingStrokeImpactShare } from "./readStrikingStrokeImpactShare";

/** Lay the staged delivery intervals and refuse a nonpositive span. */
export function prepareStrikingStrokeDelivery(
  d: IAutoMovieMotionHumanStrikingStroke.IDelivery,
): IAutoMovieSuperposeMinimumJerk.IUnit[] {
  const units: IAutoMovieSuperposeMinimumJerk.IUnit[] = [];
  let from: IAutoMovieVector3 = d.origin;
  let begin: number = d.launch;
  if (d.via !== undefined) {
    units.push({
      displacement: AutoMovieEngineVector3.subtract(d.via.point, d.origin),
      start: d.via.start,
      end: d.via.end,
    });
    from = d.via.point;
    begin = d.via.end - d.via.overlap;
  }
  const u: number = readStrikingStrokeImpactShare(d.speed);
  const s: number = AutoMovieEngineMotionSampling.prepareMinimumJerk().share(
    u,
  );
  let span: number = d.contact - begin;
  if (span <= 0) throw new Error("A strike's delivery ends after it begins");
  const length: number = AutoMovieEngineVector3.distance(d.impact, from);
  const through: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    d.impact,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(d.direction),
      length * (1 / s - 1),
    ),
  );
  // A unit that peaks at the given speed lasts 1.875 times its length
  // over that speed; it starts that share of itself before the contact.
  if (d.peak !== undefined) {
    const fast: number =
      (u * 1.875 * AutoMovieEngineVector3.distance(through, from)) / d.peak;
    if (fast < span) {
      begin = d.contact - fast;
      span = fast;
    }
  }
  units.push({
    displacement: AutoMovieEngineVector3.subtract(through, from),
    start: begin,
    end: begin + span / u,
  });
  const reached: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    from,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(through, from),
      s,
    ),
  );
  const fix: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    d.impact,
    reached,
  );
  if (AutoMovieEngineVector3.length(fix) > 1e-12)
    units.push({ displacement: fix, start: begin, end: begin + span });
  return units;
}
