import { AutoMovieEngineLoftChain, AutoMovieEngineViewJointedCourse, AutoMovieEngineConstruction } from "@automovie/engine";
import {
  AutoMovieHumanConicLoft,
  AutoMovieHumanConicPose as Q,
  AutoMovieHumanF1,
  AutoMovieHumanF1Bind,
  AutoMovieHumanF1Placement as P,
  AutoMovieHumanF1Placing as T,
  AutoMovieHumanSegmentFrame,
} from "@automovie/human";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPortLoop,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1Placement,
  IAutoMovieViewLoft,
} from "@automovie/interface";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

import { AutoMovieHumanF1EarFeatures } from "../../../packages/human/src/generation/f1/AutoMovieHumanF1EarFeatures";
import { NodeCanvasCamera } from "./render/NodeCanvasCamera";
import { NodeCanvasRaster } from "./render/NodeCanvasRaster";
import type { NodeCanvasTypes as N } from "./render/NodeCanvasTypes";

/**
 * F1 at the neutral pose, before anything is realized: what the pose law
 * (`AutoMovieHumanConicPose`) makes of every family's course and what every
 * port's loop reads on the trunk's chart, beside the reference pose.
 *
 * Usage, from `test/` after `pnpm conic:build`: `node
 * .shots/esbuild/FamilyConicNeutral.cjs`. It writes `precheck.txt` under
 * `test/.shots/family-conic-neutral/<time>/` and reads only f1's tables, never
 * the reference.
 *
 * `--shoulder-snapshot=<directory> [--right]` writes the neutral shoulder's
 * placed sources and declaration for `FamilyConicArchivedAssembly`.
 *
 * `--realize` then realizes the neutral figure once
 * (`AutoMovieHumanF1.construction` at `AutoMovieHumanF1Placement.NEUTRAL`) into
 * the same directory: `realization.json` (the refusal that stopped the
 * declaration or the realization, or the mesh's size and the diagnostics list),
 * the whole figure from the front, the back, both sides and the top, and each
 * joint's zone (both shoulders and armpits, the elbow, the wrist, the hand, the
 * hip, the knee, the ankle and the foot, framed on the neutral datums) in clay
 * and coloured by owner, and `folds.json`: every 30 mm cell with each owner's
 * area and the sharpest fold between two triangles on an edge in the cell, the
 * sharpest first. The reference is not read: a comparison with it means nothing
 * at another pose.
 *
 * `--pose-control=<directory> [--pose=<joint>,...]` realizes the whole figure
 * with the named joints on their reference rotations and every other
 * articulated joint at the built neutral, no bind; with no joints named, the
 * reference pose. With `--region=<arm|leg|ear>` it realizes only the +Z
 * side's split hand with its fingers, split foot with its toes, or ear on the
 * trunk's wall, in under a minute where the figure takes about nine, and adds:
 *
 * - `edges.txt`: every edge folding by `EDGE_DEGREES` or more, with each
 *   side's owner and chart point (station mm and phase rad; on a split's band,
 *   the cross station and the clock), so a fold is placed on its band's column.
 * - `columns.txt`: each band column that turns back against its own chord, and
 *   each row step between neighbouring columns that runs against the order of
 *   the loop and the rail, the band crossing itself.
 * - `chords.txt`: every band column's chord, from its first to its last own
 *   vertex, and its least step share, to compare two placements column by
 *   column.
 * - `seams.txt` (hand and foot): each web's plane against both neighbouring
 *   digits' rails (`seams`).
 * - `joins.txt`: the angle each traced join's walls meet at along its trace,
 *   with every point under `GRAZING_DEGREES`.
 *
 * Its frames are the region's own, from the front, the back, its side, above,
 * below and both obliques.
 *
 * `--measure` writes `measures.txt`, the joints' premises read on the lofted
 * walls at both poses, nothing realized: the thumb capsule's seed line against
 * the hand's wall, the leg's first ring against the trunk's end ring, and the
 * arm's first sections against the armscye's plane. A signed distance is read
 * in the wall's own section: the point's distance from the course less the
 * wall's along the same ray, positive outside. The arm rings also use a control
 * with only the reference shoulder rotation.
 *
 * The table lists, per family: every run's owning segment with its basis and
 * its segment's length at both poses; per turn its angle, its half, its
 * set-back, the span the station map gives it with its ratio, and the shift of
 * the stations past it; the engine's own admission of the posed course; and the
 * roll the joints' twists ask for. Then the station every rail and reach reads
 * beside its course's first turn. Then each port's loop (`armscye`, `nostril`,
 * `mammary`) at both poses: its centre and half extents in station and phase,
 * or the refusal that stopped it, and whether the armscye's and the breast's
 * loops' boxes stay apart.
 */
namespace FamilyConicNeutral {
  type IFamily = IAutoMovieHumanConicLoft.IFamily;

