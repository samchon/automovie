import type { IAutoMovieActionEvent } from "@automovie/interface";
import {
  AutoMovieRenderInspectionPath,
  AutoMovieRenderSubjectViewpoint,
  type IAutoMovieRenderApplyInspectionProps,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderViewerViewpoint,
} from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { createInspectorPathColors } from "./createInspectorPathColors";

/**
 * What the inspector learns from a subject placed at its first second: the
 * paths of its scene and of the marks it supplies there with their own colours,
 * those marks, the kinds
 * it declares, its own views and the viewer's named viewpoints, its raster and
 * clock, and the action events on that clock in order.
 *
 * Paths are listed before any inspection adds its own objects to the scene, so
 * the caller reads the facts before applying one.
 */
export function readInspectorFacts(
  props: IReadInspectorFactsProps,
): IAutoMovieViewerInspectorScene.IFacts {
  const { instance }: typeof props = props;
  const marks: NonNullable<IAutoMovieRenderApplyInspectionProps["marks"]> =
    instance.marks?.(props.seconds) ?? [];
  const objects: ReturnType<typeof AutoMovieRenderInspectionPath.list> =
    AutoMovieRenderInspectionPath.list(instance.scene);
  const own: string[] = Object.keys(instance.views ?? {});
  const viewpoints: string[] =
    AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints().map(
      ({ id }: IAutoMovieRenderViewerViewpoint): string => id,
    );
  return {
    paths: [
      ...objects.map(({ path }: { path: string }): string => path),
      ...marks.map(({ path }: { path: string }): string => path),
    ],
    colorsOf: createInspectorPathColors({ objects, marks }),
    marks,
    markKinds: instance.markKinds ?? [],
    views: [...own, ...viewpoints],
    viewOptions: [
      { kind: "film" },
      ...own.map((name: string): IViewOption => ({ kind: "scene", name })),
      ...viewpoints.map(
        (name: string): IViewOption => ({ kind: "viewpoint", name }),
      ),
      { kind: "fixed" },
    ],
    actionEvents: (instance.actionEvents ?? [])
      .filter(
        ({ seconds }: IAutoMovieActionEvent): boolean =>
          seconds >= 0 && seconds <= instance.durationSeconds,
      )
      .sort(
        (a: IAutoMovieActionEvent, b: IAutoMovieActionEvent): number =>
          a.seconds - b.seconds,
      ),
    width: instance.width,
    height: instance.height,
    durationSeconds: instance.durationSeconds,
    fps: instance.fps,
    sound:
      instance.sound !== undefined ||
      instance.soundEvents !== undefined ||
      instance.prepareSoundEvents !== undefined,
  };
}

type IViewOption = IAutoMovieViewerInspectorScene.IViewOption;

interface IReadInspectorFactsProps {
  /**
   * The created subject, placed at `seconds`.
   */
  instance: Pick<
    IAutoMovieRenderDrawScene,
    | "scene"
    | "marks"
    | "markKinds"
    | "views"
    | "actionEvents"
    | "width"
    | "height"
    | "durationSeconds"
    | "fps"
    | "sound"
    | "soundEvents"
    | "prepareSoundEvents"
  >;

  /**
   * The placed second.
   */
  seconds: number;
}
