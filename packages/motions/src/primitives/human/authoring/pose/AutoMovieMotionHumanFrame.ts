import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { declareHumanTargetFrame } from "../../../../internal/reference-frames/declareHumanTargetFrame";
import { humanFrameHeading } from "../../../../internal/reference-frames/humanFrameHeading";
import { measureHumanReferenceDistance } from "../../../../internal/reference-frames/measureHumanReferenceDistance";
import { prepareExternalHumanFrame } from "../../../../internal/reference-frames/prepareExternalHumanFrame";
import { prepareHumanOnTop } from "../../../../internal/reference-frames/prepareHumanOnTop";
import { prepareHumanReferenceBodyHit } from "../../../../internal/reference-frames/prepareHumanReferenceBodyHit";
import { prepareHumanReferenceDistance } from "../../../../internal/reference-frames/prepareHumanReferenceDistance";
import { prepareHumanReferenceFace } from "../../../../internal/reference-frames/prepareHumanReferenceFace";
import { prepareHumanReferenceFloor } from "../../../../internal/reference-frames/prepareHumanReferenceFloor";
import { prepareHumanReferenceLevel } from "../../../../internal/reference-frames/prepareHumanReferenceLevel";
import { prepareReferenceBoardBindings } from "../../../../internal/reference-frames/prepareReferenceBoardBindings";
import { prepareReferenceBoardEdge } from "../../../../internal/reference-frames/prepareReferenceBoardEdge";
import { prepareReferenceFrameAt } from "../../../../internal/reference-frames/prepareReferenceFrameAt";
import { prepareRelativeReferenceFrame } from "../../../../internal/reference-frames/prepareRelativeReferenceFrame";
import { readHumanFrameBar } from "../../../../internal/reference-frames/readHumanFrameBar";
import { readHumanFrameBeyond } from "../../../../internal/reference-frames/readHumanFrameBeyond";
import { readHumanFrameDoorway } from "../../../../internal/reference-frames/readHumanFrameDoorway";
import { readHumanFrameWall } from "../../../../internal/reference-frames/readHumanFrameWall";
import { readHumanPropReferenceConditions } from "../../../../internal/reference-frames/readHumanPropReferenceConditions";
import { resolveHumanReferenceTarget } from "../../../../internal/reference-frames/resolveHumanReferenceTarget";
import { resolveRelativeHumanReferencePoint } from "../../../../internal/reference-frames/resolveRelativeHumanReferencePoint";
import { scaleHumanReferenceArmOffset } from "../../../../internal/reference-frames/scaleHumanReferenceArmOffset";

/**
 * States where an action is directed, as a frame that follows what carries it,
 * and reads such frames at a second of an action.
 *
 * Most actions name an `IAutoMovieMotionFrameTarget` directly. Use the
 * declared forms for a target that a scene gives, or a place beside it on the
 * same surface. The readers taking an action's context answer where a frame
 * is now, through the compiler's frame services, for a law that derives a
 * value from it, such as a distance or a height.
 *
 * @example
 *   // A point 2 cm up the surface from what the scene points at.
 *   const beside = AutoMovieMotionHumanFrame.surfacePatch({
 *     of: AutoMovieMotionHumanFrame.of({ target: params.target }),
 *     placement: { type: "offset", up: 0.02, out: 0 },
 *   });
 */
export namespace AutoMovieMotionHumanFrame {
  /**
   * State a scene's target as a frame: a person's region, a prop's site or a
   * point.
   *
   * @param props The target, and whether a point faces as the performer does.
   * @returns The frame.
   */
  export function of(
    props: IAutoMovieMotionHumanFrame.IOf,
  ): IAutoMovieMotionFrameTarget;

  /**
   * Convert a screenplay target to a frame target in an action's context.
   *
   * Another person's region becomes that performer's site, the performer's own
   * region its own site, a prop its affordance site or, with no point, its
   * root, and a point a level world frame there.
   *
   * @param context The action's context, whose entry heading `entry` reads.
   * @param props The screenplay target and the facing.
   * @returns The frame target, or a parameter failure for a target that names
   *   nothing.
   */
  export function of(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IOf,
  ): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null>;

