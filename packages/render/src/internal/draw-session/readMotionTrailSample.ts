import type {
  IAutoMovieInspectionTrail,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { IInspectionTrailRead } from "../diagnostic-overlays/IInspectionTrailRead";
import type { IReadMotionTrailSampleSubject } from "./IReadMotionTrailSampleSubject";
import type { IRouteAdmission } from "./IRouteAdmission";
import { ROUTE_ADMISSION } from "./ROUTE_ADMISSION";
import { admitsRoute } from "./admitsRoute";
import { observeSupport } from "./observeSupport";
import { pointOf } from "./pointOf";
import { projectDrawPoint } from "./projectDrawPoint";

/** Read optional source facts and the selected native node without another pose solve. */
export function readMotionTrailSample(
  subject: IReadMotionTrailSampleSubject,
  query: IAutoMovieRenderMotionTrailSource.ISample,
  origin: THREE.Vector3,
  evidence:
    | (IAutoMovieRenderMotionTrailSource.IObservation & Partial<IRouteAdmission>)
    | undefined,
): IInspectionTrailRead {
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
      projection: projectDrawPoint(subject.camera, origin),
      ...(support === undefined ? {} : { support }),
    },
  };
}
