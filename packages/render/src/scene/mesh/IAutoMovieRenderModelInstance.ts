import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieWind,
} from "@automovie/interface";

import type { IAutoMovieRenderDetachedGpuBytes } from "../assembly/IAutoMovieRenderDetachedGpuBytes";
import type { IAutoMovieRenderShapeUpdate } from "../geometry/IAutoMovieRenderShapeUpdate";
import type { IAutoMovieRenderBody } from "./IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "./IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderLeavesObject } from "./IAutoMovieRenderLeavesObject";
import type { IAutoMovieRenderModelMotion } from "./IAutoMovieRenderModelMotion";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";
import type { IAutoMovieRenderMotionPlayer } from "./IAutoMovieRenderMotionPlayer";
import type { IAutoMovieRenderSkinWorkers } from "./IAutoMovieRenderSkinWorkers";

/**
 * One independent runtime instance instantiated from an immutable
 * {@link IAutoMovieRenderPreparedModel}.
 *
 * Shares immutable geometries, UVs, bind attributes, morph target deltas and
 * base materials across sibling instances while owning its own bone hierarchy,
 * GPU skeleton bone texture, morph influences and posed meshes.
 */
export interface IAutoMovieRenderModelInstance {
  /**
   * Built scene object, bones, parts and roll helpers for this instance.
   *
   * A part that no skin takes as a joint keeps its composed matrix, so call
   * `updateMatrix` after writing its transform by hand. The object motions of
   * `AutoMovieRenderSceneMotion` do so themselves.
   */
  readonly model: IAutoMovieRenderModelObject;

  /** Whether this instance has been disposed. */
  readonly disposed: boolean;

  /**
   * Deterministic count of GPU bytes owned exclusively by this instance's
   * detached geometries and CSR morph entry textures (#5149, #5154). Zero on
   * a fresh instance. Contact projection under `applyPose` and `applyShape`
   * each detach the buffers they first write, so a detached piece does not
   * mean a changed rest shape; read {@link shapeRevision} for that.
   */
  readonly detachedGpuBytes?: IAutoMovieRenderDetachedGpuBytes;

  /**
   * Number of `applyShape` calls that changed this instance's rest shape.
   *
   * Zero on a fresh instance. A call advances it once when it writes rest
   * positions, normals or morph deltas, moves a bone rest or rebinds rest
   * frames, even when a piece's first write repeats its current values, and
   * when it fails after validation, since its writes may then be partial. A
   * refused call or one that writes nothing keeps it, and so does contact
   * projection, which copies the pieces it writes but leaves the rest shape.
   * Reading it after disposal throws.
   */
  readonly shapeRevision: number;

  /**
   * Apply a pose directly onto this instance's bones, roll helpers and driven
   * morph targets without regenerating geometry or rebinding.
   *
   * For expression-dependent contact, set the expression before this call.
   *
   * @param onContact Optional measurement of each part's dynamic projection
   *   and sparse upload preparation. Zero regions means the bounds gate skipped
   *   skinning, while zero vertices means no shift was needed.
   */
  applyPose(
    pose: IAutoMoviePose,
    onContact?: (
      milliseconds: number,
      regions: number,
      vertices: number,
    ) => void,
  ): AutoMovieHumanoidBone[];

  /**
   * Apply the pose, expression and visemes of one sample together.
   *
   * The expression and the visemes move the joints the model binds to them, such
   * as the jaw, the tongue and the lids, and a gaze moves the eyes. `applyPose`
   * moves only what the pose names. Contact projection reads the finished face.
   *
   * @param sample A performer's sample, as a performance or a clip gives it.
   */
  applySample(sample: IAutoMovieMotionSample): void;

  /**
   * Solve the skin's correctives and contact for a motion before it plays.
   *
   * The returned player applies one sample as `applySample` does, but takes the
   * skin's displacement from the prepared keys. Only that displacement is
   * interpolated. The preparation places the keys so that it stays within 5 mm
   * of the solved one, also where a contact closes or opens. The bones and the
   * face are the sample's own.
   *
   * The preparation does not change what the instance draws. A second outside
   * the interval and an instance whose shape has changed since are solved as
   * `applySample` solves them.
   *
   * @param workers Threads that solve several poses at once. The keys and what
   * they hold are the same with any number of them and without them. Without
   * them the whole motion is solved before this returns.
   */
  prepareMotion(
    motion: IAutoMovieRenderModelMotion,
    workers?: IAutoMovieRenderSkinWorkers,
  ): IAutoMovieRenderMotionPlayer;

  /**
   * Bind this instance to the body of a staging that it shows.
   *
   * The instance comes to rest first. After it, only the returned binding moves its
   * nodes. A new shape has a rig of its own, so bind the instance again once
   * `applyShape` has changed the shape. Until then the earlier binding draws by the
   * older rig, and the object of the model carries the fault `rig-stale`.
   *
   * @param body The rig and the joints from the declaration of this model, in the
   *   shape that is drawn now.
   * @throws As {@link AutoMovieRenderBody.bind} does.
   */
  bindBody(body: IAutoMovieRenderBody): IAutoMovieRenderBodyBinding;

  /**
   * Rewrite this instance's rest shape in place without rebuilding geometry,
   * rebinding materials or recreating GPU morph textures (#5154).
   *
   * The first update detaches each rewritten piece from the geometry shared
   * with the prepared template and sibling instances, copying its position
   * and normal buffers; later updates rewrite those owned buffers. Bone rest
   * updates persist new rest translations, refresh every bound skeleton's
   * inverse binds and rebind the pose writer, while the live pose and morph
   * influences carry over. Bounds, culling and vertex queries recompute on
   * next read, as they do after `applyPose`; update the world matrices before
   * reading them, as after `applyPose`. A change advances
   * {@link shapeRevision}.
   *
   * @param shape The new rest positions and optional normals by part, and
   *   optional bone rest frames. An empty update does nothing.
   */
  applyShape(shape: IAutoMovieRenderShapeUpdate): void;

  /**
   * Turn this instance's leaves in a wind, as `AutoMovieRenderLeaves.prepare`
   * does, each leafy part on the stem its model publishes in `stems`, such as
   * the wind of `IAutoMovieMotionMoved`. A model without stems turns nothing.
   *
   * Sibling instances keep their leaves still: each leafy part draws a geometry
   * of its own over the shared buffers until the returned object is disposed.
   * Disposing the instance disposes it too.
   *
   * @param wind The shot's wind, the same that bends the model's limbs.
   * @throws {Error} If a stem names no drawn part, or the turn refuses one.
   */
  leaves(wind: IAutoMovieWind): IAutoMovieRenderLeavesObject;

  /**
   * Retire only this instance's owned GPU resources (skeletons, bone textures
   * and per-instance shadow materials) without disturbing shared immutable
   * geometries or base materials owned by the prepared template.
   */
  dispose(): void;
}
