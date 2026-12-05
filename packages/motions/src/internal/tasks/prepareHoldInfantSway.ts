import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHoldInfant,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A cradle's rocking: the infant swayed along the hold's sideways axis by the
 * authored amplitude on a sine of the authored frequency, starting at rest once
 * the arms have settled, so the sway never exceeds the amplitude and the hold
 * enters unswayed.
 * Parameter rock: The authored rocking; none when absent.
 * Parameter toward: The hold's sideways unit axis.
 * Parameter settle: Seconds the arms take to bring the infant in.
 * Returns: The sway, world metres, at seconds `t` into the hold.
 */
export function prepareHoldInfantSway(
  rock: IAutoMovieMotionHumanHoldInfant.IRock | undefined,
  toward: IAutoMovieVector3,
  settle: number,
): (t: number) => IAutoMovieVector3 {
  if (rock === undefined)
    return (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 });
  const rate: number = 2 * Math.PI * rock.frequency;
  return (t: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(
      toward,
      rock.amplitude * Math.sin(rate * Math.max(0, t - settle)),
    );
}
