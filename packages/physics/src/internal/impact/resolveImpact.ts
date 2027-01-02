import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { upperHypot3 } from "../clearance/upperHypot3";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactContact } from "./IImpactContact";
import type { IImpactResidual } from "./IImpactResidual";
import type { IImpactSystem } from "./IImpactSystem";
import type { IImpactTouch } from "./IImpactTouch";
import type { IProjectedJoins } from "./IProjectedJoins";
import { STILL } from "./STILL";
import { composeImpactSystem } from "./composeImpactSystem";
import { directTouch } from "./directTouch";
import { dropJoin } from "./dropJoin";
import { findLoosenedJoin } from "./findLoosenedJoin";
import { groupImpactRows } from "./groupImpactRows";
import { prepareContacts } from "./prepareContacts";
import { prepareImpactBody } from "./prepareImpactBody";
import type { IJoinConflictState } from "./IJoinConflictState";
import { findJoinConflicts } from "./findJoinConflicts";
import { firstJoinConflict } from "./firstJoinConflict";
import { projectJoins } from "./projectJoins";
import { pushBodies } from "./pushBodies";
import { pushImpactRow } from "./pushImpactRow";
import { readImpactAfter } from "./readImpactAfter";
import { readImpactTouch } from "./readImpactTouch";
import { applyRounds } from "./applyRounds";
import { remainingApproach } from "./remainingApproach";
import { solveSymmetric } from "./solveSymmetric";
import { spanTouch } from "./spanTouch";
import { tellImpact } from "./tellImpact";
import { writeImpactRows } from "./writeImpactRows";

/**
 * Resolve everything that meets at one second, in the unknown speeds of the bodies.
 *
 * Each body gives its mass matrix once. A touch, a bound of a joint and a held direction
 * are rows in its unknown speeds. Declared pushes change the speeds first, then the
 * joins are taken out of the rows, and the touches of each group of bodies that hang
 * together are resolved in rounds. All moments are about the mean of the places where
 * something acts, so rounding does not grow with the distance from the world's origin.
 *
 * Every request has an answer. Of two joins that exclude each other the first in the list
 * holds.
 *
 * @reference [RBDL](https://github.com/rbdl/rbdl): impulses and speeds from one symmetric system, method only
 */
