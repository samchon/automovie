import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { isFixedCurve } from "../influence/isFixedCurve";
import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { placeMove } from "./placeMove";
import { prepareArc } from "./prepareArc";
import { readGap } from "./readGap";
import { writeRoot } from "./writeRoot";

/**
 * Follow a straight slide or roll to the next change of kind on a fixed flat box face (level or tilted).
 *
 * On a level face, sliding from zero spin removes speed at μg and slip at μg(1 + mr²/I),
 * while pure rolling slows the centre at gd/(r(1 + I/(mr²))). On a tilted constant-slope
 * face with normal `n`, tangential gravity `g_t = g - (g·n)n`, and normal load `-g·n > 0`,
 * straight-line pure rolling along `g_t` accelerates at `(g_t - (-g·n)d/r) / (1 + I/(mr²))`
 * when static friction holds, and straight-line sliding accelerates at `g_t - μ(-g·n)`.
 * Check the supported endpoint, since free fall can pass through the box.
 *
 * @returns The exact stretch, or null to follow the surface one picture at a time.
 */
export function rollOnLevel(
  given: IFlightCase,
  solid: number,
  state: Float64Array,
  start: number,
  end: number,
  still: number,
  inertia: number,
  sliding: number,
): { readonly kind: "slides" | "rolls"; readonly touch: IFlightTouch; readonly way: IFlightWay } | null {
  const { body, gravity, mass, distance, angle } = given;
  const floor = given.solids[solid]!;
  const box = floor.solid;
  if (box.kind !== "box" || given.outside || given.sway?.some((rate) => rate !== 0) ||
    !given.equal || !isFixedCurve(floor.attitude)) return null;
  const fixedPlace: boolean = isFixedCurve(floor.place);
  let beltVx: number = 0;
  let beltVy: number = 0;
  let beltVz: number = 0;
  if (!fixedPlace) {
    const linear = readConstantVelocity(floor.place, start, end);
    if (!linear) return null;
    ({ vx: beltVx, vy: beltVy, vz: beltVz } = linear);
    if (beltVy !== 0) return null;
  }
  if (end - start <= PICTURE) return null;
  // walkFlight sweeps the resulting arc against every other candidate
  // and ends it at the first meeting.
  const frame = new Float64Array(7);
  placeMove(floor, start, frame, 0);
  const { rotation, position } = box.transform;
  const radius = given.ball!;
  const { halfExtents } = box;
  const share = inertia / (mass * radius * radius);

  // Fast exact path for an axis-aligned level face (stationary or uniformly translating) under vertical gravity.
  const isAxisAligned: boolean =
    frame[3] === 0 && frame[4] === 0 && frame[5] === 0 &&
    rotation.x === 0 && rotation.y === 0 && rotation.z === 0;
  if (isAxisAligned && gravity.x === 0 && gravity.z === 0) {
    if (state[8] !== 0 || state[11] !== 0) return null;
    const onFace = (at: Float64Array, elapsed: number): boolean =>
      Math.abs(at[0]! - (frame[0]! + beltVx * elapsed) - position.x) + distance < halfExtents.x &&
      Math.abs(at[2]! - (frame[2]! + beltVz * elapsed) - position.z) + distance < halfExtents.z &&
      Math.abs(at[1]! - frame[1]! - position.y - halfExtents.y - radius) <= distance;
    const vx = state[7]! - beltVx;
    const vz = state[9]! - beltVz;
    const speed = Math.sqrt(vx * vx + vz * vz);
    const supported = speed > still && gravity.y < 0 && onFace(state, 0);
    if (!supported) return null;
    const slides = state[10] === 0 && state[12] === 0;
    if (!slides) {
      const sx = vx + radius * state[12]!;
      const sz = vz - radius * state[10]!;
      const slip = Math.sqrt(sx * sx + sz * sz);
      const rolls = slip <= still && slip * (end - start) <= radius * angle &&
        vx * state[10]! + vz * state[12]! === 0;
      if (!rolls) return null;
    }
    const loss = -gravity.y *
      (slides ? sliding : floor.rolling / (radius * (1 + share)));
    const rate = slides ? loss * (1 + 1 / share) : loss;
    const duration = rate === 0
      ? end - start
      : Math.min(end - start, speed / rate);
    const to = duration === end - start ? end : Math.min(start + duration, end);
    const long = to - start > PICTURE;
    if (!long) return null;
    const ax = -loss * (vx / speed);
    const az = -loss * (vz / speed);
    const turn = slides ? -1 / (share * radius) : 1 / radius;
    const way = prepareArc({
      state,
      start,
      end: to,
      pull: [ax, 0, az],
      twist: [az * turn, 0, -ax * turn],
    });
    const last = new Float64Array(STATE);
    way.read(to, last);
    if (!onFace(last, to - start)) return null;
    const touch = readGap(
      given,
      writeRoot(body, to, last, 1),
      solid,
      to,
    );
    if (touch.normal[1] === 1 && Math.abs(touch.gap) <= distance)
      return {
        kind: slides ? "slides" : "rolls",
        touch,
        // Keep the original sampling bound for a turn with angular acceleration.
        way: loss === 0 ? way : { ...way, step: PICTURE },
      };
    return null;
  }
  if (!fixedPlace) return null;

  // General stationary flat box face (tilted ramp or arbitrary constant gravity direction).
  const frameRot = new Float64Array(9);
  writeAttitude(frame[3]!, frame[4]!, frame[5]!, frame[6]!, frameRot, 0);
  const cx: number =
    frame[0]! + frameRot[0]! * position.x + frameRot[1]! * position.y + frameRot[2]! * position.z;
  const cy: number =
    frame[1]! + frameRot[3]! * position.x + frameRot[4]! * position.y + frameRot[5]! * position.z;
  const cz: number =
    frame[2]! + frameRot[6]! * position.x + frameRot[7]! * position.y + frameRot[8]! * position.z;
  // Compose world quaternion q = q_frame * q_box.
  const fx: number = frame[3]!;
  const fy: number = frame[4]!;
  const fz: number = frame[5]!;
  const fw: number = frame[6]!;
  const bx: number = rotation.x;
  const by: number = rotation.y;
  const bz: number = rotation.z;
  const bw: number = rotation.w;
  const qx: number = fw * bx + fx * bw + fy * bz - fz * by;
  const qy: number = fw * by - fx * bz + fy * bw + fz * bx;
  const qz: number = fw * bz + fx * by - fy * bx + fz * bw;
  const qw: number = fw * bw - fx * bx - fy * by - fz * bz;
  const rot = new Float64Array(9);
  writeAttitude(qx, qy, qz, qw, rot, 0);
  const extents: readonly [number, number, number] = [
    halfExtents.x,
    halfExtents.y,
    halfExtents.z,
  ];
  const localPos = (at: Float64Array): readonly [number, number, number] => {
    const dx: number = at[0]! - cx;
    const dy: number = at[1]! - cy;
    const dz: number = at[2]! - cz;
    return [
      rot[0]! * dx + rot[3]! * dy + rot[6]! * dz,
      rot[1]! * dx + rot[4]! * dy + rot[7]! * dz,
      rot[2]! * dx + rot[5]! * dy + rot[8]! * dz,
    ];
  };
  const l0 = localPos(state);
  let faceAxis: number = -1;
  let faceSign: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const a1: number = (axis + 1) % 3;
    const a2: number = (axis + 2) % 3;
    if (
      Math.abs(Math.abs(l0[axis]!) - extents[axis]! - radius) <= distance &&
      Math.abs(l0[a1]!) + distance < extents[a1]! &&
      Math.abs(l0[a2]!) + distance < extents[a2]!
    ) {
      faceAxis = axis;
      faceSign = l0[axis]! >= 0 ? 1 : -1;
      break;
    }
  }
  if (faceAxis < 0) return null;
  const onTiltedFace = (at: Float64Array): boolean => {
    const l = localPos(at);
    const a1: number = (faceAxis + 1) % 3;
    const a2: number = (faceAxis + 2) % 3;
    return (
      Math.abs(faceSign * l[faceAxis]! - extents[faceAxis]! - radius) <= distance &&
      Math.abs(l[a1]!) + distance < extents[a1]! &&
      Math.abs(l[a2]!) + distance < extents[a2]!
    );
  };
  const nx: number = faceSign * rot[faceAxis]!;
  const ny: number = faceSign * rot[3 + faceAxis]!;
  const nz: number = faceSign * rot[6 + faceAxis]!;
  const gn: number = gravity.x * nx + gravity.y * ny + gravity.z * nz;
  if (gn >= 0) return null;
  const gNormal: number = -gn;
  const gtx: number = gravity.x - gn * nx;
  const gty: number = gravity.y - gn * ny;
  const gtz: number = gravity.z - gn * nz;
  const gtMag: number = Math.sqrt(gtx * gtx + gty * gty + gtz * gtz);

  const vx: number = state[7]!;
  const vy: number = state[8]!;
  const vz: number = state[9]!;
  const wx: number = state[10]!;
  const wy: number = state[11]!;
  const wz: number = state[12]!;
  const vn: number = vx * nx + vy * ny + vz * nz;
  const wn: number = wx * nx + wy * ny + wz * nz;
  const vtx: number = vx - vn * nx;
  const vty: number = vy - vn * ny;
  const vtz: number = vz - vn * nz;
  const speed: number = Math.sqrt(vtx * vtx + vty * vty + vtz * vtz);
  const wMag: number = Math.sqrt(wx * wx + wy * wy + wz * wz);
  if (Math.abs(vn) > 1e-9 * (1 + speed) || Math.abs(wn) > 1e-9 * (1 + wMag))
    return null;

  // Slip velocity of the lowest point: v_t + ω × (-r n).
  const sx: number = vtx - radius * (wy * nz - wz * ny);
  const sy: number = vty - radius * (wz * nx - wx * nz);
  const sz: number = vtz - radius * (wx * ny - wy * nx);
  const slip: number = Math.sqrt(sx * sx + sy * sy + sz * sz);
  const response = floor.response as AutoMoviePhysicsImpact.IResponse;

  let kind: "slides" | "rolls";
  let ux: number;
  let uy: number;
  let uz: number;
  let aAlong: number;
  let alphaMag: number;
  let duration: number;

  const isRolling: boolean =
    slip <= still &&
    slip * (end - start) <= radius * angle &&
    Math.abs(vtx * wx + vty * wy + vtz * wz) <= 1e-9 * (1 + speed * wMag);
  if (isRolling) {
    if (speed > still) {
      ux = vtx / speed;
      uy = vty / speed;
      uz = vtz / speed;
    } else if (gtMag > 0) {
      ux = gtx / gtMag;
      uy = gty / gtMag;
      uz = gtz / gtMag;
    } else {
      return null;
    }
    const gAlong: number = gtx * ux + gty * uy + gtz * uz;
    const gPerpX: number = gtx - gAlong * ux;
    const gPerpY: number = gty - gAlong * uy;
    const gPerpZ: number = gtz - gAlong * uz;
    if (gPerpX * gPerpX + gPerpY * gPerpY + gPerpZ * gPerpZ > 1e-18 * gNormal * gNormal)
      return null;
    const rResist: number = (gNormal * floor.rolling) / radius;
    if (speed <= still && gAlong <= rResist) return null;
    aAlong = (gAlong - rResist) / (1 + share);
    const fNeeded: number = Math.abs(share * aAlong + rResist);
    if (fNeeded > response.friction * gNormal) {
      // Static friction cannot sustain pure roll from rest; allow sliding check below if at rest.
      if (speed > still || wMag > 0) return null;
      const dsDt: number = gAlong - sliding * gNormal * (1 + 1 / share);
      if (gAlong <= sliding * gNormal || dsDt <= 0) return null;
      kind = "slides";
      aAlong = gAlong - sliding * gNormal;
      alphaMag = (sliding * gNormal) / (share * radius);
      duration = end - start;
    } else {
      kind = "rolls";
      alphaMag = aAlong / radius;
      duration =
        speed > still && aAlong < 0
          ? Math.min(end - start, speed / -aAlong)
          : end - start;
    }
  } else if (wMag === 0 && slip > still) {
    ux = sx / slip;
    uy = sy / slip;
    uz = sz / slip;
    const gAlong: number = gtx * ux + gty * uy + gtz * uz;
    const gPerpX: number = gtx - gAlong * ux;
    const gPerpY: number = gty - gAlong * uy;
    const gPerpZ: number = gtz - gAlong * uz;
    if (gPerpX * gPerpX + gPerpY * gPerpY + gPerpZ * gPerpZ > 1e-18 * gNormal * gNormal)
      return null;
    kind = "slides";
    aAlong = gAlong - sliding * gNormal;
    alphaMag = (sliding * gNormal) / (share * radius);
    const dsDt: number = gAlong - sliding * gNormal * (1 + 1 / share);
    duration = dsDt < 0 ? Math.min(end - start, slip / -dsDt) : end - start;
  } else {
    return null;
  }

  const to: number =
    duration === end - start ? end : Math.min(start + duration, end);
  if (to - start <= PICTURE) return null;
  // Angular acceleration axis is n × u.
  const kax: number = ny * uz - nz * uy;
  const kay: number = nz * ux - nx * uz;
  const kaz: number = nx * uy - ny * ux;
  const way = prepareArc({
    state,
    start,
    end: to,
    pull: [aAlong * ux, aAlong * uy, aAlong * uz],
    twist: [alphaMag * kax, alphaMag * kay, alphaMag * kaz],
  });
  const last = new Float64Array(STATE);
  way.read(to, last);
  if (!onTiltedFace(last)) return null;
  const touch = readGap(
    given,
    writeRoot(body, to, last, 1),
    solid,
    to,
  );
  const normalDot: number =
    touch.normal[0]! * nx + touch.normal[1]! * ny + touch.normal[2]! * nz;
  if (normalDot >= 1 - 1e-9 && Math.abs(touch.gap) <= distance)
    return {
      kind,
      touch,
      way: alphaMag === 0 ? way : { ...way, step: PICTURE },
    };
  return null;
}

