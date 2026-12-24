import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieBodySide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";

/** Metres between the point before a palm that holds a thing, and the point of the thing that it holds. */
export function gripMiss(
  { place }: Pick<sdkPlay.IPlayed, "place">,
  { person, side, before, thing, part, at }: gripMiss.IGrip,
  second: number,
): number {
  const point = (
    body: string,
    frame: string | null,
    position: IAutoMovieVector3,
  ): IAutoMovieVector3 =>
    AutoMovieGeometryRigidTransform.prepareCompose(place(body, frame, second))({
      position,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    }).position;
  return AutoMovieGeometryVector3.distance(
    point(person, `${side}Palm`, { x: 0, y: before, z: 0 }),
    point(thing, part, at),
  );
}

/** What {@link gripMiss} takes. */
export declare namespace gripMiss {
  /** Which hand holds what. */
  export interface IGrip {
    readonly person: string;
    readonly side: AutoMovieBodySide;

    /** Metres out of the palm to what it holds. */
    readonly before: number;

    /** Id of the body that is held. */
    readonly thing: string;

    /** The site of it, or `null` for its root. */
    readonly part: string | null;

    /** Where in that frame. */
    readonly at: IAutoMovieVector3;
  }
}