export function resolveImpact(
  props: AutoMoviePhysicsImpact.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsImpact.IImpact, AutoMoviePhysicsImpact.IImpact> {
  const { bodies, joins, pushes } = props;
  const told: IFinding[] = [];
  const origin: IAutoMovieVector3 = impactOrigin(props);
  const touches: readonly IImpactTouch[] = props.touches.map((given, index) => {
    const lies: boolean = AutoMovieGeometryVector3.length(given.normal) > 0;
    const source: AutoMoviePhysicsImpact.ITouch = lies ? given : directTouch(given, bodies);
    if (!lies)
      told.push(tellImpact(
        ["touches", index, "normal"], "range", index, "A direction from one side of a touch to the other",
        `Touch ${index} has a normal without a length. ${source.response || !given.response ? "It is taken along the line between the centres of both sides." : "No line between both sides tells it either, so the pair passes."}`,
        "Give the normal of the two features that touch.",
      ));
    const { friction, sliding }: Partial<AutoMoviePhysicsImpact.IResponse> = source.response ?? {};
    if (friction !== undefined && sliding !== undefined && sliding > friction)
      told.push(tellImpact(
        ["touches", index, "response", "sliding"], "conflict", [friction, sliding], "A friction in motion that is not above that at rest",
        `Touch ${index} has a friction of ${friction} at rest and of ${sliding} in motion, so it would let go and hold in turns. ${friction} counts for both.`,
        "Give the friction in motion a number that is at most that at rest.",
      ));
    return { source, row: 3 * index, axes: spanTouch(source.normal) };
  });

  const asked = new Uint8Array(bodies.length);
  const ask = ({ body, answers }: AutoMoviePhysicsImpact.ISide): void => {
    if (answers && body >= 0) asked[body] = 1;
  };
  for (const { on } of pushes) ask(on);
  for (const { response, a, b } of props.touches)
    if (response) {
      ask(a);
      ask(b);
    }
  for (const { a, b } of joins) {
    ask(a);
    ask(b);
  }
  const prepared: readonly (IImpactBody | null)[] = bodies.map((
    body,
    index,
  ) => {
    if (!asked[index]) return null;
    const moves: boolean = body.root === "answers" || body.freedoms.some((
      { state },
    ) => state !== "stiff");
    return moves ? prepareImpactBody(body, index, origin, told) : null;
  });

  const [rows, free] = writeImpactRows(props, prepared, touches, origin);
  const goals: Float64Array = new Float64Array(joins.reduce((sum, join) => sum + join.speeds.length, 0));
  const joinOf: number[] = [];
  const statements: number[] = [];
  const joinRowGeometry: [pureTurnMag: number, wayMag: number, lever: number][] = [];
  for (const [index, { point, rows: held, speeds, statement }] of joins.entries()) {
    const lever: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(point, origin));
    goals.set(speeds, joinOf.length);
    for (let i: number = 0; i < speeds.length; ++i) {
      const at: number = 6 * i;
      const rx = held[at]!, ry = held[at + 1]!, rz = held[at + 2]!;
      const x = held[at + 3]!, y = held[at + 4]!, z = held[at + 5]!;
      joinOf.push(index);
      statements.push(statement);
      joinRowGeometry.push([
        Math.sqrt(rx * rx + ry * ry + rz * rz),
        Math.sqrt(x * x + y * y + z * z),
        lever,
      ]);
    }
  }
  const groups = groupImpactRows(bodies.length, touches.length, rows).map(
    ([label, indices]) => {
      const local = indices.map((index) => rows[index]!);
      const whole: IImpactSystem = composeImpactSystem(local);
      const held: readonly number[] = indices.filter((index) => index >= free).map(
        (index) => index - free,
      );
      const count: number = indices.length - held.length;
      // Seed each held row's rounding scale with its connected group's dimensionally matching
      // kinematic speed scale (rad/s for pure angular holds, m/s for linear holds) so
      // orthogonal/spline rounding dust on a stiff or stationary link does not trigger false conflicts.
      if (held.length > 0) {
        const seenBodies: Set<number> = new Set();
        let groupLinear: number = 0;
        let groupSpin: number = 0;
        let groupSpan: number = 0;
        for (const rowShares of local)
          for (const { body } of rowShares) seenBodies.add(body);
        for (const bodyIndex of seenBodies)
          for (const link of bodies[bodyIndex]!.links) {
            const linMag: number = AutoMovieGeometryVector3.length(link.linear);
            const spinMag: number = AutoMovieGeometryVector3.length(link.angular) * AutoMovieGeometryMath.radians(1);
            if (linMag > groupLinear) groupLinear = linMag;
            if (spinMag > groupSpin) groupSpin = spinMag;
            const dOrigin: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(link.origin, origin));
            const dCentre: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(link.centre, origin));
            const traceI: number = link.inertia[0]! + link.inertia[1]! + link.inertia[2]!;
            const gyration: number =
              link.mass !== null && link.mass > 0 && traceI > 0
                ? Math.sqrt(traceI / (3 * link.mass))
                : 0;
            groupSpan = Math.max(groupSpan, dOrigin, dCentre, gyration);
          }
        for (const joinRow of held) {
          const lever: number = joinRowGeometry[joinRow]![2];
          if (lever > groupSpan) groupSpan = lever;
        }
        const angularScale: number = Math.max(
          groupSpin,
          groupSpan > 0 ? groupLinear / groupSpan : 0,
        );
        const linearScale: number = Math.max(
          groupLinear,
          groupSpan * groupSpin,
        );
        for (let r: number = 0; r < held.length; ++r) {
          const [pureTurnMag, wayMag, lever] = joinRowGeometry[held[r]!]!;
          const rowScale: number =
            pureTurnMag * angularScale +
            wayMag * (linearScale + lever * angularScale);
          if (rowScale > whole.scales[count + r]!)
            whole.scales[count + r] = rowScale;
        }
      }
      return {
        label,
        indices,
        local,
        whole,
        held,
        count,
        wanted: Float64Array.from(held, (index) => goals[index]!),
      };
    },
  );
  let work: number = pushBodies(
    props,
    prepared,
    groups.map(({ whole }) => whole),
    origin,
  );

  // Elimination is independent, but the first conflicting row is always the
  // first in the declaration, even when joins of two groups alternate.
  // Keep the responses of each group. A spare row that was never a pivot
  // has zero response in every column. Only a dropped pivot changes the solve.
  const conflictStates: IJoinConflictState[] = groups.map(
    ({ whole, count, wanted }) => findJoinConflicts(whole, count, wanted),
  );
  for (;;) {
    let first: number = -1;
    for (const [index, { conflict }] of conflictStates.entries())
      if (
        conflict &&
        (first < 0 ||
          groups[index]!.held[conflict.row]! <
            groups[first]!.held[conflictStates[first]!.conflict!.row]!)
      )
        first = index;
    if (first < 0) break;
    const { local, whole, held, count, wanted } = groups[first]!;
    const state: IJoinConflictState = conflictStates[first]!;
    const { row, by, rest } = state.conflict!;
    const dropped: number = Math.max(row, by);
    const own: number = statements[held[dropped]!]!;
    const against: number = by < 0 ? -1 : statements[held[Math.min(row, by)]!]!;
    told.push(tellImpact(
      ["joins", joinOf[held[dropped]!]!], "conflict", [own, against], "Held directions that can all hold at once",
      `Statement ${own} holds a direction at a speed that ${by < 0 ? "nothing here can give it" : `statement ${against} rules out`}. Both lie ${rest[0].toPrecision(4)} apart in that direction, and the hold of statement ${own} is left out there.`,
      "Leave this direction to one of the statements, or give both the same speed.",
    ));
    dropJoin(local, whole, wanted, dropped);
    if (dropped === row && state.pivoted[dropped] === 0) {
      // A dropped row that was never chosen as a pivot row or column does not
      // alter any earlier pivot step or any other remaining spare row.
      const at: number = state.spare.findIndex((entry) => entry.row === dropped);
      if (at >= 0) state.spare.splice(at, 1);
      state.conflict = firstJoinConflict(state.spare, whole.scales, count, wanted);
    } else {
      conflictStates[first] = findJoinConflicts(whole, count, wanted);
    }
  }
  const projected: IProjectedJoins[] = groups.map(({ whole, count, wanted }, index) =>
    projectJoins(whole, count, wanted, conflictStates[index]!),
  );
  const amounts: Float64Array = new Float64Array(rows.length);
  const touched: AutoMoviePhysicsImpact.ITouched[] = [];
  const contactFindings: IFinding[][] = [];
  const unsettled: IFinding[] = [];
  const pending: (() => void)[] = [];
  let loosened: number = -1;
  for (
    const [index, { label, indices, whole, count, held, wanted }] of
    groups.entries()
  ) {
    const { system, given, answer } = projected[index]!;
    const met: IImpactTouch[] = [];
    for (
      let row: number = 0;
      row < count && indices[row]! < 3 * touches.length;
      row += 3
    )
      met.push({ ...touches[indices[row]! / 3]!, row });
    const contacts: readonly IImpactContact[] = prepareContacts(
      whole,
      system,
      met,
      indices,
      (row, finding) => (contactFindings[row] ??= []).push(finding),
    );
    const before: Float64Array = system.speeds.slice();
    const own: Float64Array = new Float64Array(indices.length);
    const residual: IImpactResidual = { max: 0 };
    // Iteration scales grow with trial impulses. Preserve the physical
    // scales for the final approach measured after the body solves.
    const scales = system.scales;
    const capped = contacts.length > 0 && applyRounds(
      { ...system, scales: scales.slice() }, contacts, own, residual,
    );
    for (const [join, push] of given.entries()) {
      own[count + join] = push;
      for (let row: number = 0; row < count; ++row)
        own[count + join] -= answer[join * count + row]! * own[row]!;
    }
    for (const [row, amount] of own.entries()) amounts[indices[row]!] = amount;
    const lost: number = findLoosenedJoin(whole, wanted, own);
    if (lost >= 0 && (loosened < 0 ||
      held[lost]! < loosened))
      loosened = held[lost]!;
    // Inside the disk a stationary solution must stick. On the rim also
    // check the unconstrained demand, independently of the clipped impulse.
    const sole = !capped && residual.max <= STILL && count === 3 && !held.length && met.length === 1
      ? contacts[0] : undefined;
    const radius = sole?.wide && sole.values[1] > 0 && own[0]! > 0 && sole.friction > 0
      ? sole.friction * own[0]! : 0;
    // Overflow in the friction product cannot certify an interior solution.
    const bounded = radius > 0 && radius < Infinity;
    const atRest = before[1] === 0 && before[2] === 0;
    const feasible = sole && bounded && atRest ? reachesRest(sole) : undefined;
    const stationary = atRest ? feasible === true : bounded &&
      upperHypot3(own[1]!, own[2]!, 0) < AutoMovieGeometryMath.adjacentFloat64(radius, false);
    const finish = (): void => {
      // Large opposing impulses can cancel before the mass solve. Replaying
      // them one at a time through the inverse loses the small initial speed.
      if (capped) {
        for (let row = 0; row < count; ++row) {
          let speed = 0;
          for (const side of system.rows[row]!) {
            speed += side.relative ?? side.speed;
            const body = prepared[side.body];
            if (!body) continue;
            for (let at = 0; at < side.read.length; ++at)
              speed += side.read[at]! * body.change[at]!;
          }
          system.speeds[row] = speed;
        }
      }
      const rest = capped ? remainingApproach(contacts, system.speeds, scales) : 0;
      const timeTag: string =
        props.second !== undefined ? ` at second ${props.second}` : "";
      const bodyId = (localIdx: number): number =>
        localIdx >= 0 && localIdx < bodies.length ? bodies[localIdx]!.body : localIdx;
      const repBody: number = label >= 0 ? bodyId(label) : label;
      if (rest > 0)
        unsettled.push(tellImpact(
          label >= 0 ? ["bodies", label] : [], "undecided", rest, "Touches that part, or stay together",
          `The touches of the bodies around body ${repBody}${timeTag} still approach each other with ${rest.toPrecision(4)} of the speeds there after the last step. They go on with the speeds of that step.`,
          "Give one of the bodies between them no rebound, or join those that move as one.",
        ));
      else if (residual.max > STILL) {
        let rowDetail: string = "row unknown";
        const localRow: number = residual.row ?? -1;
        if (localRow >= 0 && localRow < indices.length) {
          const origRow: number = indices[localRow]!;
          if (origRow < 3 * touches.length) {
            const touchIndex: number = Math.floor(origRow / 3);
            const { statement, a, b } = touches[touchIndex]!.source;
            rowDetail =
              `touch ${touchIndex} stmt ${statement} pair body ${bodyId(a.body)}.${a.link}-body ${bodyId(b.body)}.${b.link} rows ${localRow}..${localRow + 2}`;
          } else {
            rowDetail = `row ${localRow}`;
          }
        }
        const pre: number = residual.preProjection ?? residual.max;
        const post: number = residual.postProjection ?? residual.max;
        const metricLabel: string =
          residual.source === "touch-bracket"
            ? "touch-bracket impulse residual"
            : residual.source === "compression-input"
              ? "compression-input contact residual"
              : "post-projection contact residual";
        const phaseDetail: string =
          `phase ${residual.phase ?? "compression"} round ${residual.round ?? 0} ${residual.source ?? "post-projection"} pre ${pre.toPrecision(4)} post ${post.toPrecision(4)}`;
        unsettled.push(tellImpact(
          label >= 0 ? ["bodies", label] : [], "undecided", residual.max, "Contact pushes converged within solver tolerance",
          `The coupled contact solve around body ${repBody}${timeTag} reached its step cap with ${metricLabel} ${residual.max.toPrecision(4)} still above ${STILL} (${phaseDetail}; ${rowDetail}). The impulses of the last step are returned.`,
          "Reduce simultaneous friction coupling or relax redundant constraints.",
        ));
      }
      // Prepared contacts keep row order, omitting rows that cannot answer.
      let next: number = 0;
      for (const touch of met) {
        const contact = contacts[next];
        const mobility: number = contact?.row === touch.row
          ? contacts[next++]!.normal
          : 0;
        if (stationary) {
          const first = stickingScale(system, prepared, before, own, 1);
          const second = stickingScale(system, prepared, before, own, 2);
          if (first !== null && second !== null) {
            scales[1] = Math.max(scales[1]!, first);
            scales[2] = Math.max(scales[2]!, second);
          }
        }
        touched[indices[touch.row]! / 3] = readImpactTouch(
          touch, system, -before[touch.row]!, mobility, own, feasible === false,
        );
      }
    };
    // Preserve group order once a touch needs the final body velocities.
    if (capped || pending.length || stationary) pending.push(finish);
    else finish();
  }
  // Work and final velocities accumulate in the original row order.
  for (const [row, amount] of amounts.entries())
    work +=
    pushImpactRow(prepared, rows[row]!, amount);
  // Solve M * change = push once per affected body after accumulating all row pushes.
  for (const one of prepared) {
    if (!one) continue;
    let nonzero: boolean = false;
    for (let at: number = 0; at < one.push.length; ++at)
      if (one.push[at] !== 0) {
        nonzero = true;
        break;
      }
    if (nonzero) one.change.set(solveSymmetric(one.mass, one.push));
  }
  for (const finish of pending) finish();
  told.push(...contactFindings.flat(), ...unsettled);
  if (loosened >= 0)
    told.push(tellImpact(
      ["joins", joinOf[loosened]!], "conflict", statements[loosened], "A join that both sides can keep",
      `Statement ${statements[loosened]} holds two sides of which one answers only the join and the other only a touch, so the touch moves one against the other.`,
      "Let the sides of the join answer the same touches, or let it go at this second.",
    ));

  const energy: number = prepared.reduce(
    (sum, one) => sum + (one ? one.push.reduce((part, push, at) => part + push * one.change[at], 0) : 0),
    0,
  );
  let begin: number = free;
  return answerWith(
    {
      bodies: bodies.map((body, index) =>
        readImpactAfter(body, prepared[index], origin),
      ),
      touches: touched,
      joins: joins.map(({ speeds }) => {
        const own: Float64Array = amounts.slice(begin, begin + speeds.length);
        begin += speeds.length;
        return own;
      }),
      lost: 0 - (work + energy / 2),
    },
    told,
  );
}

