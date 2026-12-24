import {
  AutoMovieGeometryPlanarIntersectionOperations as Planar,
  AutoMovieGeometryDisjointSetOperations as Sets,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measureSoftDomainPieces } from "../soft-body-topology/measureSoftDomainPieces";
import type { IClothLip } from "./IClothLip";
import type { IClothParent } from "./IClothParent";
import { locateClothSites } from "./locateClothSites";

/**
 * Cut a sewn cloth along lines on its flat panels, a little at a time.
 *
 * A cut walks from vertex to vertex. Where it crosses a side it makes a vertex there, and
 * where it passes close to one it takes that one, so no sliver of a face is left. Only the
 * faces that it crosses are divided, each within its own flat triangle, which keeps the
 * material's area and coordinates. The faces around a vertex come apart into as many
 * particles as the cut sides around it leave groups.
 *
 * @reference SOFA 2085d56683cf (LGPL-2.1), `TriangleSetGeometryAlgorithms.inl`:
 * `SplitAlongPath` divides the crossed triangles, `SnapAlongPath` moves a crossing to a
 * vertex within `epsilonSnapPath` of it, and `InciseAlongEdgeList` duplicates the points of
 * the edges and leaves the ends of the path whole.
 */
export function prepareClothCut(topology: IAutoMovieGarmentTopology, density: number): {
  /**
   * Set a cut in at a point of a panel, or where the way to `toward` enters it. Return its
   * draw vertex, or null if it never does.
   */
  begin: (
    panel: string,
    from: IAutoMovieVector2,
    toward: IAutoMovieVector2,
  ) => number | null;
  /**
   * Lead a cut toward a point of its panel.
   *
   * @param short Metres before the point that the blade has come to.
   */
  walk: (
    id: string,
    vertex: number,
    target: IAutoMovieVector2,
    short: number,
  ) => IWay;
  /** Whether a point lies on a panel. */
  covers: (panel: string, point: IAutoMovieVector2) => boolean;
  /** Whether something has been cut since the last opening. */
  changed: () => boolean;
  /** Let the cloth come apart along all cuts so far. */
  open: () => {
    topology: IAutoMovieGarmentTopology;
    /** Origin of each particle that the last opening did not have yet. */
    parents: readonly IClothParent[];
    lips: readonly IClothLip[];
  };
} {
  const flat: IAutoMovieVector2[] = [...topology.flat];
  const panels: string[] = [...topology.panels];
  const plies: number[] | undefined = topology.plies && [...topology.plies];
  const particles: number[] = [...topology.particles];
  const faces: number[] = [...topology.indices];
  const seams = topology.seams.map((seam) => ({
    ...seam,
    a: [...seam.a],
    b: [...seam.b],
    notches: [...seam.notches],
  }));
  const sites = topology.sites?.map((site) =>
    site.type === "mouth" ? { ...site, particles: [...site.particles] } : site,
  );
  const places = locateClothSites(topology);
  let count: number = topology.masses.length;
  let parents: IClothParent[] = [];
  let touched: Set<number> = new Set();

  const folds: Map<string, number> = new Map();
  for (const [i, { edges }] of (topology.folds ?? []).entries())
    for (const [a, b] of edges)
      for (const key of [`${a}:${b}`, `${b}:${a}`]) folds.set(key, i);
  const rims: Map<string, string> = new Map();
  for (const { particles: cycle, names } of topology.rims)
    for (const [i, name] of names.entries())
      rims.set(`${cycle[i]}:${cycle[(i + 1) % cycle.length]}`, name);
  /** One side per corner of `faces`, from that corner to the next. */
  const sides: ISide[] = faces.map((a, i) => {
    const b: number = faces[i % 3 === 2 ? i - 2 : i + 1]!;
    return {
      fold: folds.get(`${a}:${b}`) ?? null,
      name: rims.get(`${particles[a]}:${particles[b]}`) ?? null,
      cut: false,
    };
  });
  const inner = (): ISide => ({ fold: null, name: null, cut: false });

  const cross = (
    a: IAutoMovieVector2,
    b: IAutoMovieVector2,
    c: IAutoMovieVector2,
  ): number => Planar.planarCross(a, b, c);
  const same = (a: number, b: number): boolean =>
    a === b ||
      (panels[a] === panels[b] &&
      flat[a]!.x === flat[b]!.x &&
      flat[a]!.y === flat[b]!.y);
  const mix = (
    a: IAutoMovieVector2,
    b: IAutoMovieVector2,
    t: number,
  ): IAutoMovieVector2 =>
    ({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
  /** @param shares Draw vertices of the panel that the new one lies between, each with its share. */
  function vertex(
    point: IAutoMovieVector2,
    shares: readonly (readonly [number, number])[],
    particle: number,
  ): number {
    flat.push(point);
    panels.push(panels[shares[0]![0]]!);
    plies?.push(
      shares.reduce((sum, [draw, share]) => sum + share * plies[draw]!, 0),
    );
    return particles.push(particle) - 1;
  }
  function born(parent: IClothParent): number {
    parents.push(parent);
    return count++;
  }

  /** Divide a side, on the other piece of a seam and on the other lip of a cut too. */
  function split(a: number, b: number, t: number): number {
    const made: Map<string, number> = new Map();
    const welds: Map<string, number> = new Map();
    const middle = (p: number, q: number, share: number): number => {
      const key: string = p < q ? `${p}:${q}` : `${q}:${p}`;
      const known: number | undefined = made.get(key);
      if (known !== undefined) return known;
      const [i, j] = [particles[p]!, particles[q]!];
      const pair: string = i < j ? `${i}:${j}` : `${j}:${i}`;
      let particle: number | undefined = welds.get(pair);
      if (particle === undefined)
        welds.set(pair, particle = born([[i, 1 - share], [j, share]]));
      const one: number = vertex(
        mix(flat[p]!, flat[q]!, share),
        [
          [p, 1 - share],
          [q, share],
        ],
        particle,
      );
      made.set(key, one);
      return one;
    };
    for (let i: number = 0, end: number = faces.length; i < end; ++i) {
      const base: number = i - i % 3;
      const next: number = base + (i + 1) % 3;
      const last: number = base + (i + 2) % 3;
      const [p, q, r] = [faces[i]!, faces[next]!, faces[last]!];
      const meets = (c: number, d: number): boolean =>
        (particles[p] === particles[c] &&
          particles[q] === particles[d]) ||
          (same(p, c) &&
          same(q, d));
      const along: boolean = meets(a, b);
      if (!along && !meets(b, a)) continue;
      const one: number = middle(p, q, along ? t : 1 - t);
      const [side, after] = [sides[i]!, sides[next]!];
      faces[next] = one;
      sides[next] = inner();
      faces.push(one, q, r);
      sides.push({ ...side }, after, inner());
    }
    for (const seam of seams)
      for (let i: number = seam.a.length - 1; i > 0; --i) {
        const find = (row: number[]): number | undefined => {
        const [p, q] = [row[i - 1]!, row[i]!];
        return made.get(p < q ? `${p}:${q}` : `${q}:${p}`);
      };
        const [left, right] = [find(seam.a), find(seam.b)];
        if (left === undefined || right === undefined) continue;
        seam.a.splice(i, 0, left);
        seam.b.splice(i, 0, right);
        seam.notches.splice(i, 0, null);
      }
    for (const site of sites ?? []) {
      if (site.type !== "mouth") continue;
      const row: number[] = site.particles as number[];
      for (let i: number = row.length - 1; i > 0; --i) {
        const [p, q] = [row[i - 1]!, row[i]!];
        const one: number | undefined = welds.get(
          p < q ? `${p}:${q}` : `${q}:${p}`,
        );
        if (one !== undefined) row.splice(i, 0, one);
      }
    }
    return made.get(a < b ? `${a}:${b}` : `${b}:${a}`)!;
  }

  /** Take a point of a face as a vertex, given its shares of the three corners. */
  function settle(
    face: number,
    shares: readonly [number, number, number],
  ): number {
    const corners = [faces[face]!, faces[face + 1]!, faces[face + 2]!] as const;
    for (let k: number = 0; k < 3; ++k)
      if (shares[k]! > 1 - SNAP) return corners[k]!;
    for (let k: number = 0; k < 3; ++k)
      if (shares[k]! < SNAP) {
        const [i, j] = [(k + 1) % 3, (k + 2) % 3];
        return split(
          corners[i]!,
          corners[j]!,
          shares[j]! / (shares[i]! + shares[j]!),
        );
      }
    const [a, b, c] = corners.map(
      (corner) => flat[corner]!,
    ) as [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2];
    const one: number = vertex(
      {
        x: shares[0] * a.x + shares[1] * b.x + shares[2] * c.x,
        y: shares[0] * a.y + shares[1] * b.y + shares[2] * c.y,
      },
      corners.map((corner, k): [number, number] => [corner, shares[k]!]),
      born(
        corners.map((corner, k): [number, number] => [
          particles[corner]!,
          shares[k]!,
        ]),
      ),
    );
    const [bc, ca] = [sides[face + 1]!, sides[face + 2]!];
    faces[face + 2] = one;
    sides[face + 1] = inner();
    sides[face + 2] = inner();
    faces.push(corners[1], corners[2], one, corners[2], corners[0], one);
    sides.push(bc, inner(), inner(), ca, inner(), inner());
    return one;
  }

  /** The face of a panel that holds a point, and the point's shares of its corners. */
  function locate(
    panel: string,
    point: IAutoMovieVector2,
  ): { face: number; shares: [number, number, number] } | null {
    for (let face: number = 0; face < faces.length; face += 3) {
      if (panels[faces[face]!] !== panel) continue;
      const [a, b, c] = [
        flat[faces[face]!]!,
        flat[faces[face + 1]!]!,
        flat[faces[face + 2]!]!,
      ];
      const shares: [number, number, number] = [
        cross(b, c, point),
        cross(c, a, point),
        cross(a, b, point),
      ];
      if (shares.some((share) => share < 0)) continue;
      const whole: number = shares[0] + shares[1] + shares[2];
      return {
        face,
        shares: [shares[0] / whole, shares[1] / whole, shares[2] / whole],
      };
    }
    return null;
  }

  function begin(
    panel: string,
    from: IAutoMovieVector2,
    toward: IAutoMovieVector2,
  ): number | null {
    const inside = locate(panel, from);
    if (inside) return settle(inside.face, inside.shares);
    // Every side of the panel's border is met from outside, and the first one counts.
    let first: { a: number; b: number; share: number; way: number } | null = null;
    for (let i: number = 0; i < faces.length; ++i) {
      const [a, b] = [faces[i]!, faces[i % 3 === 2 ? i - 2 : i + 1]!];
      if (panels[a] !== panel) continue;
      const [p, q] = [
        cross(from, toward, flat[a]!),
        cross(from, toward, flat[b]!),
      ];
      const [u, v] = [
        cross(flat[a]!, flat[b]!, from),
        cross(flat[a]!, flat[b]!, toward),
      ];
      // The cloth lies to the left of its sides.
      if (p < 0 || q > 0 || p === q || u >= 0 || v < 0) continue;
      const way: number = u / (u - v);
      if (!first || way < first.way) first = { a, b, share: p / (p - q), way };
    }
    if (!first) return null;
    if (first.share < SNAP) return first.a;
    if (first.share > 1 - SNAP) return first.b;
    return split(first.a, first.b, first.share);
  }

  /** Mark the side between two vertices as cut. */
  function sever(id: string, a: number, b: number): void {
    const [p, q] = [particles[a]!, particles[b]!];
    for (let i: number = 0; i < faces.length; ++i) {
      const [c, d] = [
        particles[faces[i]!]!,
        particles[faces[i % 3 === 2 ? i - 2 : i + 1]!]!,
      ];
      if (!((c === p && d === q) || (c === q && d === p))) continue;
      sides[i] =
        { ...sides[i]!, cut: true, name: sides[i]!.name ?? "cut/" + id };
    }
    touched.add(p).add(q);
  }

  function walk(
    id: string,
    start: number,
    target: IAutoMovieVector2,
    short: number,
  ): IWay {
    let at: number = start;
    for (;;) {
      const from: IAutoMovieVector2 = flat[at]!;
      const distance: number = Math.hypot(target.x - from.x, target.y - from.y);
      if (!distance) return { vertex: at, state: "arrived" };
      /** The corner whose face the way enters. */
      const corner: number = faces.findIndex((own, i) => {
        if (!same(own, at)) return false;
        const base: number = i - i % 3;
        return cross(from, flat[faces[base + (i + 1) % 3]!]!, target) >= 0 &&
          cross(from, target, flat[faces[base + (i + 2) % 3]!]!) >= 0;
      });
      if (corner < 0) return { vertex: at, state: "left" };
      at = faces[corner]!;
      const face: number = corner - corner % 3;
      const [i, j] = [(corner + 1) % 3, (corner + 2) % 3];
      const [a, b] = [faces[face + i]!, faces[face + j]!];
      const whole: number = cross(from, flat[a]!, flat[b]!);
      const [left, right] = [
        cross(from, target, flat[b]!) / whole,
        cross(from, flat[a]!, target) / whole,
      ];
      const sum: number = left + right;
      if (sum <= 1) {
        // The way ends in this face.
        if (short > 0) return { vertex: at, state: "waiting" };
        const shares: [number, number, number] = [0, 0, 0];
        shares[corner % 3] = 1 - sum;
        shares[i] = left;
        shares[j] = right;
        const next: number = settle(face, shares);
        if (next !== at) sever(id, at, next);
        return { vertex: next, state: "arrived" };
      }
      if ((1 -
        1 / sum) * distance < short)
        return { vertex: at, state: "waiting" };
      const share: number = right / sum;
      const near: number | null = share < SNAP
        ? a
        : share > 1 - SNAP
          ? b
          : null;
      // A vertex beside the way is taken only if it leads on.
      const next: number = near !== null &&
        Math.hypot(target.x - flat[near]!.x, target.y - flat[near]!.y) < distance ? near : split(a, b, share);
      sever(id, at, next);
      at = next;
    }
  }

  function open(): ReturnType<ReturnType<typeof prepareClothCut>["open"]> {
    const around: Map<number, number[]> = new Map(
      [...touched].map((particle) => [particle, []]),
    );
    for (const [i, own] of faces.entries())
      around.get(particles[own]!)?.push(i);
    const parted: Set<number> = new Set();
    for (const [particle, corners] of around) {
      /** Corners by the particle at the far end of each whole side. */
      const beside: Map<number, number> = new Map();
      const links: [number, number][] = [];
      for (const [slot, i] of corners.entries()) {
        const base: number = i - i % 3;
        const [next, last] = [base + (i + 1) % 3, base + (i + 2) % 3];
        for (const [far, side] of [
          [next, i],
          [last, last],
        ] as const) {
          if (sides[side]!.cut) continue;
          const key: number = particles[faces[far]!]!;
          const known: number | undefined = beside.get(key);
          if (known === undefined) beside.set(key, slot);
          else links.push([known, slot]);
        }
      }
      const labels: readonly number[] = Sets.labelDisjointSet(
        corners.length,
        links,
      );
      const groups: Map<number, number[]> = new Map();
      for (const [slot, label] of labels.entries()) {
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label)!.push(corners[slot]!);
      }
      if (groups.size < 2) continue;
      parted.add(particle);
      // The group of the first face keeps the particle, and with it whatever holds it.
      for (const group of [...groups.values()].slice(1)) {
        const one: number = born([[particle, 1]]);
        parted.add(one);
        const others: Set<number> = new Set(
          corners.filter((i) => !group.includes(i)).map((i) => faces[i]!),
        );
        const copies: Map<number, number> = new Map();
        for (const i of group) {
          const own: number = faces[i]!;
          if (!copies.has(own)) {
            if (others.has(own))
              copies.set(own, vertex(flat[own]!, [[own, 1]], one));
            else {
              particles[own] = one;
              copies.set(own, own);
            }
          }
          faces[i] = copies.get(own)!;
        }
      }
    }
    touched = new Set();

    const masses: number[] = new Array<number>(count).fill(0);
    for (let i: number = 0; i < faces.length; i += 3) {
      const stack: number = plies
        ? (plies[faces[i]!]! + plies[faces[i + 1]!]! + plies[faces[i + 2]!]!) / 3
        : 1;
      const share: number = density * stack * cross(flat[faces[i]!]!, flat[faces[i + 1]!]!, flat[faces[i + 2]!]!) /
        6;
      for (let k: number = 0; k < 3; ++k)
        masses[particles[faces[i +
        k]!]!]! += share;
    }
    const names: Map<string, string> = new Map();
    const creases: Map<number, Map<string, [number, number]>> = new Map();
    const lips: IClothLip[] = [];
    for (const [i, side] of sides.entries()) {
      const base: number = i - i % 3;
      const [a, b, c] = [
        faces[i]!,
        faces[base + (i + 1) % 3]!,
        faces[base + (i + 2) % 3]!,
      ];
      if (side.name !== null)
        names.set(`${particles[a]}:${particles[b]}`, side.name);
      if (side.fold !== null) {
        if (!creases.has(side.fold)) creases.set(side.fold, new Map());
        creases.get(side.fold)!.set(
          a < b ? `${a}:${b}` : `${b}:${a}`,
          a < b ? [a, b] : [b, a],
        );
      }
      const ends: [boolean, boolean] = [
        parted.has(particles[a]!),
        parted.has(particles[b]!),
      ];
      if (side.cut && (ends[0] || ends[1]))
        lips.push({ face: [particles[a]!, particles[b]!, particles[c]!], parted: ends });
    }
    const indices: number[] = [...faces];
    // Only the connectivity counts. A sewn particle has a flat place on each panel, so each gets one of its own here.
    const pieces = measureSoftDomainPieces({
      id: "cut",
      mass: masses,
      indices: indices.map((i) => particles[i]!),
      rest: masses.flatMap((_, i) => [i, 0, 0]),
    });
    const made: readonly IClothParent[] = parents;
    parents = [];
    const cut: IAutoMovieGarmentTopology = {
      flat: [...flat],
      panels: [...panels],
      particles: [...particles],
      indices,
      masses,
      ...(plies && { plies: [...plies] }),
      seams: seams.map((seam) => ({
        ...seam,
        a: [...seam.a],
        b: [...seam.b],
        notches: [...seam.notches],
      })),
      rims: pieces.flatMap((piece) => piece.boundaryCycles ?? []).map(
        (cycle) => ({
          particles: cycle,
          names: cycle.map(
            (p, i) => names.get(`${p}:${cycle[(i + 1) % cycle.length]}`) ?? "",
          ),
        }),
      ),
      ...(topology.folds && { folds: topology.folds.map((fold, i) => ({ ...fold, edges: [...creases.get(i)?.values() ?? []] })) }),
      ...(topology.overlays && { overlays: topology.overlays }),
      ...(topology.closures && { closures: topology.closures }),
    };
    return {
      topology: sites ? { ...cut, sites: places(cut, sites) } : cut,
      parents: made,
      lips,
    };
  }
  return {
    begin,
    walk,
    open,
    covers: (panel, point) => locate(panel, point) !== null,
    changed: () => touched.size > 0 || parents.length > 0,
  };
}

/** Share of a side, or of a face's height, within which a cut takes the vertex or side that is there. */
const SNAP: number = 0.2;

/** What a side of a face is, from one corner to the next. */
interface ISide {
  /** Position of its fold in the topology, or null. */
  readonly fold: number | null;
  /** Name of the rim along it, or null inside the cloth. */
  readonly name: string | null;
  readonly cut: boolean;
}

/** Where a cut has come to. */
interface IWay {
  /** Its draw vertex. */
  readonly vertex: number;
  /**
   * `arrived` at the target, `waiting` for the blade within a face, or `left` the panel
   * before it.
   */
  readonly state: "arrived" | "waiting" | "left";
}
