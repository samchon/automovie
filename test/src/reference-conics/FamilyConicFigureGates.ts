import { AutoMovieEngineConstruction, AutoMovieEngineMeshCrossingQuery } from "@automovie/engine";
import { AutoMovieHumanF1, AutoMovieHumanF1Bind, AutoMovieHumanF1NativeLaw, AutoMovieHumanF1Placement as P } from "@automovie/human";
import type { IAutoMovieConstructionRealization, IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw, IAutoMovieHumanF1Placement, IAutoMovieMesh } from "@automovie/interface";
import fs from "node:fs/promises";
import path from "node:path";

import { FamilyConicBodyCaseResolve } from "./FamilyConicBodyCaseResolve";
import { FamilyConicBodyCases } from "./FamilyConicBodyCases";
import { FamilyConicMeshTopology } from "./FamilyConicMeshTopology";

/**
 * The physical gates of #3151 on one whole figure: its diagnostics, closed edges, components and genus, outward volume, the pairs of
 * triangles that cross and how deep, and the winding number at points that must lie inside and at points that must lie outside.
 *
 * Usage, from `test/`, on a bundle of this file: `FamilyConicFigureGates.cjs <case>`, where a case is `neutral` (f1's neutral, bound),
 * `reference` (f1's reference pose) or a row of `FamilyConicBodyCases` by its identifier. It writes
 * `test/.shots/family-conic-figure-gates/<case>.json` and prints one line.
 */
namespace FamilyConicFigureGates {
  type V3 = readonly [number, number, number];

  /** How far from an edge, as a share of it, a crossing must stand to be no contact. */
  const CONTACT: number = 1e-6;

  /** The overlap #3151 allows, mm. */
  const OVERLAP_MM: number = 0.01;

  /** The segments whose origin is a joint centre inside the body. */
  const INSIDE: readonly string[] = ["pelvis", "thorax", "head", "humerus", "forearm", "hand", "femur", "tibia", "foot"];

  /** The digits side by side, whose gaps are probed. */
  const DIGITS: readonly [string, string, string][] = [
    ["index", "middle", "distal"],
    ["middle", "ring", "distal"],
    ["ring", "pinky", "distal"],
  ];

  interface IProbe {
    name: string;
    point: V3;
    inside: boolean;
  }

  /** The points the skin must enclose and the empty places it must not, mm. */
  function probes(placed: IAutoMovieHumanF1.IAssembly, frames: IAutoMovieHumanF1Placement.IFrames): IProbe[] {
    const at = (name: string): V3 => P.frame(name, frames).origin as V3;
    const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    // The thorax's origin is the suprasternal notch, a point of the skin's own hollow, which a leaner chest leaves outside.
    const notch = P.frame("thorax", frames);
    const deep: V3 = [0, 1, 2].map((k: number): number => notch.origin[k]! - 40 * notch.axes[0][k]!) as unknown as V3;
    const list: IProbe[] = INSIDE.map((name): IProbe => ({ name, point: name === "thorax" ? deep : at(name), inside: true }));
    for (const [a, b, part] of DIGITS) {
      const ends: [V3, V3] = [at(a + "." + part), at(b + "." + part)];
      list.push({ name: a, point: ends[0], inside: true });
      list.push({ name: "between " + a + " and " + b, point: mid(...ends), inside: false });
    }
    const knee: V3 = at("tibia");
    list.push({ name: "between the knees", point: [knee[0], knee[1], 0], inside: false });
    const elbow: V3 = at("forearm");
    list.push({ name: "beside the waist", point: [elbow[0], elbow[1] - 60, placed.body.trunk.centres[0]![2]! + 400], inside: false });
    const pole: V3 = placed.body.ear.centres[1] as V3;
    const root: V3 = placed.body.ear.centres[0] as V3;
    const out: V3 = [0, 1, 2].map((k: number): number => (pole[k]! - root[k]!) / 12) as unknown as V3;
    list.push({ name: "the concha's mouth", point: [pole[0] + 5 * out[0], pole[1] + 5 * out[1], pole[2] + 5 * out[2]], inside: false });
    list.push({ name: "over the crown", point: [0, 1900, 0], inside: false });
    return list.flatMap((p): IProbe[] =>
      Math.abs(p.point[2]) < 1e-6 ? [p] : [p, { ...p, name: p.name + " (twin)", point: [p.point[0], p.point[1], -p.point[2]] }],
    );
  }