/** Average the application points in row order. Only overflow needs Geometry's exact sum. */
function impactOrigin({ touches, joins, pushes }: AutoMoviePhysicsImpact.IProps): IAutoMovieVector3 {
  const count: number = touches.length + joins.length + pushes.length;
  if (count === 0) return AutoMovieGeometryVector3.create();
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const rows of [touches, joins, pushes])
    for (const { point } of rows) {
      x += point.x;
      y += point.y;
      z += point.z;
    }
  if (Math.abs(x) === Infinity || Math.abs(y) === Infinity || Math.abs(z) === Infinity) {
    const places: IAutoMovieVector3[] = [];
    for (const rows of [touches, joins, pushes])
      for (const { point } of rows) places.push(point);
    return AutoMovieGeometryVector3.mean(places);
  }
  const share: number = 1 / count;
  return AutoMovieGeometryVector3.create(x * share, y * share, z * share);
}

/**
 * With zero incoming slip the normal impulse divides out of both tangent
 * equations. The required friction is the length of the two coupling to
 * mobility ratios. Bound it between their maximum and sum, then clear
 * both positive denominators on a common dyadic grid at the boundary.
 * Both velocity residuals must still pass separately.
 */
function reachesRest({ coupling, values, friction }: IImpactContact): boolean | undefined {
  // A mobility or coupling lost to overflow cannot certify either regime.
  if (!(values[0] > 0 && values[0] < Infinity && values[1] < Infinity &&
        Math.abs(coupling[0]) < Infinity && Math.abs(coupling[1]) < Infinity)) return undefined;
  const x = Math.abs(coupling[0]) / values[0];
  const y = Math.abs(coupling[1]) / values[1];
  // Rounding is monotone and friction itself is representable.
  if (Math.max(x, y) > friction) return false;
  const sum = AutoMovieGeometryMath.adjacentFloat64(x, true) +
    AutoMovieGeometryMath.adjacentFloat64(y, true);
  if (sum < Infinity && AutoMovieGeometryMath.adjacentFloat64(sum, true) <= friction) return true;
  // The grid represents the ratios as a/p and b/q and friction as f/unit.
  const grid = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([
    coupling[0], coupling[1], values[0], values[1], friction, 1,
  ]);
  const first = grid[0]! * grid[3]! * grid[5]!;
  const second = grid[1]! * grid[2]! * grid[5]!;
  const limit = grid[4]! * grid[2]! * grid[3]!;
  return first * first + second * second <= limit * limit;
}

