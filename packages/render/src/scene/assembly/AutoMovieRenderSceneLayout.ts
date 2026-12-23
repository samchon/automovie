import type {
  IAutoMovieConstructionPolyline,
  IAutoMovieGeometryError,
  IAutoMovieModel,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieResult,
  IAutoMovieSceneDisplay,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";

import { buildMaterialLibrary as buildMaterialLibraryInternal } from "../../internal/scene-assembly/buildMaterialLibrary";
import { buildRenderScene } from "../../internal/scene-assembly/buildRenderScene";
import { buildSceneConstruction } from "../../internal/scene-assembly/buildSceneConstruction";
import { buildSceneModel } from "../../internal/scene-assembly/buildSceneModel";
import { buildScenePlantingObject } from "../../internal/scene-assembly/buildScenePlantingObject";
import { buildScenePropArticulation } from "../../internal/scene-assembly/buildScenePropArticulation";
import { captureMetricFrame as captureMetricFrameInternal } from "../../internal/scene-assembly/captureMetricFrame";
import { createMetricOrthographicCamera as createMetricOrthographicCameraInternal } from "../../internal/scene-assembly/createMetricOrthographicCamera";
import { createRenderSphereGeometry } from "../../internal/scene-assembly/createRenderSphereGeometry";
import { buildSceneSoftProps } from "../../internal/soft-surface/buildSceneSoftProps";
import type { IAutoMovieRenderBuildPropArticulationProps } from "../animation/IAutoMovieRenderBuildPropArticulationProps";
import type { IAutoMovieRenderBuiltPropArticulation } from "../animation/IAutoMovieRenderBuiltPropArticulation";
import type { IAutoMovieRenderBuildPlantingObjectProps } from "../geometry/IAutoMovieRenderBuildPlantingObjectProps";
import type { IAutoMovieRenderPlantingObject } from "../geometry/IAutoMovieRenderPlantingObject";
import type { AutoMovieRenderTextureResolver } from "../material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderBuildMaterialLibraryProps } from "../material/IAutoMovieRenderBuildMaterialLibraryProps";
import type { IAutoMovieRenderMaterialLibrary } from "../material/IAutoMovieRenderMaterialLibrary";
import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPixelPoint } from "../viewer/IAutoMovieRenderPixelPoint";
import type { IAutoMovieRenderSceneObject } from "./IAutoMovieRenderSceneObject";
import type { IAutoMovieRenderSceneSoftProps } from "./IAutoMovieRenderSceneSoftProps";

/** Public operations for Auto Movie Render Scene Layout. */
export namespace AutoMovieRenderSceneLayout {
  /** Inputs for a calibrated horizontal metric pixel chart. */
  export interface ICreateMetricOrthographicCameraProps {
    /**
     * Positive physical output width in pixels.
     *
     * @exclusiveMinimum 0
     */
    width: number;
    /**
     * Positive physical output height in pixels.
     *
     * @exclusiveMinimum 0
     */
    height: number;
    /**
     * Positive world metres represented by one horizontal pixel.
     *
     * @exclusiveMinimum 0
     */
    pixelPitchMeters: number;
    /** Principal point in pixel-edge coordinates. */
    principalPointPx: IAutoMovieRenderPixelPoint;
    /** Horizontal viewing azimuth in radians. */
    azimuthRadians: number;
    /**
     * Positive camera distance in metres; selects depth admission only.
     *
     * @exclusiveMinimum 0
     */
    distanceMeters: number;
    /**
     * Positive near depth in metres.
     *
     * @exclusiveMinimum 0
     */
    nearMeters: number;
    /** Far depth in metres, greater than near. */
    farMeters: number;
  }

  /** A picture to scale of a scene seen from any direction. */
  export interface IMetricViewProps {
    /** Picture width in pixels, at least one. */
    width: number;
    /** Picture height in pixels, at least one. */
    height: number;
    /** Metres for each pixel, above zero. */
    pixelPitchMeters: number;
    /**
     * Pixel at which the centre is drawn, from the top left corner; the middle
     * of the picture when absent.
     */
    principalPointPx?: IAutoMovieRenderPixelPoint;
    /** World point drawn at the principal point, metres. */
    centerMeters: IAutoMovieVector3;
    /** World direction the camera looks along, of any length above zero. */
    direction: IAutoMovieVector3;
    /**
     * World direction that points up in the picture; +Y when absent. One along
     * `direction` gives way to the world axis with the smallest share in it.
     */
    up?: IAutoMovieVector3;
    /** World box of the scene, which the drawn depth encloses, metres. */
    bounds: IAutoMovieSubjectBox;
    /**
     * Move the centre by at most half a pixel each way, so that world lines at
     * whole multiples of the pitch fall on the edges between pixels.
     */
    alignPixels?: boolean;
  }

