/**
 * The skin that sees the outside, shared by the face's instrument (`FamilyConicFace.ts --outer`) and the fit tool's face parts
 * (`FamilyConicBody.ts face.*`).
 *
 * The reference's head runs on into closed pockets: the mouth's lining, the nasal vestibules and the sockets behind the eyeballs. A
 * section read through a pocket counts skin no part's surface carries. Read through the mouth's lining, a sagittal section of the lips
 * left its path point in the oral cavity, outside the outer contour, and no section of the lips was read.
 */
export namespace FamilyConicOuterSkin {
  /** A point or direction in the reference frame, mm. */
  export type V = [number, number, number];

  /** A triangle mesh with plain arrays. */
  export interface IMesh {
    /** Flat positions, mm. */
    positions: ArrayLike<number>;

    /** Flat triangle indices. */
    indices: ArrayLike<number>;
  }

  /** Directions the outside is looked for along, spread evenly over the sphere. */
  export const SIGHTS: number = 64;

  /**
   * The triangles of a skin that see the outside: those from whose middle a ray along at least one of `SIGHTS` directions meets no
   * triangle of the occluders.
   *
   * @param skin The skin whose triangles are kept or dropped.
   * @param occluders What may hide them, the skin itself among it.
   * @returns The kept triangles' indices, flat.
   */
  export function outer(skin: IMesh, occluders: IMesh): number[] {
    const size: number = 4;
    const seen: boolean[] = new Array<boolean>(skin.indices.length / 3).fill(
      false,
    );
    for (let k: number = 0; k < SIGHTS; ++k) {
      // A Fibonacci lattice point of the unit sphere, and two axes square to it.
      const y: number = 1 - (2 * (k + 0.5)) / SIGHTS;
      const r: number = Math.sqrt(1 - y * y);
      const turn: number = k * Math.PI * (3 - Math.sqrt(5));
      const d: V = [r * Math.cos(turn), y, r * Math.sin(turn)];
      const a: V = unit(cross(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d));
      const b: V = cross(d, a);
      const bins: Map<string, number[]> = new Map();
      for (let t: number = 0; t + 2 < occluders.indices.length; t += 3) {
        const corners: [number, number][] = [0, 1, 2].map(
          (j: number): [number, number] => {
            const p: V = vertex(occluders, occluders.indices[t + j]!);
            return [dot(p, a), dot(p, b)];
          },
        );
        for (let i: number = Math.floor(Math.min(...corners.map((c: [number, number]): number => c[0])) / size); i <= Math.floor(Math.max(...corners.map((c: [number, number]): number => c[0])) / size); ++i)
          for (let j: number = Math.floor(Math.min(...corners.map((c: [number, number]): number => c[1])) / size); j <= Math.floor(Math.max(...corners.map((c: [number, number]): number => c[1])) / size); ++j) {
            const bin: number[] | undefined = bins.get(i + "_" + j);
            if (bin === undefined) bins.set(i + "_" + j, [t]);
            else bin.push(t);
          }
      }
      for (let t: number = 0; t + 2 < skin.indices.length; t += 3) {
        if (seen[t / 3] === true) continue;
        const p: V = vertex(skin, skin.indices[t]!);
        const q: V = vertex(skin, skin.indices[t + 1]!);
        const w: V = vertex(skin, skin.indices[t + 2]!);
        const o: V = [
          (p[0] + q[0] + w[0]) / 3,
          (p[1] + q[1] + w[1]) / 3,
          (p[2] + q[2] + w[2]) / 3,
        ];
        if (!blocked(occluders, bins.get(Math.floor(dot(o, a) / size) + "_" + Math.floor(dot(o, b) / size)) ?? [], o, d, 0.05)) seen[t / 3] = true;
      }
    }
    const out: number[] = [];
    for (let t: number = 0; t + 2 < skin.indices.length; t += 3) if (seen[t / 3] === true) out.push(skin.indices[t]!, skin.indices[t + 1]!, skin.indices[t + 2]!);
    return out;
  }

  /**
   * A mesh's triangles grouped into the pieces that share vertices, largest first.
   *
   * @param mesh The mesh.
   * @returns Each piece's triangle indices, flat.
   */
  export function pieces(mesh: IMesh): number[][] {
    const count: number = mesh.positions.length / 3;
    const parent: number[] = Array.from(
      { length: count },
      (_: unknown, i: number): number => i,
    );
    function find(i: number): number {
      while (parent[i] !== i) {
        parent[i] = parent[parent[i]!]!;
        i = parent[i]!;
      }
      return i;
    }
    for (let t: number = 0; t + 2 < mesh.indices.length; t += 3) {
      const a: number = find(mesh.indices[t]!);
      for (const k of [1, 2]) {
        const b: number = find(mesh.indices[t + k]!);
        if (a !== b) parent[b] = a;
      }
    }
    const groups: Map<number, number[]> = new Map();
    for (let t: number = 0; t + 2 < mesh.indices.length; t += 3) {
      const root: number = find(mesh.indices[t]!);
      const group: number[] | undefined = groups.get(root);
      if (group === undefined) groups.set(root, [mesh.indices[t]!, mesh.indices[t + 1]!, mesh.indices[t + 2]!]);
      else group.push(mesh.indices[t]!, mesh.indices[t + 1]!, mesh.indices[t + 2]!);
    }
    return [...groups.values()].sort(
      (a: number[], b: number[]): number => b.length - a.length,
    );
  }

  /*
   * Whether a ray from `o` along the unit `d` crosses any of some triangles past a distance (Moller and Trumbore).
   */
  function blocked(mesh: IMesh, triangles: readonly number[], o: V, d: V, from: number): boolean {
    for (const t of triangles) {
      const a: V = vertex(mesh, mesh.indices[t]!);
      const e1: V = sub(vertex(mesh, mesh.indices[t + 1]!), a);
      const e2: V = sub(vertex(mesh, mesh.indices[t + 2]!), a);
      const p: V = cross(d, e2);
      const det: number = dot(e1, p);
      if (Math.abs(det) < 1e-12) continue;
      const s: V = sub(o, a);
      const u: number = dot(s, p) / det;
      if (u < -1e-9 || u > 1 + 1e-9) continue;
      const q: V = cross(s, e1);
      const v: number = dot(d, q) / det;
      if (v < -1e-9 || u + v > 1 + 1e-9) continue;
      if (dot(e2, q) / det > from) return true;
    }
    return false;
  }

  function sub(a: V, b: V): V {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function dot(a: V, b: V): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function cross(a: V, b: V): V {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
  function unit(a: V): V {
    const l: number = Math.hypot(a[0], a[1], a[2]);
    return [a[0] / l, a[1] / l, a[2] / l];
  }
  function vertex(mesh: IMesh, i: number): V {
    return [
      mesh.positions[3 * i]!,
      mesh.positions[3 * i + 1]!,
      mesh.positions[3 * i + 2]!,
    ];
  }
}