  export function of(
    first: IAutoMovieMotionHumanActionContext | IAutoMovieMotionHumanFrame.IOf,
    props?: IAutoMovieMotionHumanFrame.IOf,
  ):
    | IAutoMovieMotionFrameTarget
    | IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
    if (props !== undefined)
      return resolveHumanReferenceTarget(
        first as IAutoMovieMotionHumanActionContext,
        props,
      );
    const declared: IAutoMovieMotionHumanFrame.IOf =
      first as IAutoMovieMotionHumanFrame.IOf;
    const target: IAutoMovieMotionFrameTarget = declareHumanTargetFrame(
      declared.target,
    );
    return declared.facing === undefined
      ? target
      : { type: "between", a: target, b: target, axes: "root" };
  }

  /**
   * State a place in a surface's plane: an offset from its centre, or the point
   * of a disc nearest another frame. It keeps the surface's attitude.
   *
   * @param props The surface and the place on it.
   * @returns The frame.
   */
  export function surfacePatch(
    props: Omit<
      Extract<IAutoMovieMotionFrameTarget, { type: "surfacePatch" }>,
      "type"
    >,
  ): IAutoMovieMotionFrameTargetSurfacePatch<
    IAutoMovieMotionFrameTarget,
    IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre
  > {
    return { type: "surfacePatch", ...props };
  }

  /**
   * Convert a body-relative distance to metres using the entered performer.
   *
   * @param context The action's context.
   * @param measure The body length the share is of.
   * @param share The share of it.
   * @returns Metres.
   */
  export function distance(
    context: IAutoMovieMotionHumanActionContext,
    measure: "stature" | "hand" | "arm",
    share: number,
  ): number {
    return measureHumanReferenceDistance(context, measure, share);
  }

  /**
   * Scale an arm-relative landmark, with its X pointing out on each side.
   *
   * @param context The action's context.
   * @param side The arm.
   * @param share The landmark as shares of the arm.
   * @param radius A radius to keep the landmark outside of.
   * @returns The landmark, metres.
   */
  export function armOffset(
    context: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
    share: IAutoMovieVector3,
    radius: number | undefined = undefined,
  ): IAutoMovieVector3 {
    return scaleHumanReferenceArmOffset(context, side, share, radius);
  }

  /**
   * Resolve a screenplay point as a moving offset from the performer's root.
   *
   * @param context The action's context.
   * @param target The screenplay point.
   * @returns The frame target.
   */
  export function relativePoint(
    context: IAutoMovieMotionHumanActionContext,
    target: IAutoMovieMotionTarget,
  ): IAutoMovieMotionFrameTarget {
    return resolveRelativeHumanReferencePoint(context, target);
  }

  /**
   * Test all requested conditions on a prop at an action-local second.
   * Missing props, sites and articulations answer false.
   *
   * @param context The action's context.
   * @param props The prop and its conditions.
   * @returns Whether every condition holds.
   */
  export function affords(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IAffordsProps,
  ): boolean {
    return readHumanPropReferenceConditions(context, props);
  }

  /**
   * A horizontal frame on the floor: an origin and a heading, with readers that
   * turn points between the frame and the world.
   *
   * Local coordinates follow the canonical body: `x` toward the frame's left,
   * `y` up and `z` forward, metres. A heading of 0° faces world +Z and 90°
   * faces world +X.
   *
   * @param origin The frame's origin, world metres.
   * @param yaw The heading, degrees about world +Y.
   * @returns The frame's readers.
   */
  export function floor(
    origin: IAutoMovieVector3,
    yaw: number,
  ): IAutoMovieMotionHumanFrame.IFloor {
    return prepareHumanReferenceFloor(origin, yaw);
  }

  /**
   * The heading a world rotation faces on the floor: its forward axis (+Z)
   * projected on the floor, as `floor` measures a heading. A rotation facing
   * straight up or down reads 0°.
   *
   * @param rotation A world rotation.
   * @returns Degrees about world +Y, in (-180, 180].
   */
  export function heading(rotation: IAutoMovieQuaternion): number {
    return humanFrameHeading(rotation);
  }

  /**
   * Read the distance between two targets' origins at a second, metres.
   *
   * @param context The action's context.
   * @param props The two targets.
   * @returns The reader, at `t` seconds of the action.
   */
  export function prepareDistance(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanFrame.IDistanceProps, "from" | "to">,
  ): (t: number) => IAutoMovieResult<number, IAutoMovieMotionError, null> {
    return prepareHumanReferenceDistance(context, props);
  }

  /**
   * Read whether a target's +Y points straight up at a second, within the
   * film's angle refinement.
   *
   * @param context The action's context.
   * @param props The target.
   * @returns The reader, at `t` seconds of the action.
   */
  export function prepareLevel(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanFrame.ILevelProps, "target">,
  ): (t: number) => IAutoMovieResult<boolean, IAutoMovieMotionError, null> {
    return prepareHumanReferenceLevel(context, props);
  }

  /**
   * Read a prop's surface where a body bears on it: the surface's frame, its
   * +Y out of the material, and its finite outline in that frame, at a second
   * of the action.
   *
   * @param context The action's context.
   * @param props The prop and its surface.
   * @returns The reader, at `t` seconds of the action: the surface, or null
   *   where the prop has no such surface.
   */
  export function prepareFace(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanFrame.IFaceProps, "prop" | "site">,
  ): (
    t: number,
  ) => IAutoMovieResult<IAutoMovieMotionHumanFrame.IFace | null, IAutoMovieMotionError, null> {
    return prepareHumanReferenceFace(context, props);
  }

  /**
   * A frame target's world frame, read at a second of the action.
   *
   * @param context The action's context.
   * @param props The target and the reaction delay.
   * @returns The reader, at `t` seconds of the action: the frame, world metres.
   */
  export function prepareAt(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanFrame.IAt, "target" | "delay">,
  ): (
    t: number,
  ) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
    return prepareReferenceFrameAt(context, props);
  }

  /**
   * A frame target's world frame, with its velocity, angular velocity and
   * acceleration, read at a second of the action.
   *
   * @param context The action's context.
   * @param props The target and the reaction delay.
   * @returns The reader, at `t` seconds of the action.
   */
  export function prepareSample(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanFrame.IAt, "target" | "delay">,
  ): (
    t: number,
  ) => IAutoMovieResult<IAutoMovieMotionFrameSample, IAutoMovieMotionError, null> {
    return prepareExternalHumanFrame(context, props.target, props.delay).sample;
  }

  /**
   * A frame target expressed in another target's frame, read at a second.
   *
   * @param context The action's context.
   * @param props The target and the frame it is expressed in.
   * @returns The reader, at `t` seconds of the action: the target's frame
   *   relative to `in`, metres.
   */
  export function prepareRelative(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanFrame.IRelative, "target" | "in">,
  ): (
    t: number,
  ) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
    return prepareRelativeReferenceFrame(context, props);
  }

  /**
   * Where a ray first meets a body's skin, read at a second of the action, as a
   * frame: its origin the hit point and its +Y the skin's outward normal.
   *
   * @param context The action's context.
   * @param props The performer, the ray's length, the links and the delay.
   * @returns The reader, of a ray and its second: the frame, world metres.
   */
  export function prepareHit(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<
      IAutoMovieMotionHumanFrame.IHit,
      "entity" | "distance" | "links" | "delay"
    >,
  ): (
    ray: Pick<IAutoMovieMotionHumanFrame.IHit, "from" | "direction" | "time">,
  ) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
    return prepareHumanReferenceBodyHit(context, props);
  }

  /**
   * Read the near and far sill frames of an opening.
   *
   * @param context The action's context.
   * @param props The obstacle and its opening.
   * @returns The sills, or a participant or affordance failure.
   */
  export function doorway(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IDoorwayProps,
  ): IAutoMovieMotionHumanFrame.IDoorwayResult {
    return readHumanFrameDoorway(context, props);
  }

  /**
   * Test whether a world point is on the prop's named top at an action second.
   *
   * @param context The action's context.
   * @param props The prop and its surface.
   * @returns The test, of a point and its second.
   */
  export function prepareOnTop(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IOnTopProps,
  ): (
    query: IAutoMovieMotionHumanFrame.IOnTopQuery,
  ) => IAutoMovieResult<boolean, IAutoMovieMotionError, boolean | null> {
    return prepareHumanOnTop(context, props);
  }

  /**
   * Read the board's displayed sole frames at one action-local second.
   *
   * @param context The action's context.
   * @param props The board and the second.
   * @returns The sole frames, or a participant or affordance failure.
   */
  export function binding(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IBindingProps,
  ): IAutoMovieMotionHumanFrame.IBindingResult {
    return prepareReferenceBoardBindings(context, props)(props.time);
  }

  /**
   * Prepare the board's sole frames for reads at action-local seconds.
   *
   * @param context The action's context.
   * @param props The board.
   * @returns The reader, at `t` seconds of the action.
   */
  export function prepareBinding(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanFrame.IBindingProps, "board">,
  ): (t: number) => IAutoMovieMotionHumanFrame.IBindingResult {
    return prepareReferenceBoardBindings(context, props);
  }

  /**
   * Test whether the chosen board edge is lower and within 2 cm of the snow.
   *
   * @param context The action's context.
   * @param props The board and its edge.
   * @returns The test, of a second and the snow's elevation.
   */
  export function prepareBoardEdge(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IBoardEdgeProps,
  ): (
    query: IAutoMovieMotionHumanFrame.IBoardEdgeQuery,
  ) => IAutoMovieResult<boolean, IAutoMovieMotionError, null> {
    return prepareReferenceBoardEdge(context, props);
  }

  /**
   * Read a grip frame on a prop's named bar at an action-local second.
   *
   * @param context The action's context.
   * @param props The bar and the height.
   * @returns The grip frame, or an affordance or reach failure.
   */
  export function bar(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IBarProps,
  ): IAutoMovieMotionHumanFrame.IPlaceResult {
    return readHumanFrameBar(context, props);
  }

  /**
   * Read a point on the wall's finite `face` in front of the displayed toe.
   *
   * @param context The action's context.
   * @param props The wall, the foot, the height and the offset along it.
   * @returns The point's frame, or a participant, affordance or reach failure.
   */
  export function wall(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IWallProps,
  ): IAutoMovieMotionHumanFrame.IPlaceResult {
    return readHumanFrameWall(context, props);
  }

  /**
   * Read a level heel placement along the entry heading.
   *
   * @param context The action's context.
   * @param props The obstacle, the landing and the clearance.
   * @returns The heel's frame, or a failure for missing props or room.
   */
  export function beyond(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IBeyondProps,
  ): IAutoMovieMotionHumanFrame.IPlaceResult {
    return readHumanFrameBeyond(context, props);
  }
}