  /** Inputs for capturing the supplied scene through an explicit camera. */
  export interface ICaptureMetricFrameProps {
    /** Borrowed renderer whose dimensions, framebuffer and raster are restored. */
    renderer: THREE.WebGLRenderer;
    /** Caller-owned scene to capture. */
    scene: THREE.Scene;
    /** Explicit calibrated camera. */
    camera: THREE.Camera;
    /**
     * Positive physical output width in pixels.
     *
     * @exclusiveMinimum 0
     */
    width: number;
    /**
     * Positive physical output height in pixels.
     *
     * @exclusiveMinimum 0
     */
    height: number;
    /** Maximum admitted output pixel count. */
    maxPixels: number;
    /** Surface appearance or black silhouette over white. */
    mode: "surface" | "silhouette";
  }

  /**
   * Construct a native camera that draws a scene to scale.
   *
   * Pixel centres use column+0.5,row+0.5, with pitch in metres per pixel and the
   * principal point in pixel-edge coordinates. A side view through the origin
   * names its azimuth `a`: image U projects cos(a) X + sin(a) Z and image V
   * negative Y, and distance and near/far only select what depth is drawn. A
   * plan, a view along a slope or of a thing far from the origin names its
   * direction, centre and the box of the scene (`IMetricViewProps`). No image
   * distortion, pose estimation or resizing is performed. Native projection and
   * inverse matrices must remain finite and nonsingular at the supplied gauge.
   */
  export function createMetricOrthographicCamera(
    input:
      | AutoMovieRenderSceneLayout.ICreateMetricOrthographicCameraProps
      | AutoMovieRenderSceneLayout.IMetricViewProps,
  ): THREE.OrthographicCamera {
    return createMetricOrthographicCameraInternal(input);
  }

  /**
   * Capture the caller's current scene through an explicit calibrated camera.
   * The requested dimensions are physical output pixels, independent of the
   * borrowed renderer's device ratio. A silhouette pass uses black meshes on
   * white, separately from neutral-lit surface judgment. The caller selects
   * which scene subjects/construction are visible and redraws its ordinary
   * camera after this operation restores renderer dimensions, framebuffer
   * selection/raster and scene state. Logical and effective physical rectangles
   * remain distinct.
   */
  export function captureMetricFrame(
    input: AutoMovieRenderSceneLayout.ICaptureMetricFrameProps,
  ): string {
    return captureMetricFrameInternal(input);
  }

  /**
   * Build the exact model material identities requested by simulated surfaces.
   *
   * Model parts cite materials inside one model, but water, soft furnishing,
   * and planting records cite only a material id. Such a citation therefore
   * resolves across the compiled model population and must have exactly one
   * definition. Repeated declarations are one definition only when their
   * complete records are structurally equal. Missing and conflicting
   * declarations are refused before any material is built, so model order can
   * never decide a visible result.
   *
   * Each admitted id is built once and shared by every borrowing surface.
   * Texture assets are primed through the shot cache before synchronous
   * material construction, together with the images carried by the models that
   * declare the requested materials; that cache owns binding-private texture
   * clones and decoded sources, while the returned library owns only the
   * `THREE.Material` objects. Construction refusal retires already-built
   * materials independently. Disposal attempts every material once, retains
   * failed ownership and preserves the same failure for repeated callers.
   */
  export function buildMaterialLibrary(
    props: IAutoMovieRenderBuildMaterialLibraryProps,
  ): Promise<IAutoMovieRenderMaterialLibrary> {
    return buildMaterialLibraryInternal(props);
  }

  /**
   * Mount evaluated world-space cloth and cord frames in an existing scene.
   * A subject keeps its mesh when it appears in consecutive updates, and the
   * resolver lends the textures of the materials that the frames declare.
   * Dispose the projection when the scene stops using it.
   */
  export function buildSoftProps(
    scene: THREE.Scene,
    resolveTexture?: AutoMovieRenderTextureResolver,
  ): IAutoMovieRenderSceneSoftProps {
    return buildSceneSoftProps(scene, resolveTexture);
  }

