import type {
  IAutoMovieDirectionKept,
  IAutoMovieDirections,
  IAutoMovieInstantReference,
} from "@automovie/interface";

/** Every direction stays as it is at a moment. */
export function keptFrom(
  moment: IAutoMovieInstantReference,
): Required<IAutoMovieDirections> {
  const kept: IAutoMovieDirectionKept = { type: "kept", at: moment };
  return { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept };
}
