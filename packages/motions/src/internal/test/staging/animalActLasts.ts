import { AutoMovieMotionAnimal } from "../../../templates/locomotion/walking/AutoMovieMotionAnimal";

/** Seconds of a named act of an animal, for the length of a staging that shows it. */
export function animalActLasts(name: AutoMovieMotionAnimal.IActName): number {
  return AutoMovieMotionAnimal.ACTS[name].beats.reduce((sum, { arrives }) => {
    if (typeof arrives !== "number")
      throw new Error(`Expected numeric arrives in AutoMovieMotionAnimal.ACTS.${name}`);
    return sum + arrives;
  }, 0);
}
