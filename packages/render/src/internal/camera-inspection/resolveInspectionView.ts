import type {
  IAutoMovieInspectionView,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawView } from "../../draw/IAutoMovieRenderDrawView";
import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderViewerSubjectPose } from "../../scene/skeletal/IAutoMovieRenderViewerSubjectPose";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { INSPECTION_NAMED_VIEWPOINTS } from "./INSPECTION_NAMED_VIEWPOINTS";
import type { IBoxFit } from "./IBoxFit";
import type { IViewCameras } from "./IViewCameras";
import { aimInspectionCamera } from "./aimInspectionCamera";
import { findNamedViewpoint } from "./findNamedViewpoint";
import { fitBoxView } from "./fitBoxView";
import { frameViewerSubject } from "./frameViewerSubject";
import { orthographicViewClips } from "./orthographicViewClips";
import { perspectiveViewCamera } from "./perspectiveViewCamera";
import { resolveInspectionViewRecord } from "./resolveInspectionViewRecord";
import { sizeFramedBounds } from "./sizeFramedBounds";
import { upOf } from "./upOf";
import { viewpointDirection } from "./viewpointDirection";

/**
 * Resolve an inspection view to the camera that draws it and its record.
 *
 * The film view draws the delivery camera as it is. A fixed view or a
 * subject's own view stands at its position and looks at its target, with
 * perspective unless a fixed view gives a scale. A named viewpoint fits the
 * drawn bounds, in perspective through the framing owner or orthographically
 * around the box's projected corners.
 *
 * @param props The view, the delivery camera, the raster and the bounds.
 * @param cameras The session's reusable perspective and orthographic cameras.
 * @returns The camera to draw with and its record.
 * @throws When the raster is not positive, a subject's view takes a switch, a
 *   name matches no view, or a fitted view has nothing to frame.
 */
export function resolveInspectionView(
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
    view.type === "named" && view.from !== "viewpoint"
      ? props.views?.[view.name]
      : undefined;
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

    // A fixed orthographic camera: its scale as written, and unless it states its clips, those of a fitted orthographic view.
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
      const clips: { near: number; far: number } =
        view.clip ?? orthographicViewClips(distance);
      camera.near = clips.near;
      camera.far = clips.far;
      camera.updateProjectionMatrix();
      aimInspectionCamera(camera, placed.position, placed.target, up);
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
      (view.type === "fixed" ? view.clip?.near : undefined) ??
        props.camera.near,
      (view.type === "fixed" ? view.clip?.far : undefined) ?? props.camera.far,
    );
    aimInspectionCamera(camera, placed.position, placed.target, up);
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
  const viewpoint: IAutoMovieRenderViewerViewpoint | undefined =
    view.from === "scene" ? undefined : findNamedViewpoint(view.name);
  if (viewpoint === undefined)
    throw new Error(
      `Inspection view "${props.text}" names no view; the names are ${[
        ...Object.keys(props.views ?? {}),
        ...INSPECTION_NAMED_VIEWPOINTS.map(
          (candidate: IAutoMovieRenderViewerViewpoint): string => candidate.id,
        ),
      ].join(", ")}, besides film, az<degrees>-el<degrees> and x,y,z:tx,ty,tz`,
    );
  if (props.bounds === null)
    throw new Error(
      `Inspection view "${props.text}" has nothing to frame: nothing is drawn`,
    );
  const bounds: IAutoMovieRenderViewerSubjectBounds | null = sizeFramedBounds(
    props.bounds,
    props.camera,
  );
  if (bounds === null)
    throw new Error(
      `Inspection view "${props.text}" has no size to frame: it is one point at the film camera's eye`,
    );
  if (!view.orthographic) {
    const pose: IAutoMovieRenderViewerSubjectPose = frameViewerSubject(
      bounds,
      viewpoint,
      { fovDeg: props.camera.fov, aspect },
      props.camera.far,
    );
    const camera: THREE.PerspectiveCamera = perspectiveViewCamera(
      cameras,
      props.camera.fov,
      aspect,
      pose.near,
      pose.far,
    );
    aimInspectionCamera(camera, pose.position, pose.target, pose.up!);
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

  // Orthographic: the same corners on the picture plane.
  const centre: IAutoMovieVector3 = {
    x: (bounds.min.x + bounds.max.x) / 2,
    y: (bounds.min.y + bounds.max.y) / 2,
    z: (bounds.min.z + bounds.max.z) / 2,
  };
  const back: IAutoMovieVector3 = viewpointDirection(viewpoint);
  const up: IAutoMovieVector3 = upOf(viewpoint);
  const fit: IBoxFit = fitBoxView({
    halfExtent: {
      x: (bounds.max.x - bounds.min.x) / 2,
      y: (bounds.max.y - bounds.min.y) / 2,
      z: (bounds.max.z - bounds.min.z) / 2,
    },
    ...{ back, up, aspect },
    margin: viewpoint.distanceFactor,
    fovDeg: null,
    far: props.camera.far,
  });
  const camera: THREE.OrthographicCamera =
    (cameras.orthographic ??= new THREE.OrthographicCamera());
  camera.near = fit.near;
  camera.far = fit.far;
  camera.top = fit.half;
  camera.bottom = -fit.half;
  camera.right = fit.half * aspect;
  camera.left = -fit.half * aspect;
  camera.updateProjectionMatrix();
  aimInspectionCamera(
    camera,
    {
      x: centre.x + back.x * fit.distance,
      y: centre.y + back.y * fit.distance,
      z: centre.z + back.z * fit.distance,
    },
    centre,
    up,
  );
  return {
    camera,
    record: resolveInspectionViewRecord(props.text, camera, props, centre),
  };
}
