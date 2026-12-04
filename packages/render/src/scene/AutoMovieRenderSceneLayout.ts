import {
  AutoMovieEngineRenderMaterial,
  AutoMovieEngineResolve,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieConstructionPolyline,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMoviePropArticulation,
  IAutoMoviePropSpec,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieScene,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderCollisionSource } from "./AutoMovieRenderCollisionSource";
import { AutoMovieRenderDualQuaternionSkinning } from "./AutoMovieRenderDualQuaternionSkinning";
import { AutoMovieRenderMaterial } from "./AutoMovieRenderMaterial";
import { AutoMovieRenderReliefWeightShading } from "./AutoMovieRenderReliefWeightShading";
import { AutoMovieRenderSceneMotion } from "./AutoMovieRenderSceneMotion";
import { AutoMovieRenderSceneRenderMode } from "./AutoMovieRenderSceneRenderMode";
import { AutoMovieRenderSceneResource } from "./AutoMovieRenderSceneResource";
import { AutoMovieRenderSkinnedMesh } from "./AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import { AutoMovieRenderWearShading } from "./AutoMovieRenderWearShading";
import type { IAutoMovieRenderBuildMaterialLibraryProps } from "./IAutoMovieRenderBuildMaterialLibraryProps";
import type { IAutoMovieRenderBuildPropArticulationProps } from "./IAutoMovieRenderBuildPropArticulationProps";
import type { IAutoMovieRenderBuiltPropArticulation } from "./IAutoMovieRenderBuiltPropArticulation";
import type { IAutoMovieRenderMaterialLibrary } from "./IAutoMovieRenderMaterialLibrary";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPixelPoint } from "./IAutoMovieRenderPixelPoint";
import type { IAutoMovieRenderPlantingObject } from "./IAutoMovieRenderPlantingObject";
import type { IAutoMovieRenderSceneObject } from "./IAutoMovieRenderSceneObject";
import type { IAutoMovieRenderTextureResolver } from "./IAutoMovieRenderTextureResolver";
import { INSPECTION_IDENTITY_KEY } from "../internal/inspection-identity/INSPECTION_IDENTITY_KEY";
import { AUTOMOVIE_MATRIX_ELEMENT_LIMIT } from "../internal/formation-instancing/AUTOMOVIE_MATRIX_ELEMENT_LIMIT";
import type { IBuildPlantingObjectProps } from "../internal/formation-instancing/IBuildPlantingObjectProps";
import { assertMetricRasterBudget } from "../internal/render-budget/assertMetricRasterBudget";
import { buildConstruction as buildConstructionImplementation } from "../internal/scene-assembly/buildConstruction";
import { buildGeometry } from "../internal/scene-assembly/buildGeometry";
import { buildScene as buildSceneImplementation } from "../internal/scene-assembly/buildScene";
import { captureFramebufferRestore } from "../internal/raster-processing/captureFramebufferRestore";
import { createClosedSphereGeometry as createClosedSphereGeometryImplementation } from "../internal/soft-surface/createClosedSphereGeometry";
import { materialTextureBindings } from "../internal/material-textures/materialTextureBindings";
import { restoreRenderModeState } from "../internal/render-modes/restoreRenderModeState";

/** Public operations for Auto Movie Render Scene Layout. */
export namespace AutoMovieRenderSceneLayout {
  /** Inputs for a calibrated horizontal metric pixel chart. */
  export interface ICreateMetricOrthographicCameraProps {
    /** Positive physical output width in pixels. */
    width: number;
    /** Positive physical output height in pixels. */
    height: number;
    /** Positive world metres represented by one horizontal pixel. */
    pixelPitchMeters: number;
    /** Principal point in pixel-edge coordinates. */
    principalPointPx: IAutoMovieRenderPixelPoint;
    /** Horizontal viewing azimuth in radians. */
    azimuthRadians: number;
    /** Positive camera distance in metres; selects depth admission only. */
    distanceMeters: number;
    /** Positive near depth in metres. */
    nearMeters: number;
    /** Far depth in metres, greater than near. */
    farMeters: number;
  }

  /** Inputs for capturing the supplied scene through an explicit camera. */
  export interface ICaptureMetricFrameProps {
    /** Borrowed renderer whose dimensions, framebuffer and raster are restored. */
    renderer: THREE.WebGLRenderer;
    /** Caller-owned scene to capture. */
    scene: THREE.Scene;
    /** Explicit calibrated camera. */
    camera: THREE.Camera;
    /** Positive physical output width in pixels. */
    width: number;
    /** Positive physical output height in pixels. */
    height: number;
    /** Maximum admitted output pixel count. */
    maxPixels: number;
    /** Surface appearance or black silhouette over white. */
    mode: "surface" | "silhouette";
  }