  /** The identity rotation, for the identity-mounted thumb control. */
  const IDENTITY: AutoMovieMatrix3Tuple = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  /** Write the pre-check. */
  export async function main(): Promise<void> {
    const thumbBaseControl = process.argv
      .find((arg) => arg.startsWith("--thumb-base-control="))
      ?.slice("--thumb-base-control=".length);
    if (thumbBaseControl !== undefined) {
      const identity = process.argv.includes("--identity-thumb-base");
      const bound = process.argv.includes("--bind-thumb-base");
      if (
        thumbBaseControl.length === 0 ||
        (identity && bound) ||
        process.argv.length !== (identity || bound ? 4 : 3)
      )
        throw new Error(
          "Pass one output directory for the thumb base control.",
        );
      const neutral = AutoMovieHumanF1.assemble((name) =>
        identity && name === "thumb.metacarpal" ? IDENTITY : P.NEUTRAL(name),
      );
      await fs.mkdir(thumbBaseControl, { recursive: true });
      await realize(
        thumbBaseControl,
        neutral,
        identity ? "identity" : bound ? "bind" : "reference",
        bound ? bind(neutral) : undefined,
      );
      return;
    }
    // `--pose-control=<directory> [--pose=<joint>,...]`: the whole figure realized with the named joints on their reference rotations
    // and every other articulated joint at the built neutral, no bind; with no joints named, the reference pose itself.
    const poseControl = process.argv
      .find((arg) => arg.startsWith("--pose-control="))
      ?.slice("--pose-control=".length);
    if (poseControl !== undefined) {
      const held: string[] | undefined = process.argv
        .find((arg) => arg.startsWith("--pose="))
        ?.slice("--pose=".length)
        .split(",");
      const placed = AutoMovieHumanF1.assemble(
        held === undefined ? undefined : (name) => (held.includes(name) ? undefined : P.NEUTRAL(name)),
      );
      const region: string | undefined = process.argv
        .find((arg) => arg.startsWith("--region="))
        ?.slice("--region=".length);
      if (region !== undefined && !(REGIONS as readonly string[]).includes(region))
        throw new Error("--region takes one of " + REGIONS.join(", "));
      await fs.mkdir(poseControl, { recursive: true });
      await realize(poseControl, placed, undefined, undefined, region as (typeof REGIONS)[number] | undefined);
      return;
    }
    const output = process.argv
      .find((arg) => arg.startsWith("--shoulder-snapshot="))
      ?.slice("--shoulder-snapshot=".length);
    if (output !== undefined) {
      const neutral = AutoMovieHumanF1.assemble(P.NEUTRAL);
      const side = process.argv.includes("--right") ? -1 : 1;
      const { root, fills, sources } = AutoMovieHumanF1.constructionFrom(
        neutral,
        undefined,
        side,
      );
      const assembled = Object.fromEntries(
        [
          AutoMovieHumanF1.sourceScope(neutral, "trunk").family,
          AutoMovieHumanF1.sourceScope(neutral, "arm").family,
        ].map((family) => [family.name, family]),
      );
      await fs.mkdir(output, { recursive: true });
      await Promise.all([
        fs.writeFile(
          path.join(output, "construction.json"),
          JSON.stringify({ root, fills, sources: Object.fromEntries(sources) }),
        ),
        fs.writeFile(
          path.join(output, "placement.json"),
          JSON.stringify({ assembled }),
        ),
      ]);
      return;
    }
    const root: string = path.resolve(process.cwd(), "..");
    const out: string = path.join(
      root,
      "test/.shots/family-conic-neutral",
      new Date().toISOString().replaceAll(":", "-"),
    );
    await fs.mkdir(out, { recursive: true });
    function n(x: number, digits: number = 2): string {
      return x.toFixed(digits);
    }
    function degrees(r: number): string {
      return ((r * 180) / Math.PI).toFixed(1);
    }
    const reference: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();
    const pose: IAutoMovieHumanF1Placement.IPose = P.NEUTRAL;
    const neutral: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble(pose);
    const lines: string[] = [
      "f1 neutral pre-check: every joint's rotation the identity; mm and degrees; reference -> neutral",
      "",
    ];
    const premises: string[] = [];

    lines.push("datums at neutral (reference -> neutral):");
    for (const name of [
      "upperarm",
      "lowerarm",
      "hand",
      "middle1",
      "handEnd",
      "thigh",
      "calf",
      "foot",
      "footBall",
      "footEnd",
      "armRoot",
      "armTurn",
      "armpit",
    ])
      lines.push(
        "  " +
          name +
          " [" +
          reference
            .point(name)
            .map((x: number): string => n(x))
            .join(", ") +
          "] -> [" +
          neutral
            .point(name)
            .map((x: number): string => n(x))
            .join(", ") +
          "]",
      );
    lines.push("");

    for (const [i, stored] of reference.families.entries()) {
      const posed: IFamily = neutral.families[i]!;
      if (stored.centres.length < 3) continue;
      const [a, b]: IAutoMovieHumanConicPose.ICourse[] = [
        Q.course(stored.centres, stored.halves),
        Q.course(posed.centres, posed.halves),
      ];
      const segments: string[] = P.runs(stored.name);
      const admitted: ReturnType<typeof AutoMovieEngineViewJointedCourse.prepare> =
        AutoMovieEngineViewJointedCourse.prepare(posed.centres, posed.halves);
      lines.push(
        stored.name +
          ": engine " +
          (!admitted.success
            ? "REFUSES: " + admitted.reason
            : "admits the neutral course") +
          "; arclength " +
          n(a!.total) +
          " -> " +
          n(b!.total),
      );
      if (!admitted.success)
        premises.push(
          stored.name + ": the engine refuses the neutral course: " + admitted.reason,
        );
      a!.lengths.forEach((length: number, k: number): void => {
        const moved: number = b!.lengths[k]! - length;
        // The run's owner is the bone that ends at its far centre; its near centre is on that bone too, or a corner built on another segment.
        const [near, far]: string[] = [
          T.COURSES[stored.name]![k]!,
          T.COURSES[stored.name]![k + 1]!,
        ];
        const basis: string =
          "owner " +
          segments[k] +
          ": far centre " +
          far +
          " (" +
          T.POINTS[far!]!.frame +
          "), near centre " +
          near +
          " (" +
          T.POINTS[near!]!.frame +
          ")";
        lines.push(
          "  run " +
            k +
            ": " +
            basis +
            "; segment length " +
            n(length) +
            " -> " +
            n(b!.lengths[k]!) +
            (Math.abs(moved) > 1e-6
              ? "  CHANGES by " +
                n(moved) +
                ": the run keeps its stations from " +
                far +
                " and the turn before it takes the difference"
              : ""),
        );
        if (Math.abs(moved) > 1e-6 && k === 0)
          premises.push(
            stored.name +
              " run 0: its length changes by " +
              n(moved) +
              " mm and no turn stands before it",
          );
      });
      a!.angles.forEach((angle: number, k: number): void => {
        const [end, placed]: number[] = [
          a!.starts[k]! + 2 * a!.halves[k]!,
          b!.starts[k]! + 2 * b!.halves[k]!,
        ];
        const [from, to]: number[] = [
          neutral.station(stored.name, a!.starts[k]!),
          neutral.station(stored.name, end!),
        ];
        lines.push(
          "  turn " +
            k +
            ": angle " +
            degrees(angle) +
            " -> " +
            degrees(b!.angles[k]!) +
            "; half " +
            n(a!.halves[k]!) +
            " -> " +
            n(b!.halves[k]!) +
            "; set-back " +
            n(a!.setbacks[k]!) +
            " -> " +
            n(b!.setbacks[k]!) +
            "; the engine's turn " +
            n(b!.starts[k]!) +
            ".." +
            n(placed!) +
            "; span " +
            n(a!.starts[k]!) +
            ".." +
            n(end!) +
            " (" +
            n(end! - a!.starts[k]!) +
            ") -> " +
            n(from!) +
            ".." +
            n(to!) +
            " (" +
            n(to! - from!) +
            "), ratio " +
            n((to! - from!) / (end! - a!.starts[k]!), 3) +
            "; shift past it " +
            n(to! - end!),
        );
      });
      lines.push(
        "  knots " +
          n(stored.knots[0]!) +
          ".." +
          n(stored.knots.at(-1)!) +
          " -> " +
          n(posed.knots[0]!) +
          ".." +
          n(posed.knots.at(-1)!) +
          (posed.roll === undefined || stored.roll !== undefined
            ? "; no twist"
            : "; roll, degrees at station: " +
              posed.roll.knots
                .map(
                  (s: number, j: number): string =>
                    n(s, 1) + ": " + degrees(posed.roll!.values[j]!),
                )
                .join(", ")),
      );
      lines.push("");
    }

    // The stations the bands' rails and the web's fine layers read, beside the first turn of their course.
    lines.push(
      "rails and reaches read along a posed family, each carried by the station map (`IAssembly.station`): station at the reference -> at neutral; the course's first turn at the reference -> at neutral",
    );
    const reads: [string, string, number, number][] = [
      ...reference.digits
        .filter((digit: IAutoMovieHumanF1.IDigit): boolean => digit.knuckle)
        .map(
          (
            digit: IAutoMovieHumanF1.IDigit,
          ): [string, string, number, number] => [
            "band rail 3 mm",
            digit.family.name,
            digit.family.knots[0]!,
            3,
          ],
        ),
      [
        "web reach 12 mm",
        "finger.thumb",
        reference.digits.find(
          (digit: IAutoMovieHumanF1.IDigit): boolean =>
            digit.family.name === "finger.thumb",
        )!.family.knots[0]!,
        12,
      ],
      ["band rail 6 mm", "leg", reference.body.leg.knots[0]!, 6],
      ["wrist rail 10 mm", "hand", reference.body.hand.knots[0]!, 10],
      ["face end 445 mm", "arm", 445, 0],
    ];
    for (const [what, name, from, length] of reads) {
      const stored: IFamily = reference.families.find(
        (family: IFamily): boolean => family.name === name,
      )!;
      const posed: IFamily = neutral.families.find(
        (family: IFamily): boolean => family.name === name,
      )!;
      const [a, b]: IAutoMovieHumanConicPose.ICourse[] = [
        Q.course(stored.centres, stored.halves),
        Q.course(posed.centres, posed.halves),
      ];
      const where: string =
        from + length < a!.starts[0]!
          ? "before the first turn"
          : from + length <= a!.starts[0]! + 2 * a!.halves[0]!
            ? "INSIDE the first turn"
            : "past the first turn";
      lines.push(
        "  " +
          name +
          ", " +
          what +
          ": " +
          n(from + length) +
          " -> " +
          n(neutral.station(name, from + length)) +
          " (length " +
          n(length) +
          " -> " +
          n(neutral.station(name, from, length), 3) +
          "); first turn " +
          n(a!.starts[0]!) +
          ".." +
          n(a!.starts[0]! + 2 * a!.halves[0]!) +
          " -> " +
          n(b!.starts[0]!) +
          ".." +
          n(b!.starts[0]! + 2 * b!.halves[0]!) +
          "; " +
          where,
      );
    }
    lines.push("");

    // The ports' loops on the trunk's chart at both poses.
    const trunk: IFamily = reference.body.trunk;
    lines.push(
      "port loops on the trunk's chart (trunk knots " +
        trunk.knots[0] +
        ".." +
        trunk.knots.at(-1) +
        " mm); centre and half extents, station mm and phase degrees:",
    );
    const boxes: Map<string, [number, number, number, number]> = new Map();
    const loops: [
      string,
      (placed: IAutoMovieHumanF1.IAssembly) => IAutoMovieConstructionPortLoop,
    ][] = [
      [
        "armscye +z",
        (placed: IAutoMovieHumanF1.IAssembly) =>
          AutoMovieHumanF1.armscye(1, placed),
      ],
      [
        "armscye -z",
        (placed: IAutoMovieHumanF1.IAssembly) =>
          AutoMovieHumanF1.armscye(-1, placed),
      ],
      [
        "mammary +z",
        (placed: IAutoMovieHumanF1.IAssembly) =>
          AutoMovieHumanF1.mammary(1, placed),
      ],
      [
        "mammary -z",
        (placed: IAutoMovieHumanF1.IAssembly) =>
          AutoMovieHumanF1.mammary(-1, placed),
      ],
      [
        "nostril",
        (placed: IAutoMovieHumanF1.IAssembly) =>
          AutoMovieHumanF1.nostril(placed),
      ],
    ];
    for (const [name, read] of loops)
      for (const [pose, placed] of [
        ["reference", reference],
        ["neutral", neutral],
      ] as [string, IAutoMovieHumanF1.IAssembly][]) {
        try {
          const loop: IAutoMovieConstructionPortLoop =
            read(placed);
          const [s, t, ds, dt]: number[] = [
            loop.centre.station * 1000,
            loop.centre.phase,
            loop.semi.stationMetres * 1000,
            loop.semi.phaseRadians,
          ];
          if (pose === "neutral")
            boxes.set(name, [s! - ds!, s! + ds!, t! - dt!, t! + dt!]);
          const on: boolean =
            s! - ds! > trunk.knots[0]! && s! + ds! < trunk.knots.at(-1)!;
          lines.push(
            "  " +
              name +
              " at " +
              pose +
              ": station " +
              n(s!) +
              " +- " +
              n(ds!) +
              ", phase " +
              degrees(t!) +
              " +- " +
              degrees(dt!) +
              (on ? "" : "  OFF the trunk's stations"),
          );
          if (!on)
            premises.push(
              name + " at " + pose + ": the loop leaves the trunk's stations",
            );
        } catch (error) {
          lines.push(
            "  " +
              name +
              " at " +
              pose +
              ": REFUSED: " +
              (error instanceof Error ? error.message : String(error)),
          );
          if (pose === "neutral")
            premises.push(
              name +
                ": its loop is refused at neutral: " +
                (error instanceof Error ? error.message : String(error)),
            );
        }
      }
    for (const side of ["+z", "-z"]) {
      const [arm, breast]: ([number, number, number, number] | undefined)[] = [
        boxes.get("armscye " + side),
        boxes.get("mammary " + side),
      ];
      if (arm === undefined || breast === undefined) continue;
      const apart: boolean =
        arm[0] > breast[1] ||
        breast[0] > arm[1] ||
        arm[2] > breast[3] ||
        breast[2] > arm[3];
      lines.push(
        "  armscye and mammary " +
          side +
          " at neutral: their boxes " +
          (apart ? "stay apart" : "OVERLAP"),
      );
      if (!apart)
        premises.push(
          "armscye and mammary " +
            side +
            ": the loops' boxes overlap at neutral",
        );
    }

    lines.push(
      "",
      premises.length === 0
        ? "every premise holds"
        : premises.length + " premises fail:",
      ...premises.map((text: string): string => "  " + text),
    );
    await fs.writeFile(path.join(out, "precheck.txt"), lines.join("\n") + "\n");
    process.stdout.write(
      lines.join("\n") + "\nout " + path.join(out, "precheck.txt") + "\n",
    );
    if (process.argv.includes("--measure"))
      await measure(out, reference, neutral, pose);
    if (process.argv.includes("--realize")) await realize(out, neutral, undefined, bind(neutral));
  }

