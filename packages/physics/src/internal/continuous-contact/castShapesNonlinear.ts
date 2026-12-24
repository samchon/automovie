import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ICastShapesNonlinearProps } from "./ICastShapesNonlinearProps";
import type { ICastShapesNonlinearResult } from "./ICastShapesNonlinearResult";
import type { INonlinearRigidMotion } from "./INonlinearRigidMotion";

/**
 * Rotational nonlinear shape casting between two convex support-map shapes
 * with larger-radius local-frame selection and `directional` grazing-separation
 * handling.
 *
 * Adapted from `dimforge/parry@b3c3584ce9`
 * `src/query/nonlinear_shape_cast/nonlinear_shape_cast_support_map_support_map.rs:14-507`
 * (Apache-2.0 License).
 */
export function castShapesNonlinear(
  props: ICastShapesNonlinearProps,
): ICastShapesNonlinearResult {
  if (props.radius1 >= props.radius2) {
    return computeToi(props);
  }

  // Express separating axes in the larger-radius shape's local frame for
  // better rotational conditioning, then swap witness/normal back.
  const swapped: ICastShapesNonlinearResult = computeToi({
    motion1: props.motion2,
    radius1: props.radius2,
    support1: props.support2,
    motion2: props.motion1,
    radius2: props.radius1,
    support2: props.support1,
    queryContact: (pos21: Frame) => {
      const pos12: Frame = Rigid.prepareRelative(pos21)({
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      });
      const res = props.queryContact(pos12);
      const normal2: Vector = Q.rotateVector(
        Q.inverse(pos12.rotation),
        V.scale(res.normal1, -1),
      );
      return {
        intersecting: res.intersecting,
        distance: res.distance,
        point1: res.point2,
        point2: res.point1,
        normal1: normal2,
      };
    },
    startTime: props.startTime,
    endTime: props.endTime,
    mode: props.mode,
    maxIterations: props.maxIterations,
    tolerance: props.tolerance,
  });

  if (swapped.status !== "hit") return swapped;
  return {
    status: "hit",
    toi: swapped.toi,
    witness1: swapped.witness2,
    witness2: swapped.witness1,
    normal1: swapped.normal2,
    normal2: swapped.normal1,
    iterations: swapped.iterations,
  };
}
const DEFAULT_MAX_ITERATIONS = 64;
const DEFAULT_TOLERANCE = 1e-6;

const MAX_BISECT_ITERATIONS = 64;

interface IBisectRange {
  minT: number;
  currT: number;
  maxT: number;
}

function relativeTransform(pos1: Frame, pos2: Frame): Frame {
  return Rigid.prepareRelative(pos1)(pos2);
}

function supportInFrame1(
  pos12: Frame,
  support2: (localDir: Vector) => Vector,
  dir1: Vector,
): Vector {
  const dir2: Vector = Q.rotateVector(Q.inverse(pos12.rotation), dir1);
  const pt2: Vector = support2(dir2);
  return Rigid.preparePoint(pos12)(pt2);
}

function bisectSeparatingAxis(
  initialDist: number,
  motion1: INonlinearRigidMotion,
  support1: (localDir: Vector) => Vector,
  motion2: INonlinearRigidMotion,
  support2: (localDir: Vector) => Vector,
  normal1AtCurr: Vector,
  range: IBisectRange,
  tol: number,
): { readonly range: IBisectRange; readonly niter: number } {
  const pos1Init: Frame = motion1.positionAt(range.currT);
  const worldNormal1: Vector = Q.rotateVector(pos1Init.rotation, normal1AtCurr);
  let dist: number = initialDist;
  let niter: number = 0;

  while (niter < MAX_BISECT_ITERATIONS) {
    if (dist < 0) {
      range.maxT = range.currT;
      range.currT = (range.minT + range.currT) * 0.5;
    } else if (dist > tol) {
      range.minT = range.currT;
      range.currT = (range.currT + range.maxT) * 0.5;
    } else {
      break;
    }

    if (range.maxT - range.minT < tol) {
      range.currT = range.maxT;
      break;
    }

    const pos1: Frame = motion1.positionAt(range.currT);
    const pos2: Frame = motion2.positionAt(range.currT);
    const pos12: Frame = relativeTransform(pos1, pos2);
    const localNormal1: Vector = Q.rotateVector(
      Q.inverse(pos1.rotation),
      worldNormal1,
    );
    const pt1: Vector = support1(localNormal1);
    const pt2: Vector = supportInFrame1(
      pos12,
      support2,
      V.scale(localNormal1, -1),
    );
    dist = V.dot(V.subtract(pt2, pt1), localNormal1);
    ++niter;
  }

  return { range, niter };
}

