import { AutoMovieHumanF1RootRails } from "@automovie/human";
import {
  AutoMovieEngineConstruction,
  AutoMovieEngineLoftPoint,
  AutoMovieEngineMeshExtract,
  AutoMovieEngineNaturalSpline,
} from "@automovie/engine";
import {
  AutoMovieHumanConicLoft,
  AutoMovieHumanF1,
  AutoMovieHumanF1Joints,
} from "@automovie/human";
import type {
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieMeshSectionFrame,
  IAutoMovieMillimeterMesh,
} from "@automovie/interface";
import fs from "node:fs/promises";
import nodePath from "node:path";

import { FamilyConicLoop } from "./FamilyConicLoop";
import { FamilyConicSource as R } from "./FamilyConicSource";

/**
 * The armscye band's columns read from the two lofts alone, with no realization: for the port loop `AutoMovieHumanF1.armscye` declares and a
 * rail on the arm, how each column of the band leaves the trunk and arrives at the arm.
 *
 * A column runs from a loop point on the trunk to the arm's rail point at the same angle about the rail's centroid. It folds when the trunk's
 * chart direction into the loop, or the arm's direction along its path, points back against the column's chord. The table gives both cosines
 * per clock, and the count of columns that point back, for each side.
 *
 * Usage: `FamilyConicArmscye.ts [railMm] [--table]`; the rail is the one the body declares unless given, and several may be given as `a,b,c`
 * to see how far the declared loop holds. `FamilyConicArmscye.ts port` reads the port's loop and rails off the reference instead (`port`),
 * `FamilyConicArmscye.ts folds` the axillary folds' lowest points (`folds`), and `FamilyConicArmscye.ts owner` which part's skin lies
 * under the landmark loop (`owner`), and `FamilyConicArmscye.ts realize` the construction's diagnostics alone (`realize`).
 */
