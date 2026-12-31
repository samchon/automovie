import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { readPoint } from "../influence/readPoint";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { blendPoints } from "./blendPoints";
import { createUpright } from "./createUpright";
import { layArc } from "./layArc";
import { layJoints } from "./layJoints";
import { layOver } from "./layOver";
import { prepareRootReads } from "./prepareRootReads";
import { readEnd } from "./readEnd";
import { readOpen } from "./readOpen";
import { readTies } from "./readTies";
import { spotEnd } from "./spotEnd";
import { squared } from "./squared";

/**
 * Lay everything where it begins before it comes to rest.
 *
 * The links behind loose joints hang at the rest values of their coordinates. A free body has
 * no place that follows from anything, so it stands at the origin of the world, which is told.
 *
 * A part lies where its rig states that it begins, such as a coat around its wearer or the shape in which it once came
 * to rest, and else in its rest shape. What still has to be drawn together lays nothing.
 *
 * A cord lies as that shape is carried by the root of its body. If what holds it at that
 * second is elsewhere, each part between two holds hangs in two straight halves that are as
 * long as it is, and what is behind the last hold keeps its shape. One that resists a bend hangs
 * in an arc of a circle, because two halves folded on each other have no side to which they could
 * spread. Only the place of rest is wanted. A cord without a resistance to a bend has a single one.
 * A stiff one that is pressed has several, and gets that on the side of the weight, which is told.
 *
 * A sheet or a volume lies in the same way. If what holds some of its points is elsewhere, all of it goes along by
 * the mean of what they miss, and only these points go the rest of their way. Last each sheet is laid outside of
 * those over which it is stated to lie.
 *
 * @param begun Free bodies whose states are known, by the number of their group. They are not laid. Absent, none is.
 */
