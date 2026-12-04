import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameHumanSurface } from "../../authoring/internal/frameHumanSurface";
import { readHumanFrameProp } from "./readHumanFrameProp";
import { squareHumanFrameVector } from "../../authoring/internal/squareHumanFrameVector";

const LENGTH_AXIS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const FACE_AXIS: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
/** Intersect a named bar's finite run with a world height. */
export function readHumanFrameBar(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "prop"> & {
    entry: { posture: { root: IAutoMovieVector3 } };
  },
  props: IAutoMovieMotionHumanFrame.IBarProps,
): IAutoMovieMotionHumanFrame.IPlaceResult {
  const { target, height } = props;
  if (target.type !== "site" || target.entity === undefined) return missing(props);
  const reader: IAutoMovieMotionHumanPropReader | undefined = readHumanFrameProp(
    context,
    target.entity,
  );
  if (reader === undefined) return missing(props);
  const bar: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (site: IAutoMovieAffordance): boolean =>
      site.id === target.site && site.kind === "bar",
  );
  if (bar?.length === undefined || bar.length <= 0) return missing(props);

  const film: number = context.offset + props.time;
  const site: IAutoMovieRigidTransform =
    reader.prepareSite?.(target.site)(film) ??
    AutoMovieEngineRigidTransform.prepareCompose(reader.frame(film))({
      position: bar.frame.translation,
      rotation: bar.frame.rotation,
    });
  const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    site.rotation,
    LENGTH_AXIS,
  );
  const axis: IAutoMovieVector3 =
    direction.y <= -LEVEL
      ? AutoMovieEngineVector3.scale(direction, -1)
      : direction;
  const level: boolean = Math.abs(axis.y) < LEVEL;
  const rise: number = level
    ? 0
    : Math.abs(axis.y * bar.length * bar.frame.scale.x) / 2;
  const minimum: number = site.position.y - rise;
  const maximum: number = site.position.y + rise;
  const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  if (
    height !== undefined &&
    (height < minimum - refinement || height > maximum + refinement)
  )
    return {
      success: false,
      kind: "reach",
      axis: "height",
      value: height,
      feasible: { kind: "range", minimum, maximum, unit: "m" },
      reason: `the bar spans world heights ${minimum} to ${maximum} m`,
      fix: "choose a height within the bar's ends",
    };
  const position: IAutoMovieVector3 =
    height === undefined || level
      ? { ...site.position }
      : AutoMovieEngineVector3.addScaled(
          site.position,
          axis,
          (Math.min(maximum, Math.max(minimum, height)) - site.position.y) /
            axis.y,
        );
  // ropeLine.prepareAim projects the entry root across the bar. At the axis
  // itself, the site's +Y supplies a perpendicular facing.
  const across: IAutoMovieVector3 = squareHumanFrameVector(
    AutoMovieEngineVector3.subtract(context.entry.posture.root, site.position),
    axis,
  );
  const normal: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(across) > LEVEL
      ? AutoMovieEngineVector3.normalize(across)
      : AutoMovieEngineQuaternion.rotateVector(site.rotation, FACE_AXIS);
  return { success: true, frame: frameHumanSurface(position, normal, axis) };
}

// ropeLine.read and prepareAtHeight use this to classify a level line.
const LEVEL: number = 1e-6;

/** The target does not declare a finite bar. */
function missing(props: IAutoMovieMotionHumanFrame.IBarProps): IAutoMovieMotionHumanMeasureFailure {
  return {
    success: false,
    kind: "affordance",
    axis: "target",
    value: props.target,
    feasible: null,
    reason: "the target names no prop bar with a declared length",
    fix: "name a prop's bar affordance with a positive length",
  };
}