namespace FamilyConicArmscye {
  type V3 = [number, number, number];
  function sub(a: V3, b: V3): V3 {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function dot(a: V3, b: V3): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function cross(a: V3, b: V3): V3 {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
  function norm(a: V3): number {
    return Math.hypot(a[0], a[1], a[2]);
  }
  function cosine(a: V3, b: V3): number {
    return dot(a, b) / (norm(a) * norm(b));
  }

  /** Read the columns and print them. */
  export function main(): void {
    function numbers(text: string | undefined, fallback: number): number[] {
      return text === undefined || text.startsWith("--")
        ? [fallback]
        : text.split(",").map(Number);
    }
    // NaN stands for the rail curve the body declares (`AutoMovieHumanF1RootRails.forArm`).
    const rails: number[] = numbers(process.argv[2], NaN);
    const table: boolean = process.argv.includes("--table");
    const n: number = AutoMovieHumanF1.armscye(1).shape?.length ?? 96;
    const turn: number = 2 * Math.PI;
    function chainOf(
      family: IAutoMovieHumanConicLoft.IFamily,
      from: number,
      to: number,
    ): NonNullable<ReturnType<typeof AutoMovieHumanConicLoft.create>["chain"]> {
      const count: number = Math.ceil((to - from) / 4) + 1;
      const loft = AutoMovieHumanConicLoft.create(
        family,
        Array.from(
          { length: count },
          (_: unknown, i: number): number =>
            from + ((to - from) * i) / (count - 1),
        ),
      );
      if (loft.chain === null)
        throw new Error(
          family.name +
            " does not loft: " +
            JSON.stringify(loft.diagnostics).slice(0, 400),
        );
      return loft.chain;
    }
    const trunk = chainOf(AutoMovieHumanF1.BODY.trunk, 380, 720);
    for (const side of [1, -1] as const) {
      const family: IAutoMovieHumanConicLoft.IFamily =
        side > 0
          ? AutoMovieHumanF1.BODY.arm
          : AutoMovieHumanConicLoft.mirror(
              AutoMovieHumanF1.BODY.arm,
              "arm.mirror",
            );
      const first: number = family.knots[0]!;
      const arm = chainOf(family, first, first + 160);
      function host(s: number, p: number): V3 {
        return AutoMovieEngineLoftPoint.point(trunk, s, p) as V3;
      }
      function part(s: number, p: number): V3 {
        return AutoMovieEngineLoftPoint.point(arm, s, p) as V3;
      }
      for (const rail of rails) {
        // The declared loop, as the engine reads it: the ellipse's point at each clock scaled from the centre by the column's share.
        const declared = AutoMovieHumanF1.armscye(side);
        function at(k: number, shrink: number): V3 {
          const share: number = (1 - shrink) * (declared.shape?.[k] ?? 1);
          return host(
            1000 *
              (declared.centre.station +
                share * declared.semi.stationMetres * Math.cos((turn * k) / n)),
            declared.centre.phase +
              share *
                declared.sense *
                declared.semi.phaseRadians *
                Math.sin((turn * k) / n),
          );
        }
        const loop: V3[] = Array.from(
          { length: n },
          (_: unknown, k: number): V3 => at(k, 0),
        );
        const inward: V3[] = loop.map(
          (p: V3, k: number): V3 => sub(at(k, 0.01), p),
        );

        // The rail ring, its centroid and Newell plane, as the engine's correspondence reads them.
        const curve: (psi: number) => number = Number.isNaN(rail)
          ? AutoMovieEngineNaturalSpline.periodic(
              AutoMovieHumanF1RootRails.forArm(side),
            )
          : (): number => rail;
        function station(psi: number): number {
          return first + curve(psi);
        }
        const samples: number = 8 * n;
        const ring: V3[] = Array.from(
          { length: samples },
          (_: unknown, j: number): V3 =>
            part(station((turn * j) / samples), (turn * j) / samples),
        );
        let c: V3 = [0, 0, 0];
        for (const q of ring)
          c = [
            c[0] + q[0] / samples,
            c[1] + q[1] / samples,
            c[2] + q[2] / samples,
          ];
        let area: V3 = [0, 0, 0];
        ring.forEach((q: V3, j: number): void => {
          const x: V3 = cross(sub(q, c), sub(ring[(j + 1) % samples]!, c));
          area = [area[0] + x[0], area[1] + x[1], area[2] + x[2]];
        });
        const normal: V3 = area.map(
          (x: number): number => x / norm(area),
        ) as V3;
        const d0: V3 = sub(ring[0]!, c);
        const along: number = dot(d0, normal);
        const e1raw: V3 = [
          d0[0] - normal[0] * along,
          d0[1] - normal[1] * along,
          d0[2] - normal[2] * along,
        ];
        const e1: V3 = e1raw.map((x: number): number => x / norm(e1raw)) as V3;
        const e2: V3 = cross(normal, e1);
        function angle(p: V3): number {
          return Math.atan2(dot(sub(p, c), e2), dot(sub(p, c), e1));
        }
        const ringAngles: number[] = ring.map(angle);
        function wrap(x: number): number {
          return x - turn * Math.round(x / turn);
        }
        let reversals: number = 0;
        const loopAngles: number[] = loop.map(angle);
        const total: number = loopAngles.reduce(
          (sum: number, a: number, k: number): number =>
            sum + wrap(loopAngles[(k + 1) % n]! - a),
          0,
        );
        for (let k: number = 0; k < n; ++k)
          if (
            Math.sign(wrap(loopAngles[(k + 1) % n]! - loopAngles[k]!)) !==
            Math.sign(total)
          )
            ++reversals;

        const rows: string[] = [];
        const backAt: number[] = [];
        let hostBack: number = 0;
        let partBack: number = 0;
        let worstHost: number = 1;
        let worstPart: number = 1;
        let longest: number = 0;
        let shortest: number = Infinity;
        // `--length`: each column paired by its share of the two curves' lengths, both from the pair the angle gives the first column, in
        // the loop's sense of turning (the port's `correspondence: "length"`); otherwise by angle about the rail's centroid.
        const byLength: boolean = process.argv.includes("--length");
        function lengths(points: readonly V3[]): number[] {
          return points.reduce(
            (acc: number[], p: V3, i: number): number[] => [
              ...acc,
              i === 0 ? 0 : acc[i - 1]! + norm(sub(p, points[i - 1]!)),
            ],
            [],
          );
        }
        function nearestAngle(target: number): number {
          return ringAngles.reduce(
            (b: number, a: number, j: number): number =>
              Math.abs(wrap(a - target)) <
              Math.abs(wrap(ringAngles[b]! - target))
                ? j
                : b,
            0,
          );
        }
        const ringStart: number = nearestAngle(loopAngles[0]!);
        const ringSense: number =
          Math.sign(
            wrap(
              ringAngles[(ringStart + 1) % samples]! - ringAngles[ringStart]!,
            ),
          ) === Math.sign(total)
            ? 1
            : -1;
        const ringOrdered: V3[] = Array.from(
          { length: samples + 1 },
          (_: unknown, j: number): V3 =>
            ring[
              (((ringStart + ringSense * j) % samples) + samples) % samples
            ]!,
        );
        const ringLengths: number[] = lengths(ringOrdered);
        const loopLengths: number[] = lengths([...loop, loop[0]!]);
        for (let k: number = 0; k < n; ++k) {
          let best: number = 0;
          if (byLength) {
            const share: number = loopLengths[k]! / loopLengths[n]!;
            const j: number = ringLengths.findIndex(
              (l: number): boolean => l >= share * ringLengths[samples]!,
            );
            best =
              (((ringStart + ringSense * Math.max(0, j)) % samples) + samples) %
              samples;
          } else
            for (let j: number = 1; j < samples; ++j)
              if (
                Math.abs(wrap(ringAngles[j]! - loopAngles[k]!)) <
                Math.abs(wrap(ringAngles[best]! - loopAngles[k]!))
              )
                best = j;
          const psi: number = (turn * best) / samples;
          const q: V3 = ring[best]!;
          const chord: V3 = sub(q, loop[k]!);
          const into: V3 = sub(part(station(psi) + 0.5, psi), q);
          const h: number = cosine(inward[k]!, chord);
          const p: number = cosine(into, chord);
          if (!(h > 0)) ++hostBack;
          if (!(h > 0)) backAt.push(k);
          if (!(p > 0)) ++partBack;
          worstHost = Math.min(worstHost, h);
          worstPart = Math.min(worstPart, p);
          longest = Math.max(longest, norm(chord));
          shortest = Math.min(shortest, norm(chord));
          if (table && k % 4 === 0)
            rows.push(
              "  k " +
                String(k).padStart(2) +
                " loop " +
                loop[k]!.map((x: number): string =>
                  x.toFixed(0).padStart(5),
                ).join("") +
                " rail " +
                q
                  .map((x: number): string => x.toFixed(0).padStart(5))
                  .join("") +
                " at " +
                ((psi * 180) / Math.PI).toFixed(0).padStart(4) +
                " deg chord " +
                norm(chord).toFixed(1).padStart(5) +
                " host " +
                h.toFixed(2).padStart(5) +
                " part " +
                p.toFixed(2).padStart(5),
            );
        }
        // Whether the port's loop crosses another port's on the trunk's chart (the breast's), as two polygons in station and phase.
        function polygon(
          l: IAutoMovieConstructionPortLoop,
        ): [number, number][] {
          return (l.shape ?? new Array<number>(96).fill(1)).map(
            (share: number, k: number, all: number[]): [number, number] => [
              l.centre.station +
                share *
                  l.semi.stationMetres *
                  Math.cos((turn * k) / all.length),
              l.centre.phase +
                share *
                  l.sense *
                  l.semi.phaseRadians *
                  Math.sin((turn * k) / all.length),
            ],
          );
        }
        function crosses(a: [number, number][], b: [number, number][]): number {
          let count: number = 0;
          function turnOf(
            p: [number, number],
            q: [number, number],
            r: [number, number],
          ): number {
            return Math.sign(
              (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]),
            );
          }
          for (let i: number = 0; i < a.length; ++i)
            for (let j: number = 0; j < b.length; ++j) {
              const [p, q, r, s] = [
                a[i]!,
                a[(i + 1) % a.length]!,
                b[j]!,
                b[(j + 1) % b.length]!,
              ];
              if (
                turnOf(p, q, r) !== turnOf(p, q, s) &&
                turnOf(r, s, p) !== turnOf(r, s, q)
              )
                ++count;
            }
          return count;
        }
        const breastCrossings: number = crosses(
          polygon(declared as never),
          polygon(AutoMovieHumanF1.mammary(side) as never),
        );
        process.stdout.write(
          JSON.stringify({
            side,
            rail,
            correspondence: byLength ? "length" : "angle",
            reversals,
            hostBack,
            backAt,
            breastCrossings,
            partBack,
            worstHost: Number(worstHost.toFixed(2)),
            worstPart: Number(worstPart.toFixed(2)),
            chord: [Number(shortest.toFixed(1)), Number(longest.toFixed(1))],
            ringNormal: normal.map((x: number): number => Number(x.toFixed(2))),
            ringCentre: c.map(Math.round),
          }) + "\n",
        );
        for (const row of rows) process.stdout.write(row + "\n");
      }
    }
  }

  /**
   * The armscye port's numbers, read off the reference and the arm as emitted: the landmark loop (`FamilyConicLoop`) as the trunk's chart
   * sees it, `count` points at equal phase steps round it, each `[height above the trunk's axis foot, phase about the axis]` in mm and
   * radians, for `AutoMovieHumanF1`'s `ARMSCYE_LOOP`; and at the +Z arm's phases `2 pi j / 24` the station where its wall (no reliefs, no
   * caps) crosses onto the arm's side of the loop for good (it stays there over the next 20 mm), and that station plus `into` mm, less
   * the arm's first station, for `ARM_RAILS_MM`.
   *
   * Usage: `FamilyConicArmscye.ts port [intoMm] [count] [--wall=<directory>] [--lift=<mm>]`, 10 mm and 48 by default, the emitted arm
   * unless a run's directory is given, the landmark loop itself unless a lift reads its parallel.
   */
  export async function port(): Promise<void> {
    const plain: string[] = process.argv
      .slice(3)
      .filter((argument: string): boolean => !argument.startsWith("--"));
    const into: number = Number(plain[0] ?? 10);
    const count: number = Number(plain[1] ?? 48);
    const source: R.ISource = await R.load(
      nodePath.resolve(process.cwd(), ".."),
    );
    const loop: FamilyConicLoop.ILoop = FamilyConicLoop.build(source);
    const foot: number = AutoMovieHumanF1Joints.axisFloor[1];
    // `--lift=<mm>`: the outline is the loop's parallel that far along its plane's normal (`FamilyConicLoop.ILoop.parallel`), the port's
    // loop on the trunk's skin beside the landmark loop.
    const lift: number = Number(
      process.argv
        .find((argument: string): boolean => argument.startsWith("--lift="))
        ?.slice("--lift=".length) ?? 0,
    );
    const traced: V3[] =
      lift === 0 ? (loop.points as V3[]) : (loop.parallel(lift) as V3[]);
    const outline: [number, number][] = Array.from(
      { length: count },
      (_: unknown, k: number): [number, number] => {
        const p: V3 =
          traced[
            Math.round((k * FamilyConicLoop.SAMPLES) / count) %
              FamilyConicLoop.SAMPLES
          ]!;
        return [
          Math.round((p[1] - foot) * 10) / 10,
          Math.round(Math.atan2(p[2], p[0]) * 1e4) / 1e4,
        ];
      },
    );
    process.stdout.write("loop " + JSON.stringify(outline) + "\n");
    // `--wall=<directory>`: the arm of a run not yet emitted (`<directory>/arm.family.json`), so the rails are read before the emit that
    // must land together with them.
    const wall: string | undefined = process.argv
      .find((argument: string): boolean => argument.startsWith("--wall="))
      ?.slice("--wall=".length);
    const family: IAutoMovieHumanConicLoft.IFamily =
      wall === undefined
        ? AutoMovieHumanF1.BODY.arm
        : (JSON.parse(
            await fs.readFile(nodePath.join(wall, "arm.family.json"), "utf8"),
          ) as IAutoMovieHumanConicLoft.IFamily);
    const first: number = family.knots[0]!;
    const loft = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      Array.from(
        { length: 61 },
        (_: unknown, i: number): number => first + 4 * i,
      ),
    );
    if (loft.chain === null)
      throw new Error("the arm's first stations do not loft");
    const chain: NonNullable<typeof loft.chain> = loft.chain;
    const rails: number[] = [];
    for (let j: number = 0; j < 24; ++j) {
      const psi: number = (2 * Math.PI * j) / 24;
      function armSide(s: number): boolean {
        return (
          loop.side(AutoMovieEngineLoftPoint.point(chain, s, psi) as V3) > 0
        );
      }
      let cross: number = NaN;
      for (
        let s: number = first;
        s <= first + 200 && Number.isNaN(cross);
        s += 0.25
      ) {
        let stays: boolean = armSide(s);
        for (let t: number = s + 1; stays && t <= s + 20; t += 1)
          stays = armSide(t);
        if (stays) cross = s;
      }
      const p: V3 = AutoMovieEngineLoftPoint.point(chain, cross, psi) as V3;
      process.stdout.write(
        `phase ${j}: crosses at ${cross.toFixed(2)} mm, [${p.map((x: number): string => x.toFixed(1)).join(", ")}]\n`,
      );
      rails.push(Math.round((cross + into - first) * 10) / 10);
    }
    process.stdout.write("rails " + JSON.stringify(rails) + "\n");
  }
}
namespace FamilyConicArmscye {
  /**
   * The axillary folds' lowest points, on the generated skin and on the reference, read in level sections every half millimetre up
   * through the +Z armpit. Below the folds the arm and the trunk are two loops; the first level at which they are one loop is the lower
   * fold's lowest point, on the side where the two stood closest a level below (in front of the shoulder joint: the anterior fold); the
   * first level above it at which a closed hole, the axilla's slit, stands between them is the other fold's lowest point; the last level
   * with that hole is the slit's apex.
   *
   * Usage: `FamilyConicArmscye.ts folds [fromMm] [toMm]`, 1,230 to 1,330 mm by default.
   */
  export async function folds(): Promise<void> {
    const from: number = Number(process.argv[3] ?? 1230);
    const to: number = Number(process.argv[4] ?? 1330);
    const source: R.ISource = await R.load(
      nodePath.resolve(process.cwd(), ".."),
    );
    const declared = AutoMovieHumanF1.construction();
    const real = AutoMovieEngineConstruction.realize(
      { name: "f1.body", root: declared.root, fills: declared.fills },
      { chord: 0.001, sources: declared.sources },
    );
    const generated: IAutoMovieMillimeterMesh = {
      positions: Array.from(
        real.mesh.positions,
        (x: number): number => x * 1000,
      ),
      indices: Array.from(real.mesh.indices),
    };
    const joint: number[] = source.joints.get("upperarm_l")!;
    const shoulder: [number, number, number] = [
      joint[0]!,
      joint[1]!,
      Math.abs(joint[2]!),
    ];

    // Stations in this frame are world Y coordinates in millimetres.
    const frame: IAutoMovieMeshSectionFrame = {
      origin: [0, 0, 0],
      axes: [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, 1],
      ],
    };
    for (const [label, mesh] of [
      ["reference", source.body],
      ["generated", generated],
    ] as [string, IAutoMovieMillimeterMesh][]) {
      const outline: ReturnType<
        typeof AutoMovieEngineMeshExtract.prepareOutline
      > = AutoMovieEngineMeshExtract.prepareOutline(mesh, frame, 0);

      // Read the closed loops in (x, z), mm, with each level cut in isolation.
      function level(y: number): [number, number][][] {
        return outline([y], 0.5, 0)[0]!
          .loops.filter((loop): boolean => loop.closed)
          .map((loop): [number, number][] =>
            loop.points.map((p): [number, number] => [p[0], p[1]]),
          );
      }
      // The loop holding the arm (its point farthest along +Z) and whether it reaches the median plane, so holds the trunk as well.
      function read(y: number): {
        joined: boolean;
        hole: boolean;
        gap: { x: number; mm: number } | null;
      } {
        const loops = level(y).filter((loop) => loop.some((p) => p[1] > 0));
        if (loops.length === 0)
          return { joined: false, hole: false, gap: null };
        const arm = loops.reduce((a, b) =>
          Math.max(...b.map((p) => p[1])) > Math.max(...a.map((p) => p[1]))
            ? b
            : a,
        );
        const joined: boolean = arm.some((p) => Math.abs(p[1]) < 20);
        const trunk = loops.find(
          (loop) => loop !== arm && loop.some((p) => Math.abs(p[1]) < 20),
        );
        // A hole: a loop wholly between the trunk's side and the arm, inside the joined loop's box.
        const hole: boolean =
          joined &&
          loops.some(
            (loop) =>
              loop !== arm &&
              loop.every((p) => p[1] > 60) &&
              Math.max(...loop.map((p) => p[1])) <
                Math.max(...arm.map((p) => p[1])),
          );
        let gap: { x: number; mm: number } | null = null;
        if (!joined && trunk !== undefined)
          for (const p of arm)
            for (const q of trunk) {
              const d: number = Math.hypot(p[0] - q[0], p[1] - q[1]);
              if (gap === null || d < gap.mm)
                gap = { x: (p[0] + q[0]) / 2, mm: d };
            }
        return { joined, hole, gap };
      }
      let lower: number | null = null,
        side: string = "-",
        upper: number | null = null,
        apex: number | null = null,
        last: { x: number; mm: number } | null = null;
      for (let y: number = from; y <= to; y += 0.5) {
        const at = read(y);
        if (lower === null) {
          if (at.joined) {
            lower = y;
            side =
              last === null
                ? "-"
                : last.x > shoulder[0]
                  ? "anterior"
                  : "posterior";
          } else last = at.gap;
        } else if (at.hole) {
          upper ??= y;
          apex = y;
        }
      }
      process.stdout.write(
        JSON.stringify({
          skin: label,
          lowerFoldMm: lower,
          lowerFold: side,
          closestBelow:
            last === null
              ? null
              : {
                  xMm: Math.round(last.x * 10) / 10,
                  gapMm: Math.round(last.mm * 10) / 10,
                },
          otherFoldMm: upper,
          slitApexMm: apex,
          shoulderJointXMm: Math.round(shoulder[0] * 10) / 10,
        }) + "\n",
      );
    }
  }
}
namespace FamilyConicArmscye {
  /**
   * Which part owns the skin under the armscye's landmark loop: at each of `count` points round the loop (`FamilyConicLoop`, at equal steps
   * of its phase, +Z side), the distance to the Human package's trunk as stored (`AutoMovieHumanF1.BODY.trunk`, its reliefs on), lofted
   * every millimetre over the loop's heights and read at 720 phases. Where it is under a millimetre the trunk's own skin carries the loop;
   * where it is more, the trunk's wall there is its closure across the arm's hole, and another part must own the loop's skin.
   *
   * Usage: `FamilyConicArmscye.ts owner [count]`, 48 by default.
   */
  export async function owner(): Promise<void> {
    const count: number = Number(process.argv[3] ?? 48);
    const source: R.ISource = await R.load(
      nodePath.resolve(process.cwd(), ".."),
    );
    const loop: FamilyConicLoop.ILoop = FamilyConicLoop.build(source);
    const foot: number = AutoMovieHumanF1Joints.axisFloor[1];
    const heights: number[] = loop.points.map(
      (p: number[]): number => p[1]! - foot,
    );
    const [low, high]: number[] = [
      Math.floor(Math.min(...heights)) - 10,
      Math.ceil(Math.max(...heights)) + 10,
    ];
    const stations: number[] = Array.from(
      { length: high - low + 1 },
      (_: unknown, i: number): number => low + i,
    );
    const trunk = AutoMovieHumanConicLoft.create(
      AutoMovieHumanF1.BODY.trunk,
      stations,
    ).chain;
    if (trunk === null)
      throw new Error("the trunk does not loft over the loop's heights");
    const skin: number[][] = stations.flatMap((s: number): number[][] => {
      const at: (phase: number) => number[] = AutoMovieEngineLoftPoint.sampler(
        trunk,
        s,
      );
      return Array.from({ length: 720 }, (_: unknown, j: number): number[] =>
        at((2 * Math.PI * j) / 720),
      );
    });
    for (let k: number = 0; k < count; ++k) {
      const p: number[] =
        loop.points[
          Math.round((k * FamilyConicLoop.SAMPLES) / count) %
            FamilyConicLoop.SAMPLES
        ]!;
      let best: number = Infinity;
      for (const q of skin)
        best = Math.min(
          best,
          Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!),
        );
      process.stdout.write(
        `loop ${String(k).padStart(2)} [${p.map((x: number): string => x.toFixed(1)).join(", ")}]: stored trunk ${best.toFixed(2)} mm${best < 1 ? "" : " (not the trunk's skin)"}\n`,
      );
    }
  }
}
namespace FamilyConicArmscye {
  /**
   * The figure's construction realized once, no frame drawn, and every diagnostic it reports listed, so a port's band is known to be
   * admitted (or which node refuses it) before the slower whole-figure rounds.
   *
   * Usage: `FamilyConicArmscye.ts realize`.
   */
  export function realize(): void {
    const declared = AutoMovieHumanF1.construction();
    const real = AutoMovieEngineConstruction.realize(
      { name: "f1.body", root: declared.root, fills: declared.fills },
      { chord: 0.001, sources: declared.sources },
    );
    process.stdout.write(
      JSON.stringify({
        diagnostics: real.diagnostics.map(
          (d: { node: string; contract: string; detail: string }): string =>
            d.node + " (" + d.contract + "): " + d.detail,
        ),
      }) + "\n",
    );
  }
}
if (process.argv[2] === "realize") FamilyConicArmscye.realize();
else if (process.argv[2] === "owner")
  void FamilyConicArmscye.owner().catch((error: unknown): void => {
    process.stderr.write(
      (error instanceof Error
        ? (error.stack ?? error.message)
        : String(error)) + "\n",
    );
    process.exitCode = 1;
  });
else if (process.argv[2] === "folds")
  void FamilyConicArmscye.folds().catch((error: unknown): void => {
    process.stderr.write(
      (error instanceof Error
        ? (error.stack ?? error.message)
        : String(error)) + "\n",
    );
    process.exitCode = 1;
  });
else if (process.argv[2] === "port")
  void FamilyConicArmscye.port().catch((error: unknown): void => {
    process.stderr.write(
      (error instanceof Error
        ? (error.stack ?? error.message)
        : String(error)) + "\n",
    );
    process.exitCode = 1;
  });
else FamilyConicArmscye.main();