  /**
   * Construct a native camera for a supplied horizontal metric pixel chart.
   * Pixel centres use column+0.5,row+0.5. Image U projects cos(a) X + sin(a) Z;
   * image V projects negative Y, with pitch in metres per pixel and principal
   * point in pixel-edge coordinates. No image distortion, pose estimation or
   * resizing is performed. Distance and near/far only select orthographic depth
   * admission; image scale is supplied independently by pitch. Native
   * projection and inverse matrices must remain finite and nonsingular at the
   * supplied gauge.
   */
  export function createMetricOrthographicCamera(
    input: AutoMovieRenderSceneLayout.ICreateMetricOrthographicCameraProps,
  ): THREE.OrthographicCamera {
    if (
      input.width < 1 ||
      input.height < 1 ||
      input.pixelPitchMeters <= 0 ||
      input.distanceMeters <= 0 ||
      input.nearMeters <= 0 ||
      input.farMeters <= input.nearMeters
    )
      throw new Error(
        "A horizontal metric pixel chart and positive ordered depth limits are required",
      );
    const left: number = -input.principalPointPx.x * input.pixelPitchMeters;
    const right: number =
      (input.width - input.principalPointPx.x) * input.pixelPitchMeters;
    const top: number = input.principalPointPx.y * input.pixelPitchMeters;
    const bottom: number =
      (input.principalPointPx.y - input.height) * input.pixelPitchMeters;
    // The infinity tests detect overflow of this code's own pitch products.
    if (
      Math.abs(left) === Infinity ||
      Math.abs(right) === Infinity ||
      Math.abs(top) === Infinity ||
      Math.abs(bottom) === Infinity ||
      left >= right ||
      bottom >= top
    )
      throw new Error(
        "Metric orthographic frustum exceeds representable chart limits",
      );
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(
      left,
      right,
      top,
      bottom,
      input.nearMeters,
      input.farMeters,
    );
    camera.position.set(
      -Math.sin(input.azimuthRadians) * input.distanceMeters,
      0,
      Math.cos(input.azimuthRadians) * input.distanceMeters,
    );
    camera.up.set(0, 1, 0);
    camera.rotation.y = -input.azimuthRadians;
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    if (
      [
        ...camera.projectionMatrix.elements,
        ...camera.matrixWorld.elements,
        ...camera.matrixWorldInverse.elements,
        ...camera.projectionMatrixInverse.elements,
      ].some(
        (value: number): boolean =>
          Math.abs(value) > AUTOMOVIE_MATRIX_ELEMENT_LIMIT,
      ) ||
      camera.projectionMatrix.determinant() === 0
    )
      throw new Error(
        "Metric orthographic native projection or inverse exceeds the matrix element limit or is singular",
      );
    return camera;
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
    assertMetricRasterBudget(input.width, input.height, input.maxPixels);
    const context: ReturnType<THREE.WebGLRenderer["getContext"]> =
      input.renderer.getContext();
    const maximum: number = context.getParameter(context.MAX_RENDERBUFFER_SIZE);
    if (
      maximum <= 0 ||
      input.width > maximum ||
      input.height > maximum ||
      context.isContextLost()
    )
      throw new Error("Metric capture exceeds native renderbuffer dimensions");
    const size: THREE.Vector2 = input.renderer.getSize(new THREE.Vector2());
    const ratio: number = input.renderer.getPixelRatio();
    const restoreFramebuffer: () => void = captureFramebufferRestore(
      input.renderer,
    );
    const autoClear: boolean = input.renderer.autoClear;
    const background: THREE.Scene["background"] = input.scene.background;
    const override: THREE.Scene["overrideMaterial"] =
      input.scene.overrideMaterial;
    const mask: THREE.MeshBasicMaterial | null =
      input.mode === "silhouette"
        ? new THREE.MeshBasicMaterial({ color: 0x000000 })
        : null;
    const restore: (() => void)[] = [
      (): void => {
        input.scene.background = background;
      },
      (): void => {
        input.scene.overrideMaterial = override;
      },
      (): void => {
        input.renderer.setPixelRatio(ratio);
      },
      (): void => {
        input.renderer.setSize(size.x, size.y, false);
      },
      restoreFramebuffer,
      (): void => {
        input.renderer.autoClear = autoClear;
      },
      (): void => {
        mask?.dispose();
      },
    ];
    let png: string;
    try {
      if (mask) {
        input.scene.background = new THREE.Color(0xffffff);
        input.scene.overrideMaterial = mask;
      }
      input.renderer.setRenderTarget(null);
      input.renderer.setPixelRatio(1);
      input.renderer.setSize(input.width, input.height, false);
      input.renderer.setViewport(0, 0, input.width, input.height);
      input.renderer.setScissorTest(false);
      input.renderer.autoClear = true;
      input.renderer.render(input.scene, input.camera);
      png = input.renderer.domElement.toDataURL("image/png");
    } catch (error: unknown) {
      return restoreRenderModeState(restore, { error });
    }
    restoreRenderModeState(restore);
    return png;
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
  export async function buildMaterialLibrary(
    props: IAutoMovieRenderBuildMaterialLibraryProps,
  ): Promise<IAutoMovieRenderMaterialLibrary> {
    const requested: Set<string> = new Set<string>();
    for (const id of props.materialIds) {
      if (id === null) continue;
      if (id.trim().length === 0)
        throw new Error("A requested material id must not be blank.");
      requested.add(id);
    }

    const definitions: Map<string, IAutoMovieMaterial> = new Map<
      string,
      IAutoMovieMaterial
    >(
      [...requested].map((id: string): [string, IAutoMovieMaterial] => [
        id,
        AutoMovieEngineRenderMaterial.resolveMaterial({
          models: props.models,
          material: id,
        }),
      ]),
    );

    const bindings: ReturnType<typeof materialTextureBindings> = [
      ...definitions.values(),
    ].flatMap(materialTextureBindings);
    if (bindings.length !== 0 && props.textures === undefined)
      throw new Error(
        "Requested materials bind texture assets but no shot texture cache was supplied.",
      );
    // A binding resolves against the images of the models that declare it.
    await props.textures?.prime(
      bindings,
      props.models
        .filter((model: IAutoMovieModel): boolean =>
          model.materials.some((material: IAutoMovieMaterial): boolean =>
            definitions.has(material.id),
          ),
        )
        .flatMap(
          (model: IAutoMovieModel): IAutoMovieImage[] => model.images ?? [],
        ),
    );

    const materials: Map<
      string,
      ReturnType<typeof AutoMovieRenderMaterial.build>
    > = AutoMovieRenderSceneResource.constructOwnedResources(
      (
        own: <Resource extends { dispose(): void }>(
          resource: Resource,
        ) => Resource,
      ): Map<string, ReturnType<typeof AutoMovieRenderMaterial.build>> =>
        new Map(
          [...definitions].map(
            ([id, material]: [string, IAutoMovieMaterial]): readonly [
              string,
              ReturnType<typeof AutoMovieRenderMaterial.build>,
            ] =>
              [
                id,
                own(
                  AutoMovieRenderMaterial.build(
                    material,
                    props.textures?.resolve,
                  ),
                ),
              ] as const,
          ),
        ),
    );
    let disposed: boolean = false;
    let disposalFailure: IBuildMaterialLibraryDisposalFailure | undefined;
    return {
      resolve: (
        id: string | null,
      ): ReturnType<typeof AutoMovieRenderMaterial.build> | undefined => {
        if (disposed)
          throw new Error(
            "This shot material library has already been disposed.",
          );
        if (id === null) return undefined;
        const material:
          | ReturnType<typeof AutoMovieRenderMaterial.build>
          | undefined = materials.get(id);
        if (material === undefined)
          throw new Error(`Material "${id}" was not requested by this library.`);
        return material;
      },
      dispose: (): void => {
        if (disposed) {
          if (disposalFailure !== undefined) throw disposalFailure.error;
          return;
        }
        disposed = true;
        try {
          AutoMovieRenderSceneResource.reportRetirement(
            [...materials].map(
              ([id, material]: [
                string,
                ReturnType<typeof AutoMovieRenderMaterial.build>,
              ]): (() => void) =>
                (): void => {
                  material.dispose();
                  materials.delete(id);
                },
            ),
          );
        } catch (error) {
          disposalFailure = { error };
          throw error;
        }
      },
    };
  }

  /**
   * Project one derived plant and its arrangement into GPU-instanced batches.
   *
   * A nonempty bed with branches and leaves uses two instanced batches: one for
   * every branch of every member and one for every leaf. A leafless bed has
   * only the branch batch, and an empty bed's branch batch is hidden. Deriving
   * one prototype structure and placements avoids duplicating a scene subtree
   * per plant; actual draw submission remains the renderer's decision.
   *
   * Every instance matrix is the placement's full transform composed with the
   * branch or leaf's own translation, unit quaternion and per-axis scale on
   * both sides, composed as `Matrix4`. Nothing is reduced to a yaw or to one
   * uniform number: a member scaled `(1.2, 0.9, 1.2)` is drawn with that same
   * per-axis scale.
   *
   * A structure that has not emerged, or a bed whose every slot was refused, is
   * a hidden batch bounded at a point rather than an empty one bounded by
   * nothing: a bounding sphere computed over zero instances has a radius of
   * `-Infinity`, and a camera would cull against it.
   *
   * A branch is a unit cylinder scaled to `(r, length, r)` with `r` the mean of
   * its two radii and rotated from `+y` onto its own axis. The taper a segment
   * carries in the derived structure is therefore averaged, which is the stated
   * cost of drawing every branch in one instanced batch; the derived record
   * keeps both radii for anything that needs them. A leaf is a unit plane
   * scaled by its per-axis size, which is exactly the prototype the derivation
   * emitted.
   */
  export function buildPlantingObject(
    props: IBuildPlantingObjectProps,
  ): IAutoMovieRenderPlantingObject {
    const geometryDisposals: (() => void)[] = [];
    const instanceDisposals: (() => void)[] = [];
    const dispose: () => void = AutoMovieRenderSceneRenderMode.restoreOnce(
      (): void => {
        restoreRenderModeState([...geometryDisposals, ...instanceDisposals]);
      },
    );
    try {
      const group: THREE.Group = new THREE.Group();
      group.name = `planting:${props.arrangement.cluster}`;

      const branchGeometry: THREE.CylinderGeometry = new THREE.CylinderGeometry(
        1,
        1,
        1,
        props.branchSegments ?? 6,
        1,
        false,
      );
      geometryDisposals.push((): void => {
        branchGeometry.dispose();
      });
      const ownedBranchMaterial: boolean = props.branchMaterial === undefined;
      const branchMaterial: THREE.Material =
        props.branchMaterial ??
        new THREE.MeshStandardMaterial({
          color: 0x6b5136,
          roughness: 0.9,
          metalness: 0,
        });
      if (ownedBranchMaterial)
        geometryDisposals.push((): void => {
          branchMaterial.dispose();
        });
      const branchCount: number =
        props.arrangement.placements.length * props.plant.branches.length;
      const branches: THREE.InstancedMesh = new THREE.InstancedMesh(
        branchGeometry,
        branchMaterial,
        branchCount,
      );
      instanceDisposals.push((): void => {
        branches.dispose();
      });
      branches.name = `planting-branches:${props.arrangement.cluster}`;

      const leafCount: number =
        props.arrangement.placements.length * props.plant.leaves.length;
      const ownedLeafMaterial: boolean =
        leafCount > 0 && props.leafMaterial === undefined;
      const foliage: IBuildPlantingObjectFoliage | null =
        leafCount === 0
          ? null
          : ((): { geometry: THREE.PlaneGeometry; material: THREE.Material } => {
              const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(
                1,
                1,
                1,
                1,
              );
              geometryDisposals.push((): void => {
                geometry.dispose();
              });
              const material: THREE.Material =
                props.leafMaterial ??
                new THREE.MeshStandardMaterial({
                  color: 0x4c7a3a,
                  roughness: 0.7,
                  metalness: 0,
                  side: THREE.DoubleSide,
                });
              if (ownedLeafMaterial)
                geometryDisposals.push((): void => {
                  material.dispose();
                });
              return { geometry, material };
            })();
      const leaves: THREE.InstancedMesh | null =
        foliage === null
          ? null
          : new THREE.InstancedMesh(
              foliage.geometry,
              foliage.material,
              leafCount,
            );
      if (leaves !== null)
        instanceDisposals.push((): void => {
          leaves.dispose();
        });
      if (leaves !== null)
        leaves.name = `planting-leaves:${props.arrangement.cluster}`;

      const placement: THREE.Matrix4 = new THREE.Matrix4();
      const local: THREE.Matrix4 = new THREE.Matrix4();
      const world: THREE.Matrix4 = new THREE.Matrix4();
      const translation: THREE.Vector3 = new THREE.Vector3();
      const rotation: THREE.Quaternion = new THREE.Quaternion();
      const scale: THREE.Vector3 = new THREE.Vector3();
      const axis: THREE.Vector3 = new THREE.Vector3();
      const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0);

      let branchSlot: number = 0;
      let leafSlot: number = 0;
      for (const member of props.arrangement.placements) {
        placement.compose(
          translation.set(
            member.translation.x,
            member.translation.y,
            member.translation.z,
          ),
          rotation.set(
            member.rotation.x,
            member.rotation.y,
            member.rotation.z,
            member.rotation.w,
          ),
          scale.set(member.scale.x, member.scale.y, member.scale.z),
        );
        for (const branch of props.plant.branches) {
          axis.set(
            branch.end.x - branch.start.x,
            branch.end.y - branch.start.y,
            branch.end.z - branch.start.z,
          );
          const length: number = axis.length();
          const radius: number = (branch.radiusStart + branch.radiusEnd) / 2;
          // Keep a zero-length branch's slot identity with zero axial scale. A
          // positive radial scale can leave coincident planar caps; this is not a
          // guaranteed invisible instance or a nonsingular normal transform.
          local.compose(
            translation.set(
              (branch.start.x + branch.end.x) / 2,
              (branch.start.y + branch.end.y) / 2,
              (branch.start.z + branch.end.z) / 2,
            ),
            length === 0
              ? rotation.identity()
              : rotation.setFromUnitVectors(up, axis.divideScalar(length)),
            scale.set(radius, length, radius),
          );
          branches.setMatrixAt(
            branchSlot,
            world.multiplyMatrices(placement, local),
          );
          ++branchSlot;
        }
        if (leaves === null) continue;
        for (const leaf of props.plant.leaves) {
          local.compose(
            translation.set(
              leaf.translation.x,
              leaf.translation.y,
              leaf.translation.z,
            ),
            rotation.set(
              leaf.rotation.x,
              leaf.rotation.y,
              leaf.rotation.z,
              leaf.rotation.w,
            ),
            scale.set(leaf.scale.x, leaf.scale.y, leaf.scale.z),
          );
          leaves.setMatrixAt(
            leafSlot,
            world.multiplyMatrices(placement, local),
          );
          ++leafSlot;
        }
      }
      branches.instanceMatrix.needsUpdate = true;
      // A plant that has not emerged, or a bed whose every slot was refused, draws
      // no instance at all. `computeBoundingSphere` over zero instances leaves an
      // empty box behind and a sphere of radius `-Infinity`, which a camera culls
      // against as though it were a volume; the batch is hidden and bounded at a
      // point instead.
      if (branchCount === 0) {
        branches.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
        branches.visible = false;
      } else branches.computeBoundingSphere();
      group.add(branches);
      if (leaves !== null) {
        leaves.instanceMatrix.needsUpdate = true;
        leaves.computeBoundingSphere();
        group.add(leaves);
      }
      group.userData.cluster = props.arrangement.cluster;
      group.userData.domain = props.plant.domain;
      group.userData.stage = props.plant.stage;
      group.userData.rejected = props.arrangement.rejected;

      return {
        object: group,
        branches,
        leaves,
        branchCount,
        leafCount,
        dispose,
      };
    } catch (error) {
      restoreRenderModeState([dispose], { error });
    }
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
    /*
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
     *   placementChildNode's, the engine's own lowering law, so the object a
     *   clip channel names is found by the same string the artifact was gated
     *   against rather than by a second spelling of the prefix.
     * - **The part.** A joint that names a `mesh` takes that part of the prop's model
     *   out of the model root and carries it, so turning the joint turns something
     *   visible. The part does not move when it changes hands: its authored
     *   transform stays MODEL-local, which is the frame `propOccupancyBounds`
     *   measures the prop's volume in and every containment, bearing and clearance
     *   judgment is made against. A leaf hung on a hinge therefore stands exactly
     *   where the record says it stands, and only what carries it changes.
     *
     * Anything that cannot resolve throws rather than being skipped, the rule
     * buildScene states for an unresolvable node: a silently unparented leaf
     * renders frozen at its model's origin while every other part of the frame
     * looks right, and nothing downstream would report it.
     *
     * A prop drawing an imported appearance has no addressable parts (see
     * AutoMovieRenderImportedModel.create), so a joint of one may name no `mesh`; its
     * frame is still built and still turns whatever it holds.
     *
     * What this does NOT do is run a prop profile's drivers. A profile's limits and
     * drivers are resolved by `resolveFrame`, which is the engine's frame solver
     * rather than the viewer's, so a handle declared to mirror its hinge is honored
     * where the shot is gated and stands still where the shot is drawn. Only the
     * channels a clip carries move here, exactly as prepareObjectMotions
     * states for every other object it drives.
     */
    const registry: Map<string, IAutoMoviePropSpec> = new Map<
      string,
      IAutoMoviePropSpec
    >();
    for (const spec of props.props)
      if (!registry.has(spec.node)) registry.set(spec.node, spec);

    const joints: Map<string, THREE.Object3D<THREE.Object3DEventMap>> = new Map<
      string,
      THREE.Object3D
    >();
    const rests: IJointRest[] = [];
    for (const placement of props.scene.nodes) {
      const spec: IAutoMoviePropSpec | undefined = registry.get(
        placement.model,
      );
      // A placement no prop registry claims is a set piece or an actor, and a
      // rigid prop declares no joints; both stand exactly as the host built them.
      if (spec === undefined || spec.articulation === null) continue;
      const articulation: IAutoMoviePropArticulation = spec.articulation;
      const group: THREE.Object3D<THREE.Object3DEventMap> | undefined =
        props.nodeObjects.get(placement.id);
      const built: IAutoMovieRenderModelObject | undefined =
        props.modelObjects.get(placement.id);
      if (group === undefined || built === undefined)
        throw new Error(
          `prop "${placement.model}" is placed at scene node "${placement.id}", which the host built no object for`,
        );

      // Every frame first, then the parenting: a joint may declare its parent
      // after itself, which `forgeProp` allows and a single pass would drop.
      const local: Map<string, THREE.Object3D<THREE.Object3DEventMap>> = new Map<
        string,
        THREE.Object3D
      >();
      for (const joint of articulation.nodes) {
        const object: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
        object.name = AutoMovieEngineResolve.placementChildNode(
          placement.id,
          joint.id,
        );
        AutoMovieRenderSceneMotion.applyTransform(object, joint.transform);
        local.set(joint.id, object);
        joints.set(object.name, object);
        rests.push({
          object,
          position: object.position.clone(),
          quaternion: object.quaternion.clone(),
          scale: object.scale.clone(),
        });
      }
      for (const joint of articulation.nodes) {
        const object: THREE.Object3D<THREE.Object3DEventMap> = local.get(
          joint.id,
        )!;
        if (joint.parent === null) {
          group.add(object);
          continue;
        }
        const parent: THREE.Object3D<THREE.Object3DEventMap> | undefined =
          local.get(joint.parent);
        if (parent === undefined)
          throw new Error(
            `prop joint "${object.name}" declares parent "${joint.parent}", which this prop does not declare`,
          );
        parent.add(object);
      }
      // World matrices before any part moves, because the move preserves them.
      group.updateMatrixWorld(true);
      for (const joint of articulation.nodes) {
        if (joint.mesh === null) continue;
        const part: THREE.Object3D<THREE.Object3DEventMap> | undefined =
          built.parts.get(joint.mesh);
        if (part === undefined)
          throw new Error(
            `prop joint "${AutoMovieEngineResolve.placementChildNode(placement.id, joint.id)}" drives part "${joint.mesh}", which its built model does not carry`,
          );
        // `attach`, not `add`: a part's authored transform is MODEL-local, which
        // is the frame `propOccupancyBounds` measures its volume in and every
        // containment, bearing and clearance judgment is made against. Reparenting
        // with `add` would reinterpret that same transform as joint-local, so the
        // engine and the frame would disagree about where the leaf is by exactly
        // the hinge's own offset. `attach` keeps the part where the model put it
        // and only changes what carries it afterwards.
        local.get(joint.id)!.attach(part);
      }
    }

    return {
      joints,
      restore: (): void => {
        for (const rest of rests) {
          rest.object.position.copy(rest.position);
          rest.object.quaternion.copy(rest.quaternion);
          rest.object.scale.copy(rest.scale);
        }
      },
    };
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
    return buildConstructionImplementation(props.lines, props.options);
  }

