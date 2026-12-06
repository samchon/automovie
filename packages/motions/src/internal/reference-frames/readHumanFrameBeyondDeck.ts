import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import type { IExtent as ICrossingSurfaceExtent } from "../terrain/crossing-surface/IExtent";
import { prepareRead as crossingSurfacePrepareRead } from "../terrain/crossing-surface/prepareRead";

/** Resolve a subject-only crossing deck when its top is unambiguous. */
export function readHumanFrameBeyondDeck(
  context: IAutoMovieMotionHumanActionContext,
  frame: IHumanFramePrepared,
  reader: IAutoMovieMotionHumanPropReader,
  axis: "obstacle" | "landing",
): ICrossingSurfaceExtent | IAutoMovieMotionHumanMeasureFailure {
  const subject: string = reader.prop.subject;
  const sites: IAutoMovieAffordance[] = (reader.prop.affordances ?? []).filter(
    (site: IAutoMovieAffordance): boolean =>
      site.kind === "surface" && site.width !== undefined && site.depth !== undefined,
  );
  if (sites.length !== 1)
    return {
      success: false,
      kind: "affordance",
      axis,
      value: subject,
      feasible: null,
      reason: `${subject} declares ${sites.length} dimensioned surfaces`,
      fix: "name a deck with one fixed level top surface",
    };
  try {
    return crossingSurfacePrepareRead({ ...context, prop: () => reader }, frame)(
      {
        prop: subject,
        point: sites[0]!.id,
      },
    );
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    return {
      success: false,
      kind: error.kind,
      axis,
      value: subject,
      feasible: error.feasible,
      reason: error.reason,
      fix: error.fix,
    };
  }
}
