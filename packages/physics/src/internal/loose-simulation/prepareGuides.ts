import { AutoMovieGeometryMath } from "@automovie/geometry";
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
      const isRound: boolean = guide.radius > contactRadius && guide.radius < Infinity;
      if (!isRound) {
        report.tell(
          "range",
          [body, part!, guideIndex, guide.radius],
          `a radius greater than ${contactRadius} metres and below Infinity`,
          `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has radius ${guide.radius} metres, which is not between the cord contact radius ${contactRadius} metres and Infinity. It is left out.`,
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
            "an axis direction with a length",
            `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has an axis whose length is 0 or overflows. It is left out.`,
            "Give a nonzero axis vector, or null for a spherical guide.",
          );
          continue;
        }
        unitAxis = normalized;
      }
      let unitSide: IAutoMovieVector3 | null = null;
      if (guide.side !== null) {
        let sx: number = guide.side.x;
        let sy: number = guide.side.y;
        let sz: number = guide.side.z;
        if (unitAxis !== null) {
          const along: number = sx * unitAxis.x + sy * unitAxis.y + sz * unitAxis.z;
          sx -= along * unitAxis.x;
          sy -= along * unitAxis.y;
          sz -= along * unitAxis.z;
        }
        const sideLen: number = AutoMovieGeometryMath.hypot(sx, sy, sz);
        if (sideLen > 1e-12 && sideLen < Infinity) {
          unitSide = { x: sx / sideLen, y: sy / sideLen, z: sz / sideLen };
        } else {
          report.tell(
            "range",
            [body, part!, guideIndex],
            "a passing-side direction across the guide axis",
            `Guide ${guideIndex} of cord "${cord.cord.id}" of body ${body} has a passing side that is zero or parallel to its axis, or whose length overflows. The shorter way is taken.`,
            "Give a nonzero direction orthogonal to the guide axis, or null.",
          );
        }
      }

      let friction: number = 0;
      let sliding: number = 0;
      if (guide.drive !== undefined) {
        const rawFriction: number = guide.drive.friction;
        if (!isCoefficient(rawFriction)) {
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
          } else if (!isCoefficient(rawSliding)) {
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

/** A guide may touch without a load, and only a bounded coefficient then gives no friction. */
function isCoefficient(value: number): boolean {
  return value >= 0 && value < Infinity;
}

/** Give a direction the length 1, or `null` where its length is 0 or overflowed. */
function normalizeVector(v: IAutoMovieVector3): IAutoMovieVector3 | null {
  const len: number = AutoMovieGeometryMath.hypot(v.x, v.y, v.z);
  return len > 0 && len < Infinity
    ? { x: v.x / len, y: v.y / len, z: v.z / len }
    : null;
}

function normalizeTuple(v: readonly number[]): IAutoMovieVector3 {
  const x: number = v[0]!;
  const y: number = v[1]!;
  const z: number = v[2]!;
  const len: number = AutoMovieGeometryMath.hypot(x, y, z);
  return len > 0 ? { x: x / len, y: y / len, z: z / len } : { x: 0, y: 1, z: 0 };
}
