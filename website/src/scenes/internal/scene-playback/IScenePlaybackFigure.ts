import type { AutoMovieRenderHumanCartoon } from "@automovie/render";

import type { IScenePose } from "./IScenePose";

/** A drawn figure bound to its packed group and its reusable pose slots. */
export interface IScenePlaybackFigure {
  /** The group's first packed value within a frame. */
  offset: number;

  /** The pose slots, bound once and rewritten at each seek. */
  pose: IScenePose;

  /** What the face shows at each stored frame. Empty for a take without faces, whose figures rest. */
  expressions: readonly AutoMovieRenderHumanCartoon.IExpression[];

  /** The drawing that takes the rewritten pose and the frame's face. */
  drawing: {
    /** Pose the drawing and show the expression, neutral when undefined. */
    place(
      pose: IScenePose,
      head: undefined,
      expression: AutoMovieRenderHumanCartoon.IExpression | undefined,
    ): void;
  };
}
