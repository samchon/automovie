import type {
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionView,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";
import type { IAutoMovieRenderDrawView } from "../../draw/IAutoMovieRenderDrawView";
import { AutoMovieRenderSubjectViewpoint } from "../../scene/AutoMovieRenderSubjectViewpoint";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { IAutoMovieRenderViewerSubjectPose } from "../../scene/IAutoMovieRenderViewerSubjectPose";
import type { IAutoMovieRenderViewerViewpoint } from "../../scene/IAutoMovieRenderViewerViewpoint";
import { frameViewerSubject } from "./frameViewerSubject";
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import type { IViewCameras } from "./IViewCameras";

/**
 * Smallest half extent a fitted view frames, metres, the framing owner's floor
 * for a box without size.
 */
const FLOOR: number = 0.5;

/**
 * The picture-up a viewpoint documents: `-Z` from the top, `+Z` from the
 * bottom, `+Y` otherwise.
 */
function upOf(viewpoint: IAutoMovieRenderViewerViewpoint): IAutoMovieVector3 {
  if (Math.abs(viewpoint.elevationDeg) !== 90) return { x: 0, y: 1, z: 0 };
  const sign: number = Math.sign(viewpoint.elevationDeg);
  const azimuth: number = THREE.MathUtils.degToRad(viewpoint.azimuthDeg);
  return { x: -sign * Math.sin(azimuth), y: 0, z: -sign * Math.cos(azimuth) };
}

/**
 * Place an unparented camera and bring its matrices up to date.
 */
function aim(
  camera: THREE.Camera,
  position: IAutoMovieVector3,
  target: IAutoMovieVector3,
  up: IAutoMovieVector3,
): void {
  camera.position.set(position.x, position.y, position.z);
  camera.up.set(up.x, up.y, up.z);
  camera.lookAt(target.x, target.y, target.z);
  camera.updateMatrixWorld(true);
}

/** Set the complete perspective frustum of this inspection picture. */
function perspectiveViewCamera(
  cameras: IViewCameras,
  fov: number,
  aspect: number,
  near: number,
  far: number,
): THREE.PerspectiveCamera {
  const camera: THREE.PerspectiveCamera =
    (cameras.perspective ??= new THREE.PerspectiveCamera());
  camera.fov = fov;
  camera.aspect = aspect;
  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
  return camera;
}

/**
 * The record of a placed camera, its target one metre ahead when the camera was
 * not aimed here.
 */
function resolveInspectionViewRecord(
  text: string,
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  raster: Pick<
    AutoMovieRenderInspectionCamera.IResolveViewProps,
    "width" | "height"
  >,
  target?: IAutoMovieVector3,
): IAutoMovieInspectionCamera {
  camera.updateMatrixWorld(true);
  const position: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
  const ahead: THREE.Vector3 = position.clone().add(forward);
  const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
    .transformDirection(camera.matrixWorld)
    .normalize();
  const orthographic: boolean =
    AutoMovieRenderThreeKind.isOrthographicCamera(camera);
  const projectionIdentity:
    | IAutoMovieInspectionCamera.IProjectionIdentity
    | undefined = observedProjection(camera, raster);
  return {
    view: text,
    projection: orthographic ? "orthographic" : "perspective",
    position: { x: position.x, y: position.y, z: position.z },
    target: target ?? { x: ahead.x, y: ahead.y, z: ahead.z },
    up: { x: up.x, y: up.y, z: up.z },
    fovDeg: AutoMovieRenderThreeKind.isPerspectiveCamera(camera)
      ? camera.fov
      : null,
    metresPerPixel: AutoMovieRenderThreeKind.isOrthographicCamera(camera)
      ? (camera.top - camera.bottom) / raster.height
      : null,
    near: camera.near,
    far: camera.far,
    ...(projectionIdentity === undefined ? {} : { projectionIdentity }),
  };
}

/** Use the applied camera matrices so window offsets and zoom survive the summary. */
function observedProjection(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  {
    width,
    height,
  }: Pick<
    AutoMovieRenderInspectionCamera.IResolveViewProps,
    "width" | "height"
  >,
): IAutoMovieInspectionCamera.IProjectionIdentity | undefined {
  // A singular matrix projects distinct points onto one, so it names no
  // exact projection to compare against.
  const matrices: readonly THREE.Matrix4[] = [
    camera.matrixWorldInverse,
    camera.projectionMatrix,
  ];
  if (
    matrices.some(
      (matrix: THREE.Matrix4): boolean => matrix.determinant() === 0,
    )
  )
    return undefined;
  return {
    width,
    height,
    worldToView: [...camera.matrixWorldInverse.elements],
    viewToClip: [...camera.projectionMatrix.elements],
    layers: camera.layers.mask,
  };
}

export function resolve(
  props: AutoMovieRenderInspectionCamera.IResolveViewProps,
  cameras: IViewCameras,
): AutoMovieRenderInspectionCamera.IResolveViewResult {
  if (props.width <= 0 || props.height <= 0)
    throw new Error(
      `Inspection picture ${props.width} x ${props.height} is not a positive size`,
    );
  const aspect: number = props.width / props.height;
  const view: IAutoMovieInspectionView = props.view;

  // The film camera is drawn as it is.
  if (view.type === "film")
    return {
      camera: props.camera,
      record: resolveInspectionViewRecord(props.text, props.camera, props),
    };

  // A fixed camera and a subject's view are a position and a target.
  const own: ((seconds: number) => IAutoMovieRenderDrawView) | undefined =
    view.type === "named" ? props.views?.[view.name] : undefined;
  if (view.type === "fixed" || own !== undefined) {
    if (
      view.type === "named" &&
      (view.orthographic || view.follow || view.focus !== null)
    )
      throw new Error(
        `Inspection view "${props.text}" is the subject's own view, which takes no switch`,
      );
    const placed: IAutoMovieRenderDrawView =
      view.type === "fixed" ? view : own!(props.seconds);
    const up: IAutoMovieVector3 =
      view.type === "fixed" && view.up !== null
        ? view.up
        : { x: 0, y: 1, z: 0 };

    // A fixed orthographic camera: its scale as written, its clips a quarter and three and a half times the eye's distance, a fitted orthographic view's own clips.
    if (view.type === "fixed" && view.metresPerPixel !== null) {
      const distance: number = Math.hypot(
        placed.target.x - placed.position.x,
        placed.target.y - placed.position.y,
        placed.target.z - placed.position.z,
      );
      const half: number = (view.metresPerPixel * props.height) / 2;
      const camera: THREE.OrthographicCamera =
        (cameras.orthographic ??= new THREE.OrthographicCamera());
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
      camera.near = distance / 4;
      camera.far = distance * 3.5;
      camera.updateProjectionMatrix();
      aim(camera, placed.position, placed.target, up);
      return {
        camera,
        record: resolveInspectionViewRecord(
          props.text,
          camera,
          props,
          placed.target,
        ),
      };
    }
    const camera: THREE.PerspectiveCamera = perspectiveViewCamera(
      cameras,
      props.camera.fov,
      aspect,
      props.camera.near,
      props.camera.far,
    );
    aim(camera, placed.position, placed.target, up);
    return {
      camera,
      record: resolveInspectionViewRecord(
        props.text,
        camera,
        props,
        placed.target,
      ),
    };
  }

  // A named viewpoint is fitted to the bounds.
  const viewpoints: IAutoMovieRenderViewerViewpoint[] = AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints();
  const viewpoint: IAutoMovieRenderViewerViewpoint | undefined =
    viewpoints.find(
      (candidate: IAutoMovieRenderViewerViewpoint): boolean =>
        candidate.id === view.name,
    );
  if (viewpoint === undefined)
    throw new Error(
      `Inspection view "${props.text}" names no view; the names are ${[
        ...Object.keys(props.views ?? {}),
        ...viewpoints.map(
          (candidate: IAutoMovieRenderViewerViewpoint): string => candidate.id,
        ),
      ].join(", ")}, besides film and x,y,z:tx,ty,tz`,
    );
  if (props.bounds === null)
    throw new Error(
      `Inspection view "${props.text}" has nothing to frame: nothing is drawn`,
    );
  const up: IAutoMovieVector3 = upOf(viewpoint);
  if (!view.orthographic) {
    const pose: IAutoMovieRenderViewerSubjectPose = frameViewerSubject(
      props.bounds,
      viewpoint,
      { fovDeg: props.camera.fov, aspect },
    );
    const camera: THREE.PerspectiveCamera = perspectiveViewCamera(
      cameras,
      props.camera.fov,
      aspect,
      pose.near,
      pose.far,
    );
    aim(camera, pose.position, pose.target, up);
    return {
      camera,
      record: resolveInspectionViewRecord(
        props.text,
        camera,
        props,
        pose.target,
      ),
    };
  }

  // Orthographic: stand back along the direction, then fit the frame to the box's corners on the picture plane.
  const min: IAutoMovieVector3 = props.bounds.min;
  const max: IAutoMovieVector3 = props.bounds.max;
  const centre: THREE.Vector3 = new THREE.Vector3(
    (min.x + max.x) / 2,
    (min.y + max.y) / 2,
    (min.z + max.z) / 2,
  );
  const radius: number = Math.max(
    Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) / 2,
    FLOOR,
  );
  const azimuth: number = THREE.MathUtils.degToRad(viewpoint.azimuthDeg);
  const elevation: number = THREE.MathUtils.degToRad(viewpoint.elevationDeg);
  const direction: THREE.Vector3 = new THREE.Vector3(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation),
  );
  const camera: THREE.OrthographicCamera =
    (cameras.orthographic ??= new THREE.OrthographicCamera());
  camera.near = radius / 2;
  camera.far = radius * 7;
  aim(
    camera,
    {
      x: centre.x + direction.x * radius * 2,
      y: centre.y + direction.y * radius * 2,
      z: centre.z + direction.z * radius * 2,
    },
    { x: centre.x, y: centre.y, z: centre.z },
    up,
  );
  let half: number = FLOOR;
  const corner: THREE.Vector3 = new THREE.Vector3();
  for (let k: number = 0; k < 8; k++) {
    corner
      .set(
        (k & 1) === 0 ? min.x : max.x,
        (k & 2) === 0 ? min.y : max.y,
        (k & 4) === 0 ? min.z : max.z,
      )
      .applyMatrix4(camera.matrixWorldInverse);
    half = Math.max(half, Math.abs(corner.y), Math.abs(corner.x) / aspect);
  }
  half *= viewpoint.distanceFactor;
  camera.top = half;
  camera.bottom = -half;
  camera.right = half * aspect;
  camera.left = -half * aspect;
  camera.updateProjectionMatrix();
  return {
    camera,
    record: resolveInspectionViewRecord(props.text, camera, props, {
      x: centre.x,
      y: centre.y,
      z: centre.z,
    }),
  };
}
