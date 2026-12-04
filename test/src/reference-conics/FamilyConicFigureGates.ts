import {
  AutoMovieEngineConstruction,
  AutoMovieEngineGeometry,
  AutoMovieEngineMeshCrossingQuery,
} from "@automovie/engine";
import {
  AutoMovieHumanF1,
  AutoMovieHumanF1Bind,
  AutoMovieHumanF1NativeLaw,
  AutoMovieHumanF1Placement as P,
} from "@automovie/human";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1Placement,
  IAutoMovieMesh,
} from "@automovie/interface";
import fs from "node:fs/promises";
import path from "node:path";

import { FamilyConicBodyCaseResolve } from "./FamilyConicBodyCaseResolve";
import { FamilyConicBodyCases } from "./FamilyConicBodyCases";
import { FamilyConicMeshTopology } from "./FamilyConicMeshTopology";

/**
 * The physical gates of #3151 on one whole figure: its diagnostics, closed edges, components and genus, outward volume, the pairs of
 * triangles that cross, their local plane depth and the winding number at the declared inside and outside probes. Tissue cases also
 * compare the source section origins with the reference at common material stations.
 *
 * Usage, from `test/`, on a bundle of this file: `FamilyConicFigureGates.cjs <case>`, where a case is `neutral` (f1's neutral, bound),
 * `reference` (f1's reference pose) or a row of `FamilyConicBodyCases` by its identifier. It writes
 * `test/.shots/family-conic-figure-gates/<case>.json` and prints one line. Use
 * `--out-dir=<directory>` to compare receipts from separate observations.
 * For a native case, `--shoulder=left` or `--shoulder=right` realizes only the
 * selected shoulder against the trunk. Its open edges do not qualify a figure.
 */
namespace FamilyConicFigureGates {
  type V3 = readonly [number, number, number];
  interface IOverlap {
    count: number;
    coplanar: number;
    deepest: number | null;
    firstCornerMm: number[];
    charts: { owner: string; station: number; phase: number }[][];
  }

  /** How far from an edge, as a share of it, a crossing must stand to be no contact. */
  const CONTACT: number = 1e-6;

  /** The overlap #3151 allows, mm. */
  const OVERLAP_MM: number = 0.01;

  /** The segments whose origin is a joint centre inside the body. */
  const INSIDE: readonly string[] = [
    "pelvis",
    "head",
    "humerus",
    "forearm",
    "hand",
    "femur",
    "tibia",
    "foot",
  ];

  /** The digits side by side, whose gaps are probed. */
  const DIGITS: readonly [string, string, string][] = [
    ["index", "middle", "distal"],
    ["middle", "ring", "distal"],
    ["ring", "pinky", "distal"],
  ];

