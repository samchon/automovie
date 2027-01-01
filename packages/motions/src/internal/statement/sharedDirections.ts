import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import { sharedMoment } from "./sharedMoment";
import { sharedScalar } from "./sharedScalar";

/** Name the inputs of each direction when several stages use the same hold. */
export function sharedDirections(
  id: string,
  directions: IAutoMovieDirections,
): IAutoMovieDirections {
  // A kept frame observes all its axes at one authored instant.
  let observations: Map<IAutoMovieInstantReference, IAutoMovieInstantReference> | undefined;
  const observation = (
    name: string,
    at: IAutoMovieInstantReference,
  ): IAutoMovieInstantReference => {
    observations ??= new Map();
    const known = observations.get(at);
    if (known !== undefined) return known;
    const reference = sharedMoment(name, at);
    observations.set(at, reference);
    return reference;
  };
  const direction = (name: string, axis: IAutoMovieDirection): IAutoMovieDirection => {
    switch (axis.type) {
      case "held":
        return { ...axis, value: sharedScalar(name, axis.value) };
      case "bounded":
        return {
          ...axis,
          ...(axis.least === undefined ? {} : { least: sharedScalar(`${name}.least`, axis.least) }),
          ...(axis.most === undefined ? {} : { most: sharedScalar(`${name}.most`, axis.most) }),
        };
      case "kept":
        return { ...axis, at: observation(name, axis.at) };
      case "rested":
        return axis.at === undefined ? axis : { ...axis, at: observation(name, axis.at) };
      case "open":
        return axis;
    }
  };
  const entries: [string, IAutoMovieDirection][] = [];
  for (const [axis, value] of Object.entries(directions))
    if (value !== undefined) entries.push([axis, direction(`${id}.${axis}`, value)]);
  return Object.fromEntries(entries);
}
