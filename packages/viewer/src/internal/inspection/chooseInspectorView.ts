import type { IAutoMovieInspectionViewNamed } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/**
 * The named view an option stands for. A viewpoint keeps how the last one was
 * fitted, and states its kind when a camera of the scene has its name. A camera
 * of the scene is not fitted and takes no such setting.
 */
export function chooseInspectorView(
  options: readonly IAutoMovieViewerInspectorScene.IViewOption[],
  option: Extract<
    IAutoMovieViewerInspectorScene.IViewOption,
    { name: string }
  >,
  fit: Pick<IAutoMovieInspectionViewNamed, "orthographic" | "follow" | "focus">,
): IAutoMovieInspectionViewNamed {
  const { name }: { name: string } = option;
  if (option.kind === "scene")
    return {
      type: "named",
      ...{ name, orthographic: false, follow: false, focus: null },
    };
  const shared: boolean = options.some(
    (other): boolean => other.kind === "scene" && other.name === name,
  );
  return {
    type: "named",
    name,
    ...(shared ? { from: "viewpoint" as const } : {}),
    orthographic: fit.orthographic,
    follow: fit.follow,
    focus: fit.focus,
  };
}
