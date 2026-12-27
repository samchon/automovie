import type { IAutoMovieMark } from "@automovie/interface";
import type { IAutoMovieRenderInspectionPath } from "@automovie/render";
import type * as THREE from "three";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { listInspectorMaterials } from "./listInspectorMaterials";
import { readInspectorMaterialColor } from "./readInspectorMaterialColor";

/**
 * Keep which materials the objects of a scene have, and tell on demand what
 * colours a path has by itself: those of the objects at the path, or of
 * everything beneath a path that only leads to others. A mark has the colour of
 * its kind.
 *
 * Call it before an inspection gives an object another material. A path's
 * colours are computed when they are first asked for, since a texture is
 * averaged for them.
 */
export function createInspectorPathColors(
  props: ICreateInspectorPathColorsProps,
): (path: string) => IPathColors | null {
  const drawn: IDrawn[] = [
    ...props.objects.map(
      ({ path, object }: IAutoMovieRenderInspectionPath): IDrawn => ({
        path,
        object,
        materials: listInspectorMaterials(object),
      }),
    ),
    ...props.marks.map(
      ({ path, color }: IAutoMovieMark): IDrawn => ({ path, color }),
    ),
  ];
  const exact: Map<string, IDrawn[]> = new Map();
  const below: Map<string, IDrawn[]> = new Map();
  function include(
    index: Map<string, IDrawn[]>,
    path: string,
    part: IDrawn,
  ): void {
    const group = index.get(path);
    if (group) group.push(part);
    else index.set(path, [part]);
  }
  for (const part of drawn) {
    include(exact, part.path, part);
    for (
      let at = part.path.indexOf("/");
      at >= 0;
      at = part.path.indexOf("/", at + 1)
    )
      include(below, part.path.slice(0, at), part);
  }
  const known: Map<string, IPathColors | null> = new Map();
  function compute(path: string): IPathColors | null {
    const parts = exact.get(path) ?? below.get(path);
    if (!parts) return null;
    const colors: Set<number> = new Set();
    let textured: boolean = false;
    for (const part of parts) {
      if ("color" in part) {
        colors.add(part.color);
        continue;
      }
      for (const material of part.materials) {
        const read: ReturnType<typeof readInspectorMaterialColor> =
          readInspectorMaterialColor(part.object, material);
        if (read === null) continue;
        colors.add(read.color);
        textured ||= read.textured;
      }
    }
    return { colors: [...colors], textured };
  }
  return (path: string): IPathColors | null => {
    const last: IPathColors | null | undefined = known.get(path);
    if (last !== undefined) return last;
    const colors: IPathColors | null = compute(path);
    // An image may still be loading, so an unread texture is tried again.
    if (colors?.textured !== true) known.set(path, colors);
    return colors;
  };
}

type IPathColors = IAutoMovieViewerInspectorScene.IPathColors;

/** Something drawn at a path: an object with its own materials, or a mark. */
type IDrawn =
  | {
      readonly path: string;
      readonly object: IAutoMovieRenderInspectionPath["object"];
      readonly materials: readonly THREE.Material[];
    }
  | { readonly path: string; readonly color: number };

interface ICreateInspectorPathColorsProps {
  /** The scene's drawn objects with their paths, before any inspection. */
  objects: readonly IAutoMovieRenderInspectionPath[];

  /** The marks the subject supplies. */
  marks: readonly IAutoMovieMark[];
}