  /**
   * Draw one grown plant at every place of its arrangement.
   *
   * Each level of detail is two instanced meshes, the plant's whole wood with
   * its tapers and joined limbs and its leaves, and each member is one matrix:
   * its placement's full transform. A member scaled `(1.2, 0.9, 1.2)` is drawn
   * with that same scale of each axis. Call `update` with the camera to choose
   * the level and `edit` to draw changed inputs without rebuilding what stayed.
   *
   * What holds no triangle or no member is hidden and bounded at a point.
   *
   * @returns The planting object, which the caller mounts and disposes, or the
   *   finding at the level or limb refused.
   */
  export function buildPlantingObject(
    props: IAutoMovieRenderBuildPlantingObjectProps,
  ): IAutoMovieResult<
    IAutoMovieRenderPlantingObject,
    IAutoMovieGeometryError,
    null
  > {
    return buildScenePlantingObject(props);
  }

  /**
   * Build the moving parts of a shot's props into the scene a host assembled.
   *
   * A prop's articulation is data everywhere else in the pipeline: `forgeProp`
   * gates it, `sceneToNodes` lowers it under the placement, and the performance
   * boundary bounds a clip that drives it. On screen it was nothing at all: the
   * viewer built one model object per scene node and added it to that node's
   * group, so a hinge existed in the artifact and had no object to turn. A shot
   * could therefore carry a validated, ROM-checked swing that rendered a door
   * standing still, which is the silent drop this package refuses everywhere
   * else.
   *
   * Two things make the joint real, and they are separate:
   *
   * - **The frame.** Each declared joint becomes a `THREE.Object3D` at its own
   *   local transform, parented to its declared parent joint or, for a root
   *   joint, to the placement group the host already built. Its name is
   *   {@link placementChildNode}'s, the engine's own lowering law, so the object
   *   a clip channel names is found by the same string the artifact was gated
   *   against rather than by a second spelling of the prefix.
   * - **The part.** A joint that names a `mesh` takes that part of the prop's
   *   model out of the model root and carries it, so turning the joint turns
   *   something visible. The part does not move when it changes hands: its
   *   authored transform stays MODEL-local, which is the frame
   *   `propOccupancyBounds` measures the prop's volume in and every
   *   containment, bearing and clearance judgment is made against. A leaf hung
   *   on a hinge therefore stands exactly where the record says it stands, and
   *   only what carries it changes.
   *
   * Anything that cannot resolve throws rather than being skipped, the rule
   * {@link buildScene} states for an unresolvable node: a silently unparented
   * leaf renders frozen at its model's origin while every other part of the
   * frame looks right, and nothing downstream would report it.
   *
   * A prop drawing an imported appearance has no addressable parts (see
   * {@link AutoMovieRenderImportedModel.create}), so a joint of one may name no
   * `mesh`; its frame is still built and still turns whatever it holds.
   *
   * What this does NOT do is run a prop profile's drivers. A profile's limits
   * and drivers are resolved by `resolveFrame`, which is the engine's frame
   * solver rather than the viewer's, so a handle declared to mirror its hinge
   * is honored where the shot is gated and stands still where the shot is
   * drawn. Only the channels a clip carries move here, exactly as
   * {@link prepareObjectMotions} states for every other object it drives.
   */
  export function buildPropArticulation(
    props: IAutoMovieRenderBuildPropArticulationProps,
  ): IAutoMovieRenderBuiltPropArticulation {
    return buildScenePropArticulation(props);
  }

  /** Arguments for building caller-authored construction polylines. */
  export interface IBuildConstructionProps {
    /**
     * Generating polylines in model metres; closed lines omit the repeated
     * endpoint.
     */
    lines: readonly IAutoMovieConstructionPolyline[];
    /** Drawing color and total point budget for the generated lines. */
    options: AutoMovieRenderSceneLayout.IConstructionDisplayOptions;
  }

  /**
   * Display caller-supplied generating polylines in model metres without
   * refitting. Closed lines omit the repeated endpoint. The builder owns one
   * material and one geometry per line, registers allocations before attachment
   * and transfers an idempotent asynchronous disposer. Public disposal attempts
   * every owned resource; it does not certify physical GPU-driver retirement.
   * The caller owns mounting.
   */
  export function buildConstruction(
    props: IBuildConstructionProps,
  ): AutoMovieRenderSceneLayout.IConstructionDisplay {
    return buildSceneConstruction(props);
  }

