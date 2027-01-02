import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryPrimitiveMeshingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieGeometryError,
  IAutoMovieMeshCrossing,
  IAutoMovieVector2,
} from "@automovie/interface";

import { prepareGarmentCharts } from "../garment-wear/prepareGarmentCharts";
import { untangleGarmentStart } from "../garment-wear/untangleGarmentStart";
import type { IGarmentFaceLimit } from "./IGarmentFaceLimit";
import type { IGarmentTouch } from "./IGarmentTouch";
import { layGarmentChart } from "./layGarmentChart";
import { limitGarmentFace } from "./limitGarmentFace";
import { prepareCarriedSheet } from "./prepareCarriedSheet";
import type { prepareGarmentCarriers } from "./prepareGarmentCarriers";
import { prepareGarmentFaceLimit } from "./prepareGarmentFaceLimit";
import { prepareGarmentRows } from "./prepareGarmentRows";
import type { prepareGarmentTouch } from "./prepareGarmentTouch";

/**
 * Resolve a prescribed pose through the shared sheet equations. Find the
 * planes that carry each sample on the neutral layers once, then update
 * their normals and distances on each posed surface. The stretch limit
 * and clearance of interior samples are hard geometric constraints.
 *
 * @param props.fabric The material whose thickness sets the contact band.
 * @param props.panels Runs whose own fabric supplies the local contact band.
 * @param props.thread Warp directions in the flat pattern, by face.
 * @param props.tolerance Maximum movement in metres for the sheet to be at rest.
 * @param props.chart Particles of the cloth on the neutral skin.
 * @param props.anchors Receives the neutral skin face that carries each particle.
 * @param props.bearer Private neutral skin whose owner already determines the local contact.
 * @param props.middle The skin without its thickness, on which it carries. Absent where no thickness changes over it, so
 *   that the face in contact carries as well.
 * @param props.choose The face that has to carry what lies between some particles, where the cloth states one.
 * @param props.indices Particle triples of its faces.
 * @param props.flat Place of each corner of each face on its flat pattern, in
 *   the order of `indices`.
 * @param props.charts Name of the pattern piece of each face.
 * @param props.stretch Greatest admitted extension of the fabric over that.
 * @param props.thickness Nominal and local full thicknesses in the draw order.
 * @param props.held Particles of the openings that are held where the skin carries them.
 * @param props.ties Pairs of particles that a button or a stitch holds together.
 * @param props.under The surfaces below in their neutral pose: the skin, which
 *   is `solid`, and then every garment beneath.
 * @returns Add lower layers after binding to the skin, then settle the carried
 *   particles in place with every surface in its pose. The callback receives
 *   each pair of faces that pierce each other in the end.
 */
