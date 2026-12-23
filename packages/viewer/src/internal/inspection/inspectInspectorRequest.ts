import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  type IAutoMovieRenderApplyInspectionProps,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { chooseInspectorPass } from "./chooseInspectorPass";
import { showInspectorPass } from "./showInspectorPass";

/**
 * Apply a request's inspection to the subject's scene in one of its passes, with
 * the marks of the placed second and the kinds the subject declares, as the draw
 * page applies it. It throws what `applyInspection` refuses, leaving the scene as
 * it was, so the mount can keep or fall back to another request.
 */
export function inspectInspectorRequest(
  props: IInspectInspectorRequestProps,
): IAutoMovieRenderInspectionHandle {
  return AutoMovieRenderInspection.apply({
    scene: props.instance.scene,
    request: showInspectorPass(
      props.request.inspection,
      props.pass ?? chooseInspectorPass(props.instance, props.request),
    ),
    renderer: props.renderer,
    ...(props.marks === undefined ? {} : { marks: props.marks }),
    markKinds: props.instance.markKinds ?? [],
    ...(props.instance.references === undefined
      ? {}
      : { references: props.instance.references }),
    ...(props.instance.passes === undefined
      ? {}
      : { passes: props.instance.passes }),
  });
}

interface IInspectInspectorRequestProps {
  /**
   * The created subject.
   */
  instance: Pick<
    IAutoMovieRenderDrawScene,
    "scene" | "markKinds" | "references" | "passes"
  >;

  /**
   * The inspector's renderer.
   */
  renderer: IAutoMovieViewerInspectorSceneHost.IRenderer;

  /**
   * The request whose inspection is applied.
   */
  request: IAutoMovieCapturePlanRequest;

  /** The pass it is applied in, by default the one it is judged in. */
  pass?: string;

  /**
   * The marks of the placed second; absent applies none.
   */
  marks: IAutoMovieRenderApplyInspectionProps["marks"] | undefined;
}