  /** Inputs to build a rendered scene from authored scene data and model owners. */
  export interface IBuildSceneProps {
    /** Authored scene graph: nodes, cameras, lights, space, and environment. */
    scene: IAutoMovieSceneDisplay;
    /** Resolve each node's model identifier to an already built object. */
    getModelObject: (
      modelId: string,
    ) => IAutoMovieRenderModelObject | undefined;
    /** Optional image environment assigned to the built scene. */
    environmentTexture?: THREE.Texture;
    /** Optional initial soft-prop frame, including an empty opt-in frame. */
    softFrame?: readonly IAutoMovieRenderSoftPropFrame[];
  }
  /**
   * Build a `three.js` scene from a {@link IAutoMovieSceneDisplay}.
   *
   * `getModelObject` resolves a node's `model` id to a built
   * {@link IAutoMovieRenderModelObject}. If the same model id appears in
   * multiple nodes it should return a distinct object each call (a `three.js`
   * object can live in one place only). Each node is wrapped in a group placed
   * at its world transform, so node placement and a pose's own root transform
   * compose cleanly.
   *
   * Cameras and the four light kinds (point, area, directional and spot) map
   * onto their `three.js` equivalents.
   *
   * Each node's group is named and bound to its node, so a mask finds it in any
   * order of the scene's children (see `AutoMovieRenderSemanticMask.bindNode`).
   *
   * A scene carrying a `space` also gets its structural ground (#1173): the
   * standable surfaces become real meshes under one
   * `AutoMovieRenderSpaceGroupName` group (see
   * {@link AutoMovieRenderSceneSpace.buildObject}), so guide passes describe a
   * world instead of actors floating in a void. Their ordinary material writes
   * no beauty colour or depth, because a semantic support declaration is not
   * evidence that physical floor geometry exists. The whole ground
   * reads as one mask colour rather than one per surface.
   *
   * An optional frame of soft props follows the designed scene objects. Its
   * returned handle updates plain surfaces at later times and releases the
   * meshes. Pass an empty frame to opt in before the first prop appears.
   *
   * The cited refusal contribution covers the supplied shadow profile and
   * unresolved node model. Complete hierarchy, material and numeric admission,
   * lowering receipts and structured safe-retry policy remain with their
   * corresponding owners.
   */
  export function buildScene(
    props: IBuildSceneProps,
  ): IAutoMovieRenderSceneObject {
    return buildRenderScene(props);
  }
  /** Inputs for a complete, seam-closed sphere geometry. */
  export interface ICreateClosedSphereGeometryProps {
    /**
     * Positive finite local-metre radius whose output remains representable.
     * Defaults to 1.
     *
     * @exclusiveMinimum 0
     */
    radius?: number;
    /**
     * Finite longitude segment count, floored with a minimum of three. Defaults
     * to 32.
     */
    widthSegments?: number;
    /**
     * Finite latitude segment count, floored with a minimum of two. Defaults to
     * 16.
     */
    heightSegments?: number;
  }

  /**
   * Create a complete sphere with one exact positional sample at its periodic
   * seam. The two UV columns keep separate indices and coordinates, while the
   * last column reuses the first column's position and normal. This preserves
   * exact closure after a shared rigid world transform. A nonpositive radius or
   * a collapsed indexed triangle refuses; the admissible radius depends on the
   * requested tessellation. The returned geometry is caller-owned and should be
   * disposed when its consumers retire.
   */
  export function createClosedSphereGeometry(
    props?: AutoMovieRenderSceneLayout.ICreateClosedSphereGeometryProps,
  ): THREE.SphereGeometry {
    return createRenderSphereGeometry(props);
  }

