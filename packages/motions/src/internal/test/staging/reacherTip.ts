import type { IAutoMovieVector3 } from "@automovie/interface";

import { REACHER_HEIGHT } from "./REACHER_HEIGHT";

/** Where the tip of a reacher at the origin is, by the plane trigonometry of its two bars. */
export function reacherTip(length: number, { turn, lift, bend }: Readonly<Record<"turn" | "lift" | "bend", number>>): IAutoMovieVector3 {
  const rad = (degrees: number): number => (degrees * Math.PI) / 180;
  const ahead: number = length * (Math.cos(rad(lift)) + Math.cos(rad(lift + bend)));
  return {
    x: ahead * Math.sin(rad(turn)),
    y: REACHER_HEIGHT + length * (Math.sin(rad(lift)) + Math.sin(rad(lift + bend))),
    z: ahead * Math.cos(rad(turn)),
  };
}
