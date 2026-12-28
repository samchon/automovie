import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryPrimitiveMeshingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieMeshCrossing,
  IAutoMovieVector2,
} from "@automovie/interface";

import { prepareGarmentCharts } from "../garment-wear/prepareGarmentCharts";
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
 * @param props.fabric The material whose thickness sets the contact band.
 * @param props.panels Runs whose own fabric supplies the local contact band.
 * @param props.tolerance Maximum movement in metres for the sheet to be at rest.
 * @param props.chart Particles of the cloth on the neutral skin.
 * @param props.anchors Receives the neutral skin face that carries each particle.
 * @param props.indices Particle triples of its faces.
 * @param props.flat Place of each corner of each face on its flat pattern, in
 *   the order of `indices`.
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
  readonly fabric: Pick<IAutoMovieGarmentSolver.ICarried["fabric"], "thickness">;
  readonly panels?: IAutoMovieGarmentSolver.ICarried["panels"];
  readonly tolerance?: number;
  readonly chart: Float64Array;
  readonly anchors?: Uint32Array;
  readonly indices: ArrayLike<number>;
  readonly flat: readonly IAutoMovieVector2[];
  readonly stretch: number;
  readonly thickness?: IAutoMovieGarmentSolver.IThickness;
  readonly held: readonly number[];
  readonly ties: readonly (readonly [number, number])[];
  readonly under: readonly { readonly touch: IGarmentTouch; readonly gap: number; readonly solid: boolean }[];
}): {
  readonly tolerance: number;
  readonly addLayer: (touch: IGarmentTouch, gap: number) => void;
  readonly settle: (
    positions: Float64Array,
    pierced?: (face: number, other: number) => void,
  ) => number;
} {
  const { chart, indices } = props;
  const count: number = chart.length / 3;
  const charts = prepareGarmentCharts(
    indices,
    count,
    (corner) => props.flat[corner]!,
  );
  const { edges, folds, hinges, row } = pairParticles(indices, count);
  const seams: number = edges.length / 2;
  const sides: Uint32Array = Uint32Array.from([...edges, ...props.ties.flat()]);
  const bends: Uint32Array = Uint32Array.from(folds);
  const [lengths, spans] = [
    measurePairs(chart, sides),
    measurePairs(chart, bends),
  ];
  // Stretched cloth draws together to its flat length before it folds.
  const least: Float64Array = measureLeast(indices, props.flat, lengths, row);
  const folded: Float64Array = new Float64Array(spans.length);
  for (let i: number = 0; i < spans.length; ++i) {
    let worn: number = 0;
    let flatLen: number = 0;
    const hBase: number = 4 * i;
    for (let k: number = 0; k < 4; ++k) {
      const side: number = hinges[hBase + k]!;
      worn += lengths[side]!;
      flatLen += least[side]!;
    }
    const span: number = spans[i]!;
    folded[i] = worn > 0 ? (span * flatLen) / worn : span;
  }

  // Reserve one ply beyond the requested gap for the rise between samples.
  // Distinguish a displacement to one part in a thousand of that band.
  const band: number = props.fabric.thickness;
  const converged: number = props.tolerance ?? band / 1000;
  // A projection can move a sample along an incident edge. Stitches between
  // distant points do not increase the reach of the surface itself.
  let span: number = band;
  for (let i: number = 0; i < seams; ++i) span = Math.max(span, lengths[i]!);
  const patches = () => prepareGarmentPatches({
    count,
    sides,
    lengths,
    held: props.held,
    hold,
    grip: HOLD,
    band: bands ?? band,
  })();
  let move: ReturnType<typeof patches> | undefined;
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
  for (let i: number = 0; i < seams; ++i) {
    const dst: number = 3 * (count + i);
    samples[dst] = edges[2 * i]!;
    samples[dst + 1] = edges[2 * i + 1]!;
  }
  samples.set(indices, 3 * middle);
  const partsOf = (i: number): number => i < count ? 1 : i < middle ? 2 : 3;
  const spot: Float64Array = new Float64Array(3);
  const place: Float64Array = new Float64Array(8);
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
      let face: number = touch.own(x, y, z);
      let room: number = touch.near(face, x, y, z, place);
      if (room !== Infinity) face = place[7]!;
      const reach = target(i);
      if (solid && room > 0 && room < Math.max(reach, reach + place[6]! + plyAt(i))) {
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
          const original = (x -
            place[0]!) * place[3]! +
            (y -
            place[1]!) * place[4]! +
            (z -
            place[2]!) * place[5]!;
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
            } else room = touch.near(face, x, y, z, place);
          }
        }
      }
      if (solid && i < count && props.anchors) props.anchors[i] = face;
      if (room === Infinity || (!solid && room <= 0)) continue;
      own[i] = face;
      // A cloth that is worn closer stays as close, by the plane that it is pushed off.
      rooms[i] =
        (spot[0]! -
        place[0]!) * place[3]! + (spot[1]! -
        place[1]!) * place[4]! + (spot[2]! -
        place[2]!) * place[5]!;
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
  const lifted: Uint8Array = new Uint8Array(count);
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
  return { addLayer, settle, tolerance: converged };

  function addLayer(touch: IGarmentTouch, gap: number): void {
    under.push(prepare({ touch, gap, solid: false }));
  }

  function settle(
    positions: Float64Array,
    pierced?: (face: number, other: number) => void,
  ): number {
    const carried: Float64Array = positions.slice();
    const [last, before]: [Float64Array, Float64Array] = [
      positions.slice(),
      positions.slice(),
    ];
    const history = { before, last, displacement: 0 };
    const walls: readonly IGarmentWall[] = under.slice(0, 1);
    let weight: number = 1;
    let movement = 0;
    aside.clear.fill(-1);
    // An incoming displacement into a stop is real. Remove it from both
    // histories before stretching the cloth, including the normal velocity.
    // Trial stretches below are internal to the solve. A stop that nobody
    // touches in the settled pose must not accelerate the cloth during them.
    if (opposite) projectStops(positions, history);
    for (let round: number = 0; round < ROUNDS; ++round) {
      const since: number = round % EVERY;
      if (round > 0 && since === 0) {
        move ??= patches();
        move(
          positions,
          carried,
          walls,
          () => rest(positions, particles),
          round / EVERY - 1,
        );
        // The last round ended by copying positions into last. Move both histories with the frame.
        for (let i: number = 0; i < positions.length; ++i) {
          const way: number = positions[i]! - last[i]!;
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
      movement = maxDelta;
      if (since === 0 && movement <= converged) break;
    }
    movement = Math.max(movement, finish(positions, last));
    for (let turn: number = 0;; ++turn) {
      const { crossings } = meet(positions);
      if (crossings.length === 0) return movement;
      if (turn === PARTS) {
        for (const { triangle, other } of crossings) pierced?.(triangle, other);
        return movement;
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
      movement = Math.max(movement, finish(positions, last, moved));
    }
  }

  /** The particle triples of all faces that meet or stand beside a face of some crossings. */
  function surround(crossings: readonly IAutoMovieMeshCrossing[]): number[] {
    const near = new Set<number>();
    for (const { triangle, other } of crossings)
      for (const face of [triangle, other])
        for (let corner: number = 0; corner < 3; ++corner)
          near.add(indices[3 * face + corner]!);
    const rows = incident ??= prepareGarmentRows(count, indices, 3);
    for (const face of rows(near))
      for (let corner: number = 0; corner < 3; ++corner)
        near.add(indices[3 * face + corner]!);
    const all: number[] = [];
    for (const face of rows(near))
      for (let corner: number = 0; corner < 3; ++corner)
        all.push(indices[3 * face + corner]!);
    return all;
  }

  /**
   * Clear the middles of edges and faces, and what stands out between them.
   *
   * @param around Particles that have moved since the whole cloth was finished. Only what hangs on them is
   *   finished then, and on every other one that this moves on. Absent: the whole cloth.
   */
  function finish(
    positions: Float64Array,
    last: Float64Array,
    loose?: Set<number>,
  ): number {
    let movement = 0;
    let part: IPart = loose
      ? partOf(loose)
      : { samples: every, sides: undefined, faces, touched: particles };
    for (let round: number = 0; round < FINISH; ++round) {
      look(positions, part.samples);
      if (!loose) last.set(positions);
      else for (const particle of part.touched)
        for (let k: number = 3 *
          particle; k < 3 * particle + 3; ++k)
          last[k] = positions[k]!;
      for (let i: number = 0; i < 4; ++i) {
        if (round + 1 < FINISH)
          draw(positions, sides, lengths, least, PULL, PRESS, part.sides);
        for (const face of part.faces) limitGarmentFace(positions, face);
        push(positions, part.samples);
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
      if (wider && loose) part = partOf(loose);
    }
    if (opposite) closeSlot(positions);
    return movement;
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
      sides: sideRows,
      faces: part,
      touched: Uint32Array.from(touched),
    };
  }

  /** Read the plane of every surface that some samples may touch. */
  function look(positions: Float64Array, rows: Uint32Array): void {
    if (rows === every || rows === particles) aside.faces.fill(-1, 0, rows.length);
    else for (const i of rows) aside.faces[i] = -1;
    for (
      const { touch, solid, own, planes, on, rooms, gaps, target, rise } of
      under
    )
      for (const i of rows) {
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
        let distance: number = solid
          ? touch.near(own[i]!, x, y, z, place)
          : touch.any(x, y, z, watch, place);
        if (!solid && distance === Infinity && own[i]! >= 0)
          distance = touch.near(own[i]!, x, y, z, place);
        if (distance < watch) {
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
        if (distance < separation) continue;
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

  /** Draw stretched edges together where the cloth stands farther off the skin than it was worn. */
  function tense(positions: Float64Array): void {
    const { planes, on, own, rooms } = under[0]!;
    let anyLifted: boolean = false;
    for (let i: number = 0; i < count; ++i) {
      const at: number = 3 * i;
      const to: number = 4 * i;
      const isUp: number =
        own[i]! >= 0 &&
        (!on[i] ||
          planes[to]! * positions[at]! +
            planes[to + 1]! * positions[at + 1]! +
            planes[to + 2]! * positions[at + 2]! -
            planes[to + 3]! >
            rooms[i]! + plyAt(i))
          ? 1
          : 0;
      lifted[i] = isUp;
      if (isUp === 1) anyLifted = true;
    }
    if (!anyLifted) return;
    for (let i: number = 0; i < least.length; ++i) {
      const p: number = sides[2 * i]!;
      const q: number = sides[2 * i + 1]!;
      if (!lifted[p] && !lifted[q]) continue;
      const a: number = 3 * p;
      const b: number = 3 * q;
      const x: number = positions[b]! - positions[a]!;
      const y: number = positions[b + 1]! - positions[a + 1]!;
      const z: number = positions[b + 2]! - positions[a + 2]!;
      const minL: number = least[i]!;
      const sq: number = x * x + y * y + z * z;
      if (sq <= minL * minL) continue;
      const length: number = Math.sqrt(sq);
      const move: number = (TENSE * (length - minL)) / (2 * length);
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

  /** Move a face off the point that stands out farthest below it. */
  function raise(
    positions: Float64Array,
    { gaps, shares, planes }: Record<"gaps" | "shares" | "planes", Float64Array>,
    i: number,
  ): void {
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
    if (short <= 0) return;
    for (let corner: number = 0; corner < 3; ++corner)
      for (let axis: number = 0; axis < 3; ++axis)
        positions[3 * samples[3 * i +
          corner]! +
          axis]! +=
          short * planes[offset +
          axis]!;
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
    const short: number = gap + planes[at + 3]! -
      (planes[at]! * spot[0]! +
        planes[at +
        1]! * spot[1]! +
        planes[at +
        2]! * spot[2]!);
    if (short <= 0) return false;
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

/** Bring every pair, or only those of some rows, back between its least and its greatest length. */
function draw(
  positions: Float64Array, pairs: Uint32Array, most: Float64Array, least: Float64Array, pull: number, press: number,
  rows?: Uint32Array,
): void {
  const len: number = rows ? rows.length : most.length;
  for (let at: number = 0; at < len; ++at) {
    const i: number = rows ? rows[at]! : at;
    const a: number = 3 * pairs[2 * i]!;
    const b: number = 3 * pairs[2 * i + 1]!;
    const x: number = positions[b]! - positions[a]!;
    const y: number = positions[b + 1]! - positions[a + 1]!;
    const z: number = positions[b + 2]! - positions[a + 2]!;
    const sq: number = x * x + y * y + z * z;
    if (sq === 0) continue;
    const maxL: number = most[i]!;
    const minL: number = least[i]!;
    if (sq <= maxL * maxL && sq >= minL * minL) continue;
    const length: number = Math.sqrt(sq);
    const move: number =
      (length > maxL ? pull * (length - maxL) : press * (length - minL)) /
      (2 * length);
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
  indices: ArrayLike<number>, flat: readonly IAutoMovieVector2[], worn: Float64Array, edge: (
    a: number,
    b: number,
  ) => number,
): Float64Array {
  const least: Float64Array = worn.slice();
  for (let i: number = 0; i < indices.length; ++i) {
    const next: number = i - i % 3 + (i + 1) % 3;
    const row: number = edge(indices[i]!, indices[next]!);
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
): { edges: number[]; folds: number[]; hinges: number[]; row: (
  a: number,
  b: number,
) => number
} {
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
