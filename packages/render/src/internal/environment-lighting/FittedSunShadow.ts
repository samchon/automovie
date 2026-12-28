import * as THREE from "three";

import { readLightRay } from "../light-kinds/readLightRay";
import type { ISunShadowPart } from "./ISunShadowPart";
import { SHADOW_SOURCES } from "./SHADOW_SOURCES";
import { SUN_SHADOW_PARTS } from "./SUN_SHADOW_PARTS";
import { planSunShadow } from "./planSunShadow";
import { readShadowExtents } from "./readShadowExtents";

/** Tangent of the steepest slope, 60 degrees, that a coarser map still clears. */
const STEEPEST: number = Math.sqrt(3);

/** A camera, matrix and frustum that three.js draws and reads one part with. */
interface IPartView {
  camera: THREE.OrthographicCamera;
  matrix: THREE.Matrix4;
  frustum: THREE.Frustum;

  /** Begin, end and start of the fade, in view depth. */
  range: THREE.Vector4;

  /** The part's place in the map, in map sizes. */
  viewport: THREE.Vector4;
}

/**
 * The shadow of a sun without declared bounds: up to four maps in one texture,
 * fitted for every drawing to what its camera sees and to what stands in the
 * scene (`planSunShadow`).
 *
 * A surface reads the map a little above itself, by half the reach of the
 * filter: `texel (1 + radius) / 2` along its normal for the finest map, added
 * to the declared normal bias. A coarser map is moved back along the light by
 * the difference on a slope of 60 degrees, since three.js has one normal bias
 * for all maps.
 */
export class FittedSunShadow extends THREE.LightShadow<THREE.OrthographicCamera> {
  /** What three.js reads each part's range from. */
  public readonly _cascadeData: THREE.Vector4[];

  /**
   * What `measure` read for the views of one instant, by whoever draws them all; null
   * reads the scene at each drawing.
   */
  public held: ReturnType<typeof readShadowExtents> | null = null;

  private readonly parts: IPartView[];
  private used: number = 0;
  private offset: number = 0;

  public constructor() {
    super(new THREE.OrthographicCamera());
    this.mapSize.set(2048, 2048);
    this.getFrameExtents().set(2, 2);
    this.parts = Array.from({ length: SUN_SHADOW_PARTS }, (): IPartView => ({
      camera: new THREE.OrthographicCamera(),
      matrix: new THREE.Matrix4(),
      frustum: new THREE.Frustum(),
      range: new THREE.Vector4(),
      viewport: new THREE.Vector4(),
    }));
    this._cascadeData =
      this.parts.map(({ range }: IPartView): THREE.Vector4 => range);
    let declared: number = this.normalBias;
    Object.defineProperty(this, "normalBias", {
      enumerable: true,
      get: (): number => declared + this.offset,
      set: (value: number): void => {
        declared = value;
      },
    });
  }

  public override getViewportCount(): number {
    return SUN_SHADOW_PARTS;
  }

  public override getViewport(index: number): THREE.Vector4 {
    return this.parts[index]!.viewport;
  }

  public override getCamera(index: number = 0): THREE.OrthographicCamera {
    return this.parts[index]!.camera;
  }

  public override getFrustum(index: number = 0): THREE.Frustum {
    return this.parts[index]!.frustum;
  }

  /** World to texture coordinates of one part. */
  public getMatrix(index: number = 0): THREE.Matrix4 {
    return this.parts[index]!.matrix;
  }

  /** The parts drawn last, finest first, each with its tile of the texture. */
  public views(): { matrix: THREE.Matrix4; tile: THREE.Vector4 }[] {
    const extents: THREE.Vector2 = this.getFrameExtents();
    return this.parts.slice(0, this.used).map(
      ({ matrix, viewport }: IPartView) => ({
        matrix: matrix.clone(),
        tile: new THREE.Vector4(
          viewport.x / extents.x,
          viewport.y / extents.y,
          (viewport.x + viewport.z) / extents.x,
          (viewport.y + viewport.w) / extents.y,
        ),
      }),
    );
  }

  /** Transform shared world shadow bounds into the axes of this light without mutating `worldExtents`. */
  public measureFrom(
    light: THREE.Light,
    worldExtents: ReturnType<typeof readShadowExtents>,
  ): ReturnType<typeof readShadowExtents> {
    const toLight: THREE.Matrix4 = readLightAxes(light).transpose();
    const mapped: Map<THREE.Sphere, THREE.Sphere> = new Map();
    const transform = (sphere: THREE.Sphere): THREE.Sphere => {
      let transformed: THREE.Sphere | undefined = mapped.get(sphere);
      if (transformed === undefined) {
        transformed = sphere.clone();
        transformed.center.applyMatrix4(toLight);
        mapped.set(sphere, transformed);
      }
      return transformed;
    };
    return {
      casters: worldExtents.casters === null ? null : worldExtents.casters.map(transform),
      receivers: worldExtents.receivers === null ? null : worldExtents.receivers.map(transform),
    };
  }