/**
 * Read a single uninterrupted constant linear velocity covering `[start, end]`,
 * or `null` if the piece accelerates, ends before `end`, or jumps at `end` (e.g. a terminal step).
 */
function readConstantVelocity(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
): { readonly vx: number; readonly vy: number; readonly vz: number } | null {
  if (curve.width !== 3) return null;
  const located = Cubic.locateCurvePiece(curve.times, start, "right", curve.repeats?.count);
  if (located.outside) {
    // Only constant over [start, end] if strictly before the first knot or at/past the final knot.
    if (start < curve.times[0]!) return end < curve.times[0]! ? { vx: 0, vy: 0, vz: 0 } : null;
    return { vx: 0, vy: 0, vz: 0 };
  }
  const { piece, pass } = located;
  const pieceEnd: number = Cubic.curveKnotSecond(curve.times, piece + 1, pass);
  if (pieceEnd < end) return null;
  const { coefficients } = curve;
  for (let axis: number = 0; axis < 3; ++axis) {
    const base: number = 4 * (3 * piece + axis);
    if (coefficients[base + 2] !== 0 || coefficients[base + 3] !== 0) return null;
  }
  const vx: number = coefficients[4 * (3 * piece) + 1]!;
  const vy: number = coefficients[4 * (3 * piece + 1) + 1]!;
  const vz: number = coefficients[4 * (3 * piece + 2) + 1]!;
  if (end === pieceEnd) {
    // Reject a discontinuous terminal, knot, or repeat-seam jump right at `end` by comparing
    // the left and right limits directly (exact at any nonzero `start`).
    const leftEnd: Float64Array = new Float64Array(3);
    const rightEnd: Float64Array = new Float64Array(3);
    Cubic.readStagedCurve(curve, end, "left", leftEnd);
    Cubic.readStagedCurve(curve, end, "right", rightEnd);
    if (
      leftEnd[0]! !== rightEnd[0]! ||
      leftEnd[1]! !== rightEnd[1]! ||
      leftEnd[2]! !== rightEnd[2]!
    )
      return null;
  }
  return { vx, vy, vz };
}