  /** The generalized winding number of a closed mesh about a point, metres (Jacobson, Kavan and Sorkine-Hornung 2013). */
  function winding(positions: ArrayLike<number>, indices: ArrayLike<number>, point: V3): number {
    let total: number = 0;
    for (let t: number = 0; t < indices.length; t += 3) {
      const v: number[][] = [0, 1, 2].map((k) => [0, 1, 2].map((d) => positions[3 * indices[t + k]! + d]! - point[d]!));
      const [a, b, c] = v as [number[], number[], number[]];
      const [la, lb, lc] = v.map((x) => Math.hypot(x[0]!, x[1]!, x[2]!)) as [number, number, number];
      const dot = (x: number[], y: number[]): number => x[0]! * y[0]! + x[1]! * y[1]! + x[2]! * y[2]!;
      const det: number =
        a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
      total += 2 * Math.atan2(det, la * lb * lc + dot(a, b) * lc + dot(b, c) * la + dot(c, a) * lb);
    }
    return total / (4 * Math.PI);
  }

  /** How deep two crossing triangles enter each other, mm: the least of what either has on the lesser side of the other's plane. */
  function depth(positions: ArrayLike<number>, indices: ArrayLike<number>, s: number, t: number): number {
    const corners = (k: number): number[][] => [0, 1, 2].map((i) => [0, 1, 2].map((d) => 1000 * positions[3 * indices[3 * k + i]! + d]!));
    const past = (of: number[][], by: number[][]): number => {
      const [p, q, r] = by as [number[], number[], number[]];
      const e: number[] = [0, 1, 2].map((d) => q[d]! - p[d]!);
      const f: number[] = [0, 1, 2].map((d) => r[d]! - p[d]!);
      const n: number[] = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
      const l: number = Math.hypot(n[0]!, n[1]!, n[2]!);
      const side: number[] = of.map((x) => [0, 1, 2].reduce((sum, d) => sum + ((x[d]! - p[d]!) * n[d]!) / l, 0));
      return Math.min(Math.max(...side), -Math.min(...side));
    };
    const [a, b] = [corners(s), corners(t)];
    return Math.max(0, Math.min(past(a, b), past(b, a)));
  }

  /** The figure a case names, and the frames its probes are read in. */
  function figure(name: string): { real: IAutoMovieConstructionRealization.IRealization; positions: ArrayLike<number>; placed: IAutoMovieHumanF1.IAssembly; frames: IAutoMovieHumanF1Placement.IFrames } {
    function realize(placed: IAutoMovieHumanF1.IAssembly): IAutoMovieConstructionRealization.IRealization {
      const declared: IAutoMovieHumanF1.IConstruction = AutoMovieHumanF1.constructionFrom(placed);
      return AutoMovieEngineConstruction.realize({ name: "f1." + name, root: declared.root, fills: declared.fills }, { chord: 0.001, sources: declared.sources });
    }
    if (name === "neutral") {
      const built: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble(P.NEUTRAL);
      const real = realize(built);
      const target = AutoMovieHumanF1.neutralTarget(built);
      const bound = AutoMovieHumanF1Bind.apply(built, target, real.mesh);
      const pose: IAutoMovieHumanF1Placement.IPose = (joint) => (P.BOUND.includes(joint) ? target(joint) : P.NEUTRAL(joint));
      return { real, positions: bound.positions, placed: built, frames: P.frames(pose) };
    }
    const original: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();
    if (name === "reference") {
      const real = realize(original);
      return { real, positions: real.mesh.positions, placed: original, frames: original.frames };
    }
    const row = FamilyConicBodyCases.CASES.find((c): boolean => c.id === name);
    if (row === undefined) throw new Error("no case " + name);
    const prepared = AutoMovieHumanF1NativeLaw.prepare(original, AutoMovieHumanF1.constructionFrom(original).sources);
    const outcome = FamilyConicBodyCaseResolve.resolve(row, prepared.fields);
    if (!("resolved" in outcome)) throw new Error(name + " is unresolved: " + outcome.unresolved);
    const fields: IAutoMovieHumanF1NativeLaw.IFields = outcome.resolved.fields;
    const placed: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.nativeFrom(fields, prepared);
    const real = realize(placed);
    return { real, positions: real.mesh.positions, placed, frames: placed.frames };
  }

