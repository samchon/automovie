import type { IAutoMovieStagedLoose } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { readPoint } from "../influence/readPoint";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMatter } from "./ILooseMatter";
import { createUpright } from "./createUpright";
import { readSpeed } from "./readSpeed";

/**
 * Let a part that is not moved here go with the root of its body in its rest shape.
 *
 * @param rootOf Reads the root of a body at the end, from the left, once for all parts of that body.
 */
export function carryMatter(
  one: ILooseCase,
  { index, part, count, rest }: ILooseMatter,
  rootOf: (index: number) => Float64Array | null,
): ICarried {
  const { interval } = one.props;
  const frame: Float64Array = rootOf(index) ?? createUpright();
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