  export async function main(): Promise<void> {
    const name: string = process.argv[2] ?? "neutral";
    const scope = process.argv
      .find((arg) => arg.startsWith("--shoulder="))
      ?.slice("--shoulder=".length);
    if (
      scope !== undefined &&
      (name === "neutral" || name === "reference" || (scope !== "left" && scope !== "right"))
    )
      throw new Error("--shoulder=left or --shoulder=right requires a native case");
    const shoulder = scope === undefined
      ? undefined
      : scope === "left"
        ? 1
        : -1;
    const started: number = performance.now();
    const { real, positions, placed, frames, sourceCentreLines } = figure(
      name,
      shoulder,
    );
    const built: number = performance.now();
    const { indices, coordinates, owners } = real.mesh;
    const mesh: IAutoMovieMesh = {
      positions,
      indices,
      normals: null,
      uvs: null,
      skin: null,
    };
    const { topology, usedIndexComponents } = FamilyConicMeshTopology(mesh);
    const pieces = AutoMovieEngineGeometry.measureMeshPieces(mesh);
    const genus: number | null =
      topology.watertight &&
      pieces.length > 0 &&
      pieces.every(({ genus, boundaryLoops }) => genus !== null && boundaryLoops === 0)
        ? pieces.reduce((total, piece) => total + piece.genus!, 0)
        : null;
    /** The owner of the first indexed corner used to label a witness. */
    const owner = (t: number): string => owners[coordinates[3 * indices[3 * t]!]!]!;
    const pairsById: Map<string, { triangle: number; other: number; coplanar: boolean }> = new Map();
    for (const { triangle, other, coplanar } of AutoMovieEngineMeshCrossingQuery.measure(
      mesh,
      mesh,
      {
        allPairs: true,
        interiorTolerance: CONTACT,
      },
    )) {
      if (triangle === other) continue;
      const first: number = Math.min(triangle, other);
      const second: number = Math.max(triangle, other);
      const key: string = `${first}/${second}`;
      if (!coplanar || !pairsById.has(key)) pairsById.set(key, { triangle: first, other: second, coplanar });
    }
    const crossings = [...pairsById.values()].map(
      ({ triangle, other, coplanar }) => ({
        triangle,
        other,
        owners: [owner(triangle), owner(other)].sort((a, b) => a.localeCompare(b)).join(
          " x ",
        ),
        depth: coplanar ? null : depth(positions, indices, triangle, other),
        firstCornerMm: [0, 1, 2].map(
          (d): number => 1000 * positions[3 * indices[3 * triangle]! + d]!,
        ),
      }),
    );
    function chart(triangle: number): IOverlap["charts"][number] {
      return [0, 1, 2].map((corner) => {
        const vertex: number = 3 * indices[3 * triangle + corner]!;
        return {
          owner: owners[coordinates[vertex]!]!,
          station: coordinates[vertex + 1]!,
          phase: coordinates[vertex + 2]!,
        };
      });
    }
    const pairs: Record<string, IOverlap> = {};
    for (const c of crossings) {
      const row = (pairs[c.owners] ??= {
        count: 0,
        coplanar: 0,
        deepest: null,
        firstCornerMm: c.firstCornerMm,
        charts: [chart(c.triangle), chart(c.other)],
      });
      ++row.count;
      if (c.depth === null) ++row.coplanar;
      else if (row.deepest === null || c.depth > row.deepest)
        Object.assign(row, {
          deepest: c.depth,
          firstCornerMm: c.firstCornerMm,
          charts: [chart(c.triangle), chart(c.other)],
        });
    }
    const winding = shoulder === undefined
      ? AutoMovieEngineGeometry.createMeshWindingQuery(mesh)
      : undefined;
    const wound = winding === undefined ? [] : probes(placed, frames).map((p) => {
      const observed = winding(p.point.map((x) => x / 1000));
      return {
        ...p,
        winding: observed.surface ? null : observed.winding,
        surface: observed.surface,
        passed: !observed.surface && Math.abs(observed.winding - (p.inside ? 1 : 0)) < 1e-3,
      };
    });
    const report = {
      case: name,
      scope: scope ?? "figure",
      joins: real.joins.map(({ name: owner, blend }) => ({ owner, lengthMm: blend.length })),
      diagnostics: real.diagnostics.map((d): string => `${d.node} ${d.contract}: ${d.detail}`),
      triangles: topology.triangles,
      degenerate: topology.degenerate,
      boundaryEdges: topology.boundaryEdges,
      nonManifoldEdges: topology.nonManifoldEdges,
      components: usedIndexComponents,
      genus,
      pieces,
      litres: 1000 * topology.volume,
      overlaps: Object.entries(pairs)
        .map(([owners, row]) => ({ owners, ...row }))
        .sort((a, b): number => (b.deepest ?? 0) - (a.deepest ?? 0)),
      coplanar: crossings.filter((c): boolean => c.depth === null).length,
      over: crossings.filter((c): boolean => c.depth !== null && c.depth > OVERLAP_MM).length,
      depthScope: "minimum plane penetration of each transverse triangle pair, mm",
      probes: wound,
      sourceCentreLines,
      buildMs: built - started,
      queryMs: performance.now() - built,
    };
    const out: string = path.resolve(
      process.argv.find((arg) => arg.startsWith("--out-dir="))?.slice("--out-dir=".length) ?? ".shots/family-conic-figure-gates",
    );
    await fs.mkdir(out, { recursive: true });
    await fs.writeFile(
      path.join(out, name + ".json"),
      JSON.stringify(report, null, 2),
    );
    process.stdout.write(
      `${name}: ${report.diagnostics.length} diagnostics, ${report.boundaryEdges} open and ${report.nonManifoldEdges} non-manifold edges, ${report.degenerate} degenerate, ` +
        `${report.components} components, genus ${report.genus}, ${report.litres.toFixed(2)} litres, ${crossings.length} pairs (${report.coplanar} coplanar, ${report.over} deeper than ${OVERLAP_MM} mm locally), ` +
        (shoulder === undefined
          ? `probes failed: ${wound.filter((p): boolean => !p.passed).map((p): string => `${p.name} ${p.winding?.toFixed(2) ?? "on surface"}`).join(", ") || "none"}; `
          : "whole-figure winding probes skipped; ") +
        `${Math.round(report.buildMs / 1000)} + ${Math.round(report.queryMs / 1000)} s\n`,
    );
  }