function handleStartPenetrationDirectional(
  props: ICastShapesNonlinearProps,
  sumLinearThickness: number,
  maxAngularThickness: number,
  tol: number,
  outerIterations: number,
): ICastShapesNonlinearResult {
  const { motion1, motion2, support1, support2, queryContact, startTime, endTime } = props;
  const dangvel: number = V.length(
    V.subtract(motion2.angularVelocity, motion1.angularVelocity),
  );
  const dlinvel: number = V.length(
    V.subtract(motion2.linearVelocity, motion1.linearVelocity),
  );
  const linearTimeInc: number = dlinvel > 0
    ? sumLinearThickness / dlinvel
    : endTime - startTime;
  const angularInc: number = Math.max(0, Math.PI - maxAngularThickness);
  const angularTimeInc: number = dangvel > 0
    ? angularInc / dangvel
    : endTime - startTime;
  let timeIncrement: number = Math.min(
    angularTimeInc,
    linearTimeInc,
    (endTime - startTime) / 10,
  );
  if (timeIncrement <= 0) timeIncrement = endTime - startTime;

  let nextTime: number = startTime;
  let steps: number = 0;
  const maxSteps: number = props.maxIterations ?? DEFAULT_MAX_ITERATIONS;

  while (nextTime < endTime && steps < maxSteps) {
    ++steps;
    const pos1: Frame = motion1.positionAt(nextTime);
    const pos2: Frame = motion2.positionAt(nextTime);
    const pos12: Frame = relativeTransform(pos1, pos2);
    const contact = queryContact(pos12);

    const r1: Vector = V.subtract(contact.point1, motion1.localCenter);
    const r2: Vector = V.subtract(contact.point2, motion2.localCenter);
    const vel1: Vector = V.add(
      motion1.linearVelocity,
      V.cross(motion1.angularVelocity, Q.rotateVector(pos1.rotation, r1)),
    );
    const vel2: Vector = V.add(
      motion2.linearVelocity,
      V.cross(motion2.angularVelocity, Q.rotateVector(pos2.rotation, r2)),
    );
    const vel12: Vector = V.subtract(vel2, vel1);
    const worldNormal1: Vector = Q.rotateVector(pos1.rotation, contact.normal1);
    const closingVel: number = -V.dot(vel12, worldNormal1);
    const threshold: number = contact.distance <= 0
      ? sumLinearThickness
      : contact.distance + sumLinearThickness;

    if (closingVel * (endTime - nextTime) > threshold) {
      let toi: number = nextTime;
      if (contact.distance > 0) {
        const res = bisectSeparatingAxis(
          contact.distance,
          motion1,
          support1,
          motion2,
          support2,
          contact.normal1,
          { minT: nextTime, currT: nextTime, maxT: endTime },
          tol,
        );
        toi = res.range.currT;
      } else if (nextTime > startTime) {
        const const1 = (): Vector => contact.point1;
        const const2 = (): Vector => contact.point2;
        const res = bisectSeparatingAxis(
          contact.distance,
          motion1,
          const1,
          motion2,
          const2,
          contact.normal1,
          { minT: startTime, currT: nextTime, maxT: nextTime },
          tol,
        );
        toi = res.range.currT;
      }
      const normal2: Vector = Q.rotateVector(
        Q.inverse(pos12.rotation),
        V.scale(contact.normal1, -1),
      );
      return {
        status: "hit",
        toi,
        witness1: contact.point1,
        witness2: contact.point2,
        normal1: contact.normal1,
        normal2,
        iterations: outerIterations + steps,
      };
    }

    if (dangvel <= 0) {
      return { status: "clear", iterations: outerIterations + steps };
    }
    nextTime += timeIncrement;
  }

  return { status: "clear", iterations: outerIterations + steps };
}

