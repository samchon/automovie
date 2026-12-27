import { AutoMovieGeometryMath, AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type { IAutoMovieGarmentSolver, IAutoMovieMeshCrossing, IAutoMovieVector2 } from "@automovie/interface";

import { untangleGarmentStart } from "../garment-wear/untangleGarmentStart";
import type { IGarmentFaceLimit } from "./IGarmentFaceLimit";
import type { IGarmentTouch } from "./IGarmentTouch";
import type { IGarmentWall } from "./IGarmentWall";
import { limitGarmentFace } from "./limitGarmentFace";
import { prepareGarmentFaceLimit } from "./prepareGarmentFaceLimit";
import { prepareGarmentPatches } from "./prepareGarmentPatches";
import { prepareGarmentRows } from "./prepareGarmentRows";

/**
 * Let a cloth give after the skin has carried it into a pose: its edges return
 * to their length, and it leaves whatever it was carried through.
 *
 * The carried cloth stretches where the skin parts and gathers where it folds.
 * Every edge that grew is brought back to its worn length, one after another in
 * every round, and no face is drawn out beyond its fabric's limit. An edge that
 * shrank first gives up what it was worn stretched and resists only below its
 * flat length. While it stands off the skin that stretch draws it in, so tight
 * cloth keeps to the skin. A held opening stays where the skin carries it, and
 * every point is pushed out to its distance from the face of the skin that it
 * belongs to. A round carries a pull one edge far, so between them whole patches
 * of the cloth move, and momentum spares most rounds from one such move to the
 * next. In the end the middles of the edges and faces are pushed out as well, because a
 * round surface rises between three points that all lie clear of it, and each face clears the
 * farthest point that stands out below it. Faces of the cloth that then still pierce each
 * other are parted, in a few turns over what lies around them alone. A pose
 * depends on no pose before it.
 *
 * @reference M. Mueller et al., Position based dynamics, J. Vis. Commun. Image
 *   Represent. 18(2), 2007, 109-118: distance constraints solved in turn, and
 *   contact with planes that are looked up between the rounds.
 * @reference H. Wang, A Chebyshev semi-iterative approach for accelerating
 *   projective and position-based dynamics, ACM Trans. Graph. 34(6), 2015: the
 *   weights of the momentum. The other values are chosen here.
 *
 * @param props.chart Particles of the cloth on the neutral skin.
 * @param props.indices Particle triples of its faces.
 * @param props.flat Place of each corner of each face on its flat pattern, in
 *   the order of `indices`.
 * @param props.stretch Greatest admitted extension of the fabric over that.
 * @param props.thickness Nominal and local full thicknesses in the draw order.
 * @param props.held Particles of the openings that are held where the skin carries them.
 * @param props.ties Pairs of particles that a button or a stitch holds together.
 * @param props.under The surfaces below in their neutral pose: the skin, which
 *   is `solid`, and then every garment beneath.
 * @returns Settles the carried particles in place, with every surface already
 *   in its pose. The callback receives each pair of faces that pierce each other in the end.
 */
export function prepareGarmentSettle(props: {
  readonly chart: Float64Array;
  readonly indices: ArrayLike<number>;
  readonly flat: readonly IAutoMovieVector2[];
  readonly stretch: number;
  readonly thickness?: IAutoMovieGarmentSolver.IThickness;
  readonly held: readonly number[];
  readonly ties: readonly (readonly [number, number])[];
  readonly under: readonly { readonly touch: IGarmentTouch; readonly gap: number; readonly solid: boolean }[];
}): (positions: Float64Array, pierced?: (face: number, other: number) => void) => void {
  const { chart, indices } = props;
  const count: number = chart.length / 3;
  const { edges, folds, hinges, row } = pairParticles(indices, count);
  const seams: number = edges.length / 2;
  const sides: Uint32Array = Uint32Array.from([...edges, ...props.ties.flat()]);
  const bends: Uint32Array = Uint32Array.from(folds);
  const [lengths, spans] = [
    measurePairs(chart, sides),
    measurePairs(chart, bends),
  ];
  // Stretched cloth draws together to its flat length before it folds.
  const least: Float64Array = measureLeast(
    indices,
    props.flat,
    lengths,
    edges,
    count,
  );
  const folded: Float64Array = spans.map((span, i) => {
    const [worn, flat] = [0, 1, 2, 3].reduce(
      ([sum, short], k) => {
        const side: number = hinges[4 * i + k]!;
        return [sum + lengths[side]!, short + least[side]!];
      },
      [0, 0],
    );
    return worn > 0 ? span * flat! / worn! : span;
  });

  const patches = prepareGarmentPatches({
    count,
    sides,
    lengths,
    held: props.held,
    hold,
    grip: HOLD,
  });
  const faces: IGarmentFaceLimit[] = [];
  const limits: (IGarmentFaceLimit | null)[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const face: IGarmentFaceLimit | null = prepareGarmentFaceLimit(
      chart,
      [indices[i]!, indices[i + 1]!, indices[i + 2]!],
      [props.flat[i]!, props.flat[i + 1]!, props.flat[i + 2]!],
      AIM * props.stretch,
    );
    limits.push(face);
    if (face) faces.push(face);
  }

  // A sample is a particle, the middle of an edge or the middle of a face.
  const middle: number = count + seams;
  const total: number = middle + indices.length / 3;
  const every: Uint32Array = Uint32Array.from({ length: total }, (_, i) => i);
  const particles: Uint32Array = every.subarray(0, count);
  const samples: Uint32Array = new Uint32Array(3 * total);
  for (let i: number = 0; i < count; ++i) samples[3 * i] = i;
  for (let i: number = 0; i < seams; ++i)
    samples.set([edges[2 * i]!, edges[2 * i + 1]!], 3 * (count + i));
  samples.set(indices, 3 * middle);
  const partsOf = (i: number): number => i < count
    ? 1
    : i < middle
      ? 2
      : 3;
  const spot: Float64Array = new Float64Array(3);
  const place: Float64Array = new Float64Array(8);
  /** The corners of a face, and what stands out farthest through it, as `IGarmentTouch.rise` writes it. */
  const [corners, top]: [Float64Array, Float64Array] = [new Float64Array(9), new Float64Array(7)];
  // A common edge or corner has to clear both its incident faces. The
  // centroid carries the material of that triangle alone.
  const base: number = (props.thickness?.base ?? 0) / 2;
  const local: Float64Array | undefined = props.thickness?.faces ? new Float64Array(total) : undefined;
  if (local)
    for (let i: number = 0; i < indices.length; ++i) {
      const f: number = Math.floor(i / 3);
      const radius: number = props.thickness!.faces![f]! / 2;
      const p: number = indices[i]!;
      const edge: number = count + row(p, indices[3 * f + (i + 1) % 3]!);
      local[p] = Math.max(local[p]!, radius);
      local[edge] = Math.max(local[edge]!, radius);
      local[middle + f] = radius;
    }
  const skinGap = (i: number): number => Math.max(props.under[0]?.gap ?? 0, local?.[i] ?? base);

  const under = props.under.map(({ touch, gap, solid }) => {
    const own: Int32Array = new Int32Array(total).fill(-1);
    const rooms: Float64Array = new Float64Array(total).fill(Infinity);
    const gaps: Float64Array = new Float64Array(total);
    const target = (i: number): number => solid ? skinGap(i) : gap + ((local?.[i] ?? base) - base);
    /** For each face the room that it keeps from the point that stands out farthest below it, and where that stands. */
    const rise = {
      gaps: Float64Array.from({ length: total - middle }, (_, face) => target(middle + face)),
      shares: new Float64Array(3 * (total - middle)),
      planes: new Float64Array(4 * (total - middle)),
      on: new Uint8Array(total - middle),
    };
    for (let i: number = 0; i < total; ++i) {
      locate(chart, i);
      const face: number = touch.own(spot[0]!, spot[1]!, spot[2]!);
      const room: number = touch.near(face, spot[0]!, spot[1]!, spot[2]!, place);
      if (room === Infinity || (!solid && room <= 0))
        continue;
      own[i] = face;
      // A cloth that is worn closer stays as close, by the plane that it is pushed off.
      rooms[i] = (spot[0]! - place[0]!) * place[3]! + (spot[1]! - place[1]!) * place[4]! + (spot[2]! - place[2]!) * place[5]!;
      gaps[i] = Math.min(target(i) + place[6]! + RISE, rooms[i]!);
      if (i >= middle) rise.gaps[i - middle] = Math.min(target(i), -climb(touch, chart, i, room, target(i)));
    }
    return { touch, solid, own, gaps, rooms, target, rise, planes: new Float64Array(4 * total), on: new Uint8Array(total) };
  });
  // `seen` and `clear`: where a sample was looked at last, and how far it may
  // move from there before any skin can come within its gap.
  const aside = {
    planes: new Float64Array(4 * total),
    on: new Uint8Array(total),
    seen: new Float64Array(3 * total),
    clear: new Float64Array(total),
  };
  const lifted: Uint8Array = new Uint8Array(count);
  const meet = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: Array.from(chart), indices: Array.from(indices), normals: null, uvs: null, skin: null,
  });
  // Only a cloth that crosses itself ever needs a local pass.
  let incident: ReturnType<typeof prepareGarmentRows> | undefined;
  let connected: ReturnType<typeof prepareGarmentRows> | undefined;
  return settle;

  function settle(positions: Float64Array, pierced?: (face: number, other: number) => void): void {
    const carried: Float64Array = positions.slice();
    const [last, before]: [Float64Array, Float64Array] = [
      positions.slice(),
      positions.slice(),
    ];
    const history = { before, last, displacement: 0 };
    const move = patches();
    const walls: readonly IGarmentWall[] = under.slice(0, 1);
    let weight: number = 1;
    aside.clear.fill(-1);
    for (let round: number = 0; round < ROUNDS; ++round) {
      const since: number = round % EVERY;
      if (round > 0 && since === 0) {
        const from: Float64Array = positions.slice();
        move(positions, carried, walls, () => rest(positions, particles));
        // The momentum takes this for a move of the frame and not for speed.
        for (let i: number = 0; i < positions.length; ++i) {
          const way: number = positions[i]! - from[i]!;
          last[i]! += way;
          before[i]! += way;
        }
      }
      if (since === 0) look(positions, particles);
      draw(positions, sides, lengths, least, PULL, PRESS);
      tense(positions);
      draw(positions, bends, spans, folded, FOLD, FOLD);
      hold(positions, carried, positions);
      for (const face of faces) limitGarmentFace(positions, face);
      history.displacement = 0;
      push(positions, particles, history);
      let maxDelta: number = history.displacement;
      for (let i: number = 0; i < positions.length; ++i) {
        const delta: number = Math.abs(positions[i]! - last[i]!);
        if (delta > maxDelta) maxDelta = delta;
      }
      weight =
        since < WARM ? 1 : since === WARM ? 2 / (2 - PACE * PACE) : 4 / (4 - PACE * PACE * weight);
      for (let i: number = 0; i < positions.length; ++i) {
        if (since >= WARM)
          positions[i] = before[i]! + weight * (positions[i]! -
          before[i]!);
        before[i] = last[i]!;
        last[i] = positions[i]!;
      }
      // Immediately at round 0 if already in equilibrium, or after at least one patch pass.
      if (since === 0 && maxDelta <= CONVERGED) break;
    }
    finish(positions, last);
    for (let turn: number = 0; ; ++turn) {
      const { crossings } = meet(positions);
      if (crossings.length === 0) return;
      if (turn === PARTS) {
        for (const { triangle, other } of crossings) pierced?.(triangle, other);
        return;
      }
      const around: number[] = surround(crossings);
      untangleGarmentStart({
        points: positions,
        faces: around,
        thickness: props.thickness?.base ?? 0,
        // What lies below is cleared behind it.
        clear: () => undefined,
      });
      finish(positions, last, around);
    }
  }

  /** The particle triples of all faces that meet or stand beside a face of some crossings. */
  function surround(crossings: readonly IAutoMovieMeshCrossing[]): number[] {
    const near = new Set<number>();
    for (const { triangle, other } of crossings)
      for (const face of [triangle, other])
        for (let corner: number = 0; corner < 3; ++corner) near.add(indices[3 * face + corner]!);
    const rows = incident ??= prepareGarmentRows(count, indices, 3);
    for (const face of rows(near))
      for (let corner: number = 0; corner < 3; ++corner) near.add(indices[3 * face + corner]!);
    const all: number[] = [];
    for (const face of rows(near))
      for (let corner: number = 0; corner < 3; ++corner) all.push(indices[3 * face + corner]!);
    return all;
  }

  /**
   * Clear the middles of edges and faces, and what stands out between them.
   *
   * @param around Particles that have moved since the whole cloth was finished. Only what hangs on them is
   *   finished then, and on every other one that this moves on. Absent: the whole cloth.
   */
  function finish(positions: Float64Array, last: Float64Array, around?: readonly number[]): void {
    const loose = around && new Set(around);
    let part: IPart = loose ? partOf(loose) : { samples: every, sides: undefined, faces, touched: particles };
    for (let round: number = 0; round < FINISH; ++round) {
      look(positions, part.samples);
      if (!loose) last.set(positions);
      else for (const particle of part.touched)
        for (let k: number = 3 * particle; k < 3 * particle + 3; ++k) last[k] = positions[k]!;
      for (let i: number = 0; i < 4; ++i) {
        if (round + 1 < FINISH)
          draw(positions, sides, lengths, least, PULL, PRESS, part.sides);
        for (const face of part.faces) limitGarmentFace(positions, face);
        push(positions, part.samples);
      }
      let still: boolean = true;
      let wider: boolean = false;
      for (const particle of part.touched) {
        const at: number = 3 * particle;
        if (Math.abs(positions[at]! - last[at]!) <= CONVERGED &&
          Math.abs(positions[at + 1]! - last[at + 1]!) <= CONVERGED &&
          Math.abs(positions[at + 2]! - last[at + 2]!) <= CONVERGED) continue;
        still = false;
        if (!loose) break;
        if (loose.has(particle)) continue;
        loose.add(particle);
        wider = true;
      }
      if (still) break;
      if (wider && loose) part = partOf(loose);
    }
  }

  /** Everything that hangs on one of some particles. */
  function partOf(loose: ReadonlySet<number>): IPart {
    const sideRows = (connected ??= prepareGarmentRows(count, sides, 2))(loose);
    const faceRows = (incident ??= prepareGarmentRows(count, indices, 3))(loose);
    const touched = new Set(loose);
    const rows = [...loose].sort((a, b) => a - b);
    for (const side of sideRows) {
      touched.add(sides[2 * side]!).add(sides[2 * side + 1]!);
      // A tie acts on its ends but has no sample at its middle.
      if (side < seams) rows.push(count + side);
    }
    const part: IGarmentFaceLimit[] = [];
    for (const face of faceRows) {
      rows.push(middle + face);
      for (let corner: number = 0; corner < 3; ++corner) touched.add(indices[3 * face + corner]!);
      const limit = limits[face];
      if (limit) part.push(limit);
    }
    return { samples: Uint32Array.from(rows), sides: sideRows, faces: part, touched: Uint32Array.from(touched) };
  }

  /** Read the plane of every surface that some samples may touch. */
  function look(positions: Float64Array, rows: Uint32Array): void {
    if (rows === every || rows === particles) aside.on.fill(0, 0, rows.length);
    else for (const i of rows) aside.on[i] = 0;
    for (const { touch, solid, own, planes, on, rooms, gaps, target, rise } of under)
      for (const i of rows) {
        on[i] = 0;
        if (i >= middle) rise.on[i - middle] = 0;
        if (solid && own[i]! < 0) continue;
        locate(positions, i);
        const [x, y, z] = [spot[0]!, spot[1]!, spot[2]!];
        const reach: number = target(i);
        const watch: number = Math.max(WATCH, reach + (touch.extra ?? 0) + RISE);
        // A lower garment can slide under a previously uncovered point. Its
        // current faces determine support, even past the original free edge.
        let distance: number = solid
          ? touch.near(own[i]!, x, y, z, place)
          : touch.any(x, y, z, watch, place);
        if (!solid && distance === Infinity && own[i]! >= 0)
          distance = touch.near(own[i]!, x, y, z, place);
        if (distance < watch) {
          if (!solid) gaps[i] = Math.min(reach + place[6]! + RISE, rooms[i]!);
          on[i] = 1;
          keep(planes, i);
        }
        if (i >= middle && climb(touch, positions, i, distance, reach) > -Infinity) {
          rise.on[i - middle] = 1;
          rise.shares.set(top.subarray(0, 3), 3 * (i - middle));
          rise.planes.set(top.subarray(3), 4 * (i - middle));
        }
        if (!solid || distance < ASIDE) continue;
        const [u, v, w] = [place[0]!, place[1]!, place[2]!];
        // Another part of the skin may come nearer than the one that the point belongs to.
        const { seen, clear } = aside;
        if (
          AutoMovieGeometryMath.hypot(x - seen[3 * i]!, y - seen[3 * i + 1]!, z - seen[3 * i + 2]!) <
          clear[i]!
        )
          continue;
        const nearest: number = Math.min(
          touch.any(x, y, z, watch, place),
          watch,
        );
        seen.set(spot, 3 * i);
        clear[i] = nearest - 2 * reach;
        if (clear[i]! >= 0) continue;
        if (AutoMovieGeometryMath.hypot(place[0]! - u, place[1]! - v, place[2]! - w) <= ASIDE)
          continue;
        aside.on[i] = 1;
        keep(aside.planes, i);
      }
  }

  /**
   * Read what stands out farthest through the face whose middle is sample `i`, from the place below that middle.
   *
   * @param distance Metres between the middle and the surface, whose place was read last.
   * @returns As {@link IGarmentTouch.rise}, and `-Infinity` where no point of the surface can come within `gap`.
   */
  function climb(touch: IGarmentTouch, positions: ArrayLike<number>, i: number, distance: number, gap: number): number {
    if (distance === Infinity) return -Infinity;
    let wide: number = 0;
    for (let corner: number = 0; corner < 3; ++corner) {
      const at: number = 3 * samples[3 * i + corner]!;
      let square: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const value: number = positions[at + axis]!;
        corners[3 * corner + axis] = value;
        square += (value - spot[axis]!) * (value - spot[axis]!);
      }
      wide = Math.max(wide, square);
    }
    if (distance > Math.sqrt(wide) + gap + (touch.extra ?? 0)) return -Infinity;
    return touch.rise(place[7]!, corners, place.subarray(3, 6), WATCH, top);
  }

  function keep(planes: Float64Array, i: number): void {
    for (let axis: number = 0; axis < 3; ++axis)
      planes[4 * i +
      axis] = place[3 +
      axis]!;
    planes[4 * i +
      3] =
      place[0]! * place[3]! + place[1]! * place[4]! + place[2]! * place[5]!;
  }

  /** Draw stretched edges together where the cloth stands farther off the skin than it was worn. */
  function tense(positions: Float64Array): void {
    const { planes, on, own, rooms } = under[0]!;
    for (let i: number = 0; i < count; ++i) {
      const [at, to]: [number, number] = [3 * i, 4 * i];
      lifted[i] = own[i]! >= 0 && (!on[i] || planes[to]! * positions[at]! + planes[to + 1]! * positions[at + 1]! +
        planes[to + 2]! * positions[at + 2]! - planes[to + 3]! > rooms[i]! + RISE) ? 1 : 0;
    }
    for (let i: number = 0; i < least.length; ++i) {
      const [p, q] = [sides[2 * i]!, sides[2 * i + 1]!];
      if (!lifted[p] && !lifted[q]) continue;
      const [a, b] = [3 * p, 3 * q];
      const [x, y, z] = [
        positions[b]! - positions[a]!,
        positions[b + 1]! - positions[a + 1]!,
        positions[b + 2]! - positions[a + 2]!,
      ];
      const length: number = Math.sqrt(x * x + y * y + z * z);
      if (length <= least[i]!) continue;
      const move: number = TENSE * (length - least[i]!) / (2 * length);
      positions[a]! += move * x;
      positions[a + 1]! += move * y;
      positions[a + 2]! += move * z;
      positions[b]! -= move * x;
      positions[b + 1]! -= move * y;
      positions[b + 2]! -= move * z;
    }
  }

  /** Add to `out` the way of the held points back to where the skin carried them. */
  function hold(
    positions: Float64Array,
    carried: Float64Array,
    out: Float64Array,
  ): void {
    for (const i of props.held)
      for (let axis: number = 3 *
        i; axis < 3 * i + 3; ++axis)
        out[axis]! += HOLD * (carried[axis]! -
        positions[axis]!);
  }

  /** Push the samples off other parts of the skin, then off their own skin and the garments below, which have the last word. */
  function push(positions: Float64Array, rows: Uint32Array, history?: IHistory): void {
    for (const i of rows)
      if (aside.on[i]) lift(positions, aside.planes, i, skinGap(i), history);
    rest(positions, rows, history);
  }

  /** Push the samples off their own skin and the garments below. */
  function rest(positions: Float64Array, rows: Uint32Array, history?: IHistory): void {
    for (const { planes, on, gaps, rise } of under) {
      for (const i of rows)
        if (on[i]) lift(positions, planes, i, gaps[i]!, history);
      for (const i of rows)
        if (i >= middle && rise.on[i - middle]) raise(positions, rise, i);
    }
  }

  /** Move a face off the point that stands out farthest below it. */
  function raise(
    positions: Float64Array,
    { gaps, shares, planes }: Record<"gaps" | "shares" | "planes", Float64Array>,
    i: number,
  ): void {
    const face: number = i - middle;
    const plane: Float64Array = planes.subarray(4 * face, 4 * face + 4);
    let short: number = gaps[face]! + plane[3]!;
    for (let corner: number = 0; corner < 3; ++corner)
      for (let axis: number = 0; axis < 3; ++axis)
        short -= shares[3 * face + corner]! * plane[axis]! * positions[3 * samples[3 * i + corner]! + axis]!;
    if (short <= 0) return;
    for (let corner: number = 0; corner < 3; ++corner)
      for (let axis: number = 0; axis < 3; ++axis)
        positions[3 * samples[3 * i + corner]! + axis]! += short * plane[axis]!;
  }

  function lift(
    positions: Float64Array,
    planes: Float64Array,
    i: number,
    gap: number,
    history?: IHistory,
  ): void {
    locate(positions, i);
    const at: number = 4 * i;
    const short: number = gap + planes[at + 3]! -
      (planes[at]! * spot[0]! +
        planes[at +
        1]! * spot[1]! +
        planes[at +
        2]! * spot[2]!);
    if (short <= 0) return;
    for (let part: number = partsOf(i) - 1; part >= 0; --part) {
      const base: number = 3 * samples[3 * i + part]!;
      for (let axis: number = 0; axis < 3; ++axis)
        positions[base + axis]! += short * planes[at + axis]!;
      if (!history) continue;
      // The motion of the contact plane carries no momentum. Carry the
      // previous iterates onto it along the normal, preserving tangential
      // motion. Test convergence against the unshifted last iterate too.
      let last: number = 0;
      let before: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const k: number = base + axis;
        const delta: number = positions[k]! - history.last[k]!;
        history.displacement = Math.max(history.displacement, Math.abs(delta));
        last += delta * planes[at + axis]!;
        before += (positions[k]! - history.before[k]!) * planes[at + axis]!;
      }
      for (let axis: number = 0; axis < 3; ++axis) {
        history.last[base + axis]! += last * planes[at + axis]!;
        history.before[base + axis]! += before * planes[at + axis]!;
      }
    }
  }

  function locate(positions: ArrayLike<number>, i: number): void {
    const parts: number = partsOf(i);
    for (let axis: number = 0; axis < 3; ++axis) {
      let sum: number = 0;
      for (let part: number = 0; part < parts; ++part)
        sum += positions[3 * samples[3 * i +
        part]! +
        axis]!;
      spot[axis] = sum / parts;
    }
  }
}

