import type {
  IAutoMovieFilmFrameClock,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";
import type { Object3D } from "three";

import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";
import type { IHumanPolygonActorFrame } from "./IHumanPolygonActorFrame";

/** A polygon drawing with access to the admitted bone and placement data. */
export interface IHumanPolygonDrawing extends AutoMovieRenderHumanPolygon.IDrawing {
  /** Resolve source frames while the polygon drawing is mounted. */
  readonly frameClock: IAutoMovieFilmFrameClock;

  readonly opaque: Map<Object3D, readonly never[]>;

  /** Front-to-back extent of the uncompressed chest pivot ring in metres. */
  readonly chestDepth: number;

  /** Prepare source-clock drawing against this drawing's actual bone layout. */
  preparePresentation: (
    presentation: AutoMovieRenderHumanPolygon.IPresentation,
  ) => IAutoMovieResult<
    (
      seconds: number,
      actorLocal?: IHumanPolygonActorFrame,
      actorWorld?: IHumanPolygonActorFrame,
    ) => IAutoMovieResult<null, IAutoMovieMotionError>,
    IAutoMovieMotionError
  >;
}
