import type { AutoMovieRenderHumanPolygon } from "../../scene/AutoMovieRenderHumanPolygon";
import type { IHumanPolygonActorFrame } from "./IHumanPolygonActorFrame";

/** A polygon drawing, with its time-based sampler when it has a presentation. */
export interface IHumanPolygonDrawing extends AutoMovieRenderHumanPolygon.IDrawing {
  /** Draw the presentation at a source second, optionally at an actor frame. */
  drawAt?: (seconds: number, actorFrame?: IHumanPolygonActorFrame) => void;
}
