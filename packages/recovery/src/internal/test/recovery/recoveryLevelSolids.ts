/** Meshes with outward faces that hold every way a swept curve can change. */
export namespace recoveryLevelSolids {
  /** A mesh with outward faces, in millimetres. */
  export interface ISolid {
    vertices: [number, number, number][];
    triangles: [number, number, number][];
  }

  /** The boundary of the filled cells of a grid. */
  export function grid(
    xs: readonly number[],
    ys: readonly number[],
    zs: readonly number[],
    filled: (i: number, j: number, k: number) => boolean,
  ): ISolid {
    const solid: ISolid = { vertices: [], triangles: [] };
    const known: Map<string, number> = new Map();
    function at(i: number, j: number, k: number): number {
      const key: string = `${i},${j},${k}`;
      const old: number | undefined = known.get(key);
      if (old !== undefined) return old;
      known.set(key, solid.vertices.length);
      return solid.vertices.push([xs[i]!, ys[j]!, zs[k]!]) - 1;
    }
    function inside(i: number, j: number, k: number): boolean {
      return i >= 0 && j >= 0 && k >= 0 && i < xs.length - 1 && j < ys.length - 1 && k < zs.length - 1 && filled(i, j, k);
    }
    function quad(a: number, b: number, c: number, d: number): void {
      solid.triangles.push([a, b, c], [a, c, d]);
    }
    for (let i: number = 0; i < xs.length - 1; i++)
      for (let j: number = 0; j < ys.length - 1; j++)
        for (let k: number = 0; k < zs.length - 1; k++) {
          if (!inside(i, j, k)) continue;
          if (!inside(i + 1, j, k)) quad(at(i + 1, j, k), at(i + 1, j + 1, k), at(i + 1, j + 1, k + 1), at(i + 1, j, k + 1));
          if (!inside(i - 1, j, k)) quad(at(i, j, k), at(i, j, k + 1), at(i, j + 1, k + 1), at(i, j + 1, k));
          if (!inside(i, j + 1, k)) quad(at(i, j + 1, k), at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), at(i + 1, j + 1, k));
          if (!inside(i, j - 1, k)) quad(at(i, j, k), at(i + 1, j, k), at(i + 1, j, k + 1), at(i, j, k + 1));
          if (!inside(i, j, k + 1)) quad(at(i, j, k + 1), at(i + 1, j, k + 1), at(i + 1, j + 1, k + 1), at(i, j + 1, k + 1));
          if (!inside(i, j, k - 1)) quad(at(i, j, k), at(i, j + 1, k), at(i + 1, j + 1, k), at(i + 1, j, k));
        }
    return solid;
  }

  /** A cube of 40 mm without one triangle of a side, which leaves a hole that ends in a point. */
  export function pierced(end: "above" | "below"): ISolid {
    const lines: number[] = [0, 10, 30, 40];
    const { vertices, triangles }: ISolid = grid(lines, lines, lines, () => true);
    return {
      vertices,
      triangles: triangles.filter((t: readonly number[]): boolean => {
        const corners: [number, number, number][] = t.map((i: number): [number, number, number] => vertices[i]!);
        const low: number = corners.filter(([, , z]): boolean => z === 10).length;
        return !(
          corners.every(([x, y, z]): boolean => x === 40 && (y === 10 || y === 30) && (z === 10 || z === 30)) &&
          low === (end === "above" ? 2 : 1)
        );
      }),
    };
  }

  /** A cube of 40 mm with a triangle that stands out from the line between two points of a side. */
  export function flapped(from: [number, number, number], to: [number, number, number], tip: [number, number, number]): ISolid {
    const lines: number[] = [0, 10, 30, 40];
    const { vertices, triangles }: ISolid = grid(lines, lines, lines, () => true);
    const at = (p: readonly number[]): number =>
      vertices.findIndex((q: readonly number[]): boolean => q.every((x: number, k: number): boolean => x === p[k]));
    return {
      vertices: [...vertices, tip],
      triangles: [...triangles, [at(from), at(to), vertices.length]],
    };
  }

  /** A torus around the z axis, turned a little so that no corner lies on an axis. */
  export function torus(around: number, across: number, radius: number, tube: number): ISolid {
    const solid: ISolid = { vertices: [], triangles: [] };
    for (let i: number = 0; i < around; i++)
      for (let j: number = 0; j < across; j++) {
        const a: number = (2 * Math.PI * (i + 0.13)) / around,
          b: number = (2 * Math.PI * (j + 0.29)) / across;
        const reach: number = radius + tube * Math.cos(b);
        solid.vertices.push([reach * Math.cos(a), reach * Math.sin(a), tube * Math.sin(b)]);
        const at = (p: number, q: number): number => (p % around) * across + (q % across);
        solid.triangles.push(
          [at(i, j), at(i + 1, j), at(i + 1, j + 1)],
          [at(i, j), at(i + 1, j + 1), at(i, j + 1)],
        );
      }
    return solid;
  }

  /** A trunk whose one curve divides into several branches in one vertex. */
  export function fork(branches: number, per: number): ISolid {
    const count: number = branches * per;
    const solid: ISolid = { vertices: [[0, 0, 0]], triangles: [] };
    const add = (x: number, y: number, z: number): number => solid.vertices.push([x, y, z]) - 1;
    const lobe = (i: number): number => 1 - Math.cos((2 * Math.PI * i) / per);
    const ring = (radius: (i: number) => number, z: number): number[] =>
      Array.from({ length: count }, (_: unknown, i: number): number => {
        const angle: number = (2 * Math.PI * i) / count;
        return radius(i) === 0 ? 0 : add(radius(i) * Math.cos(angle), radius(i) * Math.sin(angle), z);
      });
    function wall(lower: readonly number[], upper: readonly number[]): void {
      for (let i: number = 0; i < lower.length; i++) {
        const j: number = (i + 1) % lower.length;
        solid.triangles.push([lower[i]!, lower[j]!, upper[j]!], [lower[i]!, upper[j]!, upper[i]!]);
      }
    }
    const foot: number[] = ring((): number => 12, -20),
      waist: number[] = ring((i: number): number => (i % per === 0 ? 0 : 10 * lobe(i)), 0);
    wall(foot, waist);
    const root: number = add(0, 0, -25);
    for (let i: number = 0; i < count; i++) solid.triangles.push([root, foot[(i + 1) % count]!, foot[i]!]);
    for (let branch: number = 0; branch < branches; branch++) {
      const base: number[] = waist.slice(branch * per, (branch + 1) * per);
      const angle: number = (2 * Math.PI * (branch + 0.5)) / branches;
      const top: number[] = base.map((vertex: number): number => {
        const [x, y] = solid.vertices[vertex]!;
        return add(x / 2 + 8 * Math.cos(angle), y / 2 + 8 * Math.sin(angle), 20);
      });
      wall(base, top);
      const tip: number = add(14 * Math.cos(angle), 14 * Math.sin(angle), 26);
      for (let i: number = 0; i < per; i++) solid.triangles.push([tip, top[i]!, top[(i + 1) % per]!]);
    }
    return solid;
  }

  /** Vertices minus edges plus faces. */
  export function eulerNumber(triangles: readonly (readonly [number, number, number])[]): number {
    const vertices: Set<number> = new Set(triangles.flat());
    const edges: Set<string> = new Set(
      triangles.flatMap((t: readonly [number, number, number]): string[] =>
        [0, 1, 2].map((k: number): string => {
          const a: number = t[k]!,
            b: number = t[(k + 1) % 3]!;
          return a < b ? `${a}:${b}` : `${b}:${a}`;
        }),
      ),
    );
    return vertices.size - edges.size + triangles.length;
  }
}
