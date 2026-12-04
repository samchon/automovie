import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePlanarPoint,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMaterialContactFace } from "../../posture/internal/IHumanMaterialContactFace";
import type {
  IHumanPreparedMaterialContactSite,
} from "../../posture/internal/IHumanPreparedMaterialContactSite";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import {
  prepareHumanMaterialContact,
} from "../../posture/internal/prepareHumanMaterialContact";
import { frameHumanSurface } from "../../authoring/internal/frameHumanSurface";
import { prepareExternalHumanFrame } from "./prepareExternalHumanFrame";
import { readHumanFrameProp } from "../../authoring/internal/readHumanFrameProp";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const REFINEMENT_SINE: number = Math.sin(
  (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
);

/** Project a displayed toe onto the finite named face at the requested height. */
export function readHumanFrameWall(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFrame.IWallProps,
): IAutoMovieMotionHumanFrame.IPlaceResult {
  const reader: IAutoMovieMotionHumanPropReader | undefined = readHumanFrameProp(
    context,
    props.wall,
  );
  if (reader === undefined)
    return {
      success: false,
      kind: "participant",
      axis: "wall",
      value: props.wall,
      feasible: null,
      reason: `the performance has no wall named ${props.wall}`,
      fix: "name the prop whose face the foot meets",
    };

  const site: IHumanPreparedMaterialContactSite | undefined =
    prepareHumanMaterialContact(reader, "face")(context.offset + props.time);
  if (site === undefined) return missingFace(props.wall);
  const face: IHumanMaterialContactFace = site.opening();
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    face.frame.rotation,
    UP,
  );
  const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    UP,
    normal,
  );
  const horizontalLength: number = AutoMovieEngineVector3.length(horizontal);
  if (horizontalLength < REFINEMENT_SINE) return missingFace(props.wall);

  // wallRunHumanWallRun.before keeps the toe's coordinate along the wall.
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    horizontal,
    1 / horizontalLength,
  );
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.cross(normal, axis);
  const toe: IAutoMovieRigidTransform = prepareExternalHumanFrame(context, {
    type: "link",
    link: props.side === "left" ? "leftToes" : "rightToes",
  }).at(props.time);
  const forward: IAutoMovieVector3 = humanFrameForward(
    context.entry.posture.yaw,
  );
  const sign: number = AutoMovieEngineVector3.dot(forward, axis) < -REFINEMENT_SINE
    ? -1
    : 1;
  const along: number =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(toe.position, face.frame.position),
      axis,
    ) + sign * (props.along ?? 0);
  const feet: IAutoMovieMotionHumanEntryState["feet"] = context.entry.feet;
  const other: IAutoMovieMotionHumanEntryState.IFoot =
    feet[props.side === "left" ? "right" : "left"];
  const foot: IAutoMovieMotionHumanEntryState.IFoot = feet[props.side];
  const support: IAutoMovieMotionHumanEntryState.IFoot | undefined =
    foot.planted ? foot : other.planted ? other : undefined;
  // A quiet stance lowers the root without lowering the planted ankles.
  const floor: number = support === undefined
    ? context.entry.posture.root.y
    : support.ankle.y - context.body.measure.ankleHeight;
  const elevation: number = floor + props.height;
  const position: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.addScaled(face.frame.position, axis, along),
    up,
    (elevation - face.frame.position.y) / up.y,
  );
  const local: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
    AutoMovieEngineRigidTransform.inverse(face.frame),
  )(position);
  const outline: IAutoMoviePlanarPoint[] = face.outline.map(
    (corner: IAutoMovieVector3): IAutoMoviePlanarPoint => ({
      x: corner.x,
      y: corner.z,
    }),
  );
  if (!AutoMovieEnginePlanarGeometry.pointInPolygon({ x: local.x, y: local.z }, outline))
    return {
      success: false,
      kind: "reach",
      axis: "height",
      value: props.height,
      feasible: null,
      reason: `the point at height ${props.height} m and along offset ${props.along ?? 0} m lies off ${props.wall}'s face`,
      fix: "choose a height and along offset within the face",
    };
  return { success: true, frame: frameHumanSurface(position, normal, up) };
}

/** A wall needs a finite face that has an upward direction. */
function missingFace(wall: string): IAutoMovieMotionHumanMeasureFailure {
  return {
    success: false,
    kind: "affordance",
    axis: "wall",
    value: wall,
    feasible: null,
    reason: `${wall} has no finite wall face named face`,
    fix: "give the wall a bounded surface named face",
  };
}
