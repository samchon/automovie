import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryScenePointEvaluation,
} from "@automovie/interface";

import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";

/**
 * Qualify a proposed landmark in its retained camera gauge. Check positive
 * depth and maximum reprojection error in pixels for every registered
 * observation. Qualify the largest acute supporting ray angle in radians
 * against the configured parallax threshold. Return reasons for unsupported
 * observations or deficient geometry.
 */
export function evaluateRecoveryScenePoint(
  point: readonly [number, number, number],
  observations: readonly IAutoMovieRecoveryMapObservation[],
  poses: readonly (IAutoMovieRecoveryMapPose | null)[],
  charts: readonly Pick<
    IAutoMovieRecoveryCameraChartCreation.IResult,
    "matrix"
  >[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  observe?: ((norm: number) => void) | undefined,
): IAutoMovieRecoveryScenePointEvaluation {
  const reasons: Set<string> = new Set();
  const obsCount: number = observations.length;
  let duplicateViews: boolean = obsCount < 2;
  if (!duplicateViews) {
    if (obsCount <= 8) {
      outer: for (let i: number = 0; i < obsCount; i++) {
        const vi: number = observations[i]!.viewIndex;
        for (let j: number = i + 1; j < obsCount; j++) {
          if (observations[j]!.viewIndex === vi) {
            duplicateViews = true;
            break outer;
          }
        }
      }
    } else {
      const seen: Set<number> = new Set();
      for (let i: number = 0; i < obsCount; i++)
        seen.add(observations[i]!.viewIndex);
      duplicateViews = seen.size !== obsCount;
    }
  }
  if (duplicateViews) reasons.add("insufficient-distinct-observations");

  const dirViews: number[] = [];
  const dirX: number[] = [];
  const dirY: number[] = [];
  const dirZ: number[] = [];
  let maximumReprojectionPx: number = 0;
  let minimumDepth: number = Infinity;
  let projectedCount: number = 0;
  let reprojectionValid: boolean = true;
  const px0: number = point[0];
  const px1: number = point[1];
  const px2: number = point[2];
  for (let i: number = 0; i < obsCount; i++) {
    const observation: IAutoMovieRecoveryMapObservation = observations[i]!;
    const viewIndex: number = observation.viewIndex;
    const pose: IAutoMovieRecoveryMapPose | null | undefined = poses[viewIndex];
    const chart: (typeof charts)[number] | undefined = charts[viewIndex];
    if (!pose || !chart) {
      reasons.add("unregistered-observation");
      continue;
    }
    const projected: IAutoMovieRecoveryMapProjection | null =
      projectRecoveryMapPoint(pose, point, chart.matrix);
    if (projected === null) {
      reasons.add("nonpositive-depth");
      continue;
    }
    projectedCount += 1;
    if (projected.depth < minimumDepth) minimumDepth = projected.depth;
    const normPx: number = AutoMovieGeometryMath.hypot(
      projected.pixel[0] - observation.pixel[0],
      projected.pixel[1] - observation.pixel[1],
    );
    if (normPx >= 0 && normPx < Infinity) {
      if (normPx > maximumReprojectionPx) maximumReprojectionPx = normPx;
      observe?.(normPx);
    } else {
      reasons.add("reprojection-error");
      reprojectionValid = false;
    }
    const rot = pose.rotation;
    const nt0: number = -pose.translation[0];
    const nt1: number = -pose.translation[1];
    const nt2: number = -pose.translation[2];
    const cx: number = rot[0]! * nt0 + rot[3]! * nt1 + rot[6]! * nt2;
    const cy: number = rot[1]! * nt0 + rot[4]! * nt1 + rot[7]! * nt2;
    const cz: number = rot[2]! * nt0 + rot[5]! * nt1 + rot[8]! * nt2;
    const rx: number = px0 - cx;
    const ry: number = px1 - cy;
    const rz: number = px2 - cz;
    const norm: number = AutoMovieGeometryMath.hypot(rx, ry, rz);
    if (norm > 0 && norm < Infinity) {
      dirViews.push(viewIndex);
      dirX.push(rx / norm);
      dirY.push(ry / norm);
      dirZ.push(rz / norm);
    } else {
      reasons.add("unresolved-ray");
      continue;
    }
  }
  let angle: number = -Infinity;
  let supportingViews: [number, number] | null = null;
  const dirCount: number = dirViews.length;
  for (let first: number = 0; first < dirCount; first++) {
    const ax: number = dirX[first]!;
    const ay: number = dirY[first]!;
    const az: number = dirZ[first]!;
    for (let second: number = first + 1; second < dirCount; second++) {
      const bx: number = dirX[second]!;
      const by: number = dirY[second]!;
      const bz: number = dirZ[second]!;
      const cross: number = AutoMovieGeometryMath.hypot(
        ay * bz - az * by,
        az * bx - ax * bz,
        ax * by - ay * bx,
      );
      const acute: number = AutoMovieGeometryMath.atan2(
        cross,
        Math.abs(ax * bx + ay * by + az * bz),
      );
      if (acute >= 0 && acute < Infinity && acute > angle) {
        angle = acute;
        supportingViews = [dirViews[first]!, dirViews[second]!];
      }
    }
  }
  if (
    reprojectionValid &&
    maximumReprojectionPx >= 0 &&
    maximumReprojectionPx <= policy.maximumReprojectionErrorPx
  ) {
    // Reprojection error meets the configured gate.
  } else {
    reasons.add("reprojection-error");
  }
  if (angle >= 0 && angle >= policy.minimumPointParallaxRadians) {
    // Supporting ray parallax meets the configured gate.
  } else {
    reasons.add("low-point-parallax");
  }
  return {
    accepted: reasons.size === 0,
    reasons: [...reasons],
    maximumReprojectionPx:
      projectedCount > 0 &&
      reprojectionValid &&
      maximumReprojectionPx >= 0 &&
      maximumReprojectionPx < Infinity &&
      !reasons.has("nonpositive-depth") &&
      !reasons.has("unregistered-observation")
        ? maximumReprojectionPx
        : null,
    minimumDepth: minimumDepth > 0 && minimumDepth < Infinity ? minimumDepth : null,
    supportingViews,
    acuteParallaxRadians: angle >= 0 && angle < Infinity ? angle : null,
  };
}