/** What of a cloth is finished. */
interface IPart {
  readonly samples: Uint32Array;

  /** Every particle that a sample, side or face of this part can move. */
  readonly touched: Uint32Array;

  /** Rows of its pairs, all of them where it is absent. */
  readonly sides: Uint32Array | undefined;
  readonly faces: readonly IGarmentFaceLimit[];
}

/** Particle history used only by the accelerated vertex rounds. */
interface IHistory {
  readonly before: Float64Array;
  readonly last: Float64Array;
  displacement: number;
}

/** Rounds of the settling. */
const ROUNDS: number = 240;

/** Metres by which nothing moves in a round of a cloth that lies as it should. */
const CONVERGED: number = 1e-6;

/**
 * Rounds between two moves of whole patches, after each of which the surfaces
 * below are looked at again.
 */
const EVERY: number = 6;

/** Rounds at the end that also keep the middles of edges and faces clear, and no longer draw a held opening. */
const FINISH: number = 8;

/** Turns in which faces that pierce each other are parted. What is left then is told. A guess. */
const PARTS: number = 4;

/** Share of an edge's error that one round takes back when it is longer than it was worn. */
const PULL: number = 1;

/**
 * The same when it is shorter. Cloth folds before it presses together, and a
 * greater share here or in `FOLD` keeps taut cloth beside a fold beyond its limit.
 */
