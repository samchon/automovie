import type {
  IAutoMovieInspectionFocus,
  IAutoMovieMark,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { measureInspectionPaths } from "../displayed-geometry/measureInspectionPaths";
import { INSPECTION_FOCUS_MATCHER } from "./INSPECTION_FOCUS_MATCHER";
import { prepareInspectionPathMatcher } from "./prepareInspectionPathMatcher";

/**
 * Measure the world-space box a view's focus frames: the drawn objects and
 * marks a path pattern matches, or every drawn flagged mark, so a close-up on
 * a part or on a defect's region is one request.
 *
 * The boxes are those `AutoMovieRenderInspectionGeometry.measurePaths`
 * measures, joined into one. It throws when a pattern matches nothing drawn,
 * and when the flagged focus finds no flagged mark, saying no mark is
 * flagged.
 */
export function focusRenderInspection(
  props: AutoMovieRenderInspection.IFocusProps,
): IAutoMovieRenderViewerSubjectBounds {
  const focus: IAutoMovieInspectionFocus = props.focus;
  const flagged: boolean = focus.type === "flagged";
  let choose: (path: string) => boolean = (): boolean => true;
  if (focus.type === "pattern") {
    const prior: typeof INSPECTION_FOCUS_MATCHER.current = INSPECTION_FOCUS_MATCHER.current;
    if (prior?.pattern === focus.pattern) choose = prior.matches;
    else {
      choose = prepareInspectionPathMatcher(focus.pattern);
      INSPECTION_FOCUS_MATCHER.current =
        { pattern: focus.pattern, matches: choose };
    }
  }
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
  if (boxes.length === 0)
    throw new Error(
      focus.type === "flagged"
        ? "Inspection focus @flagged has nothing to frame: no mark is flagged"
        : `Inspection focus "${focus.pattern}" matches nothing drawn`,
    );
  const joined: THREE.Box3 = new THREE.Box3();
  const corner: THREE.Vector3 = new THREE.Vector3();
  for (const { min, max } of boxes)
    joined.expandByPoint(corner.copy(min)).expandByPoint(corner.copy(max));
  return {
    min: { x: joined.min.x, y: joined.min.y, z: joined.min.z },
    max: { x: joined.max.x, y: joined.max.y, z: joined.max.z },
  };
}