/**
 * Check the tangent equation both in the three contact rows and after
 * solving the bodies. At the contact origin the body solve can already
 * have cancelled all tangential terms before the velocity is read.
 * For n dot-product terms each sees at most n roundings. The usual
 * gamma(n) <= n * EPSILON bound multiplies a sum at most n times the
 * largest magnitude. Keep the original scale when either check fails.
 */
function stickingScale(
  system: IImpactSystem,
  prepared: readonly (IImpactBody | null)[],
  before: Float64Array,
  impulses: Float64Array,
  row: number,
): number | null {
  let projected = before[row]!;
  let largest = Math.abs(projected);
  for (let k = 0; k < 3; ++k) {
    const term = system.inverse[3 * row + k]! * impulses[k]!;
    // A product outside binary64 cannot participate in cancellation.
    if (AutoMovieGeometryMath.overflowsBinary64(term)) return null;
    largest = Math.max(largest, Math.abs(term));
    projected += term;
  }
  const bound = 4 * 4 * Number.EPSILON * largest;
  if (Math.abs(projected) > bound || Math.abs(system.speeds[row]!) > bound) return null;
  let actual = 0;
  let scale = 0;
  let count = 0;
  for (const side of system.rows[row]!) {
    const initial = side.relative ?? side.speed;
    actual += initial;
    scale = Math.max(scale, Math.abs(initial));
    ++count;
    const body = prepared[side.body];
    if (!body) continue;
    for (let k = 0; k < side.read.length; ++k) {
      const term = side.read[k]! * body.change[k]!;
      // Reject an overflowing velocity contribution before summation.
      if (AutoMovieGeometryMath.overflowsBinary64(term)) return null;
      scale = Math.max(scale, Math.abs(term));
      actual += term;
      ++count;
    }
  }
  // Both evaluations have the same physical units. Bound cancellation
  // inside the solve by the contact row, and at readout by its own terms.
  const tolerance = Math.max(bound, Math.min(STILL, count * count * Number.EPSILON) * scale);
  return Math.abs(actual) <= tolerance && Math.abs(system.speeds[row]!) <= tolerance
    ? Math.max(scale, largest) : null;
}
