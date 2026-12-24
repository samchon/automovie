import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryOutwardIntervalOperations as Outward,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICenterOfMassEnclosureResult } from "./ICenterOfMassEnclosureResult";
import type { IPreparedMassModel } from "./IPreparedMassModel";

type Interval = Outward.IOutwardInterval;

const addI = Outward.addOutwardIntervals;
const mulI = Outward.multiplyOutwardIntervals;
const divI = Outward.divideOutwardIntervals;
const pt = Outward.pointOutwardInterval;
const enclose = Outward.encloseOutwardInterval;

const TWO: Interval = pt(2);
const ONE: Interval = pt(1);

/**
 * Compute the world centre of mass and its certified outward-rounded binary64
 * coordinate enclosures from a prepared mass model and posed skeleton bones.
 *
 * Follows Pinocchio (`stack-of-tasks/pinocchio@b4a22836a5`, BSD-2-Clause,
 * `include/pinocchio/src/algorithm/center-of-mass.hxx:16-54`) with outward
 * interval arithmetic (`AutoMovieGeometryOutwardIntervalOperations`).
 */
export function resolveCenterOfMassEnclosure(
  model: IPreparedMassModel,
  bones: IAutoMovieResolvedBones,
  root?: IAutoMovieRigidTransform,
): ICenterOfMassEnclosureResult {
  const segments = model.model.segments;
  if (segments.length === 0 || model.model.mass <= 0) {
    return {
      success: false,
      termination: "invalidInput",
      reason: "Mass model must contain positive total mass.",
    };
  }

  let nomMass: number = 0;
  let nomX: number = 0;
  let nomY: number = 0;
  let nomZ: number = 0;

  let massInt: Interval = pt(0);
  let sumX: Interval = pt(0);
  let sumY: Interval = pt(0);
  let sumZ: Interval = pt(0);

  const rootPos: IAutoMovieVector3 | undefined = root?.position;
  const rootRot: IAutoMovieQuaternion | undefined = root?.rotation;

  try {
    for (let i: number = 0; i < segments.length; ++i) {
      const seg = segments[i]!;
      const bone: IAutoMovieResolvedBone | undefined = bones[Index[seg.bone]];
      if (bone === undefined) {
        return {
          success: false,
          termination: "missingEvidence",
          reason: `Missing posed bone frame for mass segment ${seg.bone}.`,
        };
      }
      const m: number = seg.mass;
      if (m === 0) continue;

      const worldPos: IAutoMovieVector3 =
        rootPos !== undefined && rootRot !== undefined
          ? V.add(rootPos, Q.rotateVector(rootRot, bone.worldPosition))
          : bone.worldPosition;
      const worldRot: IAutoMovieQuaternion =
        rootRot !== undefined
          ? Q.multiply(rootRot, bone.worldRotation)
          : bone.worldRotation;

      const nomPt: IAutoMovieVector3 = V.add(
        worldPos,
        Q.rotateVector(worldRot, seg.point),
      );
      nomMass += m;
      nomX += m * nomPt.x;
      nomY += m * nomPt.y;
      nomZ += m * nomPt.z;

      const [bRotX, bRotY, bRotZ] = rotatePointInterval(
        bone.worldRotation,
        seg.point,
      );
      let wxInt: Interval = addI(pt(bone.worldPosition.x), bRotX);
      let wyInt: Interval = addI(pt(bone.worldPosition.y), bRotY);
      let wzInt: Interval = addI(pt(bone.worldPosition.z), bRotZ);
      if (rootPos !== undefined && rootRot !== undefined) {
        // Compose bone-space enclosure directly through rootRot without nominal Q.multiply rounding.
        const [rRotX, rRotY, rRotZ] = rotateIntervalVector(
          rootRot,
          wxInt,
          wyInt,
          wzInt,
        );
        wxInt = addI(pt(rootPos.x), rRotX);
        wyInt = addI(pt(rootPos.y), rRotY);
        wzInt = addI(pt(rootPos.z), rRotZ);
      }

      const mInt: Interval = pt(m);
      massInt = addI(massInt, mInt);
      sumX = addI(sumX, mulI(mInt, wxInt));
      sumY = addI(sumY, mulI(mInt, wyInt));
      sumZ = addI(sumZ, mulI(mInt, wzInt));
    }

    if (nomMass <= 0 || massInt[0] <= 0) {
      return {
        success: false,
        termination: "invalidInput",
        reason: "Total segment mass must be strictly positive.",
      };
    }

    const cx: number = nomX / nomMass;
    const cy: number = nomY / nomMass;
    const cz: number = nomZ / nomMass;
    // Detect the moment division's own arithmetic overflow.
    if (
      Math3.overflowsBinary64(cx) ||
      Math3.overflowsBinary64(cy) ||
      Math3.overflowsBinary64(cz)
    ) {
      return {
        success: false,
        termination: "nonfinite",
        reason: "Centre of mass overflowed binary64.",
      };
    }

    const rawX: Interval = divI(sumX, massInt);
    const rawY: Interval = divI(sumY, massInt);
    const rawZ: Interval = divI(sumZ, massInt);
    const x: Interval = enclose(Math.min(rawX[0], cx), Math.max(rawX[1], cx));
    const y: Interval = enclose(Math.min(rawY[0], cy), Math.max(rawY[1], cy));
    const z: Interval = enclose(Math.min(rawZ[0], cz), Math.max(rawZ[1], cz));

    return {
      success: true,
      value: {
        center: { x: cx, y: cy, z: cz },
        x,
        y,
        z,
        mass: nomMass,
      },
    };
  } catch {
    return {
      success: false,
      termination: "nonfinite",
      reason: "Centre-of-mass enclosure arithmetic overflowed binary64.",
    };
  }
}