export function layStart(
  one: ILooseCase,
  second: number,
  begun?: { readonly rigids: Float64Array; readonly isKnown: (
    group: number,
  ) => boolean },
): Pick<ILooseState, "places" | "speeds" | "rigids" | "turns"> {
  const { report, matters, cords, owners, ties, props: { bodies, gravity }, masses, holds, lengths, rest: shape, distance, groups, joints, coordinates } = one;
  const turns: Float64Array = new Float64Array(coordinates);
  for (const { first, freedoms } of joints)
    turns.set(freedoms.map(({ rest }) => rest), first);
  const rigids: Float64Array = new Float64Array(STATE * one.rigids.length);
  for (
    const [group, { first, joints: hinges, part: { body } }] of
    groups.entries()
  ) {
    if (hinges > 0) continue;
    if (begun?.isKnown(group)) {
      rigids.set(
        begun.rigids.subarray(STATE * first, STATE * (first + 1)),
        STATE * first,
      );
      continue;
    }
    report.tell(
      "missing",
      body,
      "the state at the begin",
      `Body ${body} is free, and nothing tells where it is at second ${second}. It is put upright at the origin of the world.`,
      "Give its state at the begin.",
    );
    const root: Float64Array = new Float64Array(STATE);
    root[6] = 1;
    rigids.set(
      writeRoot(one.rigids[first].shape, second, root, -1),
      STATE * first,
    );
  }
  layJoints(one, turns, rigids, second);

  const places: Float64Array = new Float64Array(3 * masses.length);
  const rootOf: (index: number) => Float64Array | null = prepareRootReads(one, rigids, second, "right");
  for (const { index, part, declared, first, count, mesh } of matters) {
    const fit = one.props.supports?.find(({ body, part: sheet, during, closes = 0 }) =>
      part.body === body && part.loose === sheet &&
      during.start + closes <= second && second < during.end);
    const fitted: Float64Array | null | undefined = fit?.read(second, "after");
    if (fitted && fitted.length === declared.rest.length) {
      places.set(blendPoints(mesh, fitted), 3 * first);
      continue;
    }
    const { body } = bodies[index];
    const root: Float64Array | null = rootOf(index);
    if (!root)
      report.tell("missing", body, "the movement of the root in the world", `Loose part "${declared.id}" begins as body ${body} carries it, and the root of that body is not given in the world. It is laid as if that root stood upright at the origin.`, "Give the root in the world, or the state at the begin.");
    const frame: Float64Array = root ?? createUpright();
    const begin: Float64Array = declared.begin?.length === declared.rest.length
      ? blendPoints(mesh, declared.begin)
      : shape.subarray(3 * first, 3 * (first + count));
    for (let point: number = 0; point < count; ++point)
      places.set(readPoint(frame, 0, { x: begin[3 * point], y: begin[3 * point + 1], z: begin[3 * point + 2] }), 3 * (first + point));
  }
  const laid: Float64Array = places.slice();
  readTies(one, second, "right", laid, null);
  const spots: Map<number, readonly number[]> = new Map(
    ties.map(({ point }) => [
      point,
      [...laid.subarray(3 * point, 3 * point + 3)],
    ]),
  );
  /** What holds sheets and volumes. The points that a link carries come last, because nothing else moves them. */
  const seats: ISeat[] = [];
  for (const hold of holds) {
    const { during, a, b, over, directions } = hold;
    if (
      over ||
      directions.length === 0 ||
      second < during.start ||
      second >= during.end ||
      readOpen(hold, second) > 0
    )
      continue;
    const [given, firm] = a.points.length > 0 ? [a, b] : [b, a];
    if (firm.points.length > 0 || given.points.length === 0) continue;
    const near = spotEnd(given, second);
    // A place between two points of a cord lays the nearer one.
    const loose = given.along
      ? {
          ...near,
          points: [near.points[near.weights[1] > 1 / 2 ? 1 : 0]],
          weights: [1],
        }
      : given;
    const wide: boolean = matters[owners[loose.points[0]]].declared.type !==
      "cord";
    if (!wide && (loose.points.length !== 1 ||
      spots.has(loose.points[0])))
      continue;
    const { place, frame } = readEnd(one, firm, places, rigids, second);
    // What lies beside the point is taken to stand in the axes of what holds it.
    const offset = loose.site?.offset;
    const beside: readonly number[] = offset && frame
      ? turnVector(frame, offset, 1)
      : [0, 0, 0];
    // Translate the nearer vertex by the gap at the held material point.
    // A cord already passing through the hold must keep its rest shape.
    const seat: readonly number[] = place.map((value, axis) => {
      const target: number = value - beside[axis]!;
      if (!given.along) return target;
      const held: number = near.points.reduce(
        (sum, point, i) => sum + near.weights[i]! * places[3 * point + axis]!,
        0,
      );
      return places[3 * loose.points[0]! + axis]! + (target - held);
    });
    // Hold directions live in `b`'s axes. Only project onto a subspace when `b`'s axes are
    // known in world space (`b` is firm, or `b` has no loose site so its axes are world axes);
    // when `b` carries a deformable loose site (such as a cord tangent frame), its final axes
    // are not known until settling, so lay the point at `seat` rather than folding along rest axes.
    const ways: readonly (readonly [number, number, number])[] | undefined =
      directions.length < 9 && (firm === b || loose.site === undefined)
        ? basisOf(directions, firm === b ? frame : null)
        : undefined;
    if (ways !== undefined && ways.length === 0) continue;
    if (wide) {
      seats.push({
        points: loose.points,
        weights: loose.weights,
        place: seat,
        ways,
      });
    } else if (ways !== undefined) {
      const point: number = loose.points[0]!;
      const at: number = 3 * point;
      const dx: number = seat[0]! - places[at]!;
      const dy: number = seat[1]! - places[at + 1]!;
      const dz: number = seat[2]! - places[at + 2]!;
      const proj: readonly [number, number, number] = projectAlong(
        dx,
        dy,
        dz,
        ways,
      );
      spots.set(point, [
        places[at]! + proj[0],
        places[at + 1]! + proj[1],
        places[at + 2]! + proj[2],
      ]);
    } else {
      spots.set(loose.points[0], seat);
    }
  }
  seats.push(
    ...ties.map(({ point }): ISeat => ({ points: [point], weights: [1], place: spots.get(point)! })),
  );
  for (const [number, { first, count }] of matters.entries())
    if (
    number >=
    cords.length
  )
    seatPoints(places, first, count, seats.filter((
    { points },
  ) => owners[points[0]] === number), distance);

  for (const { index, first, count, start, pieces: cordPieces, cord } of cords) {
    const own: readonly number[] = Array.from({ length: count }, (_, point) => first + point).filter(
      (point) => spots.has(point),
    );
    function miss(point: number): number {
      return Math.sqrt(
        [0, 1, 2].reduce(
          (sum, axis) => sum + squared(spots.get(point)![axis] - places[3 * point + axis]),
          0,
        ),
      );
    }
    let minCordPiece: number = Infinity;
    for (let piece: number = start; piece < start + cordPieces; ++piece) {
      const pieceLen: number = lengths[piece]!;
      if (pieceLen > 0 && pieceLen < minCordPiece) minCordPiece = pieceLen;
    }
    const snapLimit: number = minCordPiece < Infinity
      ? Math.min(distance, 0.005 * minCordPiece)
      : distance;
    if (own.length === 0 || Math.max(...own.map(miss)) <= snapLimit) {
      for (const point of own) places.set(spots.get(point)!, 3 * point);
      continue;
    }
    function shift(from: number, to: number, by: number): void {
      const move: readonly number[] = [0, 1, 2].map(
        (axis) => spots.get(by)![axis] - places[3 * by + axis],
      );
      for (let point: number = from; point < to; ++point)
        if (point !== by)
        for (
        let axis: number = 0;
        axis < 3;
        ++axis
      )
        places[3 * point +
        axis] += move[axis];
    }
    if (!cord.closed) {
      shift(first, own[0], own[0]);
      shift(own[own.length - 1] + 1, first + count, own[own.length - 1]);
    }
    const legs: readonly (readonly [number, number])[] = own.flatMap((
      from,
      k,
    ) =>
      (k + 1 < own.length ? [[from, own[k + 1]] as const] : cord.closed ? [[from, own[0] + count] as const] : []));
    for (const [from, to] of legs) {
      const [a, b]: readonly (readonly number[])[] = [
        spots.get(from)!,
        spots.get(first + ((to - first) % count))!,
      ];
      const chord: readonly number[] = a.map((value, axis) => b[axis] - value);
      const apart: number = Math.sqrt(
        chord[0] * chord[0] + chord[1] * chord[1] + chord[2] * chord[2],
      );
      let whole: number = 0;
      let minPiece: number = Infinity;
      for (let point: number = from; point < to; ++point) {
        const pieceLen: number = lengths[start + ((point - first) % count)]!;
        whole += pieceLen;
        if (pieceLen > 0 && pieceLen < minPiece) minPiece = pieceLen;
      }
      if (whole <= 0) continue;
      const deep: number = Math.sqrt(Math.max(0, whole * whole - apart * apart)) /
        2;
      const down: readonly number[] = sag(chord, apart, [
        gravity.x,
        gravity.y,
        gravity.z,
      ]);
      // Bound endpoint chord mismatch by the shortest affected piece and caller distance tolerance
      // so pinning the final endpoint does not tilt or stretch a short last edge beyond 0.5 deg / 0.5%.
      const arcTolerance: number = Math.min(
        0.005 * whole,
        distance / 4,
        minPiece < Infinity ? 0.005 * minPiece : 0.005 * whole,
      );
      const arc = cord.bend > 0 ? layArc(whole, apart, arcTolerance) : null;
      if (arc && deep > distance && to < from + count)
        report.tell("missing", [bodies[index].body, to - from], "a state at the begin, where several rests are possible", `Cord "${cord.id}" of body ${bodies[index].body} resists a bend, and between points ${from - first} and ${(to - first) % count} it is ${whole - apart} metres longer than its holds are apart. It may rest on more than one side. That to which the weight pulls is taken, or any where the weight pulls along it.`, "Give the state at the begin on the side that is wanted.");
      const ahead: readonly number[] = apart > 0
        ? chord.map((one) => one / apart)
        : sag(down, 1, [0, 0, 0]);
      let way: number = 0;
      for (let point: number = from; point < to; ++point) {
        const share: number = way / whole;
        const [along, low]: readonly [number, number] = arc
          ? arc(way)
          : [share * apart, 2 * Math.min(share, 1 - share) * deep];
        for (let axis: number = 0; axis < 3; ++axis)
          places[3 * (first +
          ((point -
          first) %
          count)) +
          axis] = a[axis] + along * ahead[axis] + low * down[axis];
        way += lengths[start + ((point - first) % count)];
      }
    }
    for (const point of own) places.set(spots.get(point)!, 3 * point);
  }
  layOver(one, places);
  return { places, speeds: new Float64Array(places.length), rigids, turns };
}