const PRESS: number = 0.02;

/** Share by which stretched cloth that stands off the skin draws together towards its flat length. */
const TENSE: number = 1;

/** Share by which two faces return to the angle that they had. */
const FOLD: number = 0.005;

/** Share of its way back to the skin that a held point takes in one round. */
const HOLD: number = 0.03;

/** Guess at how fast the plain rounds converge, for the weights of the momentum. */
const PACE: number = 0.95;

/** Plain rounds after a move of the patches before the momentum sets in again. */
const WARM: number = 1;

/** Share of the fabric's stretch that the rounds aim at, since the skin has the last word in each. */
const AIM: number = 0.98;

/** Way in metres that a round surface may rise between the samples of the cloth over it. */
const RISE: number = 0.001;

/** Greatest distance in metres at which a surface is watched. */
const WATCH: number = 0.02;

/** Distance in metres from its own skin at which a point may meet another part of it. */
const ASIDE: number = 0.004;

/** Bring every pair, or only those of some rows, back between its least and its greatest length. */
function draw(
  positions: Float64Array, pairs: Uint32Array, most: Float64Array, least: Float64Array, pull: number, press: number,
  rows?: Uint32Array,
): void {
  for (let at: number = 0; at < (rows ?? most).length; ++at) {
    const i: number = rows ? rows[at]! : at;
    const [a, b] = [3 * pairs[2 * i]!, 3 * pairs[2 * i + 1]!];
    const [x, y, z] = [
      positions[b]! - positions[a]!,
      positions[b + 1]! - positions[a + 1]!,
      positions[b + 2]! - positions[a + 2]!,
    ];
    const length: number = Math.sqrt(x * x + y * y + z * z);
    if (length === 0) continue;
    const move: number = (length > most[i]! ? pull * (length - most[i]!) : press * Math.min(0, length - least[i]!)) /
      (2 *
      length);
    positions[a]! += move * x;
    positions[a + 1]! += move * y;
    positions[a + 2]! += move * z;
    positions[b]! -= move * x;
    positions[b + 1]! -= move * y;
    positions[b + 2]! -= move * z;
  }
}