  /**
   * Build a renderable `three.js` object from an {@link IAutoMovieModel}.
   *
   * Constructs the bone hierarchy, then attaches each part. A rigid part is
   * parented to its `attachedBone` and rides that bone. A mesh with skin data
   * and no rigid attachment becomes a `THREE.SkinnedMesh` bound to the
   * skeleton. A mesh with a part skin and no rigid attachment becomes one bound
   * to its model's own joint parts: each joint part carries a `THREE.Bone`
   * named by its part id, and the skin's stored `binds` give the inverse binds
   * in the build's frame, so the mesh draws `Σ w·P_j(t)·B_j⁻¹` of its rest
   * vertex however a writer moves those parts and whatever pose the model was
   * built at. If a skin or part skin comes with an `attachedBone`, the bone
   * wins: the part is treated as a rigid prop and its skin payload is ignored
   * by the viewer. An `attachedBone` the skeleton does not carry throws, the
   * same class as a skin referencing a missing bone (#1106): a silently
   * root-parented prop renders frozen at the origin while everything else looks
   * right. A part skin naming a missing joint part throws too.
   *
   * A skin or part skin whose `method` is `"dual-quaternion"` takes a material
   * variant with the dual quaternion vertex patch, and its mesh casts shadows
   * through its own patched depth and distance materials, so the shadow deforms
   * like the surface; the mesh is flagged so guide passes patch the materials
   * they swap in. Every skinned or part-skinned part is an
   * {@link AutoMovieRenderSkinnedMesh} of its skin's method, so bounds, culling,
   * raycasts and vertex queries read the blend the shader draws. Parts with the
   * same ordered joint slots share one skeleton and bone texture within this
   * model, and part skins with the same joints and binds share another; each
   * mesh retains its own bind matrix and blend method. Separate model builds
   * own independent skeletons and pose state.
   *
   * A mesh's morph targets reach `morphTargetDictionary` by name, so
   * {@link applyExpression} drives them, and its driven targets are recorded on
   * the mesh for {@link applyPose}.
   *
   * The returned `bones` map is what {@link applyPose} drives, and the model's
   * `lookAt` rides along so {@link AutoMovieRenderPlayer} can turn its eye
   * bones.
   *
   * `resolveTexture` is how a declared PBR finish gets its pixels, and it is
   * the host's to supply because this package performs no I/O: the caller
   * decodes the model's bindings first (an `AutoMovieRenderTextureCache` primes
   * them in one pass) and hands over an {@link AutoMovieRenderTextureResolver}
   * that answers synchronously. Omitting it builds every material with its
   * scalar coefficients and no maps, which is exactly what a model declaring no
   * texture renders and what every pre-texture production still renders. The
   * resolver must answer with a texture object PER BINDING, because
   * {@link AutoMovieRenderMaterial.build} writes that binding's color space, UV
   * transform and sampler onto whatever it is given, and two slots sharing one
   * object would fight over one repeat. Every returned geometry and material is
   * registered as soon as it is acquired, before a later part, binding or
   * attachment can fail. Failure independently retires those owned objects,
   * including objects not yet attached to the group; successful return
   * transfers them to the caller. Texture wrappers stay with the resolver's
   * owner. A nested producer retires its own failed allocation. An anisotropic
   * rigid mesh without morph targets or normal maps receives native computed
   * tangents when its indexed normal/UV geometry supports them. Mapped and
   * deforming meshes retain their derivative frame: a rest tangent cannot
   * follow a morph or replace a transformed normal-map frame. This changes no
   * source arrays or material coefficients, is not a MikkTSpace bake guarantee
   * and leaves degenerate UVs on their existing fallback. Fully transparent,
   * non-transmissive parts stay hidden when a guide swaps materials. A part
   * whose material declares `wear` gets its own material instance and is drawn
   * non-indexed with its bind-pose feature edges, by
   * `AutoMovieRenderWearShading.apply`; disposing that material also disposes
   * its edge texture.
   */
  export function buildModel(
    model: IAutoMovieModel,
    resolveTexture?: AutoMovieRenderTextureResolver,
  ): IAutoMovieRenderModelObject {
    return buildSceneModel(model, resolveTexture);
  }

  /** Drawing colour and total point budget for construction polylines. */
  export interface IConstructionDisplayOptions {
    /**
     * Line colour, a 24-bit RGB value in [0, 0xffffff].
     *
     * @minimum 0
     * @maximum 16777215
     * @multipleOf 1
     */
    color: number;
    /**
     * Most points over every line, at least one; more throws.
     *
     * @minimum 1
     * @multipleOf 1
     */
    maxPoints: number;
  }

  /** The construction lines' group and the disposer of what it owns. */
  export interface IConstructionDisplay {
    /** One line object per polyline, named by its id; the caller mounts it. */
    object: THREE.Group;
    /**
     * Release the owned material and geometries; idempotent, and it attempts
     * every resource.
     */
    dispose: () => Promise<void>;
  }
}
