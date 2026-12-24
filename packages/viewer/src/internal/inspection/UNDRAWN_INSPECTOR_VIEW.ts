import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/** The answer while no picture gives a camera to start from. */
export const UNDRAWN_INSPECTOR_VIEW: IAutoMovieViewerInspectorScene.IViewResult =
  {
    success: false,
    reason: "No picture has been drawn yet, so there is no camera to keep.",
  };