/** The flat length of every edge that is worn longer, by the shorter of its two faces. */
function measureLeast(
  indices: ArrayLike<number>, flat: readonly IAutoMovieVector2[], worn: Float64Array, edges: readonly number[], count: number,
): Float64Array {
  const least: Float64Array = worn.slice();
  const rows: Map<number, number> = new Map();
  const side = (a: number, b: number): number => Math.min(a, b) * count +
    Math.max(a, b);
  for (let i: number = 0; i < edges.length; i += 2)
    rows.set(side(edges[i]!, edges[i + 1]!), i / 2);
  for (let i: number = 0; i < indices.length; ++i) {
    const next: number = i - i % 3 + (i + 1) % 3;
    const row: number = rows.get(side(indices[i]!, indices[next]!))!;
    const [from, to] = [flat[i]!, flat[next]!];
    least[row] =
      Math.min(least[row]!, AutoMovieGeometryMath.hypot(to.x - from.x, to.y - from.y));
  }
  return least;
}

function measurePairs(chart: Float64Array, pairs: Uint32Array): Float64Array {
  return Float64Array.from({ length: pairs.length / 2 }, (_, i) => {
    const [a, b] = [3 * pairs[2 * i]!, 3 * pairs[2 * i + 1]!];
    const x: number = chart[a]! - chart[b]!;
    const y: number = chart[a + 1]! - chart[b + 1]!;
    const z: number = chart[a + 2]! - chart[b + 2]!;
    return Math.sqrt(x * x + y * y + z * z);
  });
}