  interface IProbe {
    name: string;
    point: V3;
    inside: boolean;
  }

  /** Sample each paired source axis at its published stations and across their common span, in millimetres. */
  function centreLines(
    reference: IAutoMovieHumanF1.IConstruction["sources"],
    changed: IAutoMovieHumanF1.IConstruction["sources"],
  ) {
    return Array.from(new Set([...reference.keys(), ...changed.keys()]), (owner) => {
      const a = reference.get(owner);
      const b = changed.get(owner);
      if (a === undefined || b === undefined) return { owner, sampled: 0, greatest: null };
      const lo = Math.max(a.stations[0] ?? Infinity, b.stations[0] ?? Infinity);
      const hi = Math.min(a.stations.at(-1) ?? -Infinity, b.stations.at(-1) ?? -Infinity);
      if (lo > hi) return { owner, sampled: 0, greatest: null };
      const stations = new Set([
        ...[...a.stations, ...b.stations].filter((s) => lo <= s && s <= hi),
        ...Array.from({ length: 65 }, (_, i) => lo + ((hi - lo) * i) / 64),
      ]);
      let greatest: { station: number; displacementMm: number; referenceMm: number[]; currentMm: number[] } | null = null;
      for (const station of stations) {
        const ref = a.axis.at(station).origin;
        const now = b.axis.at(station).origin;
        const displacementMm = Math.hypot(...ref.map((x, i) => now[i]! - x));
        if (greatest === null || displacementMm > greatest.displacementMm)
          greatest = { station, displacementMm, referenceMm: [...ref], currentMm: [...now] };
      }
      return { owner, sampled: stations.size, greatest };
    });
  }

  /** The points the skin must enclose and the empty places it must not, mm. */
  function probes(placed: IAutoMovieHumanF1.IAssembly, frames: IAutoMovieHumanF1Placement.IFrames): IProbe[] {
    const at = (name: string): V3 => P.frame(name, frames).origin as V3;
    const mid = (a: V3, b: V3): V3 => [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
    ];
    // The thorax's origin is the suprasternal notch as read on f1's skin, so it is no point inside a body. Its probe is the middle of the two
    // shoulder joints.
    const shoulder: V3 = at("humerus");
    const list: IProbe[] = [
      {
        name: "between the shoulders",
        point: [shoulder[0], shoulder[1], 0],
        inside: true,
      },
    ];
    list.push(
      ...INSIDE.map((name): IProbe => ({ name, point: at(name), inside: true })),
    );
    for (const [a, b, part] of DIGITS) {
      const ends: [V3, V3] = [at(a + "." + part), at(b + "." + part)];
      list.push({ name: a, point: ends[0], inside: true });
      list.push({
        name: "between " + a + " and " + b,
        point: mid(...ends),
        inside: false,
      });
    }
    const knee: V3 = at("tibia");
    list.push({
      name: "between the knees",
      point: [knee[0], knee[1], 0],
      inside: false,
    });
    const elbow: V3 = at("forearm");
    list.push({
      name: "beside the waist",
      point: [elbow[0], elbow[1] - 60, placed.body.trunk.centres[0]![2]! + 400],
      inside: false,
    });
    const pole: V3 = placed.body.ear.centres[1] as V3;
    const root: V3 = placed.body.ear.centres[0] as V3;
    const out: V3 = [0, 1, 2].map(
      (k: number): number => (pole[k]! - root[k]!) / 12,
    ) as unknown as V3;
    list.push({
      name: "the concha's mouth",
      point: [pole[0] + 5 * out[0], pole[1] + 5 * out[1], pole[2] + 5 * out[2]],
      inside: false,
    });
    list.push({ name: "over the crown", point: [0, 1900, 0], inside: false });
    return list.flatMap((p): IProbe[] =>
      Math.abs(p.point[2]) < 1e-6
        ? [p]
        : [
            p,
            {
              ...p,
              name: p.name + " (twin)",
              point: [p.point[0], p.point[1], -p.point[2]],
            },
          ],
    );
  }

