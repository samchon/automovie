import type * as THREE from "three";

import type { IPlaygroundRefusal, IPlaygroundTimeline, IScene } from "@automovie/gallery";
import type { IAutoMovieError } from "@automovie/interface";
import type { AutoMovieRenderFrameGrid } from "@automovie/render";

/** A computed take, ready to be posed at any second and drawn. */
export interface IScenePlayer {
  /** What to draw. */
  scene: THREE.Scene;

  /** The camera, framed on the action. */
  camera: THREE.PerspectiveCamera;

  /** The film's length, seconds. */
  duration: number;

  /** Frames a second the take was posed at. */
  fps: number;

  /** The film clock that names its frames, loaded together with the take. */
  grid: typeof AutoMovieRenderFrameGrid;

  /** Each performer's placed actions on the film clock. */
  timeline: IPlaygroundTimeline;

  /** What is wrong with the drawn take; absent when it plays as declared. */
  refusal?: IPlaygroundRefusal;

  /** Non-blocking findings from the played take. */
  warnings?: readonly IAutoMovieError[];

  /** Draw the diagnostic witnesses around one raster draw. */
  render?: (width: number, height: number, draw: () => void) => void;

  /** The middle of the action, world metres, which the camera orbits. */
  centre: [number, number, number];

  /** Metres from the middle that hold the whole action, which bound how near and far the camera goes. */
  radius: number;

  /**
   * Pose everything at a second.
   *
   * @param seconds The film second; held at the ends outside the film.
   */
  seek(seconds: number): void;

  /**
   * Move the camera to a named view of the action.
   *
   * @param view The view.
   */
  frame(view: IScene.ICamera["view"]): void;

  /** Release what the take holds. */
  dispose(): void;
}

export namespace IScenePlayer {
  /** The loaded player, with what is wrong with its take if anything is. */
  export type IResult = IReady | IRefused;

  interface IReady {
    success: true;
    value: IScenePlayer;
  }

  interface IRefused {
    success: false;
    value: IScenePlayer | null;
    refusal: IPlaygroundRefusal;
  }
}
