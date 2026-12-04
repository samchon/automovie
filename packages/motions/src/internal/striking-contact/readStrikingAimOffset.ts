import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanStrikingQuality, IAutoMovieVector3 } from "@automovie/interface";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/** Read the declared center offset and seeded variation in the authored target frame. */
export function readStrikingAimOffset(
  input: IAutoMovieMotionHumanStrikingQuality.IOffsetInput,
): IAutoMovieVector3 {
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    input.direction,
  );
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const sideways: IAutoMovieVector3 =
    Math.abs(AutoMovieEngineVector3.dot(d, up)) > 0.95
      ? { x: 1, y: 0, z: 0 }
      : AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.cross(up, d));
  const lift: IAutoMovieVector3 = AutoMovieEngineVector3.cross(d, sideways);
  const accuracy: IAutoMovieMotionHumanStrikingQuality.Accuracy =
    input.accuracy ?? "hit";
  const declared: IAutoMovieVector3 =
    accuracy === "hit"
      ? { x: 0, y: 0, z: 0 }
      : accuracy === "graze"
        ? AutoMovieEngineVector3.scale(lift, 2 * input.radius)
        : accuracy === "miss"
          ? AutoMovieEngineVector3.scale(lift, 4 * input.radius + 0.05)
          : accuracy;
  const sigma: number = HumanSkill.prepareScatter(input.skill)(
    input.distance,
    input.duration,
  );
  const lateral: number = HumanSkill.quantity(input.skill, "path", 1, 0.3);
  const scatter: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(
      d,
      sigma * HumanSkill.normal(input.random, 0),
    ),
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(
        sideways,
        sigma * lateral * HumanSkill.normal(input.random, 2),
      ),
      AutoMovieEngineVector3.scale(
        lift,
        sigma * lateral * HumanSkill.normal(input.random, 4),
      ),
    ),
  );
  return AutoMovieEngineVector3.add(declared, scatter);
}
