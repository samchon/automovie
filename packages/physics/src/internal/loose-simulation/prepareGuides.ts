import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { readPoint } from "../influence/readPoint";
import { turnVector } from "../influence/turnVector";
import type { ILooseCarrier } from "./ILooseCarrier";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseGuide } from "./ILooseGuide";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseSeat } from "./ILooseSeat";
import { findCarrier } from "./findCarrier";

/**
 * Prepare the analytical round guides declared on cords, resolving each carrier link and
 * validating geometry and Coulomb friction coefficients.
 *
 * Returns an empty array with zero extra work when no cord declares round guides.
 *
 * @param movers What leads so far. Any guide carrier mover not yet listed is added.
 */
export function prepareGuides(
  report: IFindingReport,
  props: AutoMoviePhysicsLooseSimulation.IProps,
  cords: readonly ILooseCord[],
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
): readonly ILooseGuide[] {
  let hasGuides: boolean = false;
  for (let c: number = 0; c < cords.length; ++c) {
    const declared = cords[c]!.cord.guides;
    if (declared !== undefined && declared.length > 0) {
      hasGuides = true;
      break;
    }
  }
  if (!hasGuides) return [];

  const out: ILooseGuide[] = [];
  const beginFrames: Map<number, readonly Float64Array[]> = new Map();
  for (let cordIndex: number = 0; cordIndex < cords.length; ++cordIndex) {
    const cord: ILooseCord = cords[cordIndex]!;
    const declared = cord.cord.guides;
    if (declared === undefined || declared.length === 0) continue;
    const { index, part: { body, loose: part }, radius: contactRadius } = cord;
    const { rig: resolved } = props.bodies[index]!;

    for (let guideIndex: number = 0; guideIndex < declared.length; ++guideIndex) {
      const guide = declared[guideIndex]!;
      const place: number = resolved.links.findIndex(({ id }) => id === guide.link);
      if (place < 0) {
        report.tell(
          "reference",
          [body, part!, guideIndex],
          "a link of the rig",
          `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} names link "${guide.link}", which that body does not have. It is left out.`,
          "Name a link of the rig.",
        );
        continue;
      }
      if (!isFiniteVector(guide.center)) {
        report.tell(
          "range",
          [body, part!, guideIndex],
          "finite centre coordinates in metres",
          `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has a nonfinite centre. It is left out.`,
          "State finite x, y and z metres for the guide centre.",
        );
        continue;
      }
      if (!isFiniteScalar(guide.radius) || !(guide.radius > contactRadius)) {
        report.tell(
          "range",
          [body, part!, guideIndex, guide.radius],
          `a radius greater than ${contactRadius} metres`,
          `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has radius ${guide.radius} metres, which does not exceed the cord contact radius ${contactRadius} metres. It is left out.`,
          "State a centreline wrap radius greater than the cord contact radius.",
        );
        continue;
      }
      let unitAxis: IAutoMovieVector3 | null = null;
      if (guide.axis !== null) {
        const normalized: IAutoMovieVector3 | null = normalizeVector(guide.axis);
        if (normalized === null) {
          report.tell(
            "range",
            [body, part!, guideIndex],
            "a finite nonzero axis direction",
            `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has a zero or nonfinite axis. It is left out.`,
            "Give a finite nonzero axis vector, or null for a spherical guide.",
          );
          continue;
        }
        unitAxis = normalized;
      }
      let unitSide: IAutoMovieVector3 | null = null;
      if (guide.side !== null) {
        if (!isFiniteVector(guide.side)) {
          report.tell(
            "range",
            [body, part!, guideIndex],
            "a finite passing-side direction",
            `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has a nonfinite passing side. The shorter way is taken.`,
            "Give a finite nonzero direction orthogonal to the guide axis, or null.",
          );
        } else {
          let sx: number = guide.side.x;
          let sy: number = guide.side.y;
          let sz: number = guide.side.z;
          if (unitAxis !== null) {
            const along: number = sx * unitAxis.x + sy * unitAxis.y + sz * unitAxis.z;
            sx -= along * unitAxis.x;
            sy -= along * unitAxis.y;
            sz -= along * unitAxis.z;
          }
          const sideLen: number = Math3.hypot(sx, sy, sz);
          if (sideLen > 1e-12 && isFiniteScalar(sideLen)) {
            unitSide = { x: sx / sideLen, y: sy / sideLen, z: sz / sideLen };
          } else {
            report.tell(
              "range",
              [body, part!, guideIndex],
              "a passing-side direction across the guide axis",
              `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has a passing side that is zero or parallel to its axis. The shorter way is taken.`,
              "Give a nonzero direction orthogonal to the guide axis, or null.",
            );
          }
        }
      }

      let friction: number = 0;
      let sliding: number = 0;
      if (guide.drive !== undefined) {
        const rawFriction: number = guide.drive.friction;
        if (!isFiniteScalar(rawFriction) || rawFriction < 0) {
          report.tell(
            "range",
            [body, part!, guideIndex, rawFriction],
            "a friction coefficient of at least 0",
            `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has drive friction ${rawFriction}. The cord slides without friction over it.`,
            "State a finite friction coefficient of 0 or more.",
          );
        } else {
          friction = rawFriction;
          const rawSliding: number | undefined = guide.drive.sliding;
          if (rawSliding === undefined) {
            sliding = friction;
          } else if (!isFiniteScalar(rawSliding) || rawSliding < 0) {
            report.tell(
              "range",
              [body, part!, guideIndex, rawSliding],
              "a sliding friction coefficient of at least 0",
              `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has sliding friction ${rawSliding}. Static friction ${friction} is used instead.`,
              "State a finite sliding friction coefficient between 0 and friction.",
            );
            sliding = friction;
          } else if (rawSliding > friction) {
            report.tell(
              "conflict",
              [body, part!, guideIndex, rawSliding, friction],
              `a sliding friction coefficient of at most ${friction}`,
              `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has sliding friction ${rawSliding} greater than static friction ${friction}. Static friction ${friction} is used instead.`,
              "State sliding friction less than or equal to static friction.",
            );
            sliding = friction;
          } else {
            sliding = rawSliding;
          }
        }
      }

      const carrier: ILooseCarrier = findCarrier(
        props,
        movers,
        seatOf,
        body,
        place,
        beginFrames,
      );
      if (!carrier.known) {
        report.tell(
          "reference",
          [body, place],
          "a link whose movement is given",
          `Guide ${guideIndex} of cord "${cord.cord.id}" is on link "${guide.link}" of body ${body}, whose movement in the world is not given. The guide stands against its root as at the begin.`,
          "List the link among the led ones.",
        );
      }

      const [cx, cy, cz] = readPoint(carrier.frame, 0, guide.center);
      const axisInCarrier: IAutoMovieVector3 | null =
        unitAxis === null
          ? null
          : normalizeTuple(turnVector(carrier.frame, unitAxis, 1));
      const sideInCarrier: IAutoMovieVector3 | null =
        unitSide === null
          ? null
          : normalizeTuple(turnVector(carrier.frame, unitSide, 1));
      out.push({
        cord: cordIndex,
        mover: carrier.mover,
        rigid: carrier.rigid,
        shift: carrier.shift,
        center: { x: cx, y: cy, z: cz },
        axis: axisInCarrier,
        side: sideInCarrier,
        radius: guide.radius,
        surfaceRadius: guide.radius - contactRadius,
        friction,
        sliding,
      });
    }
  }
  return out;
}

function isFiniteScalar(value: number): boolean {
  return value > -Infinity && value < Infinity;
}

function isFiniteVector(v: IAutoMovieVector3): boolean {
  return isFiniteScalar(v.x) && isFiniteScalar(v.y) && isFiniteScalar(v.z);
}

function normalizeVector(v: IAutoMovieVector3): IAutoMovieVector3 | null {
  if (!isFiniteVector(v)) return null;
  const len: number = Math3.hypot(v.x, v.y, v.z);
  if (!(len > 0) || !isFiniteScalar(len)) return null;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function normalizeTuple(v: readonly number[]): IAutoMovieVector3 {
  const x: number = v[0]!;
  const y: number = v[1]!;
  const z: number = v[2]!;
  const len: number = Math3.hypot(x, y, z);
  return len > 0 ? { x: x / len, y: y / len, z: z / len } : { x: 0, y: 1, z: 0 };
}