/** Points of a sheet or a volume whose weighted mean something holds. */
interface ISeat {
  readonly points: readonly number[];
  readonly weights: readonly number[];

  /** Where that mean goes, metres in the world. */
  readonly place: readonly number[];

  /** Orthonormal constrained world directions when the hold constrains a strict subspace (< 3D). */
  readonly ways?: readonly (readonly [number, number, number])[];
}

/** Build an orthonormal world-space basis from 1 or 2 hold directions. */
function basisOf(
  directions: Float64Array,
  frame: Float64Array | null,
): readonly (readonly [number, number, number])[] {
  const basis: [number, number, number][] = [];
  for (let at: number = 0; at + 2 < directions.length; at += 3) {
    const raw: readonly number[] = frame
      ? turnVector(
          frame,
          { x: directions[at]!, y: directions[at + 1]!, z: directions[at + 2]! },
          1,
        )
      : [directions[at]!, directions[at + 1]!, directions[at + 2]!];
    let x: number = raw[0]!;
    let y: number = raw[1]!;
    let z: number = raw[2]!;
    for (const prev of basis) {
      const dot: number = x * prev[0] + y * prev[1] + z * prev[2];
      x -= dot * prev[0];
      y -= dot * prev[1];
      z -= dot * prev[2];
    }
    const len: number = Math.sqrt(x * x + y * y + z * z);
    if (len > 1e-12) basis.push([x / len, y / len, z / len]);
  }
  return basis;
}

