import type { IScenePose } from "./IScenePose";

/** A drawn figure bound to its packed group and its reusable pose slots. */
export interface IScenePlaybackFigure {
  /** The group's first packed value within a frame. */
  offset: number;

  /** The pose slots, bound once and rewritten at each seek. */
  pose: IScenePose;

  /** The drawing that takes the rewritten pose. */
  drawing: {
    /** Pose the drawing. */
    setPose(pose: IScenePose): void;
  };
}
