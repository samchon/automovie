import type { IAutoMovieStagedLoose } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { readPoint } from "../influence/readPoint";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMatter } from "./ILooseMatter";
import { createUpright } from "./createUpright";
import { readRootFrame } from "./readRootFrame";
import { readSpeed } from "./readSpeed";

/**
 * Let a part that is not moved here go with the root of its body in its rest shape.
 *
 * @param states Thirteen numbers for each rigid body at the end.
 */
export function carryMatter(
  one: ILooseCase,
  { index, part, count, rest }: ILooseMatter,
  states: Float64Array,
): ICarried {
  const { interval } = one.props;
  const frame: Float64Array = readRootFrame(one, index, states, interval.end, "left") ??
    createUpright();
  const places: Float64Array = new Float64Array(3 * count);
  const speeds: Float64Array = new Float64Array(3 * count);
  for (let at: number = 0; at < places.length; at += 3) {
    const place: readonly number[] = readPoint(frame, 0, {
      x: rest[at],
      y: rest[at + 1],
      z: rest[at + 2],
    });
    places.set(place, at);
    speeds.set(readSpeed(frame, place), at);
  }
  return {
    block: {
      part: part.loose!,
      interval,
      step: interval.end - interval.start,
      points: count,
      link: 0,
      places: Float32Array.from(rest),
      speeds: new Float32Array(3 * count),
      error: 0,
      depth: null,
    },
    end: { part, places, speeds, rest: null, memory: new Float64Array(0) },
  };
}

/** A part that is not moved by itself, as it is stored and handed on. */
interface ICarried {
  /** Its one block, in the axes of the root. */
  readonly block: IAutoMovieStagedLoose;

  /** Its state at the end, in the world. */
  readonly end: AutoMoviePhysicsLooseSimulation.IState;
}
