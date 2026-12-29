import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieMesh,
  IAutoMoviePartReader,
  IAutoMovieResult,
  IAutoMovieRigPose,
  IAutoMovieWind,
} from "@automovie/interface";

import type { IAutoMovieRenderDetachedGpuBytes } from "../assembly/IAutoMovieRenderDetachedGpuBytes";
import type { IAutoMovieRenderShapeUpdate } from "../geometry/IAutoMovieRenderShapeUpdate";
import type { IAutoMovieRenderBody } from "./IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "./IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderLookUpdate } from "./IAutoMovieRenderLookUpdate";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";
import type { IAutoMovieRenderWindBendObject } from "./IAutoMovieRenderWindBendObject";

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
   * Built scene object with the nodes of the links and parts of this instance.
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
   * positions, normals or morph deltas or takes another rig, even when a piece's first write repeats its current values, and
   * when it fails after validation, since its writes may then be partial. A
   * refused call or one that writes nothing keeps it, and so does contact
   * projection, which copies the pieces it writes but leaves the rest shape.
   * Reading it after disposal throws.
   */
  readonly shapeRevision: number;

  /**
   * Apply a pose directly onto this instance's links and the morph targets that they weigh,
   * without regenerating geometry or rebinding.
   *
   * A coordinate that the pose does not name rests, and one with a value that the rig does not
   * take is drawn at the nearest one that it takes. The root of the pose places the object of
   * the model, and without one the object stands at the origin.
   *
   * For contact that depends on morph weights, set the weights before this call.
   *
   * @param onContact Optional measurement of each part's dynamic projection
   *   and sparse upload preparation. Zero regions means the bounds gate skipped
   *   skinning, while zero vertices means no shift was needed.
   * @returns What of the pose the rig does not take, and what counts instead.
   * @throws If the model has no rig.
   */
  applyPose(
    pose: IAutoMovieRigPose,
    onContact?: (
      milliseconds: number,
      regions: number,
      vertices: number,
    ) => void,
  ): readonly AutoMovieGeometryRigPoseOperations.IRigPoseFault[];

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
   * and normal buffers; later updates rewrite those owned buffers. A new rig
   * puts every link at its new rest place, refreshes every bound skeleton's
   * inverse binds and rebinds the pose writer, while the live turns and morph
   * influences carry over. Bounds, culling and vertex queries recompute on
   * next read, as they do after `applyPose`; update the world matrices before
   * reading them, as after `applyPose`. A change advances
   * {@link shapeRevision}.
   *
   * @param shape The new rest positions and optional normals by part, and
   *   optional rig of that shape. An empty update does nothing.
   */
  applyShape(shape: IAutoMovieRenderShapeUpdate): void;

  /**
   * Update this instance's materials, metric texture transforms, and clipped
   * band bounds in place from a revised appearance model without rebuilding
   * geometry, creating new meshes, or uploading vertex positions (#8822).
   *
   * Unchanged parts reuse their existing materials with zero rebuilds; sibling
   * instances keep their shared template materials untouched; retired
   * instance-owned materials are disposed automatically.
   *
   * @throws {Error} If this model instance has been disposed.
   */
  applyLook(update: IAutoMovieRenderLookUpdate): void;

  /**
   * Evaluate compiled drawn-only webs from a prepared part-model reader at the
   * supplied control values and update the matching parts of this instance in
   * place without rebuilding geometry or materials (#8841).
   *
   * Each updated web mesh is marked collision-intangible so collision
   * collectors treat drawn-only webs as non-solid. Only changed vertex ranges
   * are uploaded to the GPU, sibling instances keep their shared buffers
   * untouched, and errors or warnings returned by `reader.webs(values)` are
   * preserved verbatim.
   *
   * @throws {Error} If this model instance has been disposed.
   */
  applyWebs(
    reader: Pick<IAutoMoviePartReader, "webs">,
    values: Readonly<Record<string, number>>,
    onDiagnostics?: IAutoMovieRenderShapeUpdate["onDiagnostics"],
  ): IAutoMovieResult<
    Readonly<Record<string, IAutoMovieMesh>>,
    IAutoMovieError,
    Readonly<Record<string, IAutoMovieMesh>> | null
  >;

  /**
   * Bind flexible wind-bending parts of this instance from the beam declarations
   * published on the model, as `AutoMovieRenderWindBend.prepare` does. A model
   * without stems turns nothing; a stem naming no drawn part records a
   * `wind-bend-missing` fault on the instance root.
   *
   * Sibling instances keep their shared buffers untouched until the returned
   * object is disposed. Disposing the instance disposes it too.
   *
   * @param wind The shot's declared wind field.
   * @throws {Error} If this model instance has been disposed.
   */
  windBend(wind: IAutoMovieWind): IAutoMovieRenderWindBendObject;

  /**
   * Retire only this instance's owned GPU resources (skeletons, bone textures
   * and per-instance shadow materials) without disturbing shared immutable
   * geometries or base materials owned by the prepared template.
   */
  dispose(): void;
}
