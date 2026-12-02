import { AutoMovieEngineCollision } from "@automovie/engine";
import type {
  IAutoMovieInspectionTrail,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspectionPath } from "../../scene/AutoMovieRenderInspectionPath";
import { AUTOMOVIE_PLACED_FRAME_TOLERANCE } from "../../scene/inspection/AUTOMOVIE_PLACED_FRAME_TOLERANCE";
import { MAXIMUM_INSPECTION_TRAIL_SAMPLES } from "../../scene/inspection/internal/MAXIMUM_INSPECTION_TRAIL_SAMPLES";
import { isAffineMatrix } from "../../scene/inspection/internal/isAffineMatrix";
import { readNativeRigidFrame } from "../../scene/inspection/internal/readNativeRigidFrame";
import type { sampleInspectionTrails } from "../../scene/inspection/internal/sampleInspectionTrails";
import type { IAutoMovieRenderMotionTrailSource } from "../IAutoMovieRenderMotionTrailSource";

/* Read optional source facts and the selected native node without another pose solve. */
export function readMotionTrailSample(
  subject: IReadMotionTrailSampleSubject,
  query: IAutoMovieRenderMotionTrailSource.ISample,
  origin: THREE.Vector3,
  evidence:
    | (IAutoMovieRenderMotionTrailSource.IObservation & Partial<IRouteAdmission>)
    | undefined,
): sampleInspectionTrails.IRead {
  const offered: IAutoMovieInspectionTrail.IAuthoredRoute | undefined =
    evidence?.route;
  const admission: IRouteAdmission[typeof ROUTE_ADMISSION] | undefined =
    evidence?.[ROUTE_ADMISSION];
  const route: IAutoMovieInspectionTrail.IAuthoredRoute | undefined =
    offered !== undefined &&
    (admission?.route === offered ? admission.valid : admitsRoute(offered))
      ? offered
      : undefined;
  const axis: IAutoMovieVector3 | undefined = evidence?.forwardAxis;
  const forward: THREE.Vector3 | undefined =
    axis === undefined
      ? undefined
      : new THREE.Vector3(axis.x, axis.y, axis.z).transformDirection(
          query.object.matrixWorld,
        );
  const phase: number | undefined = evidence?.phase;
  const frame = evidence?.baseline;
  const binding = evidence?.support;
  const compatibleRemount = evidence?.compatibleRemount;
  const support =
    binding === undefined ? undefined : observeSupport(subject.scene, binding);
  return {
    route,
    supportFrame: binding?.support,
    ...(compatibleRemount === undefined || compatibleRemount.role.trim() === ""
      ? {}
      : {
          compatibleRemount,
          ...(binding === undefined || support?.success !== true
            ? {}
            : { supportAnchor: pointOf(binding.anchor) }),
        }),
    sample: {
      time: query.time,
      entry: query.entry,
      ...(frame !== undefined && route !== undefined
        ? {
            baseline: {
              time: frame.time,
              position: pointOf(frame.position),
              yawDeg: frame.yawDeg,
              tangent: pointOf(frame.tangent),
            },
          }
        : {}),
      ...(phase !== undefined && phase >= 0 && phase < 1 ? { phase } : {}),
      ...(forward !== undefined && forward.lengthSq() > 0
        ? { forward: pointOf(forward) }
        : {}),
      projection: project(subject.camera, origin),
      ...(support === undefined ? {} : { support }),
    },
  };
}

const ROUTE_ADMISSION: unique symbol = Symbol(
  "automovieMotionTrailRouteAdmission",
);

interface IAdmittedRoute {
  readonly route: IAutoMovieInspectionTrail.IAuthoredRoute;
  readonly valid: boolean;
}

interface IRouteAdmission {
  readonly route: IAutoMovieInspectionTrail.IAuthoredRoute;
  readonly [ROUTE_ADMISSION]: IAdmittedRoute;
}

export namespace readMotionTrailSample {
  /* Bind admission to a fixed descriptor supplied by its producer. */
  export function prepareRoute(
    route: IAutoMovieInspectionTrail.IAuthoredRoute,
  ): IRouteAdmission {
    return { route, [ROUTE_ADMISSION]: { route, valid: admitsRoute(route) } };
  }
}

function admitsRoute(route: IAutoMovieInspectionTrail.IAuthoredRoute): boolean {
  return (
    route.id.trim() !== "" &&
    route.points.length >= 2 &&
    route.points.length <= MAXIMUM_INSPECTION_TRAIL_SAMPLES &&
    route.requestedSpeed > 0 &&
    route.effectiveSpeed > 0
  );
}

/* Use the delivery camera placed for this point, including its own clip depth. */
function project(
  camera: THREE.PerspectiveCamera,
  origin: THREE.Vector3,
): IAutoMovieInspectionTrail.IProjection {
  const clip: THREE.Vector4 = new THREE.Vector4(origin.x, origin.y, origin.z, 1)
    .applyMatrix4(camera.matrixWorldInverse)
    .applyMatrix4(camera.projectionMatrix);
  // The eye plane has no image point, and clip w is negative behind the eye.
  if (clip.w === 0) return { status: "unprojectable" };
  if (clip.w < 0) return { status: "behind" };
  const ndc: IAutoMovieVector3 = {
    x: clip.x / clip.w,
    y: clip.y / clip.w,
    z: clip.z / clip.w,
  };
  return {
    status:
      Math.abs(ndc.z) > 1
        ? "depth-clipped"
        : Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1
          ? "outside"
          : "in-frame",
    ndc,
  };
}

/* Read one author-bound socket and its displayed support frame from the same pose. */
function observeSupport(
  scene: THREE.Scene,
  binding: NonNullable<IAutoMovieRenderMotionTrailSource.IObservation["support"]>,
): IAutoMovieInspectionTrail.ISupport {
  const socket = placedMatrix(scene, binding.socket);
  const frame = readNativeRigidFrame(
    placedMatrix(scene, binding.support),
    AUTOMOVIE_PLACED_FRAME_TOLERANCE,
  );
  if (socket === undefined || frame === undefined) return { success: false };
  const observed: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    socket,
  );
  const result = AutoMovieEngineCollision.measurePlacedContact({
    kind: "support",
    path: "motion-trail-support",
    sample: { point: pointOf(observed), frame, anchor: binding.anchor },
    maxGap: 0,
    maxSlip: 0,
  });
  if (!result.success || result.kind !== "support") return { success: false };
  return {
    success: true,
    path: AutoMovieRenderInspectionPath.entityPathOf({
      root: scene,
      object: binding.support,
    }),
    local: result.local,
    gap: result.gap,
    slip: result.slip,
  };
}

function placedMatrix(
  scene: THREE.Scene,
  object: THREE.Object3D,
): THREE.Matrix4 | undefined {
  for (
    let parent: THREE.Object3D | null = object;
    parent !== null;
    parent = parent.parent
  )
    if (parent === scene)
      return isAffineMatrix(object.matrixWorld)
        ? object.matrixWorld
        : undefined;
  return undefined;
}

function pointOf(point: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: point.x, y: point.y, z: point.z };
}

interface IReadMotionTrailSampleSubject {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}
