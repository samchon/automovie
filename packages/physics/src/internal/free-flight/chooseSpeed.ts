import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";

/**
 * Give the speed of a begin of which no place is stated.
 *
 * A highest place gives it along the stated direction, or straight up. Else the least speed that is stated counts,
 * and what is not stated of it is told. Without any wish it is none.
 *
 * @param wishes A height, a direction and speeds, in the order of the text.
 * @param slow Least speed that they admit.
 * @param lift Metres that the height is raised to make up for what forces take.
 */
export function chooseSpeed(
  report: IFindingReport,
  wishes: readonly AutoMoviePhysicsFlight.IWish[],
  gravity: IAutoMovieVector3,
  slow: number,
  lift: number,
): IAutoMovieVector3 {
  const weight: number = AutoMovieGeometryVector3.length(gravity);
  const up: IAutoMovieVector3 = weight === 0
    ? { x: 0, y: 1, z: 0 }
    : AutoMovieGeometryVector3.scale(gravity, -1 / weight);
  let height = wishes.find((wish) => wish.type === "height");
  let direction = wishes.find((wish) => wish.type === "direction");
  if (height && direction && AutoMovieGeometryVector3.dot(direction.direction, up) <= 0) {
    const drops: AutoMoviePhysicsFlight.IWish = wishes.indexOf(height) < wishes.indexOf(direction)
      ? direction
      : height;
    report.tell(
      "conflict",
      [height.statement, direction.statement],
      "a direction that rises",
      `The direction of statement ${direction.statement} does not rise, and statement ${height.statement} asks for a highest place above the begin. Statement ${drops.statement} is left out.`,
      "Raise the direction, or drop the height.",
      [drops.statement],
    );
    if (drops === height) height = undefined;
    else direction = undefined;
  }
  const way: IAutoMovieVector3 = direction?.direction ?? up;
  if (height)
    return AutoMovieGeometryVector3.scale(
      way,
      Math.sqrt(2 * weight * Math.max(0, height.above + lift)) / AutoMovieGeometryVector3.dot(way, up),
    );
  if (wishes.length === 0) return { x: 0, y: 0, z: 0 };
  const statements: readonly number[] = wishes.map(
    ({ statement }) => statement,
  );
  if (!direction)
    report.tell("missing", [...statements, slow], "a direction beside the speed", `The begin has a speed and nothing tells its direction. The body leaves ${weight === 0 ? "along the axis y" : "against its weight"} with ${slow} metres per second.`, "State its direction, or a place that it gets to.");
  else if (!wishes.some(({ type }) => type === "speed"))
    report.tell("missing", [...statements, slow], "a speed beside the direction", `The begin has a direction and nothing tells its speed. The body leaves with ${slow} metres per second.`, "State its speed, or a place that it gets to.");
  return AutoMovieGeometryVector3.scale(way, slow);
}
