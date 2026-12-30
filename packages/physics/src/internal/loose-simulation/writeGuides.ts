import { STATE } from "../free-flight/STATE";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseGuide } from "./ILooseGuide";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseMark } from "./ILooseMark";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { RISES } from "./RISES";
import { addBlock } from "./addBlock";
import { addForce } from "./addForce";
import { addGripBlocks } from "./addGripBlocks";
import { addGrips } from "./addGrips";
import { blendAxis } from "./blendAxis";
import { countsSliding } from "./countsSliding";
import { easePress } from "./easePress";
import { pushSpring } from "./pushSpring";
import { readDampingRatio } from "./readDampingRatio";
import { readRunOut } from "./readRunOut";
import { readSpeed } from "./readSpeed";
import { squared } from "./squared";
import { staysSliding } from "./staysSliding";

/** A firm round guide takes all closing energy on normal impact, matching firm solid touches. */
const FIRM: Pick<ILooseRule, "sides" | "ratio"> = {
  sides: null,
  ratio: readDampingRatio(0),
};

/** Share of tolerance by which a guide contact sinks under characteristic cord tension. */
const GUIDE_SINKS: number = 1 / 10;

/** Dimensionless slip-speed threshold relative to `distance / step` for stick-slip transitions. */
const SLIP_SHARE: number = 1e-3;

/**
 * Write exact analytical contact and tangential Coulomb friction forces between cords and their
 * declared round guides, and equal-and-opposite reaction forces on free rigid carriers or load
 * records on led carriers.
 *
 * Each round guide is evaluated analytically as an infinite cylinder (`axis !== null`) or sphere
 * (`axis === null`) with centreline contact radius `guide.radius` and physical surface radius
 * `guide.surfaceRadius = guide.radius - contactRadius`. Tangential drive arises solely from the
 * carrier's actual surface velocity `v + omega x r` at the contact point under static/kinetic
 * Coulomb friction (`drive.friction`, `drive.sliding`); when `friction === 0`, the cord slides
 * freely with zero tangential force.
 */
