import { AutoMovieMotionAnimal } from "../../../templates/locomotion/walking/AutoMovieMotionAnimal";
import type { AutoMovieMotionLegs } from "../../../templates/locomotion/walking/AutoMovieMotionLegs";

/** A named gait for a body of a size in metres, in the words of `AutoMovieMotionLegs.go`. */
export function animalGait(name: AutoMovieMotionAnimal.IGaitName, size: number): Pick<AutoMovieMotionLegs.IGo, "feet" | "period" | "duty" | "leaves" | "lift"> & {
  readonly stride: { readonly x: number; readonly z: number };
  readonly sinks: number;
  readonly near: number;
} {
  const { feet, stride: { x = 0, z = 0 }, period, swings, duty, lift, sinks = 0 }: AutoMovieMotionAnimal.IGait = AutoMovieMotionAnimal.GAITS[name];
  return {
    // An animal goes further in a pass than a leg reaches back from where it stood.
    feet, duty, leaves: duty / 2, stride: { x: x * size, z: z * size }, lift: lift * size, sinks: sinks * size, near: 0.02 * size,
    period: swings === undefined ? period : { type: "pendulum", as: "time", length: size, share: period },
  };
}
