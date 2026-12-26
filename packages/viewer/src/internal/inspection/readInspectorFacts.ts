import {
  AutoMovieRenderInspectionPath,
  AutoMovieRenderPass,
  AutoMovieRenderSubjectViewpoint,
  type IAutoMovieRenderApplyInspectionProps,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderViewerViewpoint,
} from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { createInspectorPathColors } from "./createInspectorPathColors";
import { listInspectorEvents } from "./listInspectorEvents";

/**
 * What the inspector learns from a subject placed at its first second: the
 * paths of its scene and of the marks it supplies there with their own colours,
 * those marks, the kinds
 * it declares, the passes it can be drawn in, its own views and the viewer's
 * named viewpoints, its raster and
 * clock, and its events on that clock in order.
 *
 * Paths are listed before any inspection adds its own objects to the scene, so
 * the caller reads the facts before applying one.
 */
export function readInspectorFacts(
  props: IReadInspectorFactsProps,
): IAutoMovieViewerInspectorScene.IFacts {
  const { instance }: typeof props = props;
  // Declared kinds already appear in the controls. Discover only the extra
  // kinds here, so opening the page does not ask a film to solve every force.
  const read: IAutoMovieRenderDrawScene["marks"] = instance.prepareMarks?.(
    (kind: string): boolean => !instance.markKinds?.includes(kind),
  );
  const marks: NonNullable<IAutoMovieRenderApplyInspectionProps["marks"]> =
    read?.(props.seconds) ?? instance.marks?.(props.seconds) ?? [];
  const objects: ReturnType<typeof AutoMovieRenderInspectionPath.list> =
    AutoMovieRenderInspectionPath.list(instance.scene);
  const own: string[] = Object.keys(instance.views ?? {});
  // A subject drawn only as composed has no camera but its own.
  const free: boolean = instance.asComposed !== true;
  const viewpoints: string[] = free
    ? AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints().map(
        ({ id }: IAutoMovieRenderViewerViewpoint): string => id,
      )
    : [];
  return {
    paths: [
      ...objects.map(({ path }: { path: string }): string => path),
      ...marks.map(({ path }: { path: string }): string => path),
    ],
    colorsOf: createInspectorPathColors({ objects, marks }),
    marks,
    markKinds: instance.markKinds ?? [],
    passes: AutoMovieRenderPass.describe(instance.passes),
    views: [...own, ...viewpoints],
    viewOptions: [
      { kind: "film" },
      ...own.map((name: string): IViewOption => ({ kind: "scene", name })),
      ...viewpoints.map(
        (name: string): IViewOption => ({ kind: "viewpoint", name }),
      ),
      ...(free ? [{ kind: "fixed" } as const] : []),
    ],
    events: listInspectorEvents(instance.events ?? [], instance.durationSeconds),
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
    | "prepareMarks"
    | "markKinds"
    | "passes"
    | "views"
    | "asComposed"
    | "events"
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