  /** Read the bounds of what throws and receives shadows now, in the axes of the light. */
  public measure(light: THREE.Light): ReturnType<typeof readShadowExtents> {
    let root: THREE.Object3D = light;
    while (root.parent !== null) root = root.parent;
    return this.measureFrom(light, readShadowExtents(root));
  }

  public override updateMatrices(
    light: THREE.Light,
    view?: THREE.Camera,
  ): void {
    if (view === undefined) return;
    const axes: THREE.Matrix4 = readLightAxes(light);
    const toLight: THREE.Matrix4 = axes.clone().transpose();
    const { x: columns, y: rows } = this.getFrameExtents();
    // Keep the filter of one tile out of the next. The soft filter does so itself.
    const blur: number = SHADOW_SOURCES.get(this)?.blur ?? this.radius;
    const inset: number = Math.min(
      0.25,
      (Math.ceil(blur) + 1) / this.mapSize.x,
    );
    const share: number = 1 - 2 * inset;

    const extents: ReturnType<typeof readShadowExtents> =
      this.held ?? this.measure(light);
    const planes: [near: number, far: number] = view.reversedDepth
      ? [1, 0]
      : [view.coordinateSystem === THREE.WebGPUCoordinateSystem ? 0 : -1, 1];
    const [nearCorners, farCorners] = planes.map((
      depth: number,
    ): THREE.Vector3[] =>
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((
        [x, y]: number[],
      ): THREE.Vector3 =>
        new THREE.Vector3(x, y, depth)
          .applyMatrix4(view.projectionMatrixInverse)
          .applyMatrix4(view.matrixWorld)
          .applyMatrix4(toLight),
      ),
    );
    const plan: ISunShadowPart[] = planSunShadow({
      nearCorners: nearCorners!,
      farCorners: farCorners!,
      eye: new THREE.Vector3().setFromMatrixPosition(view.matrixWorld).applyMatrix4(
        toLight,
      ),
      forward: new THREE.Vector3(0, 0, -1).transformDirection(view.matrixWorld).applyMatrix4(
        toLight,
      ),
      casters: extents.casters,
      receivers: extents.receivers,
      resolution: Math.max(2, this.mapSize.x * share),
    });
    const reach: number = 0.5 * (1 + blur);
    this.used = plan.length;
    this.offset = plan[0]!.texel * reach;
    this.parts.forEach((part: IPartView, index: number): void => {
      part.viewport.set((index % columns) + inset, Math.floor(index / columns) + inset, share, share);
      const fit: ISunShadowPart | undefined = plan[index];
      if (fit === undefined) {
        // An empty range is never read, and nothing lies before such planes.
        part.range.set(0, 0, 0, 0);
        for (const plane of part.frustum.planes)
          plane.set(new THREE.Vector3(0, 1, 0), -Infinity);
        return;
      }
      part.range.set(fit.begin, fit.end, fit.fade, 0);
      const { camera } = part;
      Object.assign(camera, {
        left: -fit.half, right: fit.half, bottom: -fit.half, top: fit.half,
        near: 0, far: fit.depth,
        coordinateSystem: this.camera.coordinateSystem,
        _reversedDepth: this.camera.reversedDepth,
      });
      camera.position.copy(fit.centre).applyMatrix4(axes);
      camera.quaternion.setFromRotationMatrix(axes);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const clip: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      part.frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth);
      const unit: boolean = camera.reversedDepth || camera.coordinateSystem === THREE.WebGPUCoordinateSystem;
      const back: number = ((fit.texel - plan[0]!.texel) * reach * STEEPEST) / fit.depth;
      const width: number = part.viewport.z / columns;
      const height: number = part.viewport.w / rows;
      part.matrix.set(
        0.5 * width, 0, 0, 0.5 * width + part.viewport.x / columns,
        0, 0.5 * height, 0, 0.5 * height + part.viewport.y / rows,
        0, 0, unit ? 1 : 0.5, (unit ? 0 : 0.5) + (camera.reversedDepth ? back : -back),
        0, 0, 0, 1,
      ).multiply(clip);
    });
  }
}

/** The turn from the axes of a light, whose Z runs against its rays, to the world. */
function readLightAxes(light: THREE.Light): THREE.Matrix4 {
  const direction: THREE.Vector3 = readLightRay(
    light as THREE.DirectionalLight,
  ).direction;
  return new THREE.Matrix4().lookAt(
    new THREE.Vector3(),
    direction,
    Math.abs(direction.y) > 0.99
      ? new THREE.Vector3(0, 0, 1)
      : new THREE.Vector3(0, 1, 0),
  );
}