  /** Local depth of a transverse triangle pair in mm, bounded by both planes. */
  function depth(positions: ArrayLike<number>, indices: ArrayLike<number>, s: number, t: number): number {
    const corners = (k: number): number[][] => [0, 1, 2].map((i) =>
      [0, 1, 2].map((d) => 1000 * positions[3 * indices[3 * k + i]! + d]!),
    );
    const past = (of: number[][], by: number[][]): number => {
      const [p, q, r] = by as [number[], number[], number[]];
      const e: number[] = [0, 1, 2].map((d) => q[d]! - p[d]!);
      const f: number[] = [0, 1, 2].map((d) => r[d]! - p[d]!);
      const n: number[] = [
        e[1]! * f[2]! - e[2]! * f[1]!,
        e[2]! * f[0]! - e[0]! * f[2]!,
        e[0]! * f[1]! - e[1]! * f[0]!,
      ];
      const l: number = Math.hypot(n[0]!, n[1]!, n[2]!);
      const side: number[] = of.map((x) =>
        [0, 1, 2].reduce((sum, d) => sum + ((x[d]! - p[d]!) * n[d]!) / l, 0),
      );
      return Math.min(Math.max(...side), -Math.min(...side));
    };
    const [a, b] = [corners(s), corners(t)];
    return Math.max(0, Math.min(past(a, b), past(b, a)));
  }

  /** The figure a case names, and the frames its probes are read in. */
  function figure(name: string, shoulder?: 1 | -1): {
    real: IAutoMovieConstructionRealization.IRealization;
    positions: number[];
    placed: IAutoMovieHumanF1.IAssembly;
    frames: IAutoMovieHumanF1Placement.IFrames;
    sourceCentreLines?: ReturnType<typeof centreLines>;
  } {
    function realize(declared: IAutoMovieHumanF1.IConstruction): IAutoMovieConstructionRealization.IRealization {
      return AutoMovieEngineConstruction.realize(
        { name: "f1." + name, root: declared.root, fills: declared.fills },
        { chord: 0.001, sources: declared.sources },
      );
    }
    if (name === "neutral") {
      const built: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble(
        P.NEUTRAL,
      );
      const real = realize(AutoMovieHumanF1.constructionFrom(built));
      const target = AutoMovieHumanF1.neutralTarget(built);
      const bound = AutoMovieHumanF1Bind.apply(built, target, real.mesh);
      const pose: IAutoMovieHumanF1Placement.IPose = (joint) => (P.BOUND.includes(
        joint,
      )
        ? target(joint)
        : P.NEUTRAL(joint));
      return {
        real,
        positions: Array.from(bound.positions),
        placed: built,
        frames: P.frames(pose),
      };
    }
    const original: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();
    const baseline = AutoMovieHumanF1.constructionFrom(original);
    if (name === "reference") {
      const real = realize(baseline);
      return {
        real,
        positions: real.mesh.positions,
        placed: original,
        frames: original.frames,
      };
    }
    const row = FamilyConicBodyCases.CASES.find((c): boolean => c.id === name);
    if (row === undefined) throw new Error("no case " + name);
    const prepared = AutoMovieHumanF1NativeLaw.prepare(
      original,
      baseline.sources,
    );
    const outcome = FamilyConicBodyCaseResolve.resolve(row, prepared.fields);
    if (!("resolved" in outcome)) throw new Error(name + " is unresolved: " + outcome.unresolved);
    const fields: IAutoMovieHumanF1NativeLaw.IFields = outcome.resolved.fields;
    const placed: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.nativeFrom(
      fields,
      prepared,
    );
    const declared = AutoMovieHumanF1.constructionFrom(
      placed,
      undefined,
      shoulder,
    );
    const sourceCentreLines = row.kind === "tissue"
      ? centreLines(baseline.sources, declared.sources)
      : undefined;
    const real = realize(declared);
    return {
      real,
      positions: real.mesh.positions,
      placed,
      frames: placed.frames,
      ...(sourceCentreLines === undefined ? {} : { sourceCentreLines }),
    };
  }
}

void FamilyConicFigureGates.main().catch((error: unknown): void => {
  process.stderr.write(
    (error instanceof Error ? (error.stack ?? error.message) : String(error)) + "\n",
  );
  process.exitCode = 1;
});