/** Project `(dx, dy, dz)` orthogonally onto an orthonormal basis `ways`. */
function projectAlong(
  dx: number,
  dy: number,
  dz: number,
  ways: readonly (readonly [number, number, number])[],
): readonly [number, number, number] {
  let px: number = 0;
  let py: number = 0;
  let pz: number = 0;
  for (const [wx, wy, wz] of ways) {
    const dot: number = dx * wx + dy * wy + dz * wz;
    px += dot * wx;
    py += dot * wy;
    pz += dot * wz;
  }
  return [px, py, pz];
}

/** Move a sheet or a volume to what holds it. */
function seatPoints(
  places: Float64Array,
  first: number,
  count: number,
  seats: readonly ISeat[],
  distance: number,
): void {
  function miss({ points, weights, place, ways }: ISeat): readonly number[] {
    const raw: readonly number[] = place.map(
      (value, axis) => value - points.reduce((sum, point, k) => sum + weights[k]! * places[3 * point + axis]!, 0),
    );
    return ways !== undefined
      ? projectAlong(raw[0]!, raw[1]!, raw[2]!, ways)
      : raw;
  }
  const misses: readonly (readonly number[])[] = seats.map(miss);
  if (
    misses.some(
      ([x, y, z]) => x! * x! + y! * y! + z! * z! > distance * distance,
    )
  ) {
    const move: readonly number[] = [0, 1, 2].map(
      (axis) => misses.reduce((sum, own) => sum + own[axis]!, 0) / misses.length,
    );
    for (let at: number = 3 *
      first; at < 3 * (first +
      count); ++at)
      places[at]! += move[at %
      3]!;
  }
  for (const seat of seats) {
    if (seat.points.length === 1 && seat.ways === undefined) {
      places.set(seat.place, 3 * seat.points[0]!);
    } else {
      const rest: readonly number[] = miss(seat);
      for (const point of new Set(seat.points))
        for (
        let axis: number = 0;
        axis < 3;
        ++axis
      )
        places[3 * point +
        axis]! += rest[axis]!;
    }
  }
}

/** Unit direction across a chord into which a slack cord hangs: that of the weight, else any. */
function sag(
  chord: readonly number[],
  apart: number,
  gravity: readonly number[],
): readonly number[] {
  const along: readonly number[] = apart > 0
    ? chord.map((one) => one / apart)
    : [0, 0, 0];
  const axes: readonly (readonly number[])[] = [
    gravity,
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (const axis of axes) {
    const size: number = Math.sqrt(
      axis[0] * axis[0] + axis[1] * axis[1] + axis[2] * axis[2],
    );
    if (size === 0) continue;
    const lies: number = (axis[0] * along[0] +
      axis[1] * along[1] +
      axis[2] * along[2]) /
      size;
    const across: readonly number[] = axis.map(
      (one, k) => one / size - lies * along[k],
    );
    const wide: number = Math.sqrt(
      across[0] * across[0] + across[1] * across[1] + across[2] * across[2],
    );
    // One of the three axes lies at least 54 degrees off any chord.
    if (wide > 1 / 2) return across.map((one) => one / wide);
  }
  return [0, -1, 0];
}
