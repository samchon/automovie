import type { IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderInspectionMarkSet } from "../../scene/inspection/IAutoMovieRenderInspectionMarkSet";
import type { IAutoMovieRenderInspectionOverlay } from "../../scene/inspection/IAutoMovieRenderInspectionOverlay";
import type { IBuildInspectionMarksCount } from "./IBuildInspectionMarksCount";
import type { IBuildInspectionMarksOptions } from "./IBuildInspectionMarksOptions";
import type { IBuiltAnalysisOverlay } from "./IBuiltAnalysisOverlay";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { admitInspectionMark } from "./admitInspectionMark";
import { createInspectionDots } from "./createInspectionDots";
import { createInspectionStrokes } from "./createInspectionStrokes";
import { placeInspectionObject } from "./placeInspectionObject";
import { writeAnalysisOverlay } from "./writeAnalysisOverlay";

/**
 * Build marks into drawable lines and points, one line object and one points
 * object per anchor, that follow their anchors.
 *
 * Each shape is drawn as the mark type defines it: a polyline joins its places
 * in order and closes back to its first when closed, segments are taken in
 * pairs, an arrow is a shaft from its origin to its tip with a head of four
 * short lines, and points are dots. Every vertex takes its mark's colour. An
 * anchored set takes its anchor's world matrix, through the first instance when
 * the anchor is an instanced mesh; a set without an anchor stays in world space
 * wherever its object is attached.
 *
 * Vertices are written from the marks' own coordinate arrays on build and on
 * every `update`, so an owner that rewrites a mark's coordinates in place moves
 * its drawing. The number of vertices a mark has may not change after the
 * build.
 *
 * A mark of incomplete xyz triples, a polyline of fewer than two places, unpaired
 * segment ends, unequal arrow origins and vectors, or no coordinates is left out,
 * and the group carries a fault with its path.
 */
export function buildInspectionMarks(
  sets: readonly IAutoMovieRenderInspectionMarkSet[],
  options: IBuildInspectionMarksOptions,
): IAutoMovieRenderInspectionOverlay {
  const group: THREE.Group = new THREE.Group();
  const built: IBuiltAnalysisOverlay[] = [];
  const color: THREE.Color = new THREE.Color();
  const rgb: [number, number, number] = [0, 0, 0];
  for (const set of sets) {
    // Admit every mark and count its vertices once before allocating.
    let segments: number = 0;
    let points: number = 0;
    const counts: IBuildInspectionMarksCount[] = new Array<IBuildInspectionMarksCount>(
      set.marks.length,
    );
    for (let i: number = 0; i < set.marks.length; ++i) {
      const count: IBuildInspectionMarksCount = admitInspectionMark(
        set.marks[i]!.mark,
      );
      counts[i] = count;
      if (count.problem !== undefined)
        setDrawFault(group, { code: "mark-malformed", about: set.marks[i]!.mark.path, message: count.problem });
      segments += count.segments;
      points += count.points;
    }

    // Colours are fixed for the build; positions are filled by `place`.
    const lines: Float32Array = new Float32Array(segments * 6);
    const lineColors: Float32Array = new Float32Array(segments * 6);
    const dots: Float32Array = new Float32Array(points * 3);
    const dotColors: Float32Array = new Float32Array(points * 3);
    let line: number = 0;
    let dot: number = 0;
    for (let i: number = 0; i < set.marks.length; ++i) {
      color.setHex(set.marks[i]!.color);
      const count: IBuildInspectionMarksCount = counts[i]!;
      color.toArray(rgb);
      for (let v: number = 0; v < count.segments * 2; v++, line++)
        lineColors.set(rgb, line * 3);
      for (let v: number = 0; v < count.points; v++, dot++)
        dotColors.set(rgb, dot * 3);
    }

    const entry: IBuiltAnalysisOverlay = {
      anchor: set.anchor,
      marks: set.marks.filter((_, i): boolean => counts[i]!.problem === undefined).map(
        (pair: { mark: IAutoMovieMark }): IAutoMovieMark => pair.mark,
      ),
      lines,
      dots,
      strokes:
        segments === 0
          ? null
          : createInspectionStrokes(lines, lineColors, options),
      points:
        points === 0
          ? null
          : createInspectionDots({
              positions: dots,
              colors: dotColors,
              options,
            }),
    };
    writeAnalysisOverlay(entry);
    if (entry.strokes !== null) group.add(entry.strokes);
    if (entry.points !== null) group.add(entry.points);
    built.push(entry);
  }

  const instance: THREE.Matrix4 = new THREE.Matrix4();
  return {
    object: group,
    update: (): void => {
      for (const entry of built) {
        writeAnalysisOverlay(entry);
        if (entry.strokes !== null)
          placeInspectionObject(entry.strokes, entry.anchor, instance);
        if (entry.points !== null)
          placeInspectionObject(entry.points, entry.anchor, instance);
      }
    },
    resize: (width: number, height: number): void => {
      for (const entry of built)
        if (entry.strokes !== null)
          entry.strokes.material.resolution.set(width, height);
    },
    dispose: (): void => {
      group.removeFromParent();
      for (const entry of built)
        for (const object of [entry.strokes, entry.points])
          if (object !== null) {
            object.geometry.dispose();
            if (Array.isArray(object.material)) {
              for (const material of object.material) material.dispose();
            } else {
              object.material.dispose();
            }
          }
    },
  };
}