  /** A lofted wall to read distances against: its course and its chain. */
  interface IWall {
    family: IFamily;
    chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]>;
  }

  /**
   * Loft a family at its own knots; a family the engine refuses is refused here
   * with its rule.
   */
  function wall(family: IFamily): IWall {
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      family,
      family.knots,
    );
    if (loft.chain === null)
      throw new Error(
        family.name +
          " does not loft: " +
          JSON.stringify(loft.diagnostics).slice(0, 200),
      );
    return { family, chain: loft.chain };
  }

  /**
   * A point's signed distance from a wall, mm, positive outside, with the
   * station it is read at: the station between the wall's first and last knots
   * whose section plane holds the point nearest the course (scanned every
   * millimetre, refined by bisection), and there the point's distance from the
   * course less the ring's along the same ray. Null when no section plane
   * between the knots holds the point.
   */
  function signed(
    against: IWall,
    p: readonly number[],
  ): { station: number; distance: number } | null {
    const axis = AutoMovieHumanConicLoft.axis(against.family);
    function local(s: number): [number, number, number] {
      const frame = axis.at(s);
      const d: number[] = [
        p[0]! - frame.origin[0],
        p[1]! - frame.origin[1],
        p[2]! - frame.origin[2],
      ];
      const t: number[] = [
        frame.v[1] * frame.u[2] - frame.v[2] * frame.u[1],
        frame.v[2] * frame.u[0] - frame.v[0] * frame.u[2],
        frame.v[0] * frame.u[1] - frame.v[1] * frame.u[0],
      ];
      return [
        d[0]! * frame.u[0] + d[1]! * frame.u[1] + d[2]! * frame.u[2],
        d[0]! * frame.v[0] + d[1]! * frame.v[1] + d[2]! * frame.v[2],
        d[0]! * t[0]! + d[1]! * t[1]! + d[2]! * t[2]!,
      ];
    }
    const [from, to]: number[] = [
      against.family.knots[0]!,
      against.family.knots.at(-1)!,
    ];
    let best: { station: number; reach: number } | null = null;
    for (let s: number = from!; s < to!; s += 1) {
      let [lo, hi]: number[] = [s, Math.min(to!, s + 1)];
      if (local(lo!)[2] > 0 === local(hi!)[2] > 0) continue;
      for (let i: number = 0; i < 30; ++i) {
        const middle: number = (lo! + hi!) / 2;
        if (local(middle)[2] > 0 === local(lo!)[2] > 0) lo = middle;
        else hi = middle;
      }
      const [x, y]: number[] = local(lo!);
      if (best === null || Math.hypot(x!, y!) < best.reach)
        best = { station: lo!, reach: Math.hypot(x!, y!) };
    }
    if (best === null) return null;
    const [x, y]: number[] = local(best.station);
    const angle: number = Math.atan2(y!, x!);
    const frame = axis.at(best.station);
    // The ring's reach along the point's ray: its two points on either side of the ray's angle, joined by their chord.
    const ring: [number, number][] = Array.from(
      { length: 360 },
      (_: unknown, j: number): [number, number] => {
        const q: number[] = AutoMovieEngineLoftChain.point(
          against.chain,
          best!.station,
          (2 * Math.PI * j) / 360,
        );
        const d: number[] = [
          q[0]! - frame.origin[0],
          q[1]! - frame.origin[1],
          q[2]! - frame.origin[2],
        ];
        const [u, v]: number[] = [
          d[0]! * frame.u[0] + d[1]! * frame.u[1] + d[2]! * frame.u[2],
          d[0]! * frame.v[0] + d[1]! * frame.v[1] + d[2]! * frame.v[2],
        ];
        return [Math.atan2(v!, u!), Math.hypot(u!, v!)];
      },
    );
    function turn(a: number): number {
      return a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
    }
    let reach: number = NaN;
    for (let j: number = 0; j < ring.length; ++j) {
      const [a, b]: [number, number][] = [
        ring[j]!,
        ring[(j + 1) % ring.length]!,
      ];
      const [da, db]: number[] = [turn(a![0] - angle), turn(b![0] - angle)];
      if (da! > 0 === db! > 0 || Math.abs(da! - db!) > 1) continue;
      reach = a![1] + ((b![1] - a![1]) * da!) / (da! - db!);
      break;
    }
    return { station: best.station, distance: best.reach - reach };
  }

  /** `--measure`: the joints' premises on the lofted walls at both poses. */
  async function measure(
    out: string,
    reference: IAutoMovieHumanF1.IAssembly,
    neutral: IAutoMovieHumanF1.IAssembly,
    pose: IAutoMovieHumanF1Placement.IPose,
  ): Promise<void> {
    function n(x: number, digits: number = 1): string {
      return Number.isFinite(x) ? x.toFixed(digits) : "none";
    }
    const lines: string[] = [
      "f1 joints measured on the lofted walls, reference and neutral; mm; a signed distance is positive outside the wall",
      "",
    ];
    const poses: [string, IAutoMovieHumanF1.IAssembly][] = [
      ["reference", reference],
      ["neutral", neutral],
    ];
    // A station line's points; a station the chain cannot be read at (a pole, a section the engine refuses) is left out and named.
    function line(
      chain: IWall["chain"],
      stations: number[],
      phase: number,
    ): [number, number[] | string][] {
      return stations.map((s: number): [number, number[] | string] => {
        try {
          return [s, AutoMovieEngineLoftChain.point(chain, s, phase)];
        } catch (error) {
          return [
            s,
            error instanceof Error ? error.message.slice(0, 80) : String(error),
          ];
        }
      });
    }
    function along(
      label: string,
      points: [number, number[] | string][],
      against: IWall,
    ): void {
      const read: string[] = points.map(
        ([s, p]: [number, number[] | string]): string => {
          if (typeof p === "string") return n(s) + ": unread (" + p + ")";
          const found: { station: number; distance: number } | null = signed(
            against,
            p,
          );
          return (
            n(s) +
            ": " +
            (found === null
              ? "off the wall's stations"
              : n(found.distance) + " (at " + n(found.station) + ")")
          );
        },
      );
      lines.push("  " + label + ": " + read.join(", "));
    }

    // The thumb: its capsule's seed line, phase 0, over the merge's search range (shares 0 to 0.7 of its stations from its root's point,
    // 10 mm behind its first joint, to its tip), against the hand's wall.
    lines.push(
      "thumb (`web.finger.thumb`): the capsule's station line at phase 0, capsule station: signed distance from the hand's wall (at the hand's station)",
    );
    for (const [pose, placed] of poses) {
      const thumb: IFamily = placed.digits.find(
        (digit: IAutoMovieHumanF1.IDigit): boolean =>
          digit.family.name === "finger.thumb",
      )!.family;
      const capsule: IWall = wall({
        ...thumb,
        tips: [
          { from: thumb.knots[0]!, tip: -10, covered: true },
          thumb.tips?.[1] ?? null,
        ],
      });
      const hand: IWall = wall({ ...placed.body.hand, tips: undefined });
      const end: number = thumb.knots.at(-1)!;
      const last: number = thumb.tips?.[1]?.tip ?? end;
      along(
        pose,
        line(
          capsule.chain,
          Array.from(
            { length: 12 },
            (_: unknown, i: number): number =>
              -9.5 + ((0.7 * (last + 10) - 0.5) * i) / 11,
          ),
          0,
        ),
        hand,
      );
    }

    // The hip: the leg's ring where its band lands, 6 mm past its first knot, against the trunk's end ring, the first knot's.
    lines.push(
      "",
      "hip (`crotch`, `band.leg`): the leg's ring 6 mm past its first knot against the trunk's end ring; hip reference angles: flexion -2.1, adduction -1.3, internal rotation -3.9 degrees (`frames.txt`)",
    );
    for (const [pose, placed] of poses) {
      const leg: IWall = wall({
        ...placed.body.leg,
        tips: undefined,
        reliefs: undefined,
      });
      const trunk: IWall = wall({ ...placed.body.trunk, tips: undefined });
      const at: number = placed.station(
        "leg",
        reference.body.leg.knots[0]! + 6,
      );
      const end: number[][] = Array.from(
        { length: 360 },
        (_: unknown, j: number): number[] =>
          AutoMovieEngineLoftChain.point(
            trunk.chain,
            trunk.family.knots[0]!,
            (2 * Math.PI * j) / 360,
          ),
      );
      const gaps: number[] = Array.from(
        { length: 72 },
        (_: unknown, j: number): number => {
          const p: number[] = AutoMovieEngineLoftChain.point(
            leg.chain,
            at,
            (2 * Math.PI * j) / 72,
          );
          return Math.min(
            ...end.map((q: number[]): number =>
              Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!),
            ),
          );
        },
      );
      const frame = AutoMovieHumanConicLoft.axis(leg.family).at(at);
      const t: number[] = [
        frame.v[1] * frame.u[2] - frame.v[2] * frame.u[1],
        frame.v[2] * frame.u[0] - frame.v[0] * frame.u[2],
        frame.v[0] * frame.u[1] - frame.v[1] * frame.u[0],
      ];
      const heights: number[] = Array.from(
        { length: 72 },
        (_: unknown, j: number): number =>
          AutoMovieEngineLoftChain.point(leg.chain, at, (2 * Math.PI * j) / 72)[1]!,
      );
      lines.push(
        "  " +
          pose +
          ": the leg's ring at station " +
          n(at) +
          ", centre [" +
          frame.origin.map((x: number): string => n(x)).join(", ") +
          "], heights " +
          n(Math.min(...heights)) +
          " to " +
          n(Math.max(...heights)) +
          "; its plane leans " +
          n((Math.acos(Math.min(1, Math.abs(t[1]!))) * 180) / Math.PI) +
          " degrees from level; distance of its 72 columns to the trunk's end ring: least " +
          n(Math.min(...gaps)) +
          ", mean " +
          n(
            gaps.reduce((sum: number, x: number): number => sum + x, 0) /
              gaps.length,
          ) +
          ", most " +
          n(Math.max(...gaps)),
      );
    }

    // The shoulder: the arm's first sections against the armscye's plane, the sagittal plane at the armpit's side distance.
    lines.push(
      "",
      "shoulder (`armscye`, `band.arm`): the arm's rings past its first knot against the armscye's plane z = " +
        n(reference.point("armpit")[2]) +
        " (the armpit's side distance): each ring's side distance, least to most",
    );
    const shoulderControl: IAutoMovieHumanF1.IAssembly =
      AutoMovieHumanF1.assemble((name: string) =>
        name === "humerus" ? undefined : pose(name),
      );
    const shoulderPoses: typeof poses = [
      ...poses,
      ["neutral with reference shoulder rotation", shoulderControl],
    ];
    for (const [pose, placed] of shoulderPoses) {
      const arm: IWall = wall({
        ...placed.body.arm,
        tips: undefined,
        reliefs: undefined,
      });
      const read: string[] = [0, 10, 20, 40, 80, 120].map(
        (mm: number): string => {
          const s: number = placed.station(
            "arm",
            reference.body.arm.knots[0]! + mm,
          );
          const ring: AutoMovieVector3Tuple[] = Array.from(
            { length: 72 },
            (_: unknown, j: number): AutoMovieVector3Tuple =>
              AutoMovieEngineLoftChain.point(arm.chain, s, (2 * Math.PI * j) / 72),
          );
          const sides: number[] = ring.map(([, , z]) => z);
          const heights: number[] = ring.map(([, y]) => y);
          return (
            "+" +
            mm +
            " (station " +
            n(s) +
            "): z " +
            n(Math.min(...sides)) +
            ".." +
            n(Math.max(...sides)) +
            ", y " +
            n(Math.min(...heights)) +
            ".." +
            n(Math.max(...heights))
          );
        },
      );
      const turn: number = Q.course(
        placed.body.arm.centres,
        placed.body.arm.halves,
      ).angles[0]!;
      lines.push(
        "  " +
          pose +
          " (proximal turn " +
          n((turn * 180) / Math.PI) +
          " deg): " +
          read.join("; "),
      );
    }
    await fs.writeFile(path.join(out, "measures.txt"), lines.join("\n") + "\n");
    process.stdout.write(
      lines.join("\n") + "\nout " + path.join(out, "measures.txt") + "\n",
    );
  }

  /**
   * Edge of the cells the folds are listed in, mm, as the deviation map's owner
   * cells.
   */
  const CELL_MM: number = 30;

  /**
   * An orthographic camera looking back along `direction` and fitted to
   * `points` as `NodeCanvasCamera.fit` fits its named views, for the views it
   * does not name: a region is read from below as well, where the sole's and
   * the palm's forks are.
   */
  function aimed(
    name: string,
    direction: N.Point,
    points: readonly N.Point[],
    width: number,
    height: number,
  ): N.Camera {
    const back: N.Point = NodeCanvasCamera.unit(direction);
    const right: N.Point = NodeCanvasCamera.unit(
      NodeCanvasCamera.cross(Math.abs(back[1]) > 0.99 ? [-1, 0, 0] : [0, 1, 0], back),
    );
    const up: N.Point = NodeCanvasCamera.cross(back, right);
    const low: N.Point = [Infinity, Infinity, Infinity];
    const high: N.Point = [-Infinity, -Infinity, -Infinity];
    for (const p of points)
      for (let c: number = 0; c < 3; ++c) {
        low[c] = Math.min(low[c]!, p[c]!);
        high[c] = Math.max(high[c]!, p[c]!);
      }
    const target: N.Point = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2];
    let across: number = 0;
    let tall: number = 0;
    for (const p of points) {
      const d: N.Point = [p[0] - target[0], p[1] - target[1], p[2] - target[2]];
      across = Math.max(across, Math.abs(NodeCanvasCamera.dot(d, right)));
      tall = Math.max(tall, Math.abs(NodeCanvasCamera.dot(d, up)));
    }
    const scale: number =
      0.88 * Math.min((width - 40) / Math.max(2 * across, 0.001), (height - 110) / Math.max(2 * tall, 0.001));
    return { name, target, back, right, up, scale, width, height };
  }

  /**
   * Each web's plane against the rails of the two digits beside it: the plane
   * the split lays the seam in (the chord between its forks on the end ring and
   * the heading squared to it, `AutoMovieEngineConstructionSplitSeam`), and
   * each digit's ring 3 mm past its first station (the fan's `rail`), read
   * every 2 degrees. A digit's band leaves the seam along the plane's normal
   * toward that digit's side, so ring points on the far side of the plane are
   * rail points its seam columns must reach backward. Each line: the seam, the
   * digit, the share of its ring on the far side and the deepest such point,
   * mm, and the plane's distance from the digit's ring centre.
   */
  function seams(placed: IAutoMovieHumanF1.IAssembly, region: "arm" | "leg"): string[] {
    const fan = AutoMovieHumanF1.fanSeams(region, placed);
    const host: IAutoMovieHumanConicLoft.IFamily = AutoMovieHumanF1.sourceScope(placed, region === "arm" ? "hand" : "leg").family;
    const end: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create({ ...host, tips: undefined }, host.knots);
    if (end.chain === null) return ["the " + region + "'s end does not loft"];
    const names: string[] =
      region === "arm"
        ? ["finger.pinky", "finger.ring", "finger.middle", "finger.index"]
        : ["toe.little", "toe.ring", "toe.middle", "toe.index", "toe.big"];
    const rings: { centre: number[]; points: number[][] }[] = names.map((name: string) => {
      const digit: IAutoMovieHumanConicLoft.IFamily = placed.digits.find((d) => d.family.name === name)!.family;
      const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create({ ...digit, tips: [null, digit.tips?.[1] ?? null] }, digit.knots);
      if (loft.chain === null) throw new Error(name + " does not loft");
      const at: (phase: number) => number[] = AutoMovieEngineLoftChain.sampler(loft.chain, digit.knots[0]! + 3);
      const points: number[][] = Array.from({ length: 180 }, (_: unknown, k: number): number[] => at((2 * Math.PI * k) / 180));
      return { centre: [0, 1, 2].map((c: number): number => points.reduce((s: number, p: number[]): number => s + p[c]!, 0) / points.length), points };
    });
    const lines: string[] = ["seam  digit  far share  deepest far mm  centre's distance mm"];
    fan.seams.forEach(([a, b]: [number, number], j: number): void => {
      const pa: number[] = AutoMovieEngineLoftChain.point(end.chain!, fan.station, a);
      const pb: number[] = AutoMovieEngineLoftChain.point(end.chain!, fan.station, b);
      const e1: N.Point = NodeCanvasCamera.unit([pb[0]! - pa[0]!, pb[1]! - pa[1]!, pb[2]! - pa[2]!]);
      const h: N.Point = fan.headings[j]!;
      let e2: N.Point = NodeCanvasCamera.unit([0, 1, 2].map((k: number): number => h[k]! - e1[k]! * NodeCanvasCamera.dot(h, e1)) as N.Point);
      if (NodeCanvasCamera.dot(e2, fan.normal as N.Point) < 0) e2 = [-e2[0], -e2[1], -e2[2]];
      const normal: N.Point = NodeCanvasCamera.cross(e1, e2);
      const signed = (p: number[]): number => NodeCanvasCamera.dot([p[0]! - pa[0]!, p[1]! - pa[1]!, p[2]! - pa[2]!], normal);
      for (const c of [j, j + 1]) {
        const ring = rings[c]!;
        const side: number = Math.sign(signed(ring.centre));
        const far: number[] = ring.points.map((p: number[]): number => side * signed(p)).filter((d: number): boolean => d < 0);
        lines.push(
          [j, names[c], (far.length / ring.points.length).toFixed(3), (far.length === 0 ? 0 : -Math.min(...far)).toFixed(2), (side * signed(ring.centre)).toFixed(2)].join("  "),
        );
      }
    });
    return lines;
  }

  /**
   * The +Z ear plate's construction lines, metres: a ring at each of its knots and a line along its stations at each of 24 phases,
   * read on its own loft, the plate as `AutoMovieHumanF1.construction` declares it.
   */
  function plateLines(placed: IAutoMovieHumanF1.IAssembly): N.Curve[] {
    const plate: IAutoMovieHumanConicLoft.IFamily = placed.body.ear;
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(plate, plate.knots);
    if (loft.chain === null) return [];
    const chain = loft.chain;
    const [from, to]: number[] = [plate.knots[0]!, plate.knots.at(-1)!];
    const metres = (p: readonly number[]): N.Point => [p[0]! / 1000, p[1]! / 1000, p[2]! / 1000];
    const rings: N.Curve[] = plate.knots.map((s: number, i: number): N.Curve => {
      const at: (phase: number) => number[] = AutoMovieEngineLoftChain.sampler(chain, s);
      return {
        id: "plate.ring." + i,
        points: Array.from({ length: 96 }, (_: unknown, k: number): N.Point => metres(at((2 * Math.PI * k) / 96))),
        closed: true,
        colour: "B73724",
      };
    });
    const along: N.Curve[] = Array.from({ length: 24 }, (_: unknown, j: number): N.Curve => ({
      id: "plate.line." + j,
      points: Array.from({ length: 121 }, (_: unknown, k: number): N.Point =>
        metres(AutoMovieEngineLoftChain.point(chain, from + ((to - from) * k) / 120, (2 * Math.PI * j) / 24)),
      ),
      closed: false,
      colour: "2F5FA8",
    }));
    // The auricle's feature templates (`AutoMovieHumanF1EarFeatures`): each ridge's landmarks on the plate's face and lifted by their
    // heights along the ear's normal, in green, where the net should stand.
    const ear = P.frame("ear", placed.frames);
    const features: N.Curve[] = AutoMovieHumanF1EarFeatures.TEMPLATES.flatMap((template): N.Curve[] => {
      const marks = template.through ?? [];
      const heights: number[] = template.varying?.heights ?? marks.map((): number => template.height);
      return [0, 1].map((lifted: number): N.Curve => ({
        id: template.name + (lifted === 1 ? ".crest" : ".line"),
        points: marks.map((m, i: number): N.Point =>
          metres(AutoMovieHumanSegmentFrame.toWorld(ear, [m[0], m[1], m[2] + lifted * heights[i]!])),
        ),
        closed: false,
        colour: lifted === 1 ? "1E9E4A" : "6FCF8A",
      }));
    });
    return [...rings, ...along, ...features];
  }

  /** The regions `--region` realizes alone. */
  const REGIONS = ["arm", "leg", "ear"] as const;

  /**
   * The least fold `edges.txt` lists, degrees: past a right angle the two
   * triangles face away from each other, a crease no skin of f1 carries.
   */
  const EDGE_DEGREES: number = 90;

  /** The angle under which `joins.txt` lists a join's traced points, degrees: walls this close to touching. */
  const GRAZING_DEGREES: number = 15;

  /**
   * The +Z side's subtree of one region: the split of the hand or the foot
   * into its digits (`fan.<family>`), or the ear's joins rebuilt on the
   * trunk's leaf alone, so neither the arms, the legs nor the rest of the
   * figure is realized with it.
   */
  function regionRoot(
    declared: IAutoMovieHumanF1.IConstruction,
    placed: IAutoMovieHumanF1.IAssembly,
    region: (typeof REGIONS)[number],
  ): IAutoMovieConstructionNode {
    function find(node: unknown, test: (n: IAutoMovieConstructionNode) => boolean): IAutoMovieConstructionNode | undefined {
      if (node === null || typeof node !== "object") return undefined;
      if (typeof (node as { type?: unknown }).type === "string" && test(node as IAutoMovieConstructionNode))
        return node as IAutoMovieConstructionNode;
      for (const value of Object.values(node))
        for (const item of Array.isArray(value) ? value : [value]) {
          const found: IAutoMovieConstructionNode | undefined = find(item, test);
          if (found !== undefined) return found;
        }
      return undefined;
    }
    const name = (n: IAutoMovieConstructionNode): string => ("name" in n ? String(n.name) : "");
    if (region !== "ear") {
      const face: string = region === "leg" ? placed.body.leg.name : placed.body.hand.name;
      const split = find(declared.root, (n) => n.type === "split" && name(n) === "fan." + face);
      if (split === undefined) throw new Error("the construction has no fan." + face);
      return split;
    }
    const cut = find(declared.root, (n) => n.type === "join" && name(n) === "cut." + placed.concha.name);
    if (cut === undefined) throw new Error("the construction has no cut." + placed.concha.name);
    const trunk: IAutoMovieConstructionNode = { type: "source", name: placed.body.trunk.name, source: placed.body.trunk.name };
    // `--without=<join>,...`: those joins of the ear's chain are left out, so a part they merge onto is seen alone.
    const without: string[] =
      process.argv
        .find((arg: string): boolean => arg.startsWith("--without="))
        ?.slice("--without=".length)
        .split(",") ?? [];
    function rebuilt(node: IAutoMovieConstructionNode): IAutoMovieConstructionNode {
      if (node.type !== "join") throw new Error("the ear's chain leaves its joins at " + name(node));
      if (without.includes(name(node))) return rebuilt(node.host);
      return { ...node, host: name(node).startsWith("root.") ? trunk : rebuilt(node.host) };
    }
    return rebuilt(cut);
  }

  /** The neutral's bound joints turned on the realized skin (`AutoMovieHumanF1Bind`), the assembly built at `P.NEUTRAL`. */
  function bind(
    built: IAutoMovieHumanF1.IAssembly,
    joints: readonly AutoMovieHumanF1Bind.IJoint[] = AutoMovieHumanF1Bind.NEUTRAL,
  ): (positions: number[], owner: (v: number) => string, mesh: Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "coordinates" | "owners">) => void {
    const target = AutoMovieHumanF1.neutralTarget(built);
    return (positions: number[], _owner: (v: number) => string, mesh): void => {
      const bound = AutoMovieHumanF1Bind.apply(built, target, mesh, joints);
      bound.positions.forEach((x: number, i: number): void => {
        positions[i] = x;
      });
      process.stdout.write(JSON.stringify({ bind: bound.moved }) + "\n");
    };
  }

  /**
   * `--realize`: the neutral figure realized once, its diagnostics, frames and
   * folds.
   */
  async function realize(
    out: string,
    neutral: IAutoMovieHumanF1.IAssembly,
    thumbBase?: "identity" | "reference" | "bind",
    deform?: (positions: number[], owner: (v: number) => string, mesh: Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "coordinates" | "owners">) => void,
    region?: (typeof REGIONS)[number],
  ): Promise<void> {
    function message(error: unknown): string {
      return error instanceof Error ? (error.stack ?? error.message) : String(error);
    }
    const started: number = performance.now();
    let real: ReturnType<typeof AutoMovieEngineConstruction.realize>;
    try {
      const declared: IAutoMovieHumanF1.IConstruction =
        AutoMovieHumanF1.constructionFrom(neutral);
      real = AutoMovieEngineConstruction.realize(
        region === undefined
          ? { name: "f1.neutral", root: declared.root, fills: declared.fills }
          : { name: "f1." + region, root: regionRoot(declared, neutral, region), fills: [] },
        { chord: 0.001, sources: declared.sources },
      );
    } catch (error) {
      await fs.writeFile(
        path.join(out, "realization.json"),
        JSON.stringify({ realized: false, refusal: message(error) }, null, 2),
      );
      process.stdout.write(
        "neutral: REFUSED before a mesh: " +
          message(error).split("\n")[0] +
          "\n",
      );
      return;
    }
    const diagnostics: string[] = real.diagnostics.map(
      (d: { node: string; contract: string; detail: string }): string =>
        d.node + " (" + d.contract + "): " + d.detail,
    );
    const mesh = real.mesh;
    if (mesh === null) {
      await fs.writeFile(
        path.join(out, "realization.json"),
        JSON.stringify({ realized: false, diagnostics }, null, 2),
      );
      process.stdout.write(
        "neutral: no mesh; " + diagnostics.length + " diagnostics\n",
      );
      return;
    }
    function owner(v: number): string {
      return mesh.owners[mesh.coordinates[v * 3]!]!;
    }
    // A bind moves the skin after it is realized: each zone's datum then follows its nearest skin vertex.
    const unbound: number[] | null = deform === undefined ? null : Array.from(mesh.positions);
    deform?.(mesh.positions, owner, mesh);
    function follow(p: number[]): number[] {
      if (unbound === null) return p;
      let best: number = 0;
      let least: number = Infinity;
      for (let v: number = 0; v < unbound.length / 3; ++v) {
        const d: number = Math.hypot(unbound[3 * v]! - p[0]!, unbound[3 * v + 1]! - p[1]!, unbound[3 * v + 2]! - p[2]!);
        if (d < least) {
          least = d;
          best = v;
        }
      }
      return [0, 1, 2].map((k: number): number => p[k]! + mesh.positions[3 * best + k]! - unbound[3 * best + k]!);
    }
    function corner(v: number): N.Point {
      return [
      mesh.positions[v * 3]!,
      mesh.positions[v * 3 + 1]!,
      mesh.positions[v * 3 + 2]!,
    ];
    }
    const count: number = mesh.indices.length / 3;
    const owned: string[] = Array.from(
      { length: count },
      (_: unknown, t: number): string => {
        const names: string[] = [0, 1, 2].map((k: number): string =>
          owner(mesh.indices[t * 3 + k]!),
        );
        return names[0] === names[1] || names[0] === names[2]
          ? names[0]!
          : names[1]!;
      },
    );

    // The meshes: the whole skin in clay, and one mesh per owner in its colour.
    const clay: N.Mesh[] = [
      {
        id: "neutral",
        positions: Array.from(mesh.positions),
        indices: Array.from(mesh.indices),
        colour: [0.64, 0.65, 0.67],
      },
    ];
    const palette: [number, number, number][] = [
      [0.85, 0.25, 0.25],
      [0.25, 0.7, 0.3],
      [0.25, 0.4, 0.9],
      [0.95, 0.8, 0.2],
      [0.7, 0.3, 0.8],
      [0.2, 0.75, 0.8],
      [0.95, 0.5, 0.15],
      [0.6, 0.85, 0.3],
      [0.9, 0.4, 0.65],
      [0.5, 0.3, 0.15],
      [0.1, 0.45, 0.35],
      [0.55, 0.6, 0.95],
    ];
    const groups: Map<string, { positions: number[]; indices: number[] }> =
      new Map();
    for (let t: number = 0; t < count; ++t) {
      const group: { positions: number[]; indices: number[] } = groups.get(
        owned[t]!,
      ) ?? { positions: [], indices: [] };
      for (let k: number = 0; k < 3; ++k)
        group.positions.push(...corner(mesh.indices[t * 3 + k]!));
      const n: number = group.positions.length / 3;
      group.indices.push(n - 3, n - 2, n - 1);
      groups.set(owned[t]!, group);
    }
    const names: string[] = [...groups.keys()].sort(
      (a: string, b: string): number => a.localeCompare(b),
    );
    function colour(name: string): [number, number, number] {
      return name === "trunk"
        ? [0.64, 0.65, 0.67]
        : palette[
            names
              .filter((other: string): boolean => other !== "trunk")
              .indexOf(name) % palette.length
          ]!;
    }
    const owners: N.Mesh[] = names.map(
      (name: string): N.Mesh => ({
        id: name,
        ...groups.get(name)!,
        colour: colour(name),
      }),
    );

    if (thumbBase !== undefined)
      await fs.writeFile(
        path.join(out, "owners.json"),
        JSON.stringify(
          owners.map(({ id, colour }) => ({ id, colour })),
          null,
          2,
        ),
      );

    // The frames: the whole figure, then each joint's zone round its neutral datum, metres.
    const bounds: N.Point[] = Array.from(
      { length: mesh.positions.length / 3 },
      (_: unknown, v: number): N.Point => corner(v),
    );
    NodeCanvasRaster.initialize();
    const frames: { file: string; sha256: string; camera?: N.Camera }[] = [];
    async function shoot(
      file: string,
      camera: N.Camera,
      shown: N.Mesh[],
      title: string,
      curves: readonly N.Curve[] = [],
    ): Promise<void> {
      const png: Buffer = NodeCanvasRaster.render(
        camera,
        shown,
        curves,
        "depth",
        title,
      ).png;
      await fs.writeFile(path.join(out, file), png);
      frames.push({
        file,
        sha256: createHash("sha256").update(png).digest("hex"),
        camera: thumbBase === undefined ? undefined : camera,
      });
    }
    if (region !== undefined) {
      // The region's own parts, without the host they leave: the digits and their bands, or the auricle on the head.
      const host: string = region === "arm" ? neutral.body.hand.name : region === "leg" ? neutral.body.leg.name : neutral.body.trunk.name;
      // `--frame=<x0,x1,y0,y1,z0,z1>` (mm): every view is fitted to that box's corners instead of this run's parts, so two runs of a
      // changed part are seen through the same cameras; `--close=<box>` adds a front view fitted to a smaller box.
      const box = (flag: string): N.Point[] | undefined => {
        const text: string | undefined = process.argv.find((arg: string): boolean => arg.startsWith(flag))?.slice(flag.length);
        if (text === undefined) return undefined;
        const [x0, x1, y0, y1, z0, z1] = text.split(",").map((x: string): number => Number(x) / 1000) as number[];
        return [x0!, x1!].flatMap((x: number): N.Point[] =>
          [y0!, y1!].flatMap((y: number): N.Point[] => [z0!, z1!].map((z: number): N.Point => [x, y, z])),
        );
      };
      const parts: N.Point[] = box("--frame=") ?? bounds.filter((_: N.Point, v: number): boolean => owner(v) !== host);
      const close: N.Point[] | undefined = box("--close=");
      const views: [string, N.Point, N.Point[]][] = [
        ["front", [1, 0, 0], parts],
        ["back", [-1, 0, 0], parts],
        ["left", [0, 0, 1], parts],
        ["top", [0, 1, 0], parts],
        ["bottom", [0, -1, 0], parts],
        ["high-oblique", [1, 0.7, 1], parts],
        ["low-oblique", [1, -0.7, 1], parts],
        ...(close === undefined ? [] : [["front-close", [1, 0, 0], close] as [string, N.Point, N.Point[]]]),
      ];
      // The ear's construction lines over its clay: the plate's rings at its knots and its lines at 24 phases, read on its loft.
      const lines: N.Curve[] = region === "ear" ? plateLines(neutral) : [];
      for (const [view, direction, framed] of views) {
        const camera: N.Camera = aimed(view, direction, framed, 1000, 1000);
        await shoot(region + "." + view + ".clay.png", camera, clay, "f1 | " + region + " | " + view);
        await shoot(region + "." + view + ".owners.png", camera, owners, "f1 | " + region + " owners | " + view);
        if (lines.length > 0)
          await shoot(region + "." + view + ".curves-over-clay.png", camera, clay, "f1 | " + region + " | " + view, lines);
      }
    }
    for (const view of thumbBase === undefined && region === undefined
      ? ["front", "back", "left", "right", "top"]
      : []) {
      const camera: N.Camera = NodeCanvasCamera.fit(view, bounds, 900, 1500);
      await shoot(
        "figure." + view + ".clay.png",
        camera,
        clay,
        "f1 | neutral | " + view,
      );
      await shoot(
        "figure." + view + ".owners.png",
        camera,
        owners,
        "f1 | neutral owners | " + view,
      );
    }
    const zones: [string, string, number, 1 | -1][] = [
      ["shoulder", "upperarm", 0.14, 1],
      ["shoulder.twin", "upperarm", 0.14, -1],
      ["armpit", "armpit", 0.1, 1],
      ["armpit.twin", "armpit", 0.1, -1],
      ["elbow", "lowerarm", 0.09, 1],
      ["wrist", "hand", 0.07, 1],
      ["hand", "middle1", 0.12, 1],
      ["hip", "thigh", 0.15, 1],
      ["knee", "calf", 0.1, 1],
      ["ankle", "foot", 0.09, 1],
      ["foot", "footBall", 0.13, 1],
    ];
    const thumbZones: typeof zones = [
      ["hand", "middle1", 0.12, 1],
      ["hand.twin", "middle1", 0.12, -1],
      ["thumb", "thumb2", 0.04, 1],
      ["thumb.twin", "thumb2", 0.04, -1],
    ];
    for (const [zone, datum, radius, side] of region !== undefined
      ? []
      : thumbBase === undefined
        ? zones
        : thumbZones) {
      const at: number[] = follow(
        neutral
          .point(datum)
          .map(
            (x: number, k: number): number => ((k === 2 ? side : 1) * x) / 1000,
          ),
      );
      const near: N.Point[] =
        thumbBase !== undefined
          ? [-radius, radius].flatMap((x) =>
              [-radius, radius].flatMap((y) =>
                [-radius, radius].map(
                  (z): N.Point => [at[0]! + x, at[1]! + y, at[2]! + z],
                ),
              ),
            )
          : bounds.filter(
              (p: N.Point): boolean =>
                Math.hypot(p[0] - at[0]!, p[1] - at[1]!, p[2] - at[2]!) <
                radius,
            );
      if (near.length === 0) continue;
      for (const view of [
        "front",
        "back",
        side > 0 ? "left" : "right",
        "high-oblique",
        ...(zone.startsWith("armpit") ? ["low-oblique"] : []),
      ]) {
        const camera: N.Camera = NodeCanvasCamera.fit(view, near, 900, 900);
        await shoot(
          zone + "." + view + ".clay.png",
          camera,
          clay,
          "f1 | neutral | " + zone + " " + view,
        );
        if (thumbBase !== undefined) {
          await shoot(
            zone + "." + view + ".owners.png",
            camera,
            owners,
            "f1 | neutral owners | " + zone + " " + view,
          );
          const name: string = "web.finger.thumb" + (side > 0 ? "" : ".mirror");
          const contact = real.joins.find((entry) => entry.name === name)?.join
            .curve.points;
          const curves: N.Curve[] =
            contact === undefined
              ? []
              : [
                  {
                    id: name,
                    points: contact.map(
                      ({ point }): N.Point => [
                        point[0] / 1000,
                        point[1] / 1000,
                        point[2] / 1000,
                      ],
                    ),
                    closed: true,
                    colour: "B73724",
                  },
                ];
          await shoot(
            zone + "." + view + ".curves-over-clay.png",
            camera,
            clay,
            "f1 | neutral | " + zone + " " + view,
            curves,
          );
          continue;
        }
        await shoot(
          zone + "." + view + ".owners.png",
          camera,
          owners,
          "f1 | neutral owners | " + zone + " " + view,
        );
      }
    }

    // The folds: every edge two triangles share, by the cell of its middle, with each of the two owners.
    function normal(t: number): N.Point {
      const [a, b, c]: N.Point[] = [0, 1, 2].map(
        (k: number): N.Point => corner(mesh.indices[t * 3 + k]!),
      );
      const [u, w]: N.Point[] = [
        [b![0] - a![0], b![1] - a![1], b![2] - a![2]],
        [c![0] - a![0], c![1] - a![1], c![2] - a![2]],
      ];
      return [
        u![1] * w![2] - u![2] * w![1],
        u![2] * w![0] - u![0] * w![2],
        u![0] * w![1] - u![1] * w![0],
      ];
    }
    const cells: Map<
      string,
      Map<string, { area: number; fold: number }>
    > = new Map();
    function share(
      p: N.Point,
      name: string,
    ): { area: number; fold: number } {
      const key: string = p
        .map(
          (x: number): number =>
            (Math.floor((x * 1000) / CELL_MM) + 0.5) * CELL_MM,
        )
        .join(",");
      const cell: Map<string, { area: number; fold: number }> =
        cells.get(key) ?? new Map();
      cells.set(key, cell);
      const found: { area: number; fold: number } = cell.get(name) ?? {
        area: 0,
        fold: 0,
      };
      cell.set(name, found);
      return found;
    }
    const first: Map<number, number> = new Map();
    const sharp: { fold: number; text: string }[] = [];
    const vertices: number = mesh.positions.length / 3;
    for (let t: number = 0; t < count; ++t) {
      const n: N.Point = normal(t);
      const corners: N.Point[] = [0, 1, 2].map(
        (k: number): N.Point => corner(mesh.indices[t * 3 + k]!),
      );
      share(
        [
          (corners[0]![0] + corners[1]![0] + corners[2]![0]) / 3,
          (corners[0]![1] + corners[1]![1] + corners[2]![1]) / 3,
          (corners[0]![2] + corners[1]![2] + corners[2]![2]) / 3,
        ],
        owned[t]!,
      ).area += (Math.hypot(n[0], n[1], n[2]) / 2) * 1e6;
      for (let k: number = 0; k < 3; ++k) {
        const [i, j]: number[] = [
          mesh.indices[t * 3 + k]!,
          mesh.indices[t * 3 + ((k + 1) % 3)]!,
        ];
        const key: number = Math.min(i!, j!) * vertices + Math.max(i!, j!);
        const other: number | undefined = first.get(key);
        if (other === undefined) {
          first.set(key, t);
          continue;
        }
        const m: N.Point = normal(other);
        const cosine: number =
          (n[0] * m[0] + n[1] * m[1] + n[2] * m[2]) /
          (Math.hypot(n[0], n[1], n[2]) * Math.hypot(m[0], m[1], m[2]));
        const fold: number =
          (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
        if (!Number.isFinite(fold)) continue;
        const middle: N.Point = [
          (corner(i!)[0] + corner(j!)[0]) / 2,
          (corner(i!)[1] + corner(j!)[1]) / 2,
          (corner(i!)[2] + corner(j!)[2]) / 2,
        ];
        for (const name of new Set([owned[t]!, owned[other]!])) {
          const found: { area: number; fold: number } = share(middle, name);
          found.fold = Math.max(found.fold, fold);
        }
        if (region !== undefined && fold >= EDGE_DEGREES) {
          const chart = (v: number): string =>
            owner(v) + " " + mesh.coordinates[v * 3 + 1]!.toFixed(3) + " " + mesh.coordinates[v * 3 + 2]!.toFixed(4);
          sharp.push({
            fold,
            text: [
              fold.toFixed(1),
              owned[t] === owned[other] ? owned[t]! : owned[t] + "|" + owned[other],
              middle.map((x: number): string => (x * 1000).toFixed(1)).join(","),
              chart(i!),
              chart(j!),
            ].join("  "),
          });
        }
      }
    }
    const folds: {
      centreMm: number[];
      fold: number;
      owners: { owner: string; areaMm2: number; foldDeg: number }[];
    }[] = [...cells]
      .map(
        ([key, cell]: [
          string,
          Map<string, { area: number; fold: number }>,
        ]) => ({
          centreMm: key.split(",").map(Number),
          fold: Math.max(
            ...[...cell.values()].map(
              (found: { fold: number }): number => found.fold,
            ),
          ),
          owners: [...cell].map(
            ([name, found]: [string, { area: number; fold: number }]) => ({
              owner: name,
              areaMm2: Math.round(found.area * 100) / 100,
              foldDeg: Math.round(found.fold * 10) / 10,
            }),
          ),
        }),
      )
      .sort(
        (a: { fold: number }, b: { fold: number }): number => b.fold - a.fold,
      );
    if (region !== undefined) {
      // Each band column, its vertices at one clock ordered by cross station: the least share of a step along the column's own chord
      // (loop to rail). A negative share is a column that turns back on itself, which the strip keeps (`scale.backward`).
      const columns: Map<string, Map<number, number[]>> = new Map();
      for (let v: number = 0; v < vertices; ++v) {
        const name: string = owner(v);
        if (!name.startsWith("band.")) continue;
        const clock: number = Math.round(mesh.coordinates[v * 3 + 2]! * 1e4);
        const band: Map<number, number[]> = columns.get(name) ?? new Map();
        columns.set(name, band);
        band.set(clock, [...(band.get(clock) ?? []), v]);
      }
      const reports: string[] = ["band  clock rad  least step share along the chord  chord mm  cross station of the step"];
      const chords: string[] = ["band  clock rad  chord mm (first to last own vertex)  least step share"];
      for (const [name, band] of [...columns].sort((a, b) => a[0].localeCompare(b[0]))) {
        let back: number = 0;
        for (const [clock, ids] of [...band].sort((a, b) => a[0] - b[0])) {
          const column: number[] = [...new Set(ids)].sort(
            (a: number, b: number): number => mesh.coordinates[a * 3 + 1]! - mesh.coordinates[b * 3 + 1]!,
          );
          const [p, q]: N.Point[] = [corner(column[0]!), corner(column.at(-1)!)];
          const chord: N.Point = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
          const length: number = Math.hypot(...chord);
          let least: number = Infinity;
          let at: number = 0;
          for (let k: number = 1; k < column.length; ++k) {
            const [a, b]: N.Point[] = [corner(column[k - 1]!), corner(column[k]!)];
            const step: N.Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
            const share: number = NodeCanvasCamera.dot(step, chord) / (Math.hypot(...step) * length || 1);
            if (share < least) {
              least = share;
              at = mesh.coordinates[column[k]! * 3 + 1]!;
            }
          }
          chords.push([name, (clock / 1e4).toFixed(4), (length * 1000).toFixed(2), least.toFixed(3)].join("  "));
          if (least < 0) {
            ++back;
            reports.push([name, (clock / 1e4).toFixed(4), least.toFixed(3), (length * 1000).toFixed(2), at.toFixed(2)].join("  "));
          }
        }
        reports.push(name + ": " + back + " of " + band.size + " columns turn back");
        // Each row (the same place in every column) against the order of the loop and the rail it runs between: a step between
        // neighbouring columns that runs against it is a row folding over its neighbour, the band crossing itself between two columns.
        const ordered: number[][] = [...band]
          .sort((a, b) => a[0] - b[0])
          .map(([, ids]): number[] =>
            [...new Set(ids)].sort((a: number, b: number): number => mesh.coordinates[a * 3 + 1]! - mesh.coordinates[b * 3 + 1]!),
          );
        const rows: number = Math.min(...ordered.map((column: number[]): number => column.length));
        const crossed: string[] = [];
        for (let c: number = 0; c + 1 < ordered.length; ++c) {
          const [here, next]: number[][] = [ordered[c]!, ordered[c + 1]!];
          // The order a row is expected to keep: the loop's step at the band's start, the rail's at its end, mixed by the row's place.
          const stepAt = (r: number): N.Point => {
            const [a, b]: N.Point[] = [corner(here[r]!), corner(next[r]!)];
            return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
          };
          const [loopStep, railStep]: N.Point[] = [stepAt(0), stepAt(rows - 1)];
          for (let r: number = 1; r + 1 < rows; ++r) {
            const t: number = r / (rows - 1);
            const expected: N.Point = [0, 1, 2].map(
              (k: number): number => (1 - t) * loopStep[k]! / (Math.hypot(...loopStep) || 1) + t * railStep[k]! / (Math.hypot(...railStep) || 1),
            ) as N.Point;
            const step: N.Point = stepAt(r);
            const share: number = NodeCanvasCamera.dot(step, expected) / (Math.hypot(...step) * Math.hypot(...expected) || 1);
            if (share < 0)
              crossed.push(
                [name, "row", r, "of", rows, "clock", (mesh.coordinates[here[r]! * 3 + 2]!).toFixed(4), "share", share.toFixed(3), "station", mesh.coordinates[here[r]! * 3 + 1]!.toFixed(2)].join(" "),
              );
          }
        }
        reports.push(...crossed, name + ": " + crossed.length + " row steps run against the loop");
      }
      await fs.writeFile(path.join(out, "columns.txt"), reports.join("\n") + "\n");
      await fs.writeFile(path.join(out, "chords.txt"), chords.join("\n") + "\n");
      if (region !== "ear") await fs.writeFile(path.join(out, "seams.txt"), seams(neutral, region).join("\n") + "\n");
      // Each realized relief net's footprint in its chain's chart: the stations and phases of its controls over 0.1 mm, at their Greville
      // abscissae (control i of n at parameter i - 1 of [0, n - 3]).
      await fs.writeFile(
        path.join(out, "nets.txt"),
        real.chains
          .flatMap((chain) =>
            (chain.reliefs ?? []).map((relief): string => {
              const lifted: [number, number][] = [];
              relief.heights.forEach((h: number, k: number): void => {
                if (Math.abs(h) <= 0.1) return;
                const [i, j] = [Math.floor(k / relief.columns), k % relief.columns];
                lifted.push([
                  relief.stations.start + ((i - 1) / (relief.rows - 3)) * (relief.stations.end - relief.stations.start),
                  relief.phases.start + ((j - 1) / (relief.columns - 3)) * (relief.phases.end - relief.phases.start),
                ]);
              });
              if (lifted.length === 0) return chain.name + " " + relief.name + ": no control over 0.1 mm";
              const range = (k: 0 | 1): string =>
                Math.min(...lifted.map((p) => p[k])).toFixed(2) + ".." + Math.max(...lifted.map((p) => p[k])).toFixed(2);
              return chain.name + " " + relief.name + ": window stations " + relief.stations.start + ".." + relief.stations.end + ", phases " + relief.phases.start.toFixed(2) + ".." + relief.phases.end.toFixed(2) + "; over 0.1 mm at stations " + range(0) + ", phases " + range(1);
            }),
          )
          .join("\n") + "\n",
      );
      // Each traced join: the angle its two walls meet at along the trace (`IAutoMovieSolidIntersection.IPoint.angle`, zero where
      // they touch), its least, and every traced point where they meet within `GRAZING_DEGREES`.
      await fs.writeFile(
        path.join(out, "joins.txt"),
        real.joins
          .flatMap((entry): string[] => {
            const points = entry.join.curve.points;
            if (points.length === 0) return [entry.name + ": no traced point"];
            const degrees = (r: number): number => (r * 180) / Math.PI;
            const least = points.reduce((a, b) => (b.angle < a.angle ? b : a));
            return [
              entry.name + ": " + points.length + " points, least " + degrees(least.angle).toFixed(1) + " deg at t " + least.t.toFixed(4) + " (" + least.point.map((x: number): string => x.toFixed(1)).join(",") + ")",
              // The trace in the part's own chart, every sixteenth point: where on the part the join runs.
              "  part chart (station mm, phase rad): " +
                points
                  .filter((_, k: number): boolean => k % 16 === 0)
                  .map((p): string => p.s.toFixed(1) + "/" + p.phi.toFixed(2))
                  .join(" "),
              ...points
                .filter((p): boolean => degrees(p.angle) < GRAZING_DEGREES)
                .map((p): string => "  t " + p.t.toFixed(4) + "  " + degrees(p.angle).toFixed(1) + " deg  " + p.point.map((x: number): string => x.toFixed(1)).join(",")),
            ];
          })
          .join("\n") + "\n",
      );
      await fs.writeFile(
        path.join(out, "edges.txt"),
        [
          "fold deg  triangle owners  middle mm  each end: owner, station mm, phase rad",
          ...sharp
            .sort((a: { fold: number }, b: { fold: number }): number => b.fold - a.fold)
            .map((edge: { text: string }): string => edge.text),
        ].join("\n") + "\n",
      );
    }
    await fs.writeFile(
      path.join(out, "folds.json"),
      JSON.stringify({
        cellMm: CELL_MM,
        cells: folds.map(
          (cell: {
            centreMm: number[];
            owners: { owner: string; areaMm2: number; foldDeg: number }[];
          }) => ({ centreMm: cell.centreMm, owners: cell.owners }),
        ),
      }),
    );
    await fs.writeFile(
      path.join(out, "realization.json"),
      JSON.stringify(
        {
          realized: true,
          thumbBase,
          generationMs: Math.round(performance.now() - started),
          vertices,
          triangles: count,
          diagnostics,
          owners: names,
          frames,
        },
        null,
        2,
      ),
    );
    process.stdout.write(
      "neutral: realized " +
        count +
        " triangles; " +
        diagnostics.length +
        " diagnostics\n" +
        diagnostics
          .map((text: string): string => "  " + text.slice(0, 300))
          .join("\n") +
        "\n",
    );
  }
}
void FamilyConicNeutral.main().catch((error: unknown): void => {
  process.stderr.write(
    (error instanceof Error ? (error.stack ?? error.message) : String(error)) +
      "\n",
  );
  process.exitCode = 1;
});
