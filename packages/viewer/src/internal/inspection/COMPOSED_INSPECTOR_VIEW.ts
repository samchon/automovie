import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/** The answer of a subject drawn only through its own cameras. */
export const COMPOSED_INSPECTOR_VIEW: IAutoMovieViewerInspectorScene.IViewResult =
  {
    success: false,
    reason:
      "The subject is drawn only as composed, so its cameras cannot be moved.",
  };