export function prepareGarmentSettle(props: {
  readonly fabric: IAutoMovieGarmentSolver.ICarried["fabric"];
  readonly thread?: Float64Array;
  readonly panels?: IAutoMovieGarmentSolver.ICarried["panels"];
  readonly tolerance?: number;
  readonly chart: Float64Array;
  readonly anchors?: Uint32Array;
  readonly bearer?: ReturnType<typeof prepareGarmentTouch>;
  readonly middle?: IGarmentTouch;
  readonly choose?: ReturnType<typeof prepareGarmentCarriers>["choose"];
  readonly indices: ArrayLike<number>;
  readonly flat: readonly IAutoMovieVector2[];
  readonly charts?: readonly string[];
  readonly stretch: number;
  readonly thickness?: IAutoMovieGarmentSolver.IThickness;
  readonly held: readonly number[];
  readonly ties: readonly (readonly [number, number])[];
  readonly under: readonly { readonly touch: IGarmentTouch; readonly gap: number; readonly solid: boolean }[];
}): {
  readonly errors: readonly IAutoMovieGeometryError[];
  readonly tolerance: number;
  readonly addLayer: (touch: IGarmentTouch, gap: number) => void;
  readonly settle: (
    positions: Float64Array,
    pierced?: (face: number, other: number) => void,
    bearer?: ReturnType<typeof prepareGarmentTouch>,
  ) => number;
} {
  const { chart, indices } = props;
  const count: number = chart.length / 3;
  const laid = layGarmentChart(chart, indices, props.flat, props.charts);
  const places = laid.stated ? props.flat : laid.flat;
  const charts = prepareGarmentCharts(indices, count, (corner) => places[corner]!, laid.piece);
  const { edges, folds, row } = pairParticles(indices, count);
  const seams: number = edges.length / 2;
  const sides: Uint32Array = Uint32Array.from([...edges, ...props.ties.flat()]);
  // Distances across a hinge distinguish bending from rigid motion.
  const pairs = Uint32Array.from([...sides, ...folds]);
  const lengths = measurePairs(chart, pairs);
  const holds: ReadonlySet<number> = new Set(props.held);
  // A wrong number of places reaches the sheet as it is, which tells it and takes the rest places.
  const sheet = prepareCarriedSheet(
    { ...props, flat: laid.stated ? laid.flat : props.flat },
    chart,
    sides,
    { pairs, deformed },
  );

  // Reserve one ply beyond the requested gap for the rise between samples.
  // Distinguish a displacement to one part in a thousand of that band.
  const band: number = props.fabric.thickness;
  const converged: number = props.tolerance ?? band / 1000;
  // A projection can move a sample along an incident edge. Stitches between
  // distant points do not increase the reach of the surface itself.
  let span: number = band;
  for (let i: number = 0; i < seams; ++i) span = Math.max(span, lengths[i]!);
  const faces: IGarmentFaceLimit[] = [];
  const limits: (IGarmentFaceLimit | null)[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const face: IGarmentFaceLimit | null = prepareGarmentFaceLimit(
      chart,
      [indices[i]!, indices[i + 1]!, indices[i + 2]!],
      [laid.flat[i]!, laid.flat[i + 1]!, laid.flat[i + 2]!],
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
  for (let i: number = 0; i < seams; ++i) {
    const dst: number = 3 * (count + i);
    samples[dst] = edges[2 * i]!;
    samples[dst + 1] = edges[2 * i + 1]!;
  }
  samples.set(indices, 3 * middle);
  const partsOf = (i: number): number => i < count ? 1 : i < middle ? 2 : 3;
  const spot: Float64Array = new Float64Array(3);
  const place: Float64Array = new Float64Array(8);
  /** The same on the skin without its thickness. */
  const beneath: Float64Array = new Float64Array(8);
  const normal = place.subarray(3, 6);
  /** The corners of a face, and what stands out farthest through it, as `IGarmentTouch.rise` writes it. */
  const [corners, top]: [Float64Array, Float64Array] = [
    new Float64Array(9),
    new Float64Array(7),
  ];
  const shares = top.subarray(0, 3), plane = top.subarray(3);
  // A common edge or corner has to clear both its incident faces. The
  // centroid carries the material of that triangle alone.
  const base: number = (props.thickness?.base ?? 0) / 2;
  const local: Float64Array | undefined = props.thickness?.faces
    ? new Float64Array(total)
    : undefined;
  // One ply of the local fabric sets the contact band. The physical
  // radius accounts for the measured stack of plies separately.
  const bands = props.panels?.length ? new Float64Array(total) : undefined;
  if (bands) {
    bands.fill(band, middle);
    for (const { from, count, fabric } of props.panels!)
      bands.fill(fabric.thickness, middle + from, middle + from + count);
  }
  if (local || bands)
    for (let i = 0; i < indices.length; ++i) {
      const f: number = Math.floor(i / 3);
      const p: number = indices[i]!;
      const edge: number = count + row(p, indices[3 * f + (i + 1) % 3]!);
      if (local) {
        const radius: number = props.thickness!.faces![f]! / 2;
        local[p] = Math.max(local[p]!, radius);
        local[edge] = Math.max(local[edge]!, radius);
        local[middle + f] = radius;
      }
      if (bands) {
        const ply: number = bands[middle + f]!;
        bands[p] = Math.max(bands[p]!, ply);
        bands[edge] = Math.max(bands[edge]!, ply);
      }
    }
  const plyAt = (i: number): number => bands?.[i] || band;
  const skinGap = (i: number): number => Math.max(
    props.under[0]?.gap ?? 0,
    local?.[i] ?? base,
  );

  let normals: number[] | undefined;
  // In a narrow slot the opposite wall still obstructs the cloth, even
  // though it carries neither the cloth nor the lattice.
  let opposite: Map<number, { touch: IGarmentTouch; face: number; gap: number }> | undefined;
  const prepare = ({ touch, gap, solid }: (typeof props.under)[number]) => {
    const own: Int32Array = new Int32Array(total).fill(-1);
    const rooms: Float64Array = new Float64Array(total).fill(Infinity);
    const gaps: Float64Array = new Float64Array(total);
    const target = (i: number): number => solid
      ? skinGap(i)
      : gap + ((local?.[i] ?? base) - base);
    /** For each face the room that it keeps from the point that stands out farthest below it, and where that stands. */
    const rise = {
      gaps: Float64Array.from({ length: total - middle }, (_, face) =>
        target(middle + face),
      ),
      shares: new Float64Array(3 * (total - middle)),
      planes: new Float64Array(4 * (total - middle)),
      on: new Uint8Array(total - middle),
    };
    for (let i: number = 0; i < total; ++i) {
      locate(chart, i);
      const x: number = spot[0]!;
      const y: number = spot[1]!;
      const z: number = spot[2]!;
      let face: number;
      let room: number;
      if (solid && props.bearer && touch === props.bearer)
        [face, room] = props.bearer.initial(x, y, z, place);
      else {
        face = touch.own(x, y, z);
        room = touch.near(face, x, y, z, place);
      }
      if (room !== Infinity) face = place[7]!;
      const reach = target(i);
      const stated = solid ? props.choose?.(samples.subarray(3 * i, 3 * i + partsOf(i)), x, y, z) : undefined;
      /** Whether the side of the cloth tells the face, and not its distance alone. */
      let told = false;
      if (stated !== undefined) {
        const clearance = room > 0 && room !== Infinity ? reach + Math.max(0, place[6]!) : 0;
        const [near, original] = [face, planeDistance()];
        face = stated;
        const wall = room;
        room = touch.near(face, x, y, z, place);
        // Other skin was worn inside its clearance, as the wall across a slot is. It keeps that distance.
        if (wall < clearance && (room === Infinity || place[7] !== near))
          (opposite ??= new Map()).set(i, { touch, face: near, gap: original });
      } else if (solid && room > 0 && room < Math.max(reach, reach + place[6]! + plyAt(i))) {
        // An adjacent surface may be nearer at the middle of a face even
        // outside the clearance. Find the inner support throughout the same
        // distance that the contact plane below can hold the cloth off.
        normals ??=
          AutoMovieGeometryPrimitiveMeshingOperations.vertexNormals(chart, indices, { x: 0, y: 0, z: 0 });
        let nx = 0, ny = 0, nz = 0;
        for (let k = 0; k < partsOf(i); ++k) {
          const at = 3 * samples[3 * i + k]!;
          nx += normals[at]!;
          ny += normals[at + 1]!;
          nz += normals[at + 2]!;
        }
        if (
          (place[0]! -
          x) * nx + (place[1]! -
          y) * ny + (place[2]! -
          z) * nz >
          0
        ) {
          const original = planeDistance();
          const clearance = reach + Math.max(0, place[6]!);
          const step = reach / AutoMovieGeometryMath.hypot(nx, ny, nz);
          const inner = touch.own(x - step * nx, y - step * ny, z - step * nz);
          if (inner !== face) {
            const distance = touch.near(inner, x, y, z, place);
            if (distance >= 0 && distance < Infinity &&
              (place[0]! -
                x) * nx + (place[1]! -
                y) * ny + (place[2]! -
                z) * nz < 0) {
              // Only a sample worn inside the opposite wall's clearance
              // belongs to a narrow slot. A farther face centre still
              // rebinds to its inner carrier without gaining a tighter stop.
              if (original < clearance)
                (opposite ??= new Map()).set(i, { touch, face, gap: original });
              // The offset probe selects a side. At the cloth itself a
              // different face of that side may own the closest point.
              face = place[7]!;
              room = distance;
              told = true;
            } else room = touch.near(face, x, y, z, place);
          }
        }
      }
      if (solid && i < count && props.anchors) props.anchors[i] = stated ?? carrierOf(face, told);
      if (room === Infinity && stated !== undefined) {
        // Past the free edge of its own part, other skin still obstructs the cloth.
        own[i] = face;
        gaps[i] = reach + plyAt(i);
        continue;
      }
      if (room === Infinity || (!solid && room <= 0)) continue;
      own[i] = face;
      // A cloth that is worn closer stays as close, by the plane that it is pushed off.
      rooms[i] = planeDistance();
      gaps[i] = Math.min(reach + place[6]! + plyAt(i), rooms[i]!);
      if (i >= middle)
        rise.gaps[i -
        middle] = Math.min(reach, -climb(touch, chart, i, room, reach));
    }
    return {
      touch,
      solid,
      own,
      gaps,
      rooms,
      target,
      rise,
      planes: new Float64Array(4 * total),
      on: new Uint8Array(total),
    };
  };
  const under = props.under.map(prepare);
  // `seen` and `clear`: where a sample was looked at last, and how far it may
  // move from there before any skin can come within its gap.
  const aside = {
    planes: new Float64Array(4 * total),
    faces: new Int32Array(total).fill(-1),
    seen: new Float64Array(3 * total),
    clear: new Float64Array(total),
  };
  const meet = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: Array.from(chart),
    indices: Array.from(indices),
    normals: null,
    uvs: null,
    skin: null,
  });
  // Only a cloth that crosses itself ever needs a local pass.
  let incident: ReturnType<typeof prepareGarmentRows> | undefined;
  let connected: ReturnType<typeof prepareGarmentRows> | undefined;
  // Chart identifiers precede the sheet measurements. Reversal needs the measured triangles.
  const errors: readonly IAutoMovieGeometryError[] = [...laid.identifiers, ...sheet.errors, ...laid.reversals];
  return { addLayer, settle, tolerance: converged, errors };

  /** Metres of the sample that was located last over the plane that was read last. */
  function planeDistance(): number {
    return (spot[0]! - place[0]!) * place[3]! + (spot[1]! - place[1]!) * place[4]! + (spot[2]! - place[2]!) * place[5]!;
  }

  /**
   * The face that carries the particle that was located last. A thickness changes what it touches and not the skin under
   * it, so a wall that was told apart is followed to its nearest place there, and otherwise all of the skin is asked.
   */
  function carrierOf(face: number, told: boolean): number {
    const { middle: bare } = props;
    if (!bare) return face;
    const [x, y, z] = [spot[0]!, spot[1]!, spot[2]!];
    const from = told ? face : bare.own(x, y, z);
    return bare.near(from, x, y, z, beneath) === Infinity ? from : beneath[7]!;
  }

  function addLayer(touch: IGarmentTouch, gap: number): void {
    under.push(prepare({ touch, gap, solid: false }));
  }

  function settle(
    positions: Float64Array,
    pierced?: (face: number, other: number) => void,
    bearer?: ReturnType<typeof prepareGarmentTouch>,
  ): number {
    const carried: Float64Array = positions.slice();
    const [last, before]: [Float64Array, Float64Array] = [
      positions.slice(),
      positions.slice(),
    ];
    const history: IHistory = { before, last, displacement: 0 };
    let movement = 0;
    aside.clear.fill(-1);
    if (opposite) {
      projectStops(positions, history);
      carried.set(positions);
    }
    let solve: ReturnType<typeof sheet.begin> | undefined;
    // Supports are fixed within this settle call. Particle planes depend
    // only on that particle's position. Edge and face samples still need
    // all their corners, and the final residual reads every sample anew.
    let sampled = carried;
    for (let work = 0; work < SWEEPS;) {
      if (work === 0) look(positions, particles);
      else if (under.length) {
        let size = 0;
        for (const i of particles) {
          const at = 3 * i;
          if (!history.lifted?.[i] && Object.is(positions[at], sampled[at]) &&
              Object.is(positions[at + 1], sampled[at + 1]) &&
              Object.is(positions[at + 2], sampled[at + 2])) continue;
          // Compact in place. The write index never exceeds the particle read.
          history.lifted ??= new Uint32Array(count);
          history.lifted[size++] = i;
        }
        if (size && history.lifted) {
          look(positions, history.lifted.subarray(0, size));
          history.lifted.fill(0);
        }
        // The rotation below saves the entry pose in before, except where
        // a lift projects the history too. Those particles always refresh.
        sampled = before;
      }
      // Rigid transport changes no material coordinate. Check contacts
      // anyway, since another layer may have moved independently.
      if (!solve && deformed(positions)) solve = sheet.begin(carried, limits);
      if (solve)
        for (const p of props.held)
          for (let k = 3 * p; k < 3 * p + 3; ++k) positions[k] = carried[k]!;
      const step = solve?.(positions, under);
      work += step?.turns ?? 1;
      for (const face of faces) limitGarmentFace(positions, face);
      history.displacement = 0;
      push(positions, particles, history);
      movement = Math.max(history.displacement, step?.rejected ?? 0);
      for (let k = 0; k < positions.length; ++k) {
        movement = Math.max(movement, Math.abs(positions[k]! - last[k]!));
        before[k] = last[k]!;
        last[k] = positions[k]!;
      }
      // A stitch can still miss its length while the cloth hardly moves.
      // Where nothing moved at all, another sweep reads the same again.
      if ((movement <= converged && (movement === 0 || missed(positions, true) <= converged)) ||
        (step && !step.accepted)) break;
    }
    // No later projection uses momentum. Reuse before only for the carrier's
    // private positions, after the final sheet step and until settle returns.
    let winners: IWinners | undefined;
    movement = Math.max(movement, finish(positions, last, undefined, solve ? capture : undefined));
    // Retain the whole query, so that each repair reads only its moved faces.
    for (let turn: number = 0;; ++turn) {
      const { crossings } = meet(positions, { retain: true });
      if (crossings.length === 0 || turn === PARTS) {
        const residual = Math.max(movement, missed(positions), contactMiss(positions));
        for (const { triangle, other } of crossings) pierced?.(triangle, other);
        return residual;
      }
      const around: number[] = surround(crossings);
      const moved: Set<number> = new Set(around);
      untangleGarmentStart({
        points: positions,
        faces: around,
        charts,
        thickness: props.thickness?.base ?? 0,
        // A nearby point may belong to another patch. Its incident
        // faces and support planes must follow its displacement too.
        clear: (rows): void => {
          for (const particle of rows) moved.add(particle);
        },
      });
      movement = Math.max(movement, finish(positions, last, moved, capture));
    }

    function capture(part: IPart): IWinners | undefined {
      if (!bearer || bearer !== props.bearer || under.length !== 1 ||
        under[0]!.touch !== bearer || !under[0]!.solid || !bearer.fixed()) return undefined;
      const size: number = total + Math.ceil(count / 32);
      if (size > before.byteLength / Uint32Array.BYTES_PER_ELEMENT) return undefined;
      winners ??= { bearer, words: new Uint32Array(before.buffer, before.byteOffset, size) };
      const { words } = winners;
      if (part.samples !== every) {
        // A partial snapshot must include every original sample corner,
        // even when the borrowed indices changed before the repair.
        words.fill(0, total);
        for (const p of part.touched)
          words[total + (p >>> 5)]! |= 1 << (p & 31);
        for (const i of part.samples)
          for (let k = 0; k < partsOf(i); ++k) {
            const p: number = samples[3 * i + k]!;
            if (!(words[total + (p >>> 5)]! & (1 << (p & 31)))) return undefined;
          }
      }
      return winners;
    }
  }

  /** A final push can undo another sample's clearance, even at a held opening. */
  function contactMiss(positions: Float64Array): number {
    if (!under.length && !opposite) return 0;
    aside.clear.fill(-1);
    look(positions, every);
    let most = 0;
    for (const i of every) {
      locate(positions, i);
      for (const { planes, on, gaps, rise } of under) {
        if (on[i]) most = Math.max(most, planeMiss(planes, i, gaps[i]!));
        if (i >= middle && rise.on[i - middle])
          most = Math.max(most, riseMiss(positions, rise, i));
      }
      const face = aside.faces[i]!;
      if (face >= 0) measure(under[0]!.touch, face, skinGap(i), i);
      const stop = opposite?.get(i);
      if (stop) measure(stop.touch, stop.face, stop.gap, i);
    }
    return most;

    function measure(touch: IGarmentTouch, face: number, gap: number, i: number): void {
      if (touch.near(face, spot[0]!, spot[1]!, spot[2]!, place) >= gap) return;
      keep(aside.planes, i);
      most = Math.max(most, planeMiss(aside.planes, i, gap));
    }
  }

  /**
   * Largest metres by which a stitched pair misses its length.
   *
   * @param open Read only pairs with a free end, which another sweep can still close.
   */
  function missed(positions: Float64Array, open?: boolean): number {
    let most: number = 0;
    for (let i: number = seams; i < seams + props.ties.length; ++i) {
      if (open && holds.has(pairs[2 * i]!) && holds.has(pairs[2 * i + 1]!)) continue;
      const a: number = 3 * pairs[2 * i]!;
      const b: number = 3 * pairs[2 * i + 1]!;
      const x: number = positions[b]! - positions[a]!;
      const y: number = positions[b + 1]! - positions[a + 1]!;
      const z: number = positions[b + 2]! - positions[a + 2]!;
      most = Math.max(most, Math.abs(Math.sqrt(x * x + y * y + z * z) - lengths[i]!));
    }
    return most;
  }

  /** An isometric transport keeps both the edges and the fold chords. */
  function deformed(positions: Float64Array, rows?: readonly number[]): boolean {
    const size = rows?.length ?? lengths.length;
    for (let row = 0; row < size; ++row) {
      const i = rows?.[row] ?? row;
      const a = 3 * pairs[2 * i]!;
      const b = 3 * pairs[2 * i + 1]!;
      const x = positions[b]! - positions[a]!;
      const y = positions[b + 1]! - positions[a + 1]!;
      const z = positions[b + 2]! - positions[a + 2]!;
      const length = lengths[i]!;
      const square = x * x + y * y + z * z;
      const upper = length + converged;
      const lower = length - converged;
      if (square > upper * upper || (lower > 0 && square < lower * lower))
        return true;
    }
    return false;
  }

  /** The particle triples of all faces that meet or stand beside a face of some crossings. */
  function surround(crossings: readonly IAutoMovieMeshCrossing[]): number[] {
    const near = new Set<number>();
    for (const { triangle, other } of crossings)
      for (const face of [triangle, other])
        for (let corner: number = 0; corner < 3; ++corner)
          near.add(indices[3 * face + corner]!);
    incident ??= prepareGarmentRows(count, indices, 3);
    for (const face of incident(near))
      for (let corner: number = 0; corner < 3; ++corner)
        near.add(indices[3 * face + corner]!);
    const all: number[] = [];
    for (const face of incident(near))
      for (let corner: number = 0; corner < 3; ++corner)
        all.push(indices[3 * face + corner]!);
    return all;
  }

  /**
   * Clear the middles of edges and faces, and what stands out between them.
   *
   * @param loose Particles that have moved since the whole cloth was finished. Only what hangs on them is
   *   finished then, and on every other one that this moves on. Absent: the whole cloth.
   * @param capture Start a fresh sequence of local winners after selecting the part.
   */
  function finish(
    positions: Float64Array,
    last: Float64Array,
    loose?: Set<number>,
    capture?: (part: IPart) => IWinners | undefined,
  ): number {
    let movement = 0;
    let part: IPart = loose
      ? partOf(loose)
      : { samples: every, faces, touched: particles };
    let winners: IWinners | undefined = capture?.(part);
    let prior: Float64Array | undefined;
    for (let round: number = 0; round < FINISH; ++round) {
      // Only a full pass has a snapshot of every corner. The skin stays
      // fixed between projections, including beneath edges and faces.
      look(
        positions,
        part.samples,
        loose || under.length !== 1 ? undefined : round === 0 ? null : last,
        winners, prior,
      );
      if (!loose) last.set(positions);
      else for (const particle of part.touched)
        for (let k: number = 3 *
          particle; k < 3 * particle + 3; ++k)
          last[k] = positions[k]!;
      for (let i: number = 0; i < 4; ++i) {
        for (const face of part.faces) limitGarmentFace(positions, face);
        push(positions, part.samples);
        // All four passes use the same planes and have no momentum.
        // An identical first result repeats, even if two projections cancel.
        if (i === 0 && unchanged(part.touched, positions, last)) break;
      }
      movement = 0;
      let wider: boolean = false;
      for (const particle of part.touched) {
        const at: number = 3 * particle;
        const delta = Math.max(
          Math.abs(positions[at]! - last[at]!),
          Math.abs(positions[at + 1]! - last[at + 1]!),
          Math.abs(positions[at + 2]! - last[at + 2]!),
        );
        movement = Math.max(movement, delta);
        if (delta <= converged || !loose) continue;
        if (loose.has(particle)) continue;
        loose.add(particle);
        wider = true;
      }
      if (movement <= converged) break;
      if (wider && loose) {
        part = partOf(loose);
        winners = capture?.(part);
        prior = undefined;
      } else prior = last;
    }
    if (opposite) closeSlot(positions);
    return movement;
  }

  function unchanged(
    rows: Uint32Array,
    positions: Float64Array,
    last: Float64Array,
    start: number = 0,
    end: number = rows.length,
  ): boolean {
    for (let k = start; k < end; ++k) {
      const at = 3 * rows[k]!;
      if (!Object.is(positions[at], last[at]) ||
          !Object.is(positions[at + 1], last[at + 1]) ||
          !Object.is(positions[at + 2], last[at + 2])) return false;
    }
    return true;
  }

  /** Read each stop at the current sample, even beyond the search radius. */
  function projectStops(positions: Float64Array, history?: IHistory): Set<number> {
    const moved = new Set<number>();
    for (const [i, { touch, face, gap }] of opposite!) {
      if (history && i >= count) continue;
      locate(positions, i);
      if (touch.near(face, spot[0]!, spot[1]!, spot[2]!, place) >= gap) continue;
      keep(aside.planes, i);
      if (!lift(positions, aside.planes, i, gap, history)) continue;
      for (let k = 0; k < partsOf(i); ++k) moved.add(samples[3 * i + k]!);
    }
    return moved;
  }

  /** Resolve both sides of a slot on the actual candidate, without momentum. */
  function closeSlot(positions: Float64Array): void {
    for (let round = 0; round < FINISH; ++round) {
      const moved = projectStops(positions);
      if (moved.size === 0) break;
      // A shared vertex moves the edges and faces incident on it. Keep
      // the same stretch limit and reread the carrier before projecting
      // those samples, even when the stop was on the other side.
      const part = partOf(moved);
      for (const face of part.faces) limitGarmentFace(positions, face);
      look(positions, part.samples);
      push(positions, part.samples);
    }
  }

  /** Everything that hangs on one of some particles. */
  function partOf(loose: ReadonlySet<number>): IPart {
    const sideRows = (connected ??= prepareGarmentRows(count, sides, 2))(loose);
    const faceRows = (incident ??= prepareGarmentRows(count, indices, 3))(
      loose,
    );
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
      for (let corner: number = 0; corner < 3; ++corner)
        touched.add(indices[3 * face + corner]!);
      const limit = limits[face];
      if (limit) part.push(limit);
    }
    return {
      samples: Uint32Array.from(rows),
      faces: part,
      touched: Uint32Array.from(touched),
    };
  }

  /**
   * Read the plane of every surface that some samples may touch.
   * @param previous Prior full finish pass on one support, null to start one, absent otherwise.
   * @param winners Winning face plus one per sample of this fixed part, zero for no reusable face.
   * @param prior Input coordinates of the preceding round on exactly this part.
   */
  function look(
    positions: Float64Array, rows: Uint32Array, previous?: Float64Array | null,
    winners?: IWinners, prior?: Float64Array,
  ): void {
    if (!previous) {
      if (rows === every || rows === particles) aside.faces.fill(-1, 0, rows.length);
      else for (const i of rows) aside.faces[i] = -1;
    }
    for (
      const { touch, solid, own, planes, on, rooms, gaps, target, rise } of
      under
    )
      for (const i of rows) {
        if (previous) {
          if (aside.faces[i] === LOCAL && unchanged(samples, positions, previous, 3 * i, 3 * i + partsOf(i))) {
            if (winners) winners.words[i] = 0;
            // A following free-edge miss leaves these three coordinates in place.
            for (let k = 0; k < 3; ++k) place[k] = aside.planes[4 * i + k]!;
            continue;
          }
          aside.faces[i] = -1;
        }
        on[i] = 0;
        if (i >= middle) rise.on[i - middle] = 0;
        if (solid && own[i]! < 0) continue;
        locate(positions, i);
        const x: number = spot[0]!;
        const y: number = spot[1]!;
        const z: number = spot[2]!;
        const reach: number = target(i);
        const watch: number = Math.max(
          span,
          reach + (touch.extra ?? 0) + plyAt(i),
        );
        // A lower garment can slide under a previously uncovered point. Its
        // current faces determine support, even past the original free edge.
        // The seed and support stay fixed between rounds. Remeasuring
        // the winner restores the same shares, signed gap and scratch.
        let distance: number;
        if (winners && prior && winners.words[i] &&
          unchanged(samples, positions, prior, 3 * i, 3 * i + partsOf(i)))
          distance = winners.bearer.remeasure(
            winners.words[i]! - 1, x, y, z, winners.weights ??= new Float64Array(3), place,
          );
        else {
          distance = solid
            ? touch.near(own[i]!, x, y, z, place)
            : touch.any(x, y, z, watch, place);
          if (winners) winners.words[i] = Math.abs(distance) < Infinity ? place[7]! + 1 : 0;
        }
        // The global query already tested the unrounded radius. Only a
        // local walk (including the fallback below) still needs the watch.
        const admitted = !solid && distance !== Infinity;
        if (!solid && distance === Infinity && own[i]! >= 0)
          distance = touch.near(own[i]!, x, y, z, place);
        if (admitted || distance < watch) {
          if (!solid) gaps[i] = Math.min(reach + place[6]! + plyAt(i), rooms[i]!);
          on[i] = 1;
          keep(planes, i);
        }
        if (
          i >= middle &&
          climb(touch, positions, i, distance, reach) > -Infinity
        ) {
          rise.on[i - middle] = 1;
          rise.shares.set(shares, 3 * (i - middle));
          rise.planes.set(plane, 4 * (i - middle));
        }
        if (!solid) continue;
        // Two distinct supports need room for both clearance bands.
        const separation = 2 * (reach + plyAt(i));
        if (distance < separation) {
          if (previous !== undefined) {
            // No second support, so push leaves this sample's spare plane untouched.
            aside.faces[i] = LOCAL;
            for (let k = 0; k < 3; ++k) aside.planes[4 * i + k] = place[k]!;
          }
          continue;
        }
        const u: number = place[0]!;
        const v: number = place[1]!;
        const w: number = place[2]!;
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
        if (
          AutoMovieGeometryMath.hypot(place[0]! - u, place[1]! - v, place[2]! - w) <=
          separation
        )
          continue;
        // The stop across a narrow slot has its own clearance. Its
        // presence does not rule out a third surface crossing the cloth.
        const candidate = place[7]!;
        const stop = opposite?.get(i);
        if (stop && touch.near(stop.face, x, y, z, place) !== Infinity && place[7] === candidate)
          continue;
        aside.faces[i] = candidate;
      }
  }

  /**
   * Read what stands out farthest through the face whose middle is sample `i`, from the place below that middle.
   *
   * @param distance Metres between the middle and the surface, whose place was read last.
   * @returns As {@link IGarmentTouch.rise}, and `-Infinity` where no point of the surface can come within `gap`.
   */
  function climb(
    touch: IGarmentTouch,
    positions: ArrayLike<number>,
    i: number,
    distance: number,
    gap: number,
  ): number {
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
    return touch.rise(place[7]!, corners, normal, span, top);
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

  /** Push the samples off other parts of the skin, then off their own skin and the garments below, which have the last word. */
  function push(
    positions: Float64Array,
    rows: Uint32Array,
    history?: IHistory,
  ): void {
    for (const i of rows) {
      const face = aside.faces[i]!;
      if (face < 0) continue;
      // The cloth can slide off a nearby face during a stretch. A
      // candidate found before the stretch is not a supporting plane
      // until it still reaches the new sample. Never put that trial
      // plane into either history when the sample has already cleared it.
      locate(positions, i);
      const gap = skinGap(i);
      const distance = under[0]!.touch.near(face, spot[0]!, spot[1]!, spot[2]!, place);
      if (distance >= gap) continue;
      keep(aside.planes, i);
      lift(positions, aside.planes, i, gap, history);
    }
    rest(positions, rows, history);
  }

  /** Push the samples off their own skin and the garments below. */
  function rest(
    positions: Float64Array,
    rows: Uint32Array,
    history?: IHistory,
  ): void {
    for (const { planes, on, gaps, rise } of under) {
      for (const i of rows)
        if (on[i]) lift(positions, planes, i, gaps[i]!, history);
      for (const i of rows)
        if (i >= middle && rise.on[i - middle]) raise(positions, rise, i);
    }
  }

  /** Metres still missing at the barycentric contact below a face. */
  function riseMiss(
    positions: Float64Array,
    { gaps, shares, planes }: Record<"gaps" | "shares" | "planes", Float64Array>,
    i: number,
  ): number {
    const face: number = i - middle;
    const offset: number = 4 * face;
    let short: number = gaps[face]! + planes[offset + 3]!;
    for (let corner: number = 0; corner < 3; ++corner)
      for (let axis: number = 0; axis < 3; ++axis)
        short -=
          shares[3 * face +
          corner]! * planes[offset +
          axis]! * positions[3 * samples[3 * i +
          corner]! +
          axis]!;
    return short;
  }

  /** Move a face off the point that stands out farthest below it. */
  function raise(
    positions: Float64Array,
    rise: Record<"gaps" | "shares" | "planes", Float64Array>,
    i: number,
  ): void {
    const short = riseMiss(positions, rise, i);
    if (short <= 0) return;
    const offset = 4 * (i - middle);
    for (let corner: number = 0; corner < 3; ++corner)
      for (let axis: number = 0; axis < 3; ++axis)
        positions[3 * samples[3 * i +
          corner]! +
          axis]! +=
          short * rise.planes[offset +
          axis]!;
  }

  /** Signed shortage at the last located sample. */
  function planeMiss(planes: Float64Array, i: number, gap: number): number {
    const at = 4 * i;
    return gap + planes[at + 3]! -
      (planes[at]! * spot[0]! + planes[at + 1]! * spot[1]! + planes[at + 2]! * spot[2]!);
  }

  function lift(
    positions: Float64Array,
    planes: Float64Array,
    i: number,
    gap: number,
    history?: IHistory,
  ): boolean {
    locate(positions, i);
    const at: number = 4 * i;
    const short = planeMiss(planes, i, gap);
    if (short <= 0) return false;
    for (let part: number = partsOf(i) - 1; part >= 0; --part) {
      const base: number = 3 * samples[3 * i + part]!;
      for (let axis: number = 0; axis < 3; ++axis)
        positions[base + axis]! += short * planes[at + axis]!;
      if (!history) continue;
      history.lifted ??= new Uint32Array(count);
      history.lifted[base / 3] = 1;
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
    return true;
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

/** Scratch for one settle. Each fixed part initializes its rows before reading them. */
interface IWinners {
  readonly bearer: ReturnType<typeof prepareGarmentTouch>;
  readonly words: Uint32Array;
  weights?: Float64Array;
}

/** What of a cloth is finished. */
interface IPart {
  readonly samples: Uint32Array;

  /** Every particle that a sample, side or face of this part can move. */
  readonly touched: Uint32Array;

  readonly faces: readonly IGarmentFaceLimit[];
}

/** Particle history for projecting onto the current contact planes. */
interface IHistory {
  lifted?: Uint32Array;
  readonly before: Float64Array;
  readonly last: Float64Array;
  displacement: number;
}

/** Work bound in full sheet sweeps, including the cost of the implicit solve. */
const SWEEPS: number = 240;

/** Keep the existing margin for a final contact projection after the strain limit. */
const AIM: number = 0.98;

/** Rounds at the end that also keep the middles of edges and faces clear, and no longer draw a held opening. */
const FINISH: number = 8;

/** No opposing face. The spare plane holds the last local contact point. */
const LOCAL: number = -2;

/** Turns in which faces that pierce each other are parted. What is left then is told. A guess. */
const PARTS: number = 4;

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
): { edges: number[]; folds: number[]; row: (
  a: number,
  b: number,
) => number
} {
  const [edges, folds]: [number[], number[]] = [[], []];
  const rows: Map<number, number> = new Map();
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
    }
  }
  const row = (a: number, b: number): number => rows.get(
    Math.min(a, b) * count + Math.max(a, b),
  )!;
  return { edges, folds, row };
}
