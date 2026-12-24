import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import type { prepareClothCut } from "./prepareClothCut";

/** Way that a blade in a face still lacks to the side ahead of it, as any positive length. */
const WITHIN: number = Number.MIN_VALUE;

/**
 * Lead the cuts of a cloth on with time.
 *
 * A line of the flat cloth is cut at an even speed. A blade in the world is followed by
 * the material points where its edge passes through the cloth, one line for each layer of
 * cloth that it passes through. Where it enters or leaves a panel between two steps, its
 * line goes on straight to the panel's border.
 *
 * @param spacing Mean metres between neighbouring vertices of the cloth.
 */
export function prepareClothBlades(
  cuts: readonly Motion.ICut[],
  cutter: ReturnType<typeof prepareClothCut>,
  spacing: number,
): {
  /** Cut as far as the blades have come at the end of a step, through the cloth where it lies. */
  lead: (
    step: number,
    seconds: number,
    topology: IAutoMovieGarmentTopology,
    positions: Float64Array,
  ) => void;
  /** Ids of the cuts that have not met any cloth. */
  missed: () => string[];
} {
  const met: Set<string> = new Set();
  const lines: Map<string, { vertex: number | null; next: number }> = new Map();
  const tracks: Map<string, ITrack[]> = new Map();

  function draw(
    { id, panel, points, start, end }: Motion.ILineCut,
    seconds: number,
  ): void {
    if (seconds <= start) return;
    const arcs: number[] = [0];
    for (let i: number = 1; i < points.length; ++i)
      arcs.push(arcs[i - 1]! + Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y));
    const tip: number = arcs.at(-1)! *
      Math.min(1, (seconds - start) / (end - start));
    const line = lines.get(id) ?? { vertex: null, next: 1 };
    lines.set(id, line);
    while (line.next < points.length && arcs[line.next - 1]! < tip) {
      line.vertex ??=
        cutter.begin(panel, points[line.next - 1]!, points[line.next]!);
      if (line.vertex !== null) {
        met.add(id);
        const { vertex, state } = cutter.walk(
          id,
          line.vertex,
          points[line.next]!,
          Math.max(0, arcs[line.next]! - tip),
        );
        line.vertex = state === "left" ? null : vertex;
        if (state === "waiting") return;
      } else if (tip < arcs[line.next]!) return;
      ++line.next;
    }
  }

  function follow(
    { id, edges }: Motion.IBladeCut,
    step: number,
    topology: IAutoMovieGarmentTopology,
    positions: Float64Array,
  ): void {
    const edge = edges[step];
    const before = edges[step - 1];
    const known: ITrack[] = tracks.get(id) ?? [];
    const hits = edge ? pierce(edge, topology, positions, spacing) : [];
    const reach: number = 2 * spacing +
      (edge && before ? Math.max(V.distance(edge[0], before[0]), V.distance(edge[1], before[1])) : 0);
    const live: ITrack[] = [];
    for (const track of known) {
      let near: number = -1;
      let least: number = reach;
      for (const [i, { panel, point }] of hits.entries()) {
        const gap: number = Math.hypot(
          point.x - track.last.x,
          point.y - track.last.y,
        );
        if (panel !== track.panel || gap > least) continue;
        near = i;
        least = gap;
      }
      if (near < 0) {
        finish(id, track);
        continue;
      }
      const { point } = hits.splice(near, 1)[0]!;
      if (least > 0)
        track.way = { x: point.x - track.last.x, y: point.y - track.last.y };
      track.last = point;
      live.push(track);
      if (track.vertex === null) {
        const { first } = track;
        const gone: IAutoMovieVector2 = {
          x: point.x - first.x,
          y: point.y - first.y,
        };
        const length: number = Math.hypot(gone.x, gone.y);
        if (length < spacing) continue;
        const back: IAutoMovieVector2 = {
          x: first.x - gone.x,
          y: first.y - gone.y,
        };
        track.vertex =
          cutter.begin(track.panel, cutter.covers(track.panel, back) ? first : back, point)!;
        met.add(id);
      }
      const { vertex, state } = cutter.walk(id, track.vertex, point, WITHIN);
      track.vertex = vertex;
      if (state === "left") live.pop();
    }
    for (const { panel, point } of hits)
      live.push({ panel, first: point, last: point, way: { x: 0, y: 0 }, vertex: null });
    tracks.set(id, live);
  }

  /** Carry a line on to the border that the blade has left the panel by. */
  function finish(id: string, { panel, last, way, vertex }: ITrack): void {
    const ahead: IAutoMovieVector2 = { x: last.x + way.x, y: last.y + way.y };
    if (vertex !== null && !cutter.covers(panel, ahead))
      cutter.walk(id, vertex, ahead, 0);
  }

  return {
    lead: (step, seconds, topology, positions) => {
      for (const cut of cuts)
        if (cut.type === "line") draw(cut, seconds);
        else follow(cut, step, topology, positions);
    },
    missed: () => cuts.flatMap(({ id }) => met.has(id) ? [] : [id]),
  };
}

/** One line that a blade draws on a panel. */
interface ITrack {
  readonly panel: string;
  /** Where the blade met the panel. */
  readonly first: IAutoMovieVector2;
  last: IAutoMovieVector2;
  /** Its last way on the flat cloth. */
  way: IAutoMovieVector2;
  /** Draw vertex that the cut has come to, or null before the blade has moved by one edge. */
  vertex: number | null;
}

/**
 * Read where an edge passes through a cloth, as points of its flat panels.
 *
 * @reference Möller and Trumbore, "Fast, Minimum Storage Ray/Triangle Intersection" (1997).
 */
function pierce(
  [from, to]: readonly [IAutoMovieVector3, IAutoMovieVector3],
  { flat, indices, panels, particles }: IAutoMovieGarmentTopology,
  positions: Float64Array,
  spacing: number,
): { panel: string; point: IAutoMovieVector2 }[] {
  const hits: { panel: string; point: IAutoMovieVector2 }[] = [];
  const way: IAutoMovieVector3 = V.subtract(to, from);
  const at = (draw: number): IAutoMovieVector3 => {
    const k: number = 3 * particles[draw]!;
    return { x: positions[k]!, y: positions[k + 1]!, z: positions[k + 2]! };
  };
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    const origin: IAutoMovieVector3 = at(a);
    const u: IAutoMovieVector3 = V.subtract(at(b), origin);
    const v: IAutoMovieVector3 = V.subtract(at(c), origin);
    const p: IAutoMovieVector3 = V.cross(way, v);
    const determinant: number = V.dot(u, p);
    if (!determinant) continue;
    const s: IAutoMovieVector3 = V.subtract(from, origin);
    const q: IAutoMovieVector3 = V.cross(s, u);
    const second: number = V.dot(s, p) / determinant;
    const third: number = V.dot(way, q) / determinant;
    const share: number = V.dot(v, q) / determinant;
    if (second < 0 || third < 0 || second + third > 1 || share < 0 || share > 1)
      continue;
    const first: number = 1 - second - third;
    const point: IAutoMovieVector2 = {
      x: first * flat[a]!.x + second * flat[b]!.x + third * flat[c]!.x,
      y: first * flat[a]!.y + second * flat[b]!.y + third * flat[c]!.y,
    };
    // A side between two faces, or two lips beside each other, are one place.
    if (
      !hits.some((hit) => hit.panel === panels[a] && Math.hypot(hit.point.x - point.x, hit.point.y - point.y) < spacing / 10)
    )
      hits.push({ panel: panels[a]!, point });
  }
  return hits;
}