/**
 * Pair the particles along every edge, and those across it on its two faces with
 * the four edges round those faces.
 */
function pairParticles(
  indices: ArrayLike<number>, count: number,
): { edges: number[]; folds: number[]; hinges: number[]; row: (a: number, b: number) => number } {
  const [edges, folds, hinges]: [number[], number[], number[]] = [[], [], []];
  const rows: Map<number, number> = new Map();
  const spans: [number, number, number, number][] = [];
  const across: Map<number, number> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const base: number = i - i % 3;
    const [a, b, c] = [
      indices[i]!,
      indices[base + (i + 1) % 3]!,
      indices[base + (i + 2) % 3]!,
    ];
    const side: number = Math.min(a, b) * count + Math.max(a, b);
    const other: number | undefined = across.get(side);
    if (other === undefined) {
      across.set(side, c);
      rows.set(side, edges.length / 2);
      edges.push(a, b);
    } else if (other !== c) {
      folds.push(c, other);
      spans.push([a, b, c, other]);
    }
  }
  const row = (a: number, b: number): number => rows.get(
    Math.min(a, b) * count + Math.max(a, b),
  )!;
  for (const [a, b, c, other] of spans)
    hinges.push(row(a, c), row(b, c), row(a, other), row(b, other));
  return { edges, folds, hinges, row };
}