function negI(a: Interval): Interval {
  return enclose(-a[1], -a[0]);
}

function subI(a: Interval, b: Interval): Interval {
  return addI(a, negI(b));
}

function rotateIntervalVector(
  q: IAutoMovieQuaternion,
  px: Interval,
  py: Interval,
  pz: Interval,
): readonly [Interval, Interval, Interval] {
  const qx: Interval = pt(q.x);
  const qy: Interval = pt(q.y);
  const qz: Interval = pt(q.z);
  const qw: Interval = pt(q.w);

  const xx: Interval = mulI(qx, qx);
  const yy: Interval = mulI(qy, qy);
  const zz: Interval = mulI(qz, qz);
  const xy: Interval = mulI(qx, qy);
  const xz: Interval = mulI(qx, qz);
  const yz: Interval = mulI(qy, qz);
  const wx: Interval = mulI(qw, qx);
  const wy: Interval = mulI(qw, qy);
  const wz: Interval = mulI(qw, qz);

  const r00: Interval = subI(ONE, mulI(TWO, addI(yy, zz)));
  const r01: Interval = mulI(TWO, subI(xy, wz));
  const r02: Interval = mulI(TWO, addI(xz, wy));

  const r10: Interval = mulI(TWO, addI(xy, wz));
  const r11: Interval = subI(ONE, mulI(TWO, addI(xx, zz)));
  const r12: Interval = mulI(TWO, subI(yz, wx));

  const r20: Interval = mulI(TWO, subI(xz, wy));
  const r21: Interval = mulI(TWO, addI(yz, wx));
  const r22: Interval = subI(ONE, mulI(TWO, addI(xx, yy)));

  return [
    addI(addI(mulI(r00, px), mulI(r01, py)), mulI(r02, pz)),
    addI(addI(mulI(r10, px), mulI(r11, py)), mulI(r12, pz)),
    addI(addI(mulI(r20, px), mulI(r21, py)), mulI(r22, pz)),
  ];
}

function rotatePointInterval(
  q: IAutoMovieQuaternion,
  p: IAutoMovieVector3,
): readonly [Interval, Interval, Interval] {
  return rotateIntervalVector(q, pt(p.x), pt(p.y), pt(p.z));
}