export function writeGuides(
  one: ILooseCase,
  system: ILooseSystem,
  places: Float64Array,
  states: Float64Array,
  from: ILooseState,
  frames: readonly (readonly [Float64Array, Float64Array])[],
  length: number,
  old: Float64Array,
  reach: number,
): IWrittenGuides {
  const { guides, cords, pieces, masses, lengths, distance, time, props: { gravity } } = one;
  const guideCount: number = guides.length;
  const marks: Map<number, ILooseMark> = new Map();
  const loads: ILooseLoad[] = [];
  if (guideCount === 0)
    return { depth: 0, strikes: false, turns: false, loads, marks };

  const weight: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const impactLimit: number = 2 * weight * RISES * distance;
  const slipLimit: number = squared((SLIP_SHARE * distance) / Math.max(length, time));
  let maxDepth: number = 0;
  let anyStrikes: boolean = false;
  let anyTurns: boolean = false;

  for (let g: number = 0; g < guideCount; ++g) {
    const guide: ILooseGuide = guides[g]!;
    const cord = cords[guide.cord]!;
    const contactRadius: number = cord.radius;
    const stretch: number | null = cord.cord.stretch;
    let avgPiece: number = 0;
    if (stretch !== null && stretch > 0 && cord.pieces > 0) {
      let sumLen: number = 0;
      const pEnd: number = cord.start + cord.pieces;
      for (let p: number = cord.start; p < pEnd; ++p) sumLen += lengths[p]!;
      avgPiece = sumLen / cord.pieces;
    }
    const tensionScale: number =
      stretch !== null && stretch > 0
        ? 0.01 * stretch * Math.min(1, avgPiece > 0 ? avgPiece / guide.radius : 1)
        : 0;
    const give: number =
      tensionScale > 0
        ? Math.min(from.give, (GUIDE_SINKS * distance) / tensionScale)
        : from.give;
    const [before, after] = frames[g]!;
    const [cx, cy, cz] = readPoint(after, 0, guide.center);
    let ax: number = 0;
    let ay: number = 0;
    let az: number = 0;
    const isCylinder: boolean = guide.axis !== null;
    if (guide.axis !== null) {
      const turned = turnVector(after, guide.axis, 1);
      ax = turned[0]!;
      ay = turned[1]!;
      az = turned[2]!;
    }
    let sx: number = 0;
    let sy: number = 1;
    let sz: number = 0;
    if (guide.side !== null) {
      const turned = turnVector(after, guide.side, 1);
      sx = turned[0]!;
      sy = turned[1]!;
      sz = turned[2]!;
    } else if (isCylinder) {
      // Deterministic unit fallback orthogonal to the cylinder axis if a point lands on the axis.
      if (Math.abs(ax) < 0.9) {
        const len: number = Math.sqrt(az * az + ay * ay);
        sx = 0;
        sy = -az / len;
        sz = ay / len;
      } else {
        const len: number = Math.sqrt(az * az + ax * ax);
        sx = -az / len;
        sy = 0;
        sz = ax / len;
      }
    }

    const count: number = cord.count;
    const first: number = cord.first;
    const pointDepths: Float64Array = new Float64Array(count);
    const pointNormals: Float64Array = new Float64Array(3 * count);
    const pointSpots: Float64Array = new Float64Array(3 * count);

    function evaluateAt(
      px: number,
      py: number,
      pz: number,
    ): {
      readonly depth: number;
      readonly up: readonly [number, number, number];
      readonly at: readonly [number, number, number];
    } {
      const dx: number = px - cx;
      const dy: number = py - cy;
      const dz: number = pz - cz;
      let fx: number = cx;
      let fy: number = cy;
      let fz: number = cz;
      if (isCylinder) {
        const proj: number = dx * ax + dy * ay + dz * az;
        fx = cx + proj * ax;
        fy = cy + proj * ay;
        fz = cz + proj * az;
      }
      const rx: number = px - fx;
      const ry: number = py - fy;
      const rz: number = pz - fz;
      const r: number = Math.sqrt(rx * rx + ry * ry + rz * rz);
      const depth: number = guide.radius - r;
      const up: readonly [number, number, number] =
        r > 1e-12 * guide.radius ? [rx / r, ry / r, rz / r] : [sx, sy, sz];
      const at: readonly [number, number, number] = [
        fx + guide.surfaceRadius * up[0],
        fy + guide.surfaceRadius * up[1],
        fz + guide.surfaceRadius * up[2],
      ];
      return { depth, up, at };
    }

    function applyContact(
      points: readonly number[],
      shares: readonly number[],
      slot: number,
      depth: number,
      up: readonly [number, number, number],
      at: readonly [number, number, number],
      deeper: number,
    ): void {
      const had: ILooseMark | undefined = from.guideMarks.get(slot);
      const mark: number = had?.mark ?? 0;

      const uBefore: readonly [number, number, number] = [
        blendAxis(from.speeds, points, shares, 0),
        blendAxis(from.speeds, points, shares, 1),
        blendAxis(from.speeds, points, shares, 2),
      ];
      const vBefore: readonly number[] = readSpeed(before, at);
      const slip: readonly [number, number, number] = [
        uBefore[0] - vBefore[0],
        uBefore[1] - vBefore[1],
        uBefore[2] - vBefore[2],
      ];
      const meets: number =
        weight * length +
        up[0] * (vBefore[0] - uBefore[0]) +
        up[1] * (vBefore[1] - uBefore[1]) +
        up[2] * (vBefore[2] - uBefore[2]);
      if (mark === 0 && meets > 0 && meets * meets > impactLimit)
        anyStrikes = true;

      const vAfter: readonly number[] = readSpeed(after, at);
      const goes: [number, number, number] = [0, 0, 0];
      for (let axis: number = 0; axis < 3; ++axis) {
        let own: number = 0;
        for (let k: number = 0; k < points.length; ++k) {
          const pt: number = points[k]!;
          own += (shares[k]! * (places[3 * pt + axis]! - old[3 * pt + axis]!)) / reach;
        }
        goes[axis] = own - vAfter[axis]!;
      }
      const rate: number = -up[0] * goes[0] - up[1] * goes[1] - up[2] * goes[2];
      let cordMass: number = 0;
      for (let k: number = 0; k < points.length; ++k)
        cordMass += shares[k]! * masses[points[k]!]!;
      const late: number = readRunOut(FIRM, 0, depth, cordMass, 1 / give);
      const { press: push, climb, deepen } = easePress(
        depth / give,
        1 / give,
        depth,
        rate,
        late,
        reach,
      );

      const force: [number, number, number] = [
        push * up[0],
        push * up[1],
        push * up[2],
      ];
      const stiffness: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      let anchor: readonly [number, number, number] = [0, 0, 0];
      let slides: boolean = false;
      let stays: boolean = false;
      let eased: readonly [number, number, number] = [0, 0, 0];

      if (guide.friction > 0) {
        slides = countsSliding(
          guide,
          mark === 0 ? null : mark === 5,
          slip,
          up,
          slipLimit,
        );
        const mu: number = slides ? guide.sliding : guide.friction;
        const most: number = mu * push;
        const begun: [number, number, number] = turnInto(
          before,
          0,
          blendAxis(from.places, points, shares, 0, -contactRadius * up[0]) - before[0]!,
          blendAxis(from.places, points, shares, 1, -contactRadius * up[1]) - before[1]!,
          blendAxis(from.places, points, shares, 2, -contactRadius * up[2]) - before[2]!,
        );
        const drawn: readonly [number, number, number] | null =
          had && (mark === 1 || mark === 5) ? had.anchor : null;
        const kept: readonly [number, number, number] =
          drawn === null
            ? begun
            : points.length > 1
              ? [begun[0] - drawn[0], begun[1] - drawn[1], begun[2] - drawn[2]]
              : drawn;
        const [x, y, z] = readPoint(after, 0, {
          x: kept[0],
          y: kept[1],
          z: kept[2],
        });
        const way: [number, number, number] = [at[0] - x, at[1] - y, at[2] - z];
        const rise: number = way[0] * up[0] + way[1] * up[1] + way[2] * up[2];
        const wtx: number = way[0] - rise * up[0];
        const wty: number = way[1] - rise * up[1];
        const wtz: number = way[2] - rise * up[2];
        const spring = pushSpring([wtx, wty, wtz], give, most);
        const side: number = spring.slips
          ? most / Math.sqrt(wtx * wtx + wty * wty + wtz * wtz)
          : 0;
        for (let row: number = 0; row < 3; ++row) {
          force[row] += spring.force[row]!;
          if (spring.slips) {
            for (let col: number = 0; col < 3; ++col) {
              // Positive-definite secant tangential stiffness `side * (I - up * up^T)` preserves the
              // exact Coulomb fixed point while preventing zero-slope overshoot across the stick zone.
              stiffness[3 * row + col] =
                (row === col ? side : 0) +
                up[row]! * up[col]! * (climb - side) -
                mu * spring.along[row]! * up[col]! * climb;
            }
          } else {
            const own: number =
              spring.stiffness[3 * row]! * up[0] +
              spring.stiffness[3 * row + 1]! * up[1] +
              spring.stiffness[3 * row + 2]! * up[2];
            for (let col: number = 0; col < 3; ++col) {
              stiffness[3 * row + col] =
                spring.stiffness[3 * row + col]! +
                up[row]! * up[col]! * climb -
                own * up[col]!;
            }
          }
        }
        if (deeper >= 0) {
          eased = [
            deepen * (up[0] - (spring.slips ? mu * spring.along[0] : 0)),
            deepen * (up[1] - (spring.slips ? mu * spring.along[1] : 0)),
            deepen * (up[2] - (spring.slips ? mu * spring.along[2] : 0)),
          ];
        }
        stays = staysSliding(
          guide,
          slides,
          spring.slips,
          slip,
          goes,
          up,
          slipLimit,
        );
        if (stays !== slides) anyTurns = true;
        const [p, q, r]: readonly number[] = spring.force;
        anchor =
          points.length > 1
            ? turnInto(after, 0, -give * p, -give * q, -give * r)
            : spring.slips
              ? turnInto(
                  after,
                  0,
                  at[0] + give * p - after[0]!,
                  at[1] + give * q - after[1]!,
                  at[2] + give * r - after[2]!,
                )
              : kept;
      } else {
        for (let row: number = 0; row < 3; ++row)
          for (let col: number = 0; col < 3; ++col)
            stiffness[3 * row + col] = up[row]! * up[col]! * climb;
        if (deeper >= 0)
          eased = [deepen * up[0], deepen * up[1], deepen * up[2]];
      }

      const { rigid } = guide;
      function gripsAt(
        own: readonly number[],
        parts: readonly number[],
        place: readonly [number, number, number],
      ): readonly ILooseGrip[] {
        const loose: ILooseGrip[] = [];
        for (let k: number = 0; k < own.length; ++k) {
          const pt: number = own[k]!;
          loose.push({
            node: system.points[pt]!,
            point: pt,
            share: parts[k]!,
            arm: null,
          });
        }
        if (rigid >= 0) {
          loose.push({
            node: system.rigids[rigid]!,
            point: -1,
            share: -1,
            arm: [
              place[0] - states[STATE * rigid]!,
              place[1] - states[STATE * rigid + 1]!,
              place[2] - states[STATE * rigid + 2]!,
            ],
          });
        }
        return loose;
      }

      const grips: readonly ILooseGrip[] =
        rigid >= 0 || deeper >= 0 ? gripsAt(points, shares, at) : [];
      if (rigid >= 0) {
        addGrips(system, grips, force, stiffness, grips);
      } else {
        for (let k: number = 0; k < points.length; ++k) {
          const pt: number = points[k]!;
          addForce(system.forces, pt, force, shares[k]!);
          for (let m: number = 0; m < points.length; ++m) {
            const colPt: number = points[m]!;
            addBlock(
              system,
              system.points[pt]!,
              system.points[colPt]!,
              stiffness,
              shares[k]! * shares[m]!,
            );
          }
        }
      }
      if (deeper >= 0) {
        const local: number = deeper - first;
        const ox: number = pointNormals[3 * local]!;
        const oy: number = pointNormals[3 * local + 1]!;
        const oz: number = pointNormals[3 * local + 2]!;
        const spot: readonly [number, number, number] = [
          pointSpots[3 * local]!,
          pointSpots[3 * local + 1]!,
          pointSpots[3 * local + 2]!,
        ];
        addGripBlocks(
          system,
          grips,
          gripsAt([deeper], [1], spot),
          [
            -eased[0] * ox,
            -eased[0] * oy,
            -eased[0] * oz,
            -eased[1] * ox,
            -eased[1] * oy,
            -eased[1] * oz,
            -eased[2] * ox,
            -eased[2] * oy,
            -eased[2] * oz,
          ],
        );
      }

      marks.set(slot, { mark: stays ? 5 : 1, anchor, sunk: 0 });
      if (depth > maxDepth) maxDepth = depth;
      loads.push({
        statement: -1,
        mover: guide.mover,
        rigid: guide.rigid,
        force: [-force[0], -force[1], -force[2]],
        point: at,
      });
    }

    // Pass 1: cord nodes against the analytical round guide.
    for (let local: number = 0; local < count; ++local) {
      const point: number = first + local;
      const base: number = 3 * point;
      const evaluated = evaluateAt(
        places[base]!,
        places[base + 1]!,
        places[base + 2]!,
      );
      pointDepths[local] = evaluated.depth;
      pointNormals[3 * local] = evaluated.up[0];
      pointNormals[3 * local + 1] = evaluated.up[1];
      pointNormals[3 * local + 2] = evaluated.up[2];
      pointSpots[3 * local] = evaluated.at[0];
      pointSpots[3 * local + 1] = evaluated.at[1];
      pointSpots[3 * local + 2] = evaluated.at[2];
      if (evaluated.depth <= 0 || system.points[point]! < 0) continue;
      applyContact(
        [point],
        [1],
        point * guideCount + g,
        evaluated.depth,
        evaluated.up,
        evaluated.at,
        -1,
      );
    }

    // Pass 2: cord pieces straddling the guide, pushing only beyond their deeper endpoint.
    const pieceEnd: number = cord.start + cord.pieces;
    for (let piece: number = cord.start; piece < pieceEnd; ++piece) {
      const a: number = pieces[2 * piece]!;
      const b: number = pieces[2 * piece + 1]!;
      if (system.points[a]! < 0 && system.points[b]! < 0) continue;
      const paX: number = places[3 * a]!;
      const paY: number = places[3 * a + 1]!;
      const paZ: number = places[3 * a + 2]!;
      const ex: number = places[3 * b]! - paX;
      const ey: number = places[3 * b + 1]! - paY;
      const ez: number = places[3 * b + 2]! - paZ;
      let dax: number = paX - cx;
      let day: number = paY - cy;
      let daz: number = paZ - cz;
      let epx: number = ex;
      let epy: number = ey;
      let epz: number = ez;
      if (isCylinder) {
        const dAlong: number = dax * ax + day * ay + daz * az;
        dax -= dAlong * ax;
        day -= dAlong * ay;
        daz -= dAlong * az;
        const eAlong: number = epx * ax + epy * ay + epz * az;
        epx -= eAlong * ax;
        epy -= eAlong * ay;
        epz -= eAlong * az;
      }
      const ee: number = epx * epx + epy * epy + epz * epz;
      const share: number =
        ee > 1e-24
          ? Math.min(1, Math.max(0, -(dax * epx + day * epy + daz * epz) / ee))
          : 0.5;
      const evaluated = evaluateAt(
        paX + share * ex,
        paY + share * ey,
        paZ + share * ez,
      );
      const firstDepth: number = pointDepths[a - first]!;
      const otherDepth: number = pointDepths[b - first]!;
      const depth: number = evaluated.depth - Math.max(0, firstDepth, otherDepth);
      if (depth <= 0) continue;
      const deeper: number =
        Math.max(firstDepth, otherDepth) > 0
          ? firstDepth >= otherDepth
            ? a
            : b
          : -1;
      applyContact(
        [a, b],
        [1 - share, share],
        (masses.length + piece) * guideCount + g,
        depth,
        evaluated.up,
        evaluated.at,
        deeper,
      );
    }
  }

  return { depth: maxDepth, strikes: anyStrikes, turns: anyTurns, loads, marks };
}

/** Converged analytical round-guide contact summary for one Newton round. */
interface IWrittenGuides {
  readonly depth: number;
  readonly strikes: boolean;
  readonly turns: boolean;
  readonly loads: readonly ILooseLoad[];
  readonly marks: Map<number, ILooseMark>;
}