  /** Inputs to build a rendered scene from authored scene data and model owners. */
  export interface IBuildSceneProps {
    /** Authored scene graph: nodes, cameras, lights, space, and environment. */
    scene: IAutoMovieScene;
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
   * Build a `three.js` scene from an {@link IAutoMovieScene}.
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
   * **The first `scene.nodes.length` top-level children ARE the designed nodes,
   * in design order.** Both mask passes read that: the legacy ramp colours the
   * Nth child with the Nth colour, and the stable semantic palette resolves a
   * designed node to `root.children[index]` (see
   * `AutoMovieRenderSemanticMask.apply`). Anything this function adds of its
   * own goes after them, and a host that prepends a child of its own breaks the
   * second one exactly as it always broke the first.
   *
   * A scene carrying a `space` also gets its structural ground (#1173): the
   * standable surfaces become real meshes under one
   * `AutoMovieRenderSpaceGroupName` group (see
   * {@link AutoMovieRenderSceneSpace.buildObject}), so guide passes describe a
   * world instead of actors floating in a void. Their ordinary material writes
   * no beauty colour or depth, because a semantic support declaration is not
   * evidence that physical floor geometry exists. The group follows the nodes
   * and lights so the whole ground reads as one mask colour rather than one per
   * surface.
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
    return buildSceneImplementation(
      props.scene,
      props.getModelObject,
      props.environmentTexture,
      props.softFrame,
    );
  }
  /** Inputs for a complete, seam-closed sphere geometry. */
  export interface ICreateClosedSphereGeometryProps {
    /**
     * Positive finite local-metre radius whose output remains representable.
     * Defaults to 1.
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
    props: ICreateClosedSphereGeometryProps = {},
  ): THREE.SphereGeometry {
    return createClosedSphereGeometryImplementation(
      props.radius,
      props.widthSegments,
      props.heightSegments,
    );
  }

  /**
   * Build a renderable `three.js` object from an {@link IAutoMovieModel}.
   *
   * Constructs the bone hierarchy, then attaches each part. A rigid part is
   * parented to its `attachedBone` and rides that bone. A mesh with skin data
   * and no rigid attachment becomes a `THREE.SkinnedMesh` bound to the
   * skeleton. If both signals are present, `attachedBone` wins: the part is
   * treated as a rigid prop and its skin payload is ignored by the viewer. An
   * `attachedBone` the skeleton does not carry throws, the same class as a skin
   * referencing a missing bone (#1106): a silently root-parented prop renders
   * frozen at the origin while everything else looks right.
   *
   * A skin whose `method` is `"dual-quaternion"` takes a material variant with
   * the dual quaternion vertex patch, and its mesh casts shadows through its
   * own patched depth and distance materials, so the shadow deforms like the
   * surface; the mesh is flagged so guide passes patch the materials they swap
   * in. Every skinned part is an {@link AutoMovieRenderSkinnedMesh} of its
   * skin's method, so bounds, culling, raycasts and vertex queries read the
   * blend the shader draws. Parts with the same ordered joint slots share one
   * skeleton and bone texture within this model; each mesh retains its own bind
   * matrix and blend method. Separate model builds own independent skeletons
   * and pose state.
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
   * them in one pass) and hands over an {@link IAutoMovieRenderTextureResolver}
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
    resolveTexture?: IAutoMovieRenderTextureResolver,
  ): IAutoMovieRenderModelObject {
    return AutoMovieRenderSceneResource.constructOwnedResources(
      (
        own: <Resource extends { dispose(): void }>(
          resource: Resource,
        ) => Resource,
      ): IAutoMovieRenderModelObject => {
        const group: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
        group.name = model.name ?? model.id;
        // The display name hides the stable id from the inspection path, so the
        // id rides along for patterns that address the model by identity.
        if (group.name !== model.id)
          group.userData[INSPECTION_IDENTITY_KEY] = model.id;

        const bones: Map<
          AutoMovieHumanoidBone,
          THREE.Bone<THREE.Object3DEventMap>
        > = new Map<AutoMovieHumanoidBone, THREE.Bone>();
        if (model.skeleton !== null) {
          for (const b of model.skeleton.bones) {
            const bone: THREE.Bone<THREE.Object3DEventMap> = new THREE.Bone();
            bone.name = b.bone;
            // Rig rest SCALE is ignored, the engine's pinned convention (#1052):
            // `resolvePose` composes rotation and translation only, and
            // `motionToClip` matches it ("rest scale ignored on both sides").
            // Applying it here would render every descendant at the accumulated
            // scale product while ground contact, collision, and framing measured
            // the unscaled body. Scale stays first-class on scene NODES and object
            // motions (#1049). This convention is about rig bones only.
            bone.position.set(
              b.rest.translation.x,
              b.rest.translation.y,
              b.rest.translation.z,
            );
            bone.quaternion.set(
              b.rest.rotation.x,
              b.rest.rotation.y,
              b.rest.rotation.z,
              b.rest.rotation.w,
            );
            bones.set(b.bone, bone);
          }
          for (const b of model.skeleton.bones) {
            const bone: THREE.Bone<THREE.Object3DEventMap> = bones.get(b.bone)!;
            const parent: THREE.Bone<THREE.Object3DEventMap> | undefined =
              b.parent !== null ? bones.get(b.parent) : undefined;
            (parent ?? group).add(bone);
          }
        }

        // Inverse binds depend on bone rest worlds, which no part changes.
        // Establish them once before adding any skin instead of revisiting the
        // growing part graph for every mesh.
        group.updateMatrixWorld(true);
        const skeletons: Map<string, THREE.Skeleton> = new Map();

        const definitions: Map<string, IAutoMovieMaterial> = new Map(
          model.materials.map(
            (m: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [m.id, m],
          ),
        );
        const materials: Map<
          string,
          Map<string, THREE.MeshStandardMaterial>
        > = new Map<string, Map<string, THREE.MeshStandardMaterial>>();
        const parts: Map<
          string,
          THREE.Object3D<THREE.Object3DEventMap>
        > = new Map<string, THREE.Object3D>();
        for (const part of model.parts) {
          let geo: THREE.BufferGeometry<
            THREE.NormalBufferAttributes,
            THREE.BufferGeometryEventMap
          > = own(buildGeometry(part.geometry));
          const colored: boolean = geo.hasAttribute("color");
          // a mesh with relief weights takes its own variant, whose normal map's
          // slopes they scale; one without keeps the material as authored
          const weighted: boolean = geo.hasAttribute("reliefWeight");
          const skin: IAutoMovieMeshSkin | null =
            part.attachedBone === null && part.geometry.type === "mesh"
              ? part.geometry.mesh.skin
              : null;
          const dualQuaternion: boolean = skin?.method === "dual-quaternion";
          const definition: IAutoMovieMaterial | undefined =
            part.material === null ? undefined : definitions.get(part.material);
          let mat: THREE.MeshStandardMaterial;
          if (definition === undefined) {
            mat = own(AutoMovieRenderMaterial.createDefault());
            mat.vertexColors = colored;
            if (dualQuaternion) AutoMovieRenderDualQuaternionSkinning.apply(mat);
          } else if (definition.wear !== undefined) {
            // A worn material reads this geometry's own feature edges, so each
            // part gets its own material and its non-indexed geometry.
            mat = own(AutoMovieRenderMaterial.build(definition, resolveTexture));
            mat.vertexColors = colored;
            if (weighted && mat.normalMap !== null)
              AutoMovieRenderReliefWeightShading.apply(mat);
            if (dualQuaternion) AutoMovieRenderDualQuaternionSkinning.apply(mat);
            const worn: IBuildModelWorn = AutoMovieRenderWearShading.apply(
              geo,
              mat,
              definition.wear,
            );
            geo = own(worn.geometry);
            own(worn.texture);

            // Only the material's compiled program reads the edge texture, so
            // whoever disposes the part's material releases it too.
            mat.addEventListener("dispose", (): void => worn.texture.dispose());
          } else {
            let variants: Map<string, THREE.MeshStandardMaterial> | undefined =
              materials.get(definition.id);
            if (variants === undefined) {
              variants = new Map();
              materials.set(definition.id, variants);
            }
            const key: string = `${colored}:${weighted}:${dualQuaternion}`;
            const cached: THREE.MeshStandardMaterial | undefined =
              variants.get(key);
            if (cached === undefined) {
              mat = own(
                AutoMovieRenderMaterial.build(definition, resolveTexture),
              );
              mat.vertexColors = colored;
              if (weighted && mat.normalMap !== null)
                AutoMovieRenderReliefWeightShading.apply(mat);
              if (dualQuaternion)
                AutoMovieRenderDualQuaternionSkinning.apply(mat);
              variants.set(key, mat);
            } else mat = cached;
          }
          // A supplied tangent also changes normal-map projection. Keep mapped
          // and deforming meshes on their prior derivative frame, rather than
          // replacing transformed UVs or a moving morph with UV0 rest tangents.
          const morphed: boolean =
            part.geometry.type === "mesh" &&
            (part.geometry.mesh.targets?.length ?? 0) > 0;
          if (
            (definition?.anisotropy?.strength ?? 0) > 0 &&
            skin === null &&
            !morphed &&
            mat.normalMap === null &&
            geo.index !== null &&
            geo.hasAttribute("normal") &&
            geo.hasAttribute("uv")
          ) {
            geo.computeTangents();
            const tangent:
              | THREE.BufferAttribute
              | THREE.InterleavedBufferAttribute = geo.getAttribute("tangent");
            for (let k: number = 0; k < tangent.count; ++k) {
              const length: number = Math.hypot(
                tangent.getX(k),
                tangent.getY(k),
                tangent.getZ(k),
              );
              if (length === 0) {
                geo.deleteAttribute("tangent");
                break;
              }
            }
          }
          const mesh: THREE.Mesh<
            THREE.BufferGeometry<
              THREE.NormalBufferAttributes,
              THREE.BufferGeometryEventMap
            >,
            THREE.MeshStandardMaterial,
            THREE.Object3DEventMap
          > = skin !== null
            ? new AutoMovieRenderSkinnedMesh(geo, mat, skin.method ?? "linear")
            : new THREE.Mesh(geo, mat);
          mesh.visible = mat.visible;
          mesh.name = part.name ?? part.id;
          if (mesh.name !== part.id)
            mesh.userData[INSPECTION_IDENTITY_KEY] = part.id;
          parts.set(part.id, mesh);
          // Three's Mesh constructor ran updateMorphTargets(), so the dictionary
          // already names each target; applyPose writes the driven ones.
          // Names and drivers only: Object3D.clone copies userData through JSON,
          // and the delta buffers already live in the geometry.
          const driven: Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[] =
            part.geometry.type === "mesh"
              ? (part.geometry.mesh.targets ?? [])
                  .filter(
                    (target: IAutoMovieMeshMorphTarget): boolean =>
                      target.driver !== undefined && target.driver !== null,
                  )
                  .map(
                    (
                      target: IAutoMovieMeshMorphTarget,
                    ): Pick<IAutoMovieMeshMorphTarget, "name" | "driver"> => ({
                      name: target.name,
                      driver: target.driver,
                    }),
                  )
              : [];
          if (driven.length !== 0)
            mesh.userData.automovieMorphTargetDrivers = driven;
          if (part.transform !== null) AutoMovieRenderSceneMotion.applyTransform(mesh, part.transform);

          if (AutoMovieRenderThreeKind.isSkinnedMesh(mesh) && skin !== null) {
            const palette: string = JSON.stringify(skin.joints);
            let skeleton: THREE.Skeleton | undefined = skeletons.get(palette);
            if (skeleton === undefined) {
              const jointBones: THREE.Bone<THREE.Object3DEventMap>[] =
                skin.joints.map(
                  (
                    joint: AutoMovieHumanoidBone,
                  ): THREE.Bone<THREE.Object3DEventMap> => {
                    const bone: THREE.Bone<THREE.Object3DEventMap> | undefined =
                      bones.get(joint);
                    if (bone === undefined)
                      throw new Error(
                        `part "${part.id}" skin references missing bone "${joint}"`,
                      );
                    return bone;
                  },
                );
              skeleton = own(new THREE.Skeleton(jointBones));
              skeletons.set(palette, skeleton);
            }
            group.add(mesh);

            // A palette's inverse binds are shared, but a mesh's authored TRS
            // determines its own bind matrix. Passing it explicitly also avoids
            // Three recalculating the shared inverses for each mesh.
            mesh.updateMatrixWorld(true);
            mesh.bind(skeleton, mesh.matrixWorld);
            mesh.normalizeSkinWeights();
            if (dualQuaternion) {
              // The depth and distance passes would otherwise draw this skin
              // linearly blended. Three copies the beauty material's alpha, side
              // and clipping onto a custom shadow material before each draw, so
              // each mesh keeps its own pair rather than toggling a shared one.
              const depth: THREE.MeshDepthMaterial = own(
                new THREE.MeshDepthMaterial(),
              );
              const distance: THREE.MeshDistanceMaterial = own(
                new THREE.MeshDistanceMaterial(),
              );
              AutoMovieRenderDualQuaternionSkinning.apply(depth);
              AutoMovieRenderDualQuaternionSkinning.apply(distance);
              mesh.customDepthMaterial = depth;
              mesh.customDistanceMaterial = distance;
              // guide passes that swap the material read this to patch theirs
              mesh.userData.automovieDualQuaternionSkinning = true;
            }
          } else if (part.attachedBone !== null) {
            // An unknown attachedBone must throw like the skin path above (#1106):
            // the silent fallback parented a hand-held prop to the model root,
            // rendering it frozen at the origin while everything else looked right,
            // the silent-skip class #1051 removed from the viewer.
            const parentBone: THREE.Bone<THREE.Object3DEventMap> | undefined =
              bones.get(part.attachedBone);
            if (parentBone === undefined)
              throw new Error(
                `part "${part.id}" attachedBone references missing bone "${part.attachedBone}"`,
              );
            parentBone.add(mesh);
          } else {
            group.add(mesh);
          }
        }

        // Without a skeleton every part is fixed to the root: one rigid assembly
        // for placed collision checks while its parts keep their built placement.
        if (model.skeleton === null)
          AutoMovieRenderCollisionSource.bindAssembly(group, parts.values());

        return {
          object: group,
          bones,
          parts,
          ...(model.lookAt === undefined ? {} : { lookAt: model.lookAt }),
        };
      },
    );
  }

  /** Drawing colour and total point budget for construction polylines. */
  export interface IConstructionDisplayOptions {
    /** Line colour, a 24-bit RGB value in [0, 0xffffff]. */
    color: number;
    /** Most points over every line, at least one; more throws. */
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

interface IBuildMaterialLibraryDisposalFailure {
  error: unknown;
}

interface IBuildPlantingObjectFoliage {
  geometry: THREE.PlaneGeometry;
  material: THREE.Material;
}

/*
 * One prop joint's rest placement, restored before every frame.
 */
interface IJointRest {
  /*
   * Joint object mutated by playback and restored before the next sample.
   */
  object: THREE.Object3D;

  /*
   * Owned clone of the joint's rest-local metre translation.
   */
  position: THREE.Vector3;

  /*
   * Owned clone of the rest-local orientation.
   */
  quaternion: THREE.Quaternion;

  /*
   * Owned clone of its dimensionless rest-local scale.
   */
  scale: THREE.Vector3;
}

interface IBuildModelWorn {
  geometry: THREE.BufferGeometry;
  texture: THREE.DataTexture;
}