  export async function main(): Promise<void> {
    const name: string = process.argv[2] ?? "neutral";
    const started: number = performance.now();
    const { real, positions, placed, frames } = figure(name);
    const built: number = performance.now();
    const mesh: IAutoMovieMesh = { ...real.mesh, positions: positions as number[], normals: null, uvs: null, skin: null } as IAutoMovieMesh;
    const { topology, usedIndexComponents } = FamilyConicMeshTopology(mesh);
    const used: Set<number> = new Set(mesh.indices as Iterable<number>);
    const edges: number = (3 * (topology.triangles - topology.degenerate)) / 2;
    const euler: number = used.size - edges + (topology.triangles - topology.degenerate);
    const owner = (t: number): string => real.mesh.owners[real.mesh.coordinates[3 * mesh.indices![3 * t]!]!]!;
    const crossings = AutoMovieEngineMeshCrossingQuery.measure(mesh, mesh, { interiorTolerance: CONTACT })
      .filter(({ coplanar }): boolean => !coplanar)
      .map(({ triangle, other }) => ({
        owners: [owner(triangle), owner(other)].sort((a, b) => (a < b ? -1 : 1)).join(" x "),
        depth: depth(positions, mesh.indices!, triangle, other),
        at: [0, 1, 2].map((d): number => Math.round(10000 * positions[3 * mesh.indices![3 * triangle]! + d]!) / 10),
      }));
    const pairs: Record<string, { count: number; deepest: number; at: number[] }> = {};
    for (const c of crossings) {
      const row = (pairs[c.owners] ??= { count: 0, deepest: 0, at: c.at });
      ++row.count;
      if (c.depth > row.deepest) Object.assign(row, { deepest: c.depth, at: c.at });
    }
    const wound = probes(placed, frames).map((p) => {
      const w: number = winding(positions, mesh.indices!, p.point.map((x) => x / 1000) as unknown as V3);
      return { ...p, winding: w, passed: Math.abs(w - (p.inside ? 1 : 0)) < 1e-3 };
    });
    const report = {
      case: name,
      diagnostics: real.diagnostics.map((d): string => `${d.node} ${d.contract}: ${d.detail}`),
      triangles: topology.triangles,
      degenerate: topology.degenerate,
      boundaryEdges: topology.boundaryEdges,
      nonManifoldEdges: topology.nonManifoldEdges,
      components: usedIndexComponents,
      genus: (2 * usedIndexComponents - euler) / 2,
      litres: 1000 * topology.volume,
      overlaps: Object.entries(pairs)
        .map(([owners, row]) => ({ owners, ...row }))
        .sort((a, b): number => b.deepest - a.deepest),
      over: crossings.filter((c): boolean => c.depth > OVERLAP_MM).length,
      probes: wound,
      buildMs: built - started,
      queryMs: performance.now() - built,
    };
    const out: string = path.resolve(".shots/family-conic-figure-gates");
    await fs.mkdir(out, { recursive: true });
    await fs.writeFile(path.join(out, name + ".json"), JSON.stringify(report, null, 2));
    process.stdout.write(
      `${name}: ${report.diagnostics.length} diagnostics, ${report.boundaryEdges} open and ${report.nonManifoldEdges} non-manifold edges, ${report.degenerate} degenerate, ` +
        `${report.components} components, genus ${report.genus}, ${report.litres.toFixed(2)} litres, ${crossings.length} crossings (${report.over} over ${OVERLAP_MM} mm), ` +
        `probes failed: ${wound.filter((p): boolean => !p.passed).map((p): string => `${p.name} ${p.winding.toFixed(2)}`).join(", ") || "none"}; ` +
        `${Math.round(report.buildMs / 1000)} + ${Math.round(report.queryMs / 1000)} s\n`,
    );
  }
}

void FamilyConicFigureGates.main().catch((error: unknown): void => {
  process.stderr.write((error instanceof Error ? (error.stack ?? error.message) : String(error)) + "\n");
  process.exitCode = 1;
});
