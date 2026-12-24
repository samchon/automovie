import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** A frame beside another one, along the axes of that one. */
export function shifted(
  from: IAutoMovieFrameReference,
  shift?: IAutoMovieFrameOffset.IShift,
  rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieFrameOffset {
  return {
    type: "offset",
    from,
    by: { position: { x: 0, y: 0, z: 0 }, rotation },
    ...(shift === undefined ? {} : { shift }),
  };
}
