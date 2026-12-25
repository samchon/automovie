import type {
  IAutoMovieInspectionFocus,
  IAutoMovieMark,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { measureInspectionPaths } from "../displayed-geometry/measureInspectionPaths";
import { prepareInspectionPathMatcher } from "./prepareInspectionPathMatcher";

/**
 * Measure the world-space box a view's focus frames: the drawn objects and
 * marks a path pattern matches, or every drawn flagged mark, so a close-up on
 * a part or on a defect's region is one request.
 *
 * The boxes are those `AutoMovieRenderInspectionGeometry.measurePaths`
 * measures, joined into one.
 *
 * @returns The box, or null when the pattern matches nothing drawn or no mark is
 *   flagged.
 */
export function focusRenderInspection(
  props: AutoMovieRenderInspection.IFocusProps,
): IAutoMovieRenderViewerSubjectBounds | null {
  const focus: IAutoMovieInspectionFocus = props.focus;
  const flagged: boolean = focus.type === "flagged";
  const choose: (path: string) => boolean =
    focus.type === "pattern"
      ? prepareInspectionPathMatcher(focus.pattern)
      : (): boolean => true;
  const boxes: IAutoMovieSubjectBox[] =
    measureInspectionPaths({
      objects: flagged ? [] : props.objects,
      marks: flagged
        ? props.marks.filter(
            (entry: { mark: IAutoMovieMark }): boolean => entry.mark.flagged,
          )
        : props.marks,
      choose,
    });
  if (boxes.length === 0) return null;
  const joined: THREE.Box3 = new THREE.Box3();
  const corner: THREE.Vector3 = new THREE.Vector3();
  for (const { min, max } of boxes)
    joined.expandByPoint(corner.copy(min)).expandByPoint(corner.copy(max));
  return {
    min: { x: joined.min.x, y: joined.min.y, z: joined.min.z },
    max: { x: joined.max.x, y: joined.max.y, z: joined.max.z },
  };
}
