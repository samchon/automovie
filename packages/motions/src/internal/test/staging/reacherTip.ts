import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { REACHER_HEIGHT } from "./REACHER_HEIGHT";

/** Where the tip of a reacher at the origin is, by the plane trigonometry of its two bars. */
export function reacherTip(length: number, { turn, lift, bend }: Readonly<Record<"turn" | "lift" | "bend", number>>): IAutoMovieVector3 {
  const { sin, cos, radians } = AutoMovieGeometryMath;
  const [first, second, about] = [radians(lift), radians(lift + bend), radians(turn)];
  const ahead: number = length * (cos(first) + cos(second));
  return { x: ahead * sin(about), y: REACHER_HEIGHT + length * (sin(first) + sin(second)), z: ahead * cos(about) };
}