function computeToi(
  props: ICastShapesNonlinearProps,
): ICastShapesNonlinearResult {
  const { motion1, motion2, support1, support2, queryContact, startTime, endTime } = props;
  if (endTime <= startTime) return { status: "clear", iterations: 0 };

  const maxIterations: number = props.maxIterations ?? DEFAULT_MAX_ITERATIONS;
  const tol: number = props.tolerance ?? DEFAULT_TOLERANCE;
  const mode = props.mode ?? { type: "stopAtPenetration" as const };

  let prevMinT: number = startTime;
  let currT: number = startTime;
  let witness1: Vector = { x: 0, y: 0, z: 0 };
  let witness2: Vector = { x: 0, y: 0, z: 0 };
  let normal1: Vector = { x: 1, y: 0, z: 0 };
  let normal2: Vector = { x: -1, y: 0, z: 0 };
  let hitAtStart: boolean = false;
  let converged: boolean = false;
  let iterations: number = 0;

  while (iterations < maxIterations) {
    ++iterations;
    const pos1: Frame = motion1.positionAt(currT);
    const pos2: Frame = motion2.positionAt(currT);
    const pos12: Frame = relativeTransform(pos1, pos2);
    const contact = queryContact(pos12);

    if (contact.intersecting || contact.distance <= tol) {
      witness1 = contact.point1;
      witness2 = contact.point2;
      normal1 = contact.normal1;
      normal2 =
        Q.rotateVector(Q.inverse(pos12.rotation), V.scale(contact.normal1, -1));
      hitAtStart = currT - startTime < 1e-5;
      converged = true;
      break;
    }

    witness1 = contact.point1;
    witness2 = contact.point2;
    normal1 = contact.normal1;
    normal2 =
      Q.rotateVector(Q.inverse(pos12.rotation), V.scale(contact.normal1, -1));

    const bisected = bisectSeparatingAxis(
      contact.distance,
      motion1,
      support1,
      motion2,
      support2,
      normal1,
      { minT: currT, currT, maxT: endTime },
      tol,
    );
    currT = bisected.range.currT;

    if (bisected.range.minT - prevMinT < tol) {
      if (bisected.range.maxT === endTime) {
        const endPos1: Frame = motion1.positionAt(endTime);
        const endPos2: Frame = motion2.positionAt(endTime);
        const endPos12: Frame = relativeTransform(endPos1, endPos2);
        const worldNormal: Vector = Q.rotateVector(pos1.rotation, normal1);
        const endLocalNormal1: Vector = Q.rotateVector(
          Q.inverse(endPos1.rotation),
          worldNormal,
        );
        const pt1: Vector = support1(endLocalNormal1);
        const pt2: Vector = supportInFrame1(
          endPos12,
          support2,
          V.scale(endLocalNormal1, -1),
        );
        if (V.dot(V.subtract(pt2, pt1), endLocalNormal1) > 0) {
          return { status: "clear", iterations };
        }
      }
      converged = true;
      break;
    }

    prevMinT = bisected.range.minT;
    if (bisected.niter === 0) {
      converged = true;
      break;
    }
  }

  if (!converged) {
    return {
      status: "undecided",
      iterations,
      verdict: {
        type: "undecided",
        representation: "proxy",
        reason: `Rotational nonlinear shape cast exhausted ${maxIterations} iterations at t = ${currT} s.`,
        termination: "exhausted",
        witness: {
          filmSecond: currT,
          task: "castShapesNonlinear",
          measured: endTime - currT,
          bound: tol,
          unit: "s",
          signedSlack: tol - (endTime - currT),
          iterations,
        },
      },
    };
  }

  if (mode.type === "directional" && (hitAtStart || currT - startTime < 1e-5)) {
    return handleStartPenetrationDirectional(
      props,
      mode.sumLinearThickness,
      mode.maxAngularThickness,
      tol,
      iterations,
    );
  }

  return {
    status: "hit",
    toi: currT,
    witness1,
    witness2,
    normal1,
    normal2,
    iterations,
  };
}
