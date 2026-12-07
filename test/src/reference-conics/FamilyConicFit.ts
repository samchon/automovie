import {
  AutoMovieEngineViewChain as Q,
  AutoMovieEngineNaturalSpline as S,
} from "@automovie/engine";
import type {
  IAutoMovieNaturalCubicSpline,
  IAutoMovieViewChain,
} from "@automovie/interface";
import { writeFileSync } from "node:fs";

import { FamilyConicSection as C } from "./FamilyConicSection";

/**
 * Joint least-squares fit of a whole conic section family on one shared,
 * sparse station knot vector.
 *
 * Every scalar field of `FamilyConicSection` is a natural cubic through its
 * values at the shared knots. A natural cubic is linear in its knot values,
 * so the field vector at station `s` is `C(s) Y` with `C` the cardinal basis.
 * The unknowns are the knot values `Y`, and the residuals are the radial
 * differences between the conic chain and the cut vertices of every observed
 * section. Levenberg-Marquardt (Marquardt 1963, diagonal scaling) minimises
 * them for all sections at once, so no observed section is interpolated and
 * neighbouring sections cannot disagree in correspondence.
 */
export namespace FamilyConicFit {
  /** One observed section in its chart about the family axis. */
  export interface IRow {
    /** Station along the family axis, mm. */
    s: number;

    /** Observed polygon in the section chart, mm. */
    points: C.P[];

    /** The fairing cutoff its section is converted at to seed the fit, mm (`FamilyConicSection.converted`); absent, the trunk's `FAIR_MM`. */
    fairMm?: number;

    /** Phase spans, counterclockwise from-to, where the section closes across its part's opening rather than following skin; no extreme anchor is read there. */
    opening?: [number, number][];

    /** Withheld from the fit and read only as validation. */
    heldout: boolean;

    /**
     * Read the radial miss at each vertex as the distance it stands for square to the observed wall: the miss times the cosine between the
     * ray and the wall's normal there. A long thin section (a plate seen across its thickness) is met by the rays near its two ends at a
     * grazing angle, where a tenth of a millimetre across the wall is millimetres along the ray; read radially, those few vertices outweigh
     * the whole of both faces and the fit gives the faces up to them.
     */
    normal?: boolean;

    /** Whether an observed point is invented and not skin (a guided excursion's closure, `FamilyConicExcursion.IPart.guided`). */
    free?: (p: C.P) => boolean;

    /**
     * With `free`, how far a chart point stands on the parent's side of the part's opening, mm (`FamilyConicBody`, `IPart.opening`): the
     * wall at each invented point's phase is held at -0.5 mm or more there by a one-sided barrier, and the point is no observation.
     */
    side?: (p: C.P) => number;
  }

  /** The fitted family and its sampled errors. */
  export interface IResult {
    /** The anchors every section of the family is read through. */
    layout: C.ILayout;

    /** Shared station knots, mm. */
    knots: number[];

    /** Knot values by field then knot: the complete independent definition. */
    values: number[][];

    /** Sampled radial error at cut vertices of fitting sections, mm. */
    training: IError;

    /** Sampled radial error at cut vertices of withheld sections, mm. */
    heldout: IError;

    /** Maximum sampled radial error per observed section, mm, with the phase where it stands. */
    rows: {
      s: number;
      heldout: boolean;
      maximumMm: number;
      phase: number;
      fault: string | null;
    }[];

    /** Maximum sampled radial distance to the faceted polygon's chords over every section, mm: it includes the facets' own sagitta, which the vertex errors do not. */
    chordMaximumMm: number;

    /** Accepted Levenberg-Marquardt steps. */
    iterations: number;

    /** Observed rays that met their polygon more than once (non-star-shaped evidence). */
    folds: number;

    /** Why no family could be fitted, or null. */
    fault: string | null;

    /** Fitting time, ms. */
    milliseconds: number;
  }

  /** Maximum, mean and root-mean-square of sampled absolute radial errors, mm. */
  export interface IError {
    /** Largest sampled absolute radial error, mm. */
    maximumMm: number;

    /** Mean sampled absolute radial error, mm. */
    meanMm: number;

    /** Root mean square of the sampled radial errors, mm. */
    rmsMm: number;
  }

  /** Ridge weight of a share's departure from one half and of an inflection turn's departure from zero, in squared millimetres per squared share and per observation: it only decides directions the observations leave open. */
  const RIDGE: number = 1e-4;

  /** A share is kept inside `[EDGE, 1 - EDGE]` by a barrier residual of `BARRIER_MM` per unit of excess. */
  const EDGE: number = 0.06;

  /** Barrier residual per unit of excess share, mm. */
  const BARRIER_MM: number = 50;

  /** Spacing of the stations at which every candidate must be an admissible chain, mm (`fit`). */
  const DENSE_MM: number = 0.25;

  /**
   * How far inside (0, 1) every share of an admissible candidate stands raw, the room the stored rounding needs (as stored, a share
   * need only stand inside (0, 1)), as `ADMISSIBLE_MARGIN` is the tangent meetings'. Held only strictly inside, a share the fit's step held at its wall (`descend`) left a grown start no room:
   * rounded as stored, the spline between its new knots dipped past 0 (f1's eye, share field 8 at 4.5 mm), and every grown start of
   * the eye was refused there.
   */
  const SHARE_ROOM: number = 1e-3;

  /**
   * A section number as a family's text stores it: millimetres to 0.01, shares and angles to 1e-4. A share lives in the open interval
   * (0, 1), so it is stored at the nearest step inside it: rounded plainly, a share within 5e-5 of an end was stored on that end and the
   * chain refused. The face's wall, fitted at three knots, held a share 5e-5 short of 1 at its crown end, and every start grown from it
   * was refused there as stored, so the wall was never grown.
   */
  export function storedOf(value: number, unit: C.Unit): number {
    if (unit === "mm") return Math.round(value * 100) / 100;
    const rounded: number = Math.round(value * 1e4) / 1e4;
    return unit === "share"
      ? Math.min(1 - 1e-4, Math.max(1e-4, rounded))
      : rounded;
  }

  /** `--adaptive-knots`: the start's knots placed from the data (`adaptiveKnots`), and refused own seeds left out of the projection. */
  const ADAPTIVE: boolean = process.argv.includes("--adaptive-knots");

  /** `--lines-start`: the start derived from the anchors' lines in physical coordinates (`linesStart`). */
  const LINES_START: boolean = process.argv.includes("--lines-start");

  /**
   * How near a section's own admitted seed the start must stand, mm, read as the largest radial difference between the two chains along
   * 72 rays: twice the 0.5 mm the trunk's stored wall reached (`FamilyConicBody`), so the start stands near its data but need not fit it.
   */
  const SEED_NEAR_MM: number = 1;

  /** The least spacing of the start's knots, mm: the fitting sections' own (2 mm), below which a knot has no section of its own. */
  const KNOT_LEAST_MM: number = 2;
  /** Rounds of fitting the feature lines' headings before the sections (`fit`), and the step their headings are searched in, radians. */
  const LINE_ROUNDS: number = 48;

  /**
   * The least share of its chord at which every arc's two tangent lines must meet ahead of its start and behind its end (`AutoMovieEngineViewChain`'s
   * `a` and `b`), at every dense station, as fitted and as stored. Admissible at zero alone, a fit settles against that wall: f1's armpit slit
   * cutter, fitted with the barrier, held `a` at 0 to 0.05 of the chord over its first sections and `b` at 0.02 over its groove, and the
   * stored family, read by the engine's spline between its stations, was refused ("the tangent lines meet behind the end", `b` -0.006). A part
   * may ask for less (`IPart.margin`) where a tight groove needs it.
   */
  export const ADMISSIBLE_MARGIN: number = 0.1;

  /**
   * The margin a constructed family is held to (`construct`), unless its part asks for another. Its values are read from the section, not
   * pushed against the admissibility wall by a minimisation, so the margin only guards the engine's spline between stations: f1's armpit
   * vault, constructed, met at 0.072 to 0.099 of its chords beside its top, refused at 0.1 and admitted on the native path.
   */
  export const CONSTRUCT_MARGIN: number = 0.02;

  /** `--barrier`: the first barrier weight as a share of the starting misfit per margin, and how many tenfold falls follow it. */
  const BARRIER_SHARE: number = 0.01;
  const BARRIER_LEVELS: number = 4;

  /** `--homotopy`: steps of the path from the start's shape to the skin. */
  const HOMOTOPY_STEPS: number = 4;
  const HEADING_STEP: number = 0.01;

  /** Phases per section used by the chord report. */
  const REPORT: number = 180;

  /** One section's observations: its polygon vertices in polar form with arc-length weights of mean one. */
  interface ISample {
    phases: number[];
    radii: number[];
    weights: number[];

    /** Per vertex, the factor that turns a radial miss into the miss square to the wall (`IRow.normal`); 1 when the row reads radially. */
    across: number[];

    /** The phases of the invented points held on the parent's side (`IRow.side`), radians, and that side's measure. */
    held: { phases: number[]; side: ((p: C.P) => number) | null };
  }

  /**
   * Read a section's polygon vertices as observations.
   *
   * The source is a faceted mesh: a cut vertex lies on a mesh edge, close to
   * the intended surface, while the chord between two cut vertices lies
   * inside it by the facet's sagitta (`L^2 / 8R`, 0.6 mm for a 20 mm facet on
   * an 85 mm radius). The fit therefore reads the vertices and never the
   * chords. Each vertex weighs half its two edges, so a cluster of short
   * edges cannot outweigh a long smooth stretch.
   */
  function vertices(row: IRow): ISample {
    const n: number = row.points.length;
    const sample: ISample = {
      phases: [],
      radii: [],
      weights: [],
      across: [],
      held: { phases: [], side: row.side ?? null },
    };
    let total: number = 0;
    for (let k: number = 0; k < n; ++k) {
      const p: C.P = row.points[k]!;
      const a: C.P = row.points[(k + n - 1) % n]!;
      const b: C.P = row.points[(k + 1) % n]!;
      const weight: number =
        (Math.hypot(p[0] - a[0], p[1] - a[1]) +
          Math.hypot(b[0] - p[0], b[1] - p[1])) /
        2;
      // An invented point (`IRow.free`, a guided excursion's closure) is no observation: it carried 57 % of the nose's summed misfit. With
      // `IRow.side` its phase is kept, where the wall is held on the parent's side instead.
      if (row.free?.(p) === true && row.side !== undefined)
        sample.held.phases.push(Math.atan2(p[1], p[0]));
      if (!(weight > 0) || row.free?.(p) === true) continue;
      const radius: number = Math.hypot(p[0], p[1]);
      // The wall's tangent at the vertex is the chord of its two neighbours; the cosine between the ray and the wall's normal is the sine
      // between the ray and that tangent. Held at a twentieth, so a vertex the ray only grazes still counts a little.
      const tangent: number = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const sine: number =
        tangent > 0 && radius > 0
          ? Math.abs(p[0] * (b[1] - a[1]) - p[1] * (b[0] - a[0])) /
            (radius * tangent)
          : 1;
      sample.phases.push(Math.atan2(p[1], p[0]));
      sample.radii.push(radius);
      sample.weights.push(weight);
      sample.across.push(row.normal === true ? Math.max(0.05, sine) : 1);
      total += weight;
    }
    const mean: number = total / sample.weights.length;
    sample.weights = [
      ...sample.weights.map((w: number): number => w / mean),
      ...sample.held.phases.map((): number => 1),
    ];
    return sample;
  }

  /** One section's misfit to a given family, split between skin and invented points (`misfit`). */
  export interface IMisfit {
    /** The row's station, mm. */
    s: number;

    /** Whether the row was withheld from the fit. */
    heldout: boolean;

    /** Radial misses at the skin's points: their sum, count and largest, mm, and the largest's phase, radians. */
    skin: { sum: number; n: number; max: number; phase: number };

    /** Radial misses at the invented points (`IRow.free`): their sum, count and largest, mm. */
    free: { sum: number; n: number; max: number };

    /** Why the family's chain is refused at this station, or null. */
    fault: string | null;
  }

  /** Station basis of a knot vector: each knot's cardinal natural cubic, read at a station. */
  export function basisOf(knots: readonly number[]): (s: number) => number[] {
    const cardinals: IAutoMovieNaturalCubicSpline[] = knots.map(
      (_: number, m: number): IAutoMovieNaturalCubicSpline =>
        S.create(
          [...knots],
          knots.map((__: number, k: number): number => (k === m ? 1 : 0)),
        ),
    );
    return (s: number): number[] =>
      cardinals.map((spline: IAutoMovieNaturalCubicSpline): number =>
        S.evaluate(spline, s),
      );
  }

  /** A family's section numbers at a station: its knot values read through the knots' basis. */
  export function at(
    knots: readonly number[],
    values: readonly (readonly number[])[],
    s: number,
  ): number[] {
    const b: number[] = basisOf(knots)(s);
    return values.map((field: readonly number[]): number =>
      field.reduce(
        (sum: number, y: number, m: number): number => sum + y * b[m]!,
        0,
      ),
    );
  }

  /** A feature line on its own station domain (`lined`). */
  export interface ILine {
    /** The line's featured layout. */
    layout: C.ILayout;

    /** The first station the line stands on, mm: the blend's weight is 0 here and before. */
    from: number;

    /** The last station the line stands on, mm: the blend's weight is 0 here and after. */
    to: number;

    /** The taper at each end of the domain, mm, over which the weight rises from 0 to 1. */
    taper: number;

    /** The line family's knots, on the domain's core (`from + taper` to `to - taper`), mm. */
    knots: number[];
  }

  /** A plain family and a line on its own domain, fitted and read blended (`lined`). */
  export interface ILined {
    /** The plain family, over the whole path. */
    plain: IResult;

    /** The line's family, over its domain's core. */
    line: IResult;

    /** Each row's largest radial miss of the blended surface, mm. */
    rows: { s: number; heldout: boolean; maximumMm: number }[];
  }

  /**
   * The line's weight at station `s`: 0 outside its domain, 1 on its core, and over each taper the quintic `10u^3 - 15u^4 + 6u^5` of
   * the share `u` crossed, whose first and second derivatives vanish at both ends (the engine's mixed span's weight,
   * `IAutoMovieLoftSectionConnectSpanMixed`), so the blended surface is C2 along the stations wherever both families are.
   */
  export function blend(line: Pick<ILine, "from" | "to" | "taper">, s: number): number {
    const u: number = Math.min(
      1,
      Math.max(0, Math.min(s - line.from, line.to - s) / line.taper),
    );
    return u * u * u * (10 - 15 * u + 6 * u * u);
  }

  /**
   * A plain family and a feature line on its own station domain, fitted and read blended. A conic arc keeps one curvature sign, and
   * between a groove's concave arcs and the convex skin where the groove is gone lies a straight arc, whose tangent lines meet nowhere
   * ahead and which no conic joins; a groove carried by one family over stations where it fades must pass there, and is refused on every
   * station between. So the line ends, as a feature that fades out is ended in surface modelling: a variable fillet reaches zero size
   * only at an edge's endpoint, split there for it (SolidWorks' split line), a width-controlled blend fails where its dihedral goes to
   * zero (Onshape), and a feature that washes into a face is closed by a transition patch tangent to both sides, never by a degenerate
   * feature (SolidWorks surfacing practice). Here the line's family carries its domain's core and the plain family the whole path, and
   * over each taper the transition patch is their blend along every ray, `r = w r_line + (1 - w) r_plain` (`blend`): both sections are
   * star-shaped about the one path point, so the blend is, and it is no conic chain and needs none of a chain's admissibility.
   *
   * The plain family is fitted to every row the weight does not give wholly to the line, the line's to the rows on its core, where its
   * groove lives at every station; over the tapers its fields run on by the natural cubic's straight extension, the groove kept, and the
   * blend takes it to the plain section.
   */
  export function lined(
    rows: readonly IRow[],
    plainKnots: readonly number[],
    plainLayout: C.ILayout,
    line: ILine,
    margin: number = ADMISSIBLE_MARGIN,
  ): ILined {
    const plain: IResult = fit(
      rows.filter((row: IRow): boolean => blend(line, row.s) < 1),
      plainKnots,
      plainLayout,
      2,
      undefined,
      margin,
    );
    const own: IResult = fit(
      rows.filter((row: IRow): boolean => blend(line, row.s) === 1),
      line.knots,
      line.layout,
      2,
      undefined,
      margin,
    );
    function section(result: IResult, s: number): IAutoMovieViewChain.ISection | null {
      if (result.fault !== null) return null;
      const read: IAutoMovieViewChain.ISection = C.chain(
        at(result.knots, result.values, s),
        result.layout,
      );
      return read.fault === null ? read : null;
    }
    return {
      plain,
      line: own,
      rows: rows.map(
        (row: IRow): { s: number; heldout: boolean; maximumMm: number } => {
          const w: number = blend(line, row.s);
          const [a, b]: (IAutoMovieViewChain.ISection | null)[] = [
            w < 1 ? section(plain, row.s) : null,
            w > 0 ? section(own, row.s) : null,
          ];
          if ((w < 1 && a === null) || (w > 0 && b === null)) return { s: row.s, heldout: row.heldout, maximumMm: Infinity };
          let most: number = 0;
          for (const p of row.points) {
            if (row.free?.(p) === true) continue;
            const phi: number = Math.atan2(p[1], p[0]);
            const r: number = (w < 1 ? (1 - w) * Q.radius(a!, phi) : 0) + (w > 0 ? w * Q.radius(b!, phi) : 0);
            most = Math.max(most, Math.abs(r - Math.hypot(p[0], p[1])));
          }
          return { s: row.s, heldout: row.heldout, maximumMm: most };
        },
      ),
    };
  }

  /**
   * The radial misfit of a given family at every row's observed points, with no fitting: the skin's and the invented points' apart
   * (`IRow.free`), and the worst skin point's phase.
   */
  export function misfit(
    rows: readonly IRow[],
    knots: readonly number[],
    layout: C.ILayout,
    values: readonly (readonly number[])[],
  ): IMisfit[] {
    const basis = basisOf(knots);
    return rows.map((row: IRow): IMisfit => {
      const b: number[] = basis(row.s);
      const t: number[] = values.map((field: readonly number[]): number =>
        field.reduce(
          (sum: number, y: number, m: number): number => sum + y * b[m]!,
          0,
        ),
      );
      const section: IAutoMovieViewChain.ISection = C.chain(t, layout);
      const out: IMisfit = {
        s: row.s,
        heldout: row.heldout,
        skin: { sum: 0, n: 0, max: 0, phase: NaN },
        free: { sum: 0, n: 0, max: 0 },
        fault: section.fault,
      };
      if (section.fault !== null) return out;
      for (const p of row.points) {
        const phi: number = Math.atan2(p[1], p[0]);
        const e: number = Math.abs(
          Q.radius(section, phi) - Math.hypot(p[0], p[1]),
        );
        if (!Number.isFinite(e)) continue;
        const into = row.free?.(p) === true ? out.free : out.skin;
        into.sum += e;
        ++into.n;
        if (e > into.max) {
          into.max = e;
          if (into === out.skin) out.skin.phase = phi;
        }
      }
      return out;
    });
  }

  /** Every arc's two tangent-meeting distances over unit tangents, as shares of its chord, in chain order (`ADMISSIBLE_MARGIN`). */
  export function meetings(
    t: readonly number[],
    layout: C.ILayout,
  ): { a: number; b: number }[] {
    const input = C.resolve([...t], layout).input;
    const points: number[][] = input.points as number[][];
    const tangents: number[][] = input.tangents as number[][];
    return points.map((_: number[], j: number): { a: number; b: number } => {
      const [p0, p2, t0, t2] = [
        points[j]!,
        points[(j + 1) % points.length]!,
        tangents[j]!,
        tangents[(j + 1) % points.length]!,
      ];
      const [n0, n2]: number[] = [
        Math.hypot(t0[0]!, t0[1]!),
        Math.hypot(t2[0]!, t2[1]!),
      ];
      const [u, w]: number[][] = [
        [t0[0]! / n0, t0[1]! / n0],
        [t2[0]! / n2, t2[1]! / n2],
      ];
      const den: number = u[0]! * w[1]! - u[1]! * w[0]!;
      const d: number[] = [p2[0]! - p0[0]!, p2[1]! - p0[1]!];
      const chord: number = Math.hypot(d[0]!, d[1]!) || 1;
      return {
        a: (d[0]! * w[1]! - d[1]! * w[0]!) / den / chord,
        b: (u[0]! * d[1]! - u[1]! * d[0]!) / den / chord,
      };
    });
  }

  /**
   * Fit a family.
   *
   * @param rows Observed sections by increasing station.
   * @param knots Shared station knots, increasing, covering the rows.
   * @param layout The anchors of every section.
   * @param power Residual power of the final reweighted passes; 2 is plain least squares, larger values pull the maximum down.
   * @param initial Knot values to start from, by field then knot, for these knots and this depth; absent starts from each section's own reading.
   * @param margin The least share of its chord at which every arc's tangent lines must meet (`ADMISSIBLE_MARGIN`).
   * @param polish Whether to minimise at all; false only reports `initial` as it stands (`construct`).
   * @param even Whether the family is symmetric about its first knot, the median it crosses: the rows and knots are its half from the
   *   median on, and the family is the whole one `mirror` reads.
   */
  export function fit(
    rows: readonly IRow[],
    given: readonly number[],
    layout: C.ILayout,
    power: number = 2,
    initial?: readonly (readonly number[])[],
    margin: number = ADMISSIBLE_MARGIN,
    polish: boolean = true,
    even: boolean = false,
    shareEdge: number = EDGE,
  ): IResult {
    const started: number = performance.now();
    const units: C.Unit[] = C.units(layout);
    const F: number = units.length;
    const free: number[] = units
      .map((_: C.Unit, f: number): number => f)
      .filter((f: number): boolean => units[f] !== "mm");
    const folds: { count: number } = { count: 0 };
    const train: IRow[] = rows.filter((row: IRow): boolean => !row.heldout);
    // The sections' own seeds, in station order, their feature lines tracked along the stations (`FamilyConicSection.seedAll`). A feature's
    // heading is an angle read on each section alone; carried along the stations it is unwrapped onto one branch, so the projection onto
    // the knots does not average two readings a turn apart. A fit given its start (`initial`) reads none of them unless `--seeds` asks:
    // read anyway, every growth and prune trial converted all its sections first, and the nose's 14 prune trials, each refused at its
    // given start, cost 50 to 90 s apiece and the whole fit 32 minutes.
    const seeds: number[][] = initial === undefined || process.argv.includes("--seeds")
      ? ownSeeds(train, layout, margin)
      : train.map((): number[] => []);
    for (let f: number = 0; f < F; ++f) {
      if (units[f] !== "angle") continue;
      for (let i: number = 1; i < seeds.length; ++i) {
        const previous: number = seeds[i - 1]![f]!;
        while (seeds[i]![f]! - previous > Math.PI) seeds[i]![f]! -= 2 * Math.PI;
        while (seeds[i]![f]! - previous < -Math.PI)
          seeds[i]![f]! += 2 * Math.PI;
      }
    }
    // `--adaptive-knots`: the start's knots placed from the data (`adaptiveKnots`), and a section whose own seed is refused left out of the
    // projection as an outlier.
    const seedWeights: number[] = seeds.map((t: number[]): number =>
      !ADAPTIVE || t.length === 0 || C.chain(t, layout).fault === null ? 1 : 0,
    );
    const knots: number[] =
      ADAPTIVE && initial === undefined
        ? adaptiveKnots(
            train,
            seeds,
            seedWeights,
            [given[0]!, given[given.length - 1]!],
            layout,
            margin,
          )
        : [...given];
    const M: number = knots.length;
    const samples: ISample[] = train.map(vertices);
    // A knot's cardinal is the natural cubic with 1 at that knot and 0 at the others; for an even family, on the reflected knots
    // (`mirror`) with 1 at the knot and at its mirror, so every candidate is the whole family as stored, with no free end at the median.
    const cardinals: IAutoMovieNaturalCubicSpline[] = knots.map(
      (_: number, m: number): IAutoMovieNaturalCubicSpline => {
        const unit: number[][] = [
          knots.map((__: number, k: number): number => (k === m ? 1 : 0)),
        ];
        const whole: { knots: number[]; values: number[][] } = even
          ? mirror(knots, unit)
          : { knots: [...knots], values: unit };
        return S.create(whole.knots, whole.values[0]!);
      },
    );
    function basis(s: number): number[] {
      return cardinals.map((spline: IAutoMovieNaturalCubicSpline): number =>
        S.evaluate(spline, s),
      );
    }
    const B: number[][] = train.map((row: IRow): number[] => basis(row.s));
    function failed(fault: string): IResult {
      return ({
        layout,
        knots: [...knots],
        values: [],
        training: NONE,
        heldout: NONE,
        rows: [],
        chordMaximumMm: Infinity,
        iterations: 0,
        folds: folds.count,
        fault,
        milliseconds: performance.now() - started,
      });
    }

    // `--seeds`: each fitting section's conic conversion (`FamilyConicSection.converted`) over each 100 mm of path: how many ran out of
    // arcs, and the inflections on the +Z side's front quarter (phase 0 to 90 degrees) and back quarter (90 to 180), mean and most, with
    // how many of them turn less than the line ramp's floor (half `FEATURE_LEAST` on either side) and so seed no line.
    // `--sections=<file>`: the fitting sections' stations and polygons, written as JSON, so a section the conversion refuses can be studied
    // apart from the tool. They are the reference's: the file stays in a private scratch folder and is deleted once read.
    const sectionsFile: string | undefined = process.argv
      .find((a: string): boolean => a.startsWith("--sections="))
      ?.slice("--sections=".length);
    if (sectionsFile !== undefined)
      writeFileSync(
        sectionsFile,
        JSON.stringify({
          layout,
          rows: train.map(
            (
              row: IRow,
            ): { s: number; points: C.P[]; opening?: [number, number][] } => ({
              s: row.s,
              points: row.points,
              ...(row.opening === undefined ? {} : { opening: row.opening }),
            }),
          ),
        }),
      );
    if (process.argv.includes("--seeds")) {
      const stretches: Map<
        number,
        {
          n: number;
          out: string[];
          front: number[];
          back: number[];
          faint: number;
        }
      > = new Map();
      for (const row of train) {
        const key: number = Math.floor(row.s / 100) * 100;
        const cell = stretches.get(key) ?? {
          n: 0,
          out: [],
          front: [],
          back: [],
          faint: 0,
        };
        ++cell.n;
        try {
          const ends: C.IEnd[] = C.converted(row.points).ends.filter(
            (end: C.IEnd): boolean => end.inflection,
          );
          function phase(end: C.IEnd): number {
            return Math.atan2(end.point[1], end.point[0]);
          }
          cell.front.push(
            ends.filter(
              (end: C.IEnd): boolean =>
                phase(end) >= 0 && phase(end) < Math.PI / 2,
            ).length,
          );
          cell.back.push(
            ends.filter((end: C.IEnd): boolean => phase(end) >= Math.PI / 2)
              .length,
          );
          cell.faint += ends.filter(
            (end: C.IEnd): boolean =>
              phase(end) >= 0 && (end.strength ?? 0) < C.FEATURE_LEAST / 2,
          ).length;
          // `--inflections`: each section's inflections on the +Z side, degrees of phase (strength, radians), to read where a line lives.
          if (process.argv.includes("--inflections"))
            process.stderr.write(
              `inflections at ${row.s}: ${ends
                .filter((end: C.IEnd): boolean => phase(end) >= 0)
                .map((end: C.IEnd): string => `${Math.round((phase(end) * 180) / Math.PI)}(${(end.strength ?? 0).toFixed(2)})`)
                .join(" ")}\n`,
            );
        } catch (error) {
          cell.out.push(
            `${row.s.toFixed(1)}: ${(error as Error).message.replace(/\): Numerical adaptation.*$/, ")")}`,
          );
        }
        stretches.set(key, cell);
      }
      function stat(x: number[]): string {
        return x.length === 0
          ? "-"
          : `${(x.reduce((s: number, v: number): number => s + v, 0) / x.length).toFixed(1)}/${Math.max(...x)}`;
      }
      process.stderr.write(
        "conversions by stretch: " +
          [...stretches.entries()]
            .sort((a, b): number => a[0] - b[0])
            .map(
              ([key, cell]): string =>
                `${key}-${key + 100}: ${cell.n} sections, ${cell.out.length} out of arcs${cell.out.length ? ` (first ${cell.out[0]})` : ""}; inflections front ${stat(cell.front)}, back ${stat(cell.back)}, under the ramp's floor ${cell.faint}`,
            )
            .join(" | ") +
          "\n",
      );
    }

    // Start from each section's own geometric reading, projected onto the shared knots by linear least squares. A given start replaces
    // it below; its knots are still checked for the stations' support, the projection's own system with no seeds read.
    const gram: number[][] = zeros(M, M);
    B.forEach((b: number[], i: number): void => {
      for (let m: number = 0; m < M; ++m)
        for (let n: number = 0; n < M; ++n)
          gram[m]![n]! += seedWeights[i]! * b[m]! * b[n]!;
    });
    let Y: number[][] = [];
    for (let f: number = 0; f < F; ++f) {
      const right: number[] = new Array<number>(M).fill(0);
      for (let i: number = 0; i < train.length; ++i)
        for (let m: number = 0; m < M; ++m)
          right[m]! += seedWeights[i]! * B[i]![m]! * (initial === undefined ? seeds[i]![f]! : 0);
      const solved: number[] | null = solve(
        gram.map((r: number[]): number[] => [...r]),
        right,
      );
      if (solved === null)
        return failed(
          "the knot vector is not supported by the observed stations",
        );
      Y.push(solved);
    }
    if (initial !== undefined)
      Y = initial.map((field: readonly number[]): number[] => [...field]);
    // `--lines-start`: the start is the projection of the field vectors derived from the anchors' lines (`linesStart`), refused when any
    // dense station's derived vector is.
    if (LINES_START && initial === undefined) {
      const lined: { at: (s: number) => number[]; refused: number } =
        linesStart(train, seeds, layout, margin, knots[0]!, knots[M - 1]!);
      // `--lines-dump=<file>`: the derived field vectors at the `--seed-stations` stations, with the layout, as JSON, to draw.
      const linesDump: string | undefined = process.argv
        .find((a: string): boolean => a.startsWith("--lines-dump="))
        ?.slice("--lines-dump=".length);
      const listedStations: number[] = (
        process.argv
          .find((a: string): boolean => a.startsWith("--seed-stations="))
          ?.slice("--seed-stations=".length) ?? ""
      )
        .split(",")
        .filter((x: string): boolean => x.length > 0)
        .map(Number);
      if (linesDump !== undefined)
        writeFileSync(
          linesDump,
          JSON.stringify({
            layout,
            stations: listedStations.map(
              (s: number): { s: number; values: number[] } => ({
                s,
                values: lined.at(s),
              }),
            ),
          }),
        );
      if (lined.refused > 0)
        return failed(
          `the lines' start is refused at ${lined.refused} dense stations`,
        );
      const derived: number[][] = train.map((row: IRow): number[] =>
        lined.at(row.s),
      );
      const lineGram: number[][] = zeros(M, M);
      for (const b of B)
        for (let m: number = 0; m < M; ++m)
          for (let n: number = 0; n < M; ++n) lineGram[m]![n]! += b[m]! * b[n]!;
      Y = [];
      for (let f: number = 0; f < F; ++f) {
        const right: number[] = new Array<number>(M).fill(0);
        for (let i: number = 0; i < train.length; ++i)
          for (let m: number = 0; m < M; ++m)
            right[m]! += B[i]![m]! * derived[i]![f]!;
        const solved: number[] | null = solve(
          lineGram.map((r: number[]): number[] => [...r]),
          right,
        );
        if (solved === null)
          return failed(
            "the knot vector is not supported by the observed stations",
          );
        Y.push(solved);
      }
    }

    // Residuals of one section: radial misses at its vertices, then one barrier entry per share; null when its chain is inadmissible.
    function theta(values: number[][], b: number[]): number[] {
      return values.map((field: number[]): number =>
        field.reduce(
          (sum: number, y: number, m: number): number => sum + y * b[m]!,
          0,
        ),
      );
    }
    function residual(t: number[], i: number): number[] | null {
      const section: IAutoMovieViewChain.ISection = C.chain(t, layout);
      if (section.fault !== null) return null;
      const sample: ISample = samples[i]!;
      const r: number[] = new Array<number>(sample.phases.length);
      for (let k: number = 0; k < sample.phases.length; ++k) {
        const value: number =
          (Q.radius(section, sample.phases[k]!) - sample.radii[k]!) *
          sample.across[k]!;
        if (!Number.isFinite(value)) return null;
        r[k] = value;
      }
      // The wall at each held invented point's phase stays on the parent's side of the opening (`IRow.side` at least -0.5 mm), a one-sided
      // barrier as the shares' below: the closure is an inequality, not an observation.
      const side: ((p: C.P) => number) | null = sample.held.side;
      for (const phi of sample.held.phases) {
        const radius: number = Q.radius(section, phi);
        if (!Number.isFinite(radius)) return null;
        r.push(
          side === null
            ? 0
            : BARRIER_MM *
                Math.max(
                  0,
                  -0.5 - side([radius * Math.cos(phi), radius * Math.sin(phi)]),
                ),
        );
      }
      for (const f of free)
        r.push(
          units[f] === "share"
            ? BARRIER_MM *
                (Math.max(0, shareEdge - t[f]!) +
                  Math.max(0, t[f]! - (1 - shareEdge)))
            : 0,
        );
      return r;
    }
    for (const sample of samples)
      for (let k: number = 0; k < free.length; ++k) sample.weights.push(1);
    const weights: number[][] = samples.map((sample: ISample): number[] => [
      ...sample.weights,
    ]);
    function rest(f: number): number {
      return (units[f] === "share" ? 0.5 : 0);
    }
    // Every station the family spans must be an admissible chain, not only the fitted ones: the construction realizes the family at its own
    // layers and the engine reads between them, and a candidate admissible only at the observed stations was refused there (an arc whose
    // tangent lines meet behind its end, a phase that does not advance). Checked every `DENSE_MM` from the first knot to the last.
    const dense: number[][] = [];
    for (let s: number = knots[0]!; s <= knots[M - 1]! + 1e-9; s += DENSE_MM)
      dense.push(basis(Math.min(s, knots[M - 1]!)));
    // The family is stored as rounded text (`FamilyConicBody`: millimetres to 0.01, shares and angles to 1e-4) and realized from it, so a
    // candidate must be admissible as stored as well: on the hand's end a feature's heading within 5e-5 of its neighbour extreme's axis
    // rounded to exactly parallel, the median between them fell on its chord and the engine refused the stored wall (`a` of 0 at 448 mm).
    function stored(values: number[][]): number[][] {
      return values.map((field: number[], f: number): number[] =>
        field.map((y: number): number => storedOf(y, units[f]!)),
      );
    }
    function meeting(t: number[]): number {
      const least: number = Math.min(...leastMeetings(t, layout));
      return Number.isFinite(least) ? least : -Infinity;
    }
    // Every share at least `SHARE_ROOM` inside (0, 1) as the engine reads it, unclamped: the share barrier (`EDGE`) is a residual, not a wall, and f1's
    // slit cutter, fitted on the corrected trunk, stored a shoulder whose spline between knots fell to -0.010 ("shoulder outside (0, 1)").
    const shares: number[] = units
      .map((unit: C.Unit, f: number): number => (unit === "share" ? f : -1))
      .filter((f: number): boolean => f >= 0);
    // The room is the raw candidate's: as stored, a share needs only stand inside (0, 1), as the engine reads it. Checked against the
    // room again, a share the fit held on the room's wall was rounded onto it (f1's wall at its crown end, 0.9990) and every grown start
    // was refused there.
    function inside(t: number[], room: number = SHARE_ROOM): boolean {
      return shares.every(
        (f: number): boolean => t[f]! > room && t[f]! < 1 - room,
      );
    }
    function admissible(values: number[][]): boolean {
      return judge(values).admitted;
    }
    /**
     * A candidate judged once at every dense station: whether it is admissible raw and as stored, the first station whose chain is
     * refused, and each station's raw margins (`margins`). A refused trial's step search reads the margins it crossed from this pass
     * (`IDescent.trial`), so no station is read twice for one trial: read again for the slide, a trial of the face's wall cost 358 s a
     * candidate against 200. Raw admissibility is read from the margins themselves: every least tangent meeting at the fit's margin or
     * more, every share strictly inside (0, 1).
     */
    function judge(values: number[][]): IJudged {
      const rounded: number[][] = stored(values);
      const read: (number[] | null)[] = [];
      let raw: boolean = true;
      let admitted: boolean = true;
      let fault: number = -1;
      dense.forEach((b: number[], d: number): void => {
        const t: number[] = theta(values, b);
        const refused: boolean = C.chain(t, layout).fault !== null;
        if (refused && fault < 0) fault = d;
        const m: number[] | null = margins(t);
        read.push(m);
        // `margins` holds K phase steps, then K least meetings less the margin, then each share and one less it.
        const K: number = m === null ? 0 : (m.length - 2 * shares.length) / 2;
        const plain: boolean = !refused && m !== null && m.every((x: number, j: number): boolean => j < K || (j < 2 * K ? x >= 0 : x > 0));
        if (!plain) raw = false;
        if (!plain) admitted = false;
        else if (admitted) {
          const r: number[] = theta(rounded, b);
          admitted = C.chain(r, layout).fault === null && meeting(r) >= margin && inside(r, 0);
        }
      });
      return { admitted, raw, fault, margins: read };
    }
    // `--barrier`: an interior-point term over the same stations (Nocedal and Wright, ch. 19). A barrier must guard the very region the
    // acceptance test defines, so a chain's margins are exactly what `admissible` asks to be positive: every step of its points' phase
    // round the path, radians, with the turn's remainder; every least tangent meeting of its arcs less the fit's `margin` (the quantity
    // `leastMeetings` measures, so the barrier and the check read one definition); and every share and one less every share.
    // `-mu sum log(margin)` is added at every station, so a candidate moves freely inside the admissible region and never crosses its wall;
    // `mu` falls over rounds toward the plain fit. The stored rounding stays the acceptance test alone: a barrier cannot be smooth across a
    // rounding, and a step that keeps every margin positive with the barrier's slack passes it in practice. Guarding the raw meeting
    // distances instead, the barrier held the lined trunk off a wall that never refused it while every step crossed the meeting share of
    // 0.1 at its crotch end (0.115 at the start) and was refused there.
    function margins(t: number[]): number[] | null {
      const input = C.resolve(t, layout).input;
      const points: number[][] = input.points as number[][];
      const K: number = points.length;
      const out: number[] = [];
      const phases: number[] = [];
      for (let j: number = 0; j < K; ++j) {
        let phi: number = Math.atan2(points[j]![1]!, points[j]![0]!);
        while (j > 0 && phi <= phases[j - 1]!) phi += 2 * Math.PI;
        phases.push(phi);
        if (j > 0) out.push(phi - phases[j - 1]!);
      }
      out.push(phases[0]! + 2 * Math.PI - phases[K - 1]!);
      for (const least of leastMeetings(t, layout)) out.push(least - margin);
      for (const f of shares) out.push(t[f]! - SHARE_ROOM, 1 - SHARE_ROOM - t[f]!);
      return out.every(Number.isFinite) ? out : null;
    }
    let mu: number = 0;
    function barrier(values: number[][]): number | null {
      let sum: number = 0;
      for (const b of dense) {
        const m: number[] | null = margins(theta(values, b));
        if (m === null || m.some((x: number): boolean => !(x > 0))) return null;
        for (const x of m) sum -= mu * Math.log(x);
      }
      return sum;
    }
    function cost(
      values: number[][],
      judged: IJudged = judge(values),
    ): { total: number; residuals: number[][] } | null {
      if (!judged.admitted) return null;
      let total: number = 0;
      if (mu > 0) {
        const kept: number | null = barrier(values);
        if (kept === null) return null;
        total += kept;
      }
      const residuals: number[][] = [];
      for (let i: number = 0; i < train.length; ++i) {
        const t: number[] = theta(values, B[i]!);
        const r: number[] | null = residual(t, i);
        if (r === null) return null;
        for (let k: number = 0; k < r.length; ++k)
          total += weights[i]![k]! * r[k]! * r[k]!;
        for (const f of free)
          total += RIDGE * r.length * (t[f]! - rest(f)) ** 2;
        residuals.push(r);
      }
      return { total, residuals };
    }
    // Feature lines first (`AutoMovieHumanConicSection` kind `f`), as conic lofting draws its control lines before its sections: each
    // feature's position along the stations is the projection of its sections' own readings, and its heading is fitted to the heading
    // nearest its reading, at every `DENSE_MM` station, with which both its arcs are conics, so the held lines make a seed admissible at every
    // station. The sections' other numbers are then fitted with the lines held (`held`).
    const featured: number[] = layout.anchors
      .map((_: C.IAnchor, k: number): number => k)
      .filter((k: number): boolean => layout.anchors[k]!.kind === "f");
    const held: Set<number> = new Set<number>();
    // `--hold-fields=<field>,...` on a fit started from a given wall (`--seed`): those fields stay at the start's values, so a refit for
    // one side of the section (the ear's plate carried out to the rim, its lens's -v end) leaves the rest of the wall as accepted.
    const holding: string | undefined = process.argv
      .find((argument: string): boolean => argument.startsWith("--hold-fields="))
      ?.slice("--hold-fields=".length);
    if (holding !== undefined && initial !== undefined)
      for (const field of holding.split(",").map(Number)) held.add(field);
    if (featured.length > 0 && initial === undefined) {
      const { at }: { at: number[]; shoulders: number } = C.offsets(layout);
      for (const k of featured)
        for (let j: number = 0; j < 3; ++j) held.add(at[k]! + j);
      // A station still refused weighs more in the next round, so the heading lines bend toward where their arcs are conics.
      const stationWeight: number[] = dense.map((): number => 1);
      for (
        let round: number = 0;
        round < LINE_ROUNDS && !admissible(Y);
        ++round
      ) {
        dense.forEach((b: number[], d: number): void => {
          if (C.chain(theta(Y, b), layout).fault !== null)
            stationWeight[d]! *= 4;
        });
        const denseGram: number[][] = zeros(M, M);
        dense.forEach((b: number[], d: number): void => {
          for (let m: number = 0; m < M; ++m)
            for (let n: number = 0; n < M; ++n)
              denseGram[m]![n]! += stationWeight[d]! * b[m]! * b[n]!;
        });
        const targets: number[][] = featured.map((): number[] => []);
        const places: number[][][] = featured.map((): number[][] => [[], []]);
        for (const b of dense) {
          const values: number[] = theta(Y, b);
          const input = C.resolve(values, layout).input;
          const points: number[][] = input.points as number[][];
          const tangents: number[][] = input.tangents as number[][];
          const n: number = points.length;
          let previous: number = 0;
          featured.forEach((k: number, j: number): void => {
            if (k === 0 || layout.anchors[k - 1]!.kind !== "f") previous = 0;
            const [before, after]: [number, number] = [
              (k + n - 1) % n,
              (k + 1) % n,
            ];
            // The feature's frame (`AutoMovieHumanConicSection.frame`): its numbers are read on that chord.
            const [from, to]: [number, number] = C.frame(k, layout);
            const chord: number = Math.atan2(
              points[to]![1]! - points[from]![1]!,
              points[to]![0]! - points[from]![0]!,
            );
            const reading: number = chord + values[at[k]! + 2]!;
            let chosen: number | null = null;
            // Only headings within a quarter turn of the reading, as the seed's search (`FamilyConicSection.seed`): past that the tangent runs
            // against the chain's direction of travel.
            for (
              let step: number = 0;
              step * HEADING_STEP < Math.PI / 2;
              ++step
            ) {
              const tried: number[] =
                step === 0
                  ? [reading]
                  : [
                      reading + step * HEADING_STEP,
                      reading - step * HEADING_STEP,
                    ];
              const found: number | undefined = tried.find(
                (h: number): boolean => {
                  const d: number[] = [Math.cos(h), Math.sin(h)];
                  return (
                    C.arc(
                      points[before]!,
                      tangents[before]!,
                      points[k]!,
                      d,
                      margin,
                    ) &&
                    C.arc(
                      points[k]!,
                      d,
                      points[after]!,
                      tangents[after]!,
                      margin,
                    )
                  );
                },
              );
              if (found === undefined) continue;
              chosen = found;
              break;
            }
            // Where no heading makes both arcs conics, the feature stands too near its neighbours' chord for its turn: it is drawn a third
            // of the way toward that chord's middle, along the chord, and its line follows it there in the next round.
            let place: number[] = points[k]!;
            if (chosen === null) {
              const middle: number[] = [
                (points[before]![0]! + points[after]![0]!) / 2,
                (points[before]![1]! + points[after]![1]!) / 2,
              ];
              place = [
                place[0]! + (middle[0]! - place[0]!) / 3,
                place[1]! + (middle[1]! - place[1]!) / 3,
              ];
              chosen = Math.atan2(
                points[after]![1]! - points[before]![1]!,
                points[after]![0]! - points[before]![0]!,
              );
              points[k] = place;
            }
            tangents[k] = [Math.cos(chosen), Math.sin(chosen)];
            const read: { values: [number, number, number]; t: number } =
              C.unplace(
                points[from] as C.P,
                points[to] as C.P,
                place as C.P,
                chosen,
                previous,
              );
            previous = C.along(previous, read.values[0]);
            targets[j]!.push(read.values[2]);
            places[j]![0]!.push(read.values[0]);
            places[j]![1]!.push(read.values[1]);
          });
        }
        function project(field: number, target: number[]): void {
          const right: number[] = new Array<number>(M).fill(0);
          dense.forEach((b: number[], d: number): void => {
            for (let m: number = 0; m < M; ++m)
              right[m]! += stationWeight[d]! * b[m]! * target[d]!;
          });
          const solved: number[] | null = solve(
            denseGram.map((r: number[]): number[] => [...r]),
            right,
          );
          if (solved !== null) Y[field] = solved;
        }
        featured.forEach((k: number, j: number): void => {
          project(at[k]!, places[j]![0]!);
          project(at[k]! + 1, places[j]![1]!);
          project(at[k]! + 2, targets[j]!);
        });
      }
    }
    // `--seeds` with `--seed-stations=<s>,...`: at each listed station, the held lines' chain and the nearest fitting section's own seed,
    // each anchor by its chain index, layout anchor and kind at its chart point, and the chain's refusal (`AutoMovieEngineViewChain.of`).
    const listed: number[] = (
      process.argv
        .find((a: string): boolean => a.startsWith("--seed-stations="))
        ?.slice("--seed-stations=".length) ?? ""
    )
      .split(",")
      .filter((x: string): boolean => x.length > 0)
      .map(Number);
    if (process.argv.includes("--seeds") && listed.length > 0) {
      const K: number = layout.anchors.length;
      function describe(t: number[]): string {
        const points = C.resolve(t, layout).input.points;
        return points
          .map((p, j: number): string => {
            const k: number = j < K ? j : K - 2 - (j - K);
            const anchor = layout.anchors[k]!;
            return `${j}=a${k}${anchor.kind}${anchor.kind === "f" ? ":" + (anchor.feature ?? "") : anchor.mid === true ? ":mid" : ""}(${p[0]!.toFixed(1)},${p[1]!.toFixed(1)})`;
          })
          .join(" ");
      }
      for (const s of listed) {
        const d: number = Math.max(
          0,
          Math.min(dense.length - 1, Math.round((s - knots[0]!) / DENSE_MM)),
        );
        const t: number[] = theta(Y, dense[d]!);
        process.stderr.write(
          `held lines at ${s}: ${C.chain(t, layout).fault ?? "admitted"}\n  ${describe(t)}\n`,
        );
        const i: number = train.reduce(
          (b: number, row: IRow, j: number): number =>
            Math.abs(row.s - s) < Math.abs(train[b]!.s - s) ? j : b,
          0,
        );
        const own: number[] = seeds[i]!;
        process.stderr.write(
          `own seed at ${train[i]!.s}: ${C.chain(own, layout).fault ?? "admitted"}\n  ${describe(own)}\n`,
        );
      }
    }
    if (process.argv.includes("--seeds")) {
      const refused: string[] = dense
        .map((b: number[], d: number): string => {
          const fault: string | null = C.chain(theta(Y, b), layout).fault;
          return fault === null
            ? ""
            : (knots[0]! + d * DENSE_MM).toFixed(2) +
                ": " +
                fault.slice(0, 120);
        })
        .filter((x: string): boolean => x.length > 0);
      process.stderr.write(
        "lines held: " +
          refused.length +
          " of " +
          dense.length +
          " stations refused" +
          (refused.length === 0
            ? ""
            : "; first " + refused[0] + "; last " + refused.at(-1)) +
          "\n",
      );
      // And by 5 mm of stations, refused of read, with each band's refusals by kind (the refused arc, or the phases' order), so a refusal
      // is placed where a line is born or fades.
      const bands: Map<number, { refused: number; total: number; kinds: Map<string, number> }> = new Map();
      dense.forEach((b: number[], d: number): void => {
        const key: number = Math.floor((knots[0]! + d * DENSE_MM) / 5) * 5;
        const band = bands.get(key) ?? { refused: 0, total: 0, kinds: new Map<string, number>() };
        ++band.total;
        const fault: string | null = C.chain(theta(Y, b), layout).fault;
        if (fault !== null) {
          ++band.refused;
          const kind: string = fault.startsWith("the points' phases")
            ? "phases"
            : fault.split(":")[0]!;
          band.kinds.set(kind, (band.kinds.get(kind) ?? 0) + 1);
        }
        bands.set(key, band);
      });
      process.stderr.write(
        `lines held by 5 mm: ${[...bands].map(([k, v]): string => `${k}-${k + 5}: ${v.refused}/${v.total}${v.kinds.size === 0 ? "" : ` (${[...v.kinds].map(([a, n]): string => `${a} ${n}`).join(", ")})`}`).join(" | ")}\n`,
      );
      // And by stretch of the path, 100 mm at a time, with each stretch's first fault, so a refusal is placed by region.
      const stretches: Map<
        number,
        { count: number; total: number; first: string }
      > = new Map();
      dense.forEach((b: number[], d: number): void => {
        const s: number = knots[0]! + d * DENSE_MM;
        const key: number = Math.floor(s / 100) * 100;
        const entry = stretches.get(key) ?? { count: 0, total: 0, first: "" };
        entry.total++;
        const fault: string | null = C.chain(theta(Y, b), layout).fault;
        if (fault !== null) {
          entry.count++;
          if (entry.first === "")
            entry.first = s.toFixed(1) + ": " + fault.slice(0, 90);
        }
        stretches.set(key, entry);
      });
      process.stderr.write(
        "lines held by stretch: " +
          [...stretches.entries()]
            .map(
              ([key, e]): string =>
                `${key}-${key + 100}: ${e.count}/${e.total}${e.first === "" ? "" : " (" + e.first + ")"}`,
            )
            .join(" | ") +
          "\n",
      );
    }
    // `--seeds`: each fitting section's own seed against its own section, its largest radial miss: what a start can reach at best there.
    if (process.argv.includes("--seeds"))
      process.stderr.write(
        `own seeds' misfit: ${train
          .map((row: IRow, i: number): string => {
            const r: number[] | null = residual(seeds[i]!, i);
            return `${row.s}:${r === null ? "x" : Math.max(...r.slice(0, samples[i]!.phases.length).map(Math.abs)).toFixed(2)}`;
          })
          .join(" ")}\n`,
      );
    let current: { total: number; residuals: number[][] } | null = cost(Y);
    // A projection of sections' own seeds onto few knots can leave stations whose chain is no conic chain, where features appear and
    // fade along the part. One section's seed held at every knot is the same admissible chain at every station; the joint fit starts from
    // it, sections nearest the middle first, and the admissibility of every station is kept on the way.
    if (current === null && initial === undefined)
      for (const i of train
        .map((_: IRow, i: number): number => i)
        .sort(
          (a: number, b: number): number =>
            Math.abs(a - train.length / 2) - Math.abs(b - train.length / 2),
        )) {
        const flat: number[][] = seeds[i]!.map((value: number): number[] =>
          new Array<number>(M).fill(value),
        );
        const tried: { total: number; residuals: number[][] } | null =
          cost(flat);
        if (tried === null) continue;
        Y = flat;
        current = tried;
        break;
      }
    if (current === null) {
      // `--seeds`: which sections' own seeds and projected seeds are admissible chains, by station, so a refused seed is placed.
      if (process.argv.includes("--seeds")) {
        process.stderr.write(
          "first refused seed: " +
            (train
              .map((row: IRow, i: number): string =>
                C.chain(seeds[i]!, layout).fault === null
                  ? ""
                  : row.s.toFixed(1) +
                    " " +
                    C.chain(seeds[i]!, layout).fault +
                    " values " +
                    seeds[i]!.map((x: number): string => x.toFixed(2)).join(
                      ",",
                    ),
              )
              .find((x: string): boolean => x.length > 0) ?? "none") +
            "\n" +
            "seeds: " +
            train
              .map(
                (row: IRow, i: number): string =>
                  row.s.toFixed(1) +
                  (C.chain(seeds[i]!, layout).fault === null ? "+" : "-") +
                  (C.chain(theta(Y, B[i]!), layout).fault === null ? "+" : "-"),
              )
              .join(" ") +
            "\n",
        );
        // The list above reads only whether each chain is a conic chain, but `cost` refuses a start on every test of `admissible`: a chain at
        // every dense station, its least tangent meeting at or above the margin, and every share inside (0, 1), each raw and as stored. f1's
        // foot end seeded from its stored wall was refused with every chain admitted, so each test is printed for the start that was refused
        // (`projected`, the given start or the projection of the sections' own seeds) and for the flat start the fit falls back on when none
        // is given (one section's seed held at every knot, the middle section's, the first the fallback tries).
        function start(
          label: string,
          values: number[][],
          tried: boolean,
        ): string {
          const rounded: number[][] = stored(values);
          const failing: string[] = [];
          let least: { value: number; at: string } = {
            value: Infinity,
            at: "",
          };
          // The refused readings over every 20 mm of path: how many, and the least meeting among them with its arc and side, so a
          // refusal is placed along the whole part and not only at its first 24 readings.
          const stretches: Map<
            number,
            { count: number; value: number; at: string }
          > = new Map();
          dense.forEach((b: number[], d: number): void => {
            const s: number = knots[0]! + d * DENSE_MM;
            for (const [form, t] of [
              ["raw", theta(values, b)],
              ["stored", theta(rounded, b)],
            ] as const) {
              const fault: string | null = C.chain(t, layout).fault;
              const sides: { arc: number; a: number; b: number }[] =
                meetingSides(t, layout);
              const worst = sides.reduce((x, y) =>
                Math.min(y.a, y.b) < Math.min(x.a, x.b) ? y : x,
              );
              const value: number = Math.min(worst.a, worst.b);
              const side: string = worst.a <= worst.b ? "a" : "b";
              if (value < least.value)
                least = {
                  value,
                  at: `${s.toFixed(2)} ${form} arc ${worst.arc} ${side}`,
                };
              const outside: number[] = shares.filter(
                (f: number): boolean => !(t[f]! > SHARE_ROOM && t[f]! < 1 - SHARE_ROOM),
              );
              if (fault !== null || !(value >= margin) || outside.length > 0) {
                const key: number = Math.floor(s / 20) * 20;
                const stretch = stretches.get(key) ?? {
                  count: 0,
                  value: Infinity,
                  at: "",
                };
                stretch.count += 1;
                if (value < stretch.value)
                  [stretch.value, stretch.at] = [
                    value,
                    `${s.toFixed(2)} ${form} arc ${worst.arc} ${side}`,
                  ];
                stretches.set(key, stretch);
              }
              if (fault !== null || !(value >= margin) || outside.length > 0)
                failing.push(
                  `${s.toFixed(2)} ${form}: ${fault === null ? "" : "chain refused (" + fault.slice(0, 80) + "); "}least meeting ${value.toFixed(4)} at arc ${worst.arc} ${side}${outside.length === 0 ? "" : "; shares outside (0, 1): fields " + outside.join(",")}`,
                );
            }
          });
          return (
            `${label} start${tried ? "" : " (not tried: a start was given)"}: ${failing.length} of ${2 * dense.length} station readings refused under margin ${margin}; least meeting ${least.value.toFixed(4)} at ${least.at}` +
            (stretches.size === 0
              ? ""
              : "\n  refused by 20 mm stretch: " +
                [...stretches.entries()]
                  .sort((x, y): number => x[0] - y[0])
                  .map(
                    ([key, stretch]): string =>
                      `${key}-${key + 20}: ${stretch.count}, least ${stretch.value.toFixed(4)} at ${stretch.at}`,
                  )
                  .join(" | ")) +
            (failing.length === 0
              ? ""
              : "\n  " +
                failing.slice(0, 24).join("\n  ") +
                (failing.length > 24
                  ? `\n  ... ${failing.length - 24} more`
                  : ""))
          );
        }
        const middle: number = train
          .map((_: IRow, i: number): number => i)
          .sort(
            (a: number, b: number): number =>
              Math.abs(a - train.length / 2) - Math.abs(b - train.length / 2),
          )[0]!;
        process.stderr.write(
          start("projected", Y, true) +
            "\n" +
            start(
              "flat (section " + train[middle]!.s.toFixed(1) + ")",
              seeds[middle]!.map((value: number): number[] =>
                new Array<number>(M).fill(value),
              ),
              initial === undefined,
            ) +
            "\n",
        );
      }
      return failed(
        "the projected seed is not an admissible conic chain on every fitting section",
      );
    }

    // `--seeds`: the start's smallest admissibility margins over each 100 mm of path, named by the margin and arc they belong to.
    if (process.argv.includes("--seeds")) {
      const named: Map<number, { value: number; what: string }> = new Map();
      dense.forEach((b: number[], d: number): void => {
        const s: number = knots[0]! + d * DENSE_MM;
        const t: number[] = theta(Y, b);
        const m: number[] | null = margins(t);
        const K: number = C.resolve(t, layout).input.points.length;
        const key: number = Math.floor(s / 100) * 100;
        const entry = named.get(key) ?? { value: Infinity, what: "" };
        if (m === null) {
          entry.value = -Infinity;
          entry.what = `${s.toFixed(1)}: margins not finite`;
        } else
          m.forEach((v: number, j: number): void => {
            if (v >= entry.value) return;
            entry.value = v;
            const L: number = leastMeetings(t, layout).length;
            const name: string =
              j < K
                ? `phase step after point ${j} (rad)`
                : j < K + L
                  ? `least meeting ${j - K} less the margin`
                  : `share field ${shares[Math.floor((j - K - L) / 2)]} ${(j - K - L) % 2 === 0 ? "above 0" : "below 1"}`;
            entry.what = `${s.toFixed(1)}: ${name} = ${v.toExponential(3)}; meeting ${meeting(t).toFixed(3)} against the margin ${margin}`;
          });
        named.set(key, entry);
      });
      process.stderr.write(
        "start's smallest margins by stretch: " +
          [...named.entries()]
            .map(([k, e]): string => `${k}-${k + 100}: ${e.what}`)
            .join(" | ") +
          "\n",
      );
    }
    // Levenberg-Marquardt with a finite-difference section Jacobian chained through the linear station basis.
    const steps: number[] = Array.from(
      { length: F },
      (_: unknown, f: number): number => (units[f] === "mm" ? 1e-4 : 1e-6),
    );
    let lambda: number = 1e-3;
    let iterations: number = 0;
    const refusedSteps: {
      inadmissible: number;
      rounding: number;
      barrier: number;
      residual: number;
      worse: number;
      singular: number;
      where: Map<number, number>;
    } = {
      inadmissible: 0,
      rounding: 0,
      barrier: 0,
      residual: 0,
      worse: 0,
      singular: 0,
      where: new Map(),
    };
    // `--homotopy`: the fit travels from the shape it starts from to the skin along a path of targets (Allgower and Georg), each section's
    // radii blended from the start's own (t = 0) to the observed ones (t = 1) in `HOMOTOPY_STEPS` steps, each step starting from the last
    // solution, so a start the admissible region holds far from the skin is carried to it without a jump across the region's wall.
    const skinRadii: number[][] = samples.map((sample: ISample): number[] => [
      ...sample.radii,
    ]);
    const startRadii: number[][] = samples.map(
      (sample: ISample, i: number): number[] => {
        const section: IAutoMovieViewChain.ISection = C.chain(
          theta(Y, B[i]!),
          layout,
        );
        return sample.phases.map((phi: number, k: number): number =>
          section.fault === null ? Q.radius(section, phi) : skinRadii[i]![k]!,
        );
      },
    );
    const homotopy: number[] = !polish
      ? []
      : process.argv.includes("--homotopy")
        ? Array.from(
            { length: HOMOTOPY_STEPS },
            (_: unknown, k: number): number => (k + 1) / HOMOTOPY_STEPS,
          )
        : [1];
    // `--release`: once the sections are fitted with the feature lines held, one more stage at the skin fits every number together, the
    // lines too, as block coordinate descent ends in a joint step; the lines start where they were drawn and are free to move only as far
    // as the admissible region (and with `--barrier`, its barrier) lets them.
    const stages: { along: number; release: boolean }[] = [
      ...homotopy.map((along: number) => ({ along, release: false })),
      ...(polish && held.size > 0 && process.argv.includes("--release")
        ? [{ along: 1, release: true }]
        : []),
    ];
    for (const { along, release } of stages) {
      if (release) held.clear();
      samples.forEach((sample: ISample, i: number): void => {
        sample.radii = skinRadii[i]!.map(
          (r: number, k: number): number =>
            startRadii[i]![k]! + along * (r - startRadii[i]![k]!),
        );
      });
      if (stages.length > 1) {
        const again: { total: number; residuals: number[][] } | null = cost(Y);
        if (again === null) break;
        current = again;
      } // With `--barrier`, every pass runs at falling barrier weights: the first is a share of the starting misfit spread over the margins,
      // and each next a tenth of the last, so the solution travels inside the admissible region toward the plain least-squares fit.
      const barrierLevels: number[] = [0];
      if (process.argv.includes("--barrier") && current !== null) {
        // The first weight is read from the start's own margins (Nocedal and Wright, ch. 19, on initialising mu): the first barrier term,
        // `mu sum |log m|`, is `BARRIER_SHARE` of the data term. Spread evenly over the number of margins instead, a start near the region's
        // wall at many stations (large `|log m|`) took a barrier many times its misfit and was pushed toward the region's centre: f1's nose
        // went from 1.1 to 5.9 to 11.4 mm at each knot inserted.
        let logs: number = 0;
        for (const b of dense)
          for (const m of margins(theta(Y, b)) ?? [])
            logs += Math.abs(Math.log(m));
        const start: number =
          (BARRIER_SHARE * current.total) / Math.max(logs, 1);
        barrierLevels.splice(
          0,
          1,
          ...Array.from(
            { length: BARRIER_LEVELS },
            (_: unknown, k: number): number => start / 10 ** k,
          ),
          0,
        );
      }
      const passes: number = power > 2 ? 3 : 1;
      for (const level of barrierLevels) {
        const before: number = iterations;
        for (let pass: number = 0; pass < passes; ++pass) {
          if (mu !== level) {
            mu = level;
            const again: { total: number; residuals: number[][] } | null =
              cost(Y);
            if (again === null) break;
            current = again;
            lambda = 1e-3;
          }
          if (pass > 0) {
            // Reweight toward the p-norm (Lawson-style): larger residuals gain weight, pulling the maximum down.
            let peak: number = 0;
            for (const r of current.residuals)
              for (const v of r) peak = Math.max(peak, Math.abs(v));
            for (let i: number = 0; i < train.length; ++i)
              for (let k: number = 0; k < weights[i]!.length; ++k)
                weights[i]![k] =
                  samples[i]!.weights[k]! *
                  Math.max(1e-3, Math.abs(current.residuals[i]![k]!) / peak) **
                    (power - 2);
            current = cost(Y)!;
            lambda = 1e-3;
          }
          for (let round: number = 0; round < 60; ++round) {
            const N: number = F * M;
            const JTJ: number[][] = zeros(N, N);
            const JTr: number[] = new Array<number>(N).fill(0);
            for (let i: number = 0; i < train.length; ++i) {
              const t: number[] = theta(Y, B[i]!);
              const r: number[] = current.residuals[i]!;
              const P: number = r.length;
              const D: number[][] = [];
              for (let f: number = 0; f < F; ++f) {
                const moved: number[] = [...t];
                moved[f]! += steps[f]!;
                const shifted: number[] | null = residual(moved, i);
                D.push(
                  shifted === null
                    ? new Array<number>(P).fill(0)
                    : shifted.map(
                        (v: number, k: number): number =>
                          (v - r[k]!) / steps[f]!,
                      ),
                );
              }
              const w: number[] = weights[i]!;
              const b: number[] = B[i]!;
              for (let f: number = 0; f < F; ++f) {
                const ridge: number = units[f] === "mm" ? 0 : RIDGE * P;
                let gr: number = ridge * (t[f]! - rest(f));
                for (let k: number = 0; k < P; ++k)
                  gr += w[k]! * D[f]![k]! * r[k]!;
                for (let m: number = 0; m < M; ++m)
                  JTr[f * M + m]! += gr * b[m]!;
                for (let g: number = f; g < F; ++g) {
                  let dd: number = g === f ? ridge : 0;
                  for (let k: number = 0; k < P; ++k)
                    dd += w[k]! * D[f]![k]! * D[g]![k]!;
                  if (dd === 0) continue;
                  for (let m: number = 0; m < M; ++m) {
                    if (b[m] === 0) continue;
                    const row: number[] = JTJ[f * M + m]!;
                    for (let n: number = 0; n < M; ++n)
                      row[g * M + n]! += dd * b[m]! * b[n]!;
                  }
                }
              }
            }
            // The barrier's gradient and its Gauss-Newton Hessian, (mu / m^2) dm dm^T, at every station.
            if (mu > 0)
              for (const b of dense) {
                const t: number[] = theta(Y, b);
                const m: number[] | null = margins(t);
                if (m === null) continue;
                const D: number[][] = [];
                for (let f: number = 0; f < F; ++f) {
                  const moved: number[] = [...t];
                  moved[f]! += steps[f]!;
                  const shifted: number[] | null = margins(moved);
                  D.push(
                    shifted === null
                      ? new Array<number>(m.length).fill(0)
                      : shifted.map(
                          (v: number, j: number): number =>
                            (v - m[j]!) / steps[f]!,
                        ),
                  );
                }
                for (let f: number = 0; f < F; ++f) {
                  let gr: number = 0;
                  for (let j: number = 0; j < m.length; ++j)
                    gr -= (mu / m[j]!) * D[f]![j]!;
                  for (let q: number = 0; q < M; ++q)
                    JTr[f * M + q]! += gr * b[q]!;
                  for (let g: number = f; g < F; ++g) {
                    let dd: number = 0;
                    for (let j: number = 0; j < m.length; ++j)
                      dd += (mu / (m[j]! * m[j]!)) * D[f]![j]! * D[g]![j]!;
                    if (dd === 0) continue;
                    for (let q: number = 0; q < M; ++q) {
                      if (b[q] === 0) continue;
                      const row: number[] = JTJ[f * M + q]!;
                      for (let n: number = 0; n < M; ++n)
                        row[g * M + n]! += dd * b[q]! * b[n]!;
                    }
                  }
                }
              }
            for (let a: number = 0; a < N; ++a)
              for (let c: number = 0; c < a; ++c) JTJ[a]![c] = JTJ[c]![a]!;
            function moved(delta: readonly number[]): number[][] {
              return Y.map((field: number[], f: number): number[] =>
                field.map(
                  (y: number, m: number): number => y + delta[f * M + m]!,
                ),
              );
            }
            // The margins a refused trial leaves negative, read from its judgement (`judge`), one per run of neighbouring dense stations
            // at its worst, with its gradient over the knot values: the section numbers' finite difference at the round's point,
            // chained through that station's basis.
            function crossing(after: readonly (number[] | null)[]): ICrossed[] {
              if (after.some((m: number[] | null): boolean => m === null)) return [];
              const out: ICrossed[] = [];
              const J: number = after[0]!.length;
              for (let j: number = 0; j < J; ++j) {
                let worst: number = -1;
                for (let s: number = 0; s <= dense.length; ++s) {
                  const value: number = s < dense.length
                    ? after[s]![j]!
                    : Infinity;
                  if (value < 0 && (worst < 0 || value < after[worst]![j]!)) worst = s;
                  if (!(value < 0) && worst >= 0) {
                    const b: number[] = dense[worst]!;
                    const t: number[] = theta(Y, b);
                    const before: number[] | null = margins(t);
                    if (before === null) return [];
                    const gradient: number[] = new Array<number>(F * M).fill(0);
                    for (let f: number = 0; f < F; ++f) {
                      const shifted: number[] = [...t];
                      shifted[f]! += steps[f]!;
                      const m: number[] | null = margins(shifted);
                      if (m === null) return [];
                      const slope: number = (m[j]! - before[j]!) / steps[f]!;
                      for (let q: number = 0; q < M; ++q) gradient[f * M + q] = slope * b[q]!;
                    }
                    out.push({
                      key: j + "@" + worst,
                      value: before[j]!,
                      after: after[worst]![j]!,
                      gradient,
                    });
                    worst = -1;
                  }
                }
              }
              return out;
            }
            // The trials of this round, by their steps, so the step the search accepts is read back with its residuals.
            const tried: Map<readonly number[], { total: number; residuals: number[][] }> = new Map();
            // The round's point, held for the trials judged against it: `current` is rebound only once the round accepts a step.
            const standing: { total: number; residuals: number[][] } = current;
            const found: IDescended | null = descend({
              normal: JTJ,
              gradient: JTr,
              lambda,
              held: (a: number): boolean => held.has(Math.floor(a / M)),
              current: standing.total,
              singular: (): void => void ++refusedSteps.singular,
              trial: (delta: readonly number[]): ITrial => {
                const next: number[][] = moved(delta);
                const judged: IJudged = judge(next);
                const trial: { total: number; residuals: number[][] } | null = cost(next, judged);
                // `--seeds`: why each trial step is refused, counted by the code path that refuses it (`admissible` at the dense stations,
                // the barrier, a fitting section's residual) or because it does not lower the cost.
                if (trial === null) {
                  if (!judged.admitted) {
                    ++refusedSteps.inadmissible;
                    // Refused only as stored: every raw station admissible, a rounded one not.
                    if (judged.raw) ++refusedSteps.rounding;
                    if (judged.fault >= 0) {
                      const key: number = Math.floor((knots[0]! + judged.fault * DENSE_MM) / 100) * 100;
                      refusedSteps.where.set(key, (refusedSteps.where.get(key) ?? 0) + 1);
                    }
                    return { cost: null, crossed: (): ICrossed[] => crossing(judged.margins) };
                  }
                  if (mu > 0 && barrier(next) === null) ++refusedSteps.barrier;
                  else ++refusedSteps.residual;
                  return { cost: null };
                }
                if (!(trial.total < standing.total)) ++refusedSteps.worse;
                tried.set(delta, trial);
                return { cost: trial.total };
              },
            });
            if (found === null) break;
            // `descend` returns only a step its `trial` judged, and every judged step is recorded.
            const reached: { total: number; residuals: number[][] } | undefined = tried.get(
              found.delta,
            );
            if (reached === undefined) throw new Error("descend accepted a step no trial judged");
            const converged: boolean = (standing.total - found.cost) / standing.total < 1e-6;
            Y = moved(found.delta);
            current = reached;
            lambda = found.lambda;
            ++iterations;
            if (converged) break;
          }
        }
        if (process.argv.includes("--seeds"))
          process.stderr.write(
            `barrier level ${level.toExponential(3)}: ${iterations - before} steps accepted, cost ${current.total.toExponential(4)}\n`,
          );
      }
    }

    if (process.argv.includes("--seeds"))
      process.stderr.write(
        `steps refused: ${refusedSteps.inadmissible} inadmissible at a dense station (${refusedSteps.rounding} of them only as stored; first faulty station by stretch: ${[...refusedSteps.where.entries()].map(([s, c]): string => s + ":" + c).join(" ")}), ${refusedSteps.barrier} by the barrier, ${refusedSteps.residual} by a fitting section's residual, ${refusedSteps.worse} not lowering the cost, ${refusedSteps.singular} singular; ${iterations} accepted; ${held.size} of ${F} fields held\n`,
      );
    // Report at the cut vertices of fitting and withheld sections, and against the chords on an independent phase grid.
    const report: number[] = Array.from(
      { length: REPORT },
      (_: unknown, k: number): number => (2 * Math.PI * (k + 0.5)) / REPORT,
    );
    const evidence: IResult["rows"] = [];
    let chord: number = 0;
    const sums: Record<
      "train" | "held",
      { max: number; sum: number; square: number; n: number }
    > = {
      train: { max: 0, sum: 0, square: 0, n: 0 },
      held: { max: 0, sum: 0, square: 0, n: 0 },
    };
    for (const row of rows) {
      const section: IAutoMovieViewChain.ISection = C.chain(
        theta(Y, basis(row.s)),
        layout,
      );
      let maximum: number = section.fault === null ? 0 : Infinity;
      let worst: number = NaN;
      const into = sums[row.heldout ? "held" : "train"];
      if (section.fault === null) {
        const sample: ISample = vertices(row);
        for (let k: number = 0; k < sample.phases.length; ++k) {
          const e: number =
            Math.abs(Q.radius(section, sample.phases[k]!) - sample.radii[k]!) *
            sample.across[k]!;
          if (e > maximum) worst = sample.phases[k]!;
          maximum = Math.max(maximum, e);
          into.sum += e;
          into.square += e * e;
          ++into.n;
        }
        for (const phi of report)
          chord = Math.max(
            chord,
            Math.abs(Q.radius(section, phi) - C.radius(row.points, phi, folds)),
          );
      }
      into.max = Math.max(into.max, maximum);
      evidence.push({
        s: row.s,
        heldout: row.heldout,
        maximumMm: maximum,
        phase: worst,
        fault: section.fault,
      });
    }
    function summary(v: {
      max: number;
      sum: number;
      square: number;
      n: number;
    }): IError {
      return ({
        maximumMm: v.max,
        meanMm: v.sum / Math.max(1, v.n),
        rmsMm: Math.sqrt(v.square / Math.max(1, v.n)),
      });
    }
    return {
      layout,
      knots: [...knots],
      values: Y,
      training: summary(sums.train),
      heldout: summary(sums.held),
      rows: evidence,
      chordMaximumMm: chord,
      iterations,
      folds: folds.count,
      fault: null,
      milliseconds: performance.now() - started,
    };
  }

  /**
   * A family fitted on half its stations (`fit` with `even`) as a whole family: its knots reflected across its first knot, the median the
   * family is symmetric about, and every field's value carried to its knot's mirror. The natural cubic through even values on symmetric
   * knots is even, so this is the family the half-fit fitted, at every station on either side.
   */
  export function mirror(
    knots: readonly number[],
    values: readonly (readonly number[])[],
  ): { knots: number[]; values: number[][] } {
    const centre: number = knots[0]!;
    return {
      knots: [
        ...knots.slice(1).reverse().map((k: number): number => 2 * centre - k),
        ...knots,
      ],
      values: values.map((field: readonly number[]): number[] => [
        ...field.slice(1).reverse(),
        ...field,
      ]),
    };
  }

  /** Carry a family to another knot vector by reading every field at the new knots; an even family (`fit`) is read whole (`mirror`). */
  export function resample(
    values: readonly (readonly number[])[],
    from: readonly number[],
    to: readonly number[],
    even: boolean = false,
  ): number[][] {
    const whole: { knots: number[]; values: number[][] } = even
      ? mirror(from, values)
      : {
          knots: [...from],
          values: values.map((field: readonly number[]): number[] => [...field]),
        };
    return whole.values.map((field: number[]): number[] => {
      const spline: IAutoMovieNaturalCubicSpline = S.create(whole.knots, field);
      return to.map((s: number): number => S.evaluate(spline, s));
    });
  }

  /** Carry a limb family of the given depth one median level deeper, knot by knot, through `FamilyConicSection.refine`. */
  export function refine(
    values: readonly (readonly number[])[],
    depth: number,
  ): number[][] {
    const M: number = values[0]!.length;
    const columns: number[][] = Array.from(
      { length: M },
      (_: unknown, m: number): number[] =>
        C.refine(
          values.map((field: readonly number[]): number => field[m]!),
          depth,
        ),
    );
    return columns[0]!.map((_: number, f: number): number[] =>
      columns.map((column: number[]): number => column[f]!),
    );
  }

  /**
   * The start's knots placed from the data (Piegl and Tiller, The NURBS Book, 1997, section 9.4.1, approximation to within a specified
   * accuracy: knots are inserted where the curve leaves its data until every point holds). From the domain's two ends, each round projects
   * every field onto the knots by weighted linear least squares (a refused own seed weighs nothing), and checks every `DENSE_MM` station
   * for an admissible chain, raw and as stored, and every admitted own seed for a projection within `SEED_NEAR_MM` of it. In each knot
   * interval that fails, a knot goes in at its worst station: the refused station farthest from the interval's knots first, else the seed
   * farthest from its projection.
   * An interval whose worst station stands within `KNOT_LEAST_MM` of a knot is reported and left, since the seeds there disagree.
   *
   * @param train The fitting sections.
   * @param seeds Their own seeds, headings unwrapped.
   * @param weights Each seed's weight in the projection.
   * @param ends The domain's first and last station.
   * @param layout The layout.
   * @param margin The fit's meeting margin.
   */
  export function adaptiveKnots(
    train: readonly IRow[],
    seeds: readonly (readonly number[])[],
    weights: readonly number[],
    ends: [number, number],
    layout: C.ILayout,
    margin: number,
  ): number[] {
    const units: C.Unit[] = C.units(layout);
    const F: number = units.length;
    const shares: number[] = units
      .map((unit: C.Unit, f: number): number => (unit === "share" ? f : -1))
      .filter((f: number): boolean => f >= 0);
    function rounded(t: number[]): number[] {
      return t.map((y: number, f: number): number =>
        units[f] === "mm"
          ? Math.round(y * 100) / 100
          : Math.round(y * 1e4) / 1e4,
      );
    }
    function least(t: number[]): number {
      const m: number = Math.min(...leastMeetings(t, layout));
      return Number.isFinite(m) ? m : -Infinity;
    }
    // A station's admission and its least meeting less the margin (negative when refused), raw and as stored.
    function score(t: number[]): number {
      const r: number[] = rounded(t);
      if (
        C.chain(t, layout).fault !== null ||
        C.chain(r, layout).fault !== null
      )
        return -Infinity;
      if (
        !shares.every(
          (f: number): boolean =>
            t[f]! > SHARE_ROOM && t[f]! < 1 - SHARE_ROOM && r[f]! > 0 && r[f]! < 1,
        )
      )
        return -Infinity;
      return Math.min(least(t), least(r)) - margin;
    }
    const rays: number[] = Array.from(
      { length: 72 },
      (_: unknown, k: number): number => (2 * Math.PI * k) / 72,
    );
    function apart(a: number[], b: number[]): number {
      const [x, y] = [C.chain(a, layout), C.chain(b, layout)];
      if (x.fault !== null || y.fault !== null) return Infinity;
      return Math.max(
        ...rays.map((phi: number): number =>
          Math.abs(Q.radius(x, phi) - Q.radius(y, phi)),
        ),
      );
    }
    // The own seeds against the same test: how many the fit itself would admit, and their least tangent meetings by stretch.
    {
      const stretches: Map<
        number,
        { n: number; pass: number; chained: number; least: number[] }
      > = new Map();
      train.forEach((row: IRow, i: number): void => {
        const key: number = Math.floor(row.s / 100) * 100;
        const cell = stretches.get(key) ?? {
          n: 0,
          pass: 0,
          chained: 0,
          least: [],
        };
        ++cell.n;
        if (C.chain([...seeds[i]!], layout).fault === null) ++cell.chained;
        const v: number = score([...seeds[i]!]);
        if (v >= 0) ++cell.pass;
        if (Number.isFinite(v)) cell.least.push(v + margin);
        stretches.set(key, cell);
      });
      function median(x: number[]): string {
        return x.length === 0
          ? "-"
          : [...x].sort((a, b) => a - b)[Math.floor(x.length / 2)]!.toFixed(3);
      }
      process.stderr.write(
        `own seeds against the fit's test (chain admitted / meeting margin and stored rounding passed / of; least meeting min and median): ${[
          ...stretches.entries(),
        ]
          .sort((a, b) => a[0] - b[0])
          .map(
            ([k, c]) =>
              `${k}-${k + 100}: ${c.chained}/${c.pass}/${c.n}, ${c.least.length ? Math.min(...c.least).toFixed(3) : "-"} ${median(c.least)}`,
          )
          .join(" | ")}\n`,
      );
    }
    let knots: number[] = [...ends];
    const blocked: Set<number> = new Set();
    for (let round: number = 0; round < 200; ++round) {
      const M: number = knots.length;
      const cardinals: IAutoMovieNaturalCubicSpline[] = knots.map(
        (_: number, m: number): IAutoMovieNaturalCubicSpline =>
          S.create(
            knots,
            knots.map((__: number, k: number): number => (k === m ? 1 : 0)),
          ),
      );
      function basis(s: number): number[] {
        return cardinals.map((spline: IAutoMovieNaturalCubicSpline): number =>
          S.evaluate(spline, s),
        );
      }
      const B: number[][] = train.map((row: IRow): number[] => basis(row.s));
      const gram: number[][] = zeros(M, M);
      B.forEach((b: number[], i: number): void => {
        for (let m: number = 0; m < M; ++m)
          for (let n: number = 0; n < M; ++n)
            gram[m]![n]! += weights[i]! * b[m]! * b[n]!;
      });
      const Y: number[][] = [];
      for (let f: number = 0; f < F; ++f) {
        const right: number[] = new Array<number>(M).fill(0);
        for (let i: number = 0; i < train.length; ++i)
          for (let m: number = 0; m < M; ++m)
            right[m]! += weights[i]! * B[i]![m]! * seeds[i]![f]!;
        const solved: number[] | null = solve(
          gram.map((r: number[]): number[] => [...r]),
          right,
        );
        if (solved === null) {
          process.stderr.write(
            `adaptive knots: the projection is singular at ${M} knots; kept the last that solved\n`,
          );
          return knots.slice(0, -1);
        }
        Y.push(solved);
      }
      function theta(b: number[]): number[] {
        return Y.map((field: number[]): number =>
          field.reduce(
            (sum: number, y: number, m: number): number => sum + y * b[m]!,
            0,
          ),
        );
      }
      // The worst station of each knot interval: refused first, by its least meeting; else the farthest admitted seed past `SEED_NEAR_MM`.
      const worst: Map<number, { s: number; refused: boolean; value: number }> =
        new Map();
      function interval(s: number): number {
        let m: number = 0;
        while (m + 1 < M - 1 && knots[m + 1]! <= s) ++m;
        return m;
      }
      function offer(s: number, refused: boolean, value: number): void {
        const m: number = interval(s);
        const held = worst.get(m);
        if (
          held === undefined ||
          (refused && !held.refused) ||
          (refused === held.refused && value > held.value)
        )
          worst.set(m, { s, refused, value });
      }
      const refusals: Map<number, number> = new Map();
      for (let s: number = ends[0]; s <= ends[1] + 1e-9; s += DENSE_MM) {
        const v: number = score(theta(basis(Math.min(s, ends[1]))));
        if (v < 0) {
          // A refused station's rank is its distance from the nearest knot: a fault has no degree, and inserting at the refused station
          // farthest from the interval's knots divides the refused stretch as bisection would.
          offer(
            s,
            true,
            Math.min(...knots.map((k: number): number => Math.abs(k - s))),
          );
          const key: number = Math.floor(s / 100) * 100;
          refusals.set(key, (refusals.get(key) ?? 0) + 1);
        }
      }
      let farthest: number = 0;
      train.forEach((row: IRow, i: number): void => {
        if (weights[i] === 0) return;
        const d: number = apart(theta(B[i]!), [...seeds[i]!]);
        farthest = Math.max(farthest, Number.isFinite(d) ? d : 0);
        if (d > SEED_NEAR_MM) offer(row.s, false, d);
      });
      // Each interval's worst station, moved onto the nearest fitting section; a knot within `KNOT_LEAST_MM` of another is not inserted.
      const added: number[] = [];
      for (const { s } of worst.values()) {
        const at: number = train.reduce((b: IRow, row: IRow): IRow =>
          Math.abs(row.s - s) < Math.abs(b.s - s) ? row : b,
        ).s;
        if (
          [...knots, ...added].some(
            (k: number): boolean => Math.abs(k - at) < KNOT_LEAST_MM,
          )
        )
          blocked.add(Math.round(s * 4) / 4);
        else added.push(at);
      }
      function byStretch(values: number[]): string {
        const counts: Map<number, number> = new Map();
        for (const v of values)
          counts.set(
            Math.floor(v / 100) * 100,
            (counts.get(Math.floor(v / 100) * 100) ?? 0) + 1,
          );
        return [...counts.entries()]
          .sort((a, b): number => a[0] - b[0])
          .map(([k, n]): string => `${k}-${k + 100}: ${n}`)
          .join(", ");
      }
      process.stderr.write(
        `adaptive knots round ${round}: ${M} knots (${byStretch(knots)}); refused dense stations ${[...refusals.values()].reduce((a, b) => a + b, 0)} (${[
          ...refusals.entries(),
        ]
          .sort((a, b) => a[0] - b[0])
          .map(([k, n]) => `${k}-${k + 100}: ${n}`)
          .join(
            ", ",
          )}); farthest admitted seed ${farthest.toFixed(2)} mm; inserting ${added.length}; blocked ${blocked.size}${
          blocked.size
            ? ` (${[...blocked]
                .sort((a, b) => a - b)
                .slice(0, 30)
                .join(", ")})`
            : ""
        }\n`,
      );
      if (added.length === 0) {
        process.stderr.write(`adaptive knots: ${knots.join(", ")}\n`);
        process.stderr.write(
          `adaptive knots, refused own seeds: ${train
            .map((row: IRow, i: number): string =>
              weights[i] === 0
                ? `${row.s} projected ${score(theta(B[i]!)) >= 0 ? "admitted" : "refused"}`
                : "",
            )
            .filter((x: string): boolean => x.length > 0)
            .join(", ")}\n`,
        );
        return knots;
      }
      knots = [...knots, ...added].sort(
        (a: number, b: number): number => a - b,
      );
    }
    return knots;
  }
  /**
   * The start derived from lines (lofting.md, Defining a family: "A family can be defined by a few view curves", and a groove is "one more
   * longitudinal control curve, an inflection line drawn like the outlines"): each anchor of every section whose own seed the fit admits
   * is read in physical coordinates, its phase about the path, its radius and its tangent's heading from the radial direction, and each
   * arc's shoulder as it stands; each of those numbers is smoothed along the stations as a line by Whittaker's smoother (Eilers, A perfect
   * smoother, Analytical Chemistry 75, 2003), second differences penalised with the weight that halves a wavelength of `FAIR_MM` (the
   * sections' own form scale, along the path too), a refused seed weighing nothing; at any station the field vector is derived from the
   * lines (`FamilyConicSection.fields`). Reports the round trip (each admitted seed derived back from its own anchors) and the derived
   * vector's refusals at every `DENSE_MM` station by stretch.
   */
  export function linesStart(
    train: readonly IRow[],
    seeds: readonly (readonly number[])[],
    layout: C.ILayout,
    margin: number,
    from: number,
    to: number,
  ): { at: (s: number) => number[]; refused: number } {
    const K: number = layout.anchors.length;
    const units: C.Unit[] = C.units(layout);
    const shares: number[] = units
      .map((unit: C.Unit, f: number): number => (unit === "share" ? f : -1))
      .filter((f: number): boolean => f >= 0);
    const anchorFields: number = units.length - (layout.mirror ? K - 1 : K);
    function rounded(t: number[]): number[] {
      return t.map((y: number, f: number): number =>
        units[f] === "mm"
          ? Math.round(y * 100) / 100
          : Math.round(y * 1e4) / 1e4,
      );
    }
    function admitted(t: number[]): boolean {
      const r: number[] = rounded(t);
      if (
        C.chain(t, layout).fault !== null ||
        C.chain(r, layout).fault !== null
      )
        return false;
      if (
        !shares.every(
          (f: number): boolean =>
            t[f]! > SHARE_ROOM && t[f]! < 1 - SHARE_ROOM && r[f]! > 0 && r[f]! < 1,
        )
      )
        return false;
      return (
        Math.min(...leastMeetings(t, layout), ...leastMeetings(r, layout)) >=
        margin
      );
    }
    const weights: number[] = seeds.map((t: readonly number[]): number =>
      admitted([...t]) ? 1 : 0,
    );
    // Each line's samples: per anchor its phase, radius and heading from the radial direction, then every arc's shoulder.
    const samples: number[][] = seeds.map((t: readonly number[]): number[] => {
      const input = C.resolve([...t], layout).input;
      const points: number[][] = input.points as number[][],
        tangents: number[][] = input.tangents as number[][];
      const out: number[] = [];
      for (let k: number = 0; k < K; ++k) {
        const phi: number = Math.atan2(points[k]![1]!, points[k]![0]!);
        const heading: number = Math.atan2(tangents[k]![1]!, tangents[k]![0]!);
        out.push(
          phi,
          Math.hypot(points[k]![0]!, points[k]![1]!),
          Math.atan2(Math.sin(heading - phi), Math.cos(heading - phi)),
        );
      }
      return [...out, ...t.slice(anchorFields)];
    });
    const L: number = samples[0]!.length;
    // Angles unwrapped along the stations, so a line is smoothed on one branch.
    for (let j: number = 0; j < 3 * K; ++j) {
      if (j % 3 === 1) continue;
      for (let i: number = 1; i < samples.length; ++i) {
        while (samples[i]![j]! - samples[i - 1]![j]! > Math.PI)
          samples[i]![j]! -= 2 * Math.PI;
        while (samples[i]![j]! - samples[i - 1]![j]! < -Math.PI)
          samples[i]![j]! += 2 * Math.PI;
      }
    }
    function derive(line: readonly number[]): number[] {
      const found: C.P[] = [],
        heading: C.P[] = [];
      for (let k: number = 0; k < K; ++k) {
        const [phi, r, psi] = [
          line[3 * k]!,
          line[3 * k + 1]!,
          line[3 * k + 2]!,
        ];
        found.push([r * Math.cos(phi), r * Math.sin(phi)]);
        heading.push([Math.cos(phi + psi), Math.sin(phi + psi)]);
      }
      return C.fields(found, heading, line.slice(3 * K), layout);
    }
    // The round trip: an admitted seed derived back from its own anchors.
    let trip: number = 0;
    seeds.forEach((t: readonly number[], i: number): void => {
      if (weights[i] === 0) return;
      const back: number[] = derive(samples[i]!);
      back.forEach((v: number, f: number): void => {
        const d: number =
          units[f] === "angle"
            ? Math.abs(Math.atan2(Math.sin(v - t[f]!), Math.cos(v - t[f]!)))
            : Math.abs(v - t[f]!);
        trip = Math.max(trip, d);
      });
    });
    // Whittaker's smoother over the fitting stations (2 mm apart): lambda = 1 / (2 sin(pi h / FAIR))^4 halves the wavelength FAIR.
    const n: number = train.length;
    const spacing: number = (train[n - 1]!.s - train[0]!.s) / (n - 1);
    const lambda: number =
      1 / (2 * Math.sin((Math.PI * spacing) / C.FAIR_MM)) ** 4;
    const system: number[][] = Array.from(
      { length: n },
      (_: unknown, i: number): number[] => {
        const row: number[] = new Array<number>(n).fill(0);
        row[i] = weights[i]!;
        return row;
      },
    );
    for (let i: number = 1; i + 1 < n; ++i) {
      const d: [number, number, number] = [1, -2, 1];
      for (let a: number = 0; a < 3; ++a)
        for (let b: number = 0; b < 3; ++b)
          system[i - 1 + a]![i - 1 + b]! += lambda * d[a]! * d[b]!;
    }
    const smoothed: number[][] = Array.from(
      { length: L },
      (_: unknown, j: number): number[] =>
        solve(
          system.map((r: number[]): number[] => [...r]),
          samples.map((x: number[], i: number): number => weights[i]! * x[j]!),
        ) ?? samples.map((x: number[]): number => x[j]!),
    );
    const splines = smoothed.map((z: number[]) =>
      S.create(
        train.map((row: IRow): number => row.s),
        z,
      ),
    );
    function at(s: number): number[] {
      return derive(splines.map((spline): number => S.evaluate(spline, s)));
    }
    const refusals: Map<number, number> = new Map();
    let refused: number = 0;
    for (let s: number = from; s <= to + 1e-9; s += DENSE_MM) {
      if (admitted(at(Math.min(s, to)))) continue;
      ++refused;
      refusals.set(
        Math.floor(s / 100) * 100,
        (refusals.get(Math.floor(s / 100) * 100) ?? 0) + 1,
      );
    }
    process.stderr.write(
      `lines start: ${weights.filter((w: number): boolean => w > 0).length} of ${n} own seeds admitted and fitted; round trip within ${trip.toExponential(2)}; smoothing lambda ${lambda.toFixed(2)} at ${spacing.toFixed(2)} mm; refused dense stations ${refused} (${[
        ...refusals.entries(),
      ]
        .sort((a, b) => a[0] - b[0])
        .map(([k, c]) => `${k}-${k + 100}: ${c}`)
        .join(", ")})\n`,
    );
    return { at, refused };
  }

  /**
   * The fitting rows' own seeds, as `fit` reads them (`FamilyConicSection.seedAll` with each row's openings), so a check before a run reads
   * the very starts the run will.
   *
   * @param train The fitting rows, in station order.
   * @param layout The layout.
   * @param margin The least tangent meeting the seeds are read to.
   */
  export function ownSeeds(
    train: readonly IRow[],
    layout: C.ILayout,
    margin: number = ADMISSIBLE_MARGIN,
  ): number[][] {
    return C.seedAll(
      train.map((row: IRow): readonly C.P[] => row.points),
      layout,
      {
        margin,
        openings: train.map(
          (row: IRow): [number, number][] => row.opening ?? [],
        ),
        ...(train[0]?.fairMm === undefined ? {} : { fairMm: train[0].fairMm }),
      },
    );
  }

  /** Each arc's lesser tangent-meeting distance over unit tangents, as a share of its chord, by arc: what `ADMISSIBLE_MARGIN` holds. */
  export function leastMeetings(
    t: readonly number[],
    layout: C.ILayout,
  ): number[] {
    const input = C.resolve([...t], layout).input;
    const points: number[][] = input.points as number[][];
    const tangents: number[][] = input.tangents as number[][];
    return points.map((_: number[], j: number): number => {
      const [p0, p2, t0, t2] = [
        points[j]!,
        points[(j + 1) % points.length]!,
        tangents[j]!,
        tangents[(j + 1) % points.length]!,
      ];
      const [n0, n2]: number[] = [
        Math.hypot(t0[0]!, t0[1]!),
        Math.hypot(t2[0]!, t2[1]!),
      ];
      const [u, w]: number[][] = [
        [t0[0]! / n0, t0[1]! / n0],
        [t2[0]! / n2, t2[1]! / n2],
      ];
      const den: number = u[0]! * w[1]! - u[1]! * w[0]!;
      const d: number[] = [p2[0]! - p0[0]!, p2[1]! - p0[1]!];
      const chord: number = Math.hypot(d[0]!, d[1]!);
      const least: number = Math.min(
        (d[0]! * w[1]! - d[1]! * w[0]!) / den / chord,
        (u[0]! * d[1]! - u[1]! * d[0]!) / den / chord,
      );
      return Number.isFinite(least) ? least : -Infinity;
    });
  }

  /**
   * Both tangent meetings of every arc of a field vector as shares of its chord, the two quantities `leastMeetings` takes the smaller of:
   * `a`, how far ahead of the arc's start its tangent lines meet, and `b`, how far behind its end. For a diagnostic that names which side
   * of which arc holds a start off the margin.
   *
   * @param t A section's field vector.
   * @param layout Its layout.
   */
  export function meetingSides(
    t: readonly number[],
    layout: C.ILayout,
  ): { arc: number; a: number; b: number }[] {
    const input = C.resolve([...t], layout).input;
    const points: number[][] = input.points as number[][];
    const tangents: number[][] = input.tangents as number[][];
    return points.map(
      (_: number[], j: number): { arc: number; a: number; b: number } => {
        const [p0, p2, t0, t2] = [
          points[j]!,
          points[(j + 1) % points.length]!,
          tangents[j]!,
          tangents[(j + 1) % points.length]!,
        ];
        const [n0, n2]: number[] = [
          Math.hypot(t0[0]!, t0[1]!),
          Math.hypot(t2[0]!, t2[1]!),
        ];
        const [u, w]: number[][] = [
          [t0[0]! / n0, t0[1]! / n0],
          [t2[0]! / n2, t2[1]! / n2],
        ];
        const den: number = u[0]! * w[1]! - u[1]! * w[0]!;
        const d: number[] = [p2[0]! - p0[0]!, p2[1]! - p0[1]!];
        const chord: number = Math.hypot(d[0]!, d[1]!);
        const a: number = (d[0]! * w[1]! - d[1]! * w[0]!) / den / chord;
        const b: number = (u[0]! * d[1]! - u[1]! * d[0]!) / den / chord;
        return {
          arc: j,
          a: Number.isFinite(a) ? a : -Infinity,
          b: Number.isFinite(b) ? b : -Infinity,
        };
      },
    );
  }

  /** A family constructed by rule (`construct`), or where it is refused. */
  export interface IConstruction {
    /** The constructed family reported against every observed section, or a result whose fault names the refusal. */
    result: IResult;

    /** Stations whose own constructed section is no admissible chain under the margin. */
    sections: number[];

    /** Why each refused section and the first refused dense stations are refused: the chain's fault, or the arc whose tangent meeting falls under the margin and its share. */
    reasons: string[];

    /** Dense stations, every `DENSE_MM`, where the smoothed family is no admissible chain under the margin. */
    stations: number[];
  }

  /**
   * Construct a family by rule, with no minimisation (a draughtsman's construction): each fitting section's fields read from its own
   * polygon in closed form (`FamilyConicSection.seed`: each anchor at its extreme or the skin's inflection, with its tangent, and each
   * arc's shoulder from the skin point on the arc's median line, `rho = |MS| / |MA|`), then every field carried along the stations by a
   * linear least-squares natural cubic on the given knots, headings unwrapped first. The smoothed family is then held to the same
   * admissibility as a fit, every `DENSE_MM` and as stored; a refused station is reported, not repaired.
   *
   * @param rows Observed sections by increasing station.
   * @param knots Station knots, increasing, covering the rows.
   * @param layout The anchors of every section.
   * @param margin The least share of its chord at which every arc's tangent lines must meet.
   */
  export function construct(
    rows: readonly IRow[],
    knots: readonly number[],
    layout: C.ILayout,
    margin: number = ADMISSIBLE_MARGIN,
  ): IConstruction {
    const started: number = performance.now();
    const units: C.Unit[] = C.units(layout);
    const train: IRow[] = rows.filter((row: IRow): boolean => !row.heldout);
    const own: number[][] = train.map((row: IRow): number[] =>
      C.seed(row.points, layout),
    );
    function lesser(t: number[]): number[] {
      return meetings(t, layout).map((m: { a: number; b: number }): number =>
        Number.isFinite(m.a) && Number.isFinite(m.b)
          ? Math.min(m.a, m.b)
          : -Infinity,
      );
    }
    function holds(t: number[]): boolean {
      return C.chain(t, layout).fault === null && Math.min(...lesser(t)) >= margin;
    }
    const sections: number[] = train
      .filter((_: IRow, i: number): boolean => !holds(own[i]!))
      .map((row: IRow): number => row.s);
    function why(t: number[]): string {
      const fault: string | null = C.chain(t, layout).fault;
      if (fault !== null) return fault;
      const m: number[] = lesser(t);
      const j: number = m.indexOf(Math.min(...m));
      return "arc " + j + " meets at " + m[j]!.toFixed(3);
    }
    const reasons: string[] = train
      .map((row: IRow, i: number): string | null =>
        holds(own[i]!) ? null : "section " + row.s + ": " + why(own[i]!),
      )
      .filter((x: string | null): x is string => x !== null);
    for (let f: number = 0; f < units.length; ++f) {
      if (units[f] !== "angle") continue;
      for (let i: number = 1; i < own.length; ++i) {
        while (own[i]![f]! - own[i - 1]![f]! > Math.PI)
          own[i]![f]! -= 2 * Math.PI;
        while (own[i]![f]! - own[i - 1]![f]! < -Math.PI)
          own[i]![f]! += 2 * Math.PI;
      }
    }
    const M: number = knots.length;
    const cardinals: IAutoMovieNaturalCubicSpline[] = knots.map(
      (_: number, m: number): IAutoMovieNaturalCubicSpline =>
        S.create(
          [...knots],
          knots.map((__: number, k: number): number => (k === m ? 1 : 0)),
        ),
    );
    function basis(s: number): number[] {
      return cardinals.map((c: IAutoMovieNaturalCubicSpline): number =>
        S.evaluate(c, s),
      );
    }
    const B: number[][] = train.map((row: IRow): number[] => basis(row.s));
    const gram: number[][] = zeros(M, M);
    for (const b of B)
      for (let m: number = 0; m < M; ++m)
        for (let n: number = 0; n < M; ++n) gram[m]![n]! += b[m]! * b[n]!;
    const values: number[][] = [];
    for (let f: number = 0; f < units.length; ++f) {
      const right: number[] = new Array<number>(M).fill(0);
      for (let i: number = 0; i < train.length; ++i)
        for (let m: number = 0; m < M; ++m)
          right[m]! += B[i]![m]! * own[i]![f]!;
      const solved: number[] | null = solve(
        gram.map((r: number[]): number[] => [...r]),
        right,
      );
      if (solved === null)
        return {
          result: {
            layout,
            knots: [...knots],
            values: [],
            training: NONE,
            heldout: NONE,
            rows: [],
            chordMaximumMm: Infinity,
            iterations: 0,
            folds: 0,
            fault: "the knot vector is not supported by the observed stations",
            milliseconds: performance.now() - started,
          },
          sections,
          reasons,
          stations: [],
        };
      values.push(solved);
    }
    function stored(y: number, f: number): number {
      return storedOf(y, units[f]!);
    }
    const stations: number[] = [];
    for (let s: number = knots[0]!; s <= knots[M - 1]! + 1e-9; s += DENSE_MM) {
      const b: number[] = basis(Math.min(s, knots[M - 1]!));
      const t: number[] = values.map((field: number[]): number =>
        field.reduce(
          (sum: number, y: number, m: number): number => sum + y * b[m]!,
          0,
        ),
      );
      if (!holds(t) || !holds(t.map(stored))) {
        if (stations.length < 6)
          reasons.push(
            "station " + s + ": " + why(holds(t) ? t.map(stored) : t),
          );
        stations.push(s);
      }
    }
    if (stations.length > 0)
      return {
        result: {
          layout,
          knots: [...knots],
          values,
          training: NONE,
          heldout: NONE,
          rows: [],
          chordMaximumMm: Infinity,
          iterations: 0,
          folds: 0,
          fault:
            "the constructed family is no admissible chain at " +
            stations.length +
            " stations",
          milliseconds: performance.now() - started,
        },
        sections,
        reasons,
        stations,
      };
    return {
      result: fit(rows, knots, layout, 2, values, margin, false),
      sections,
      reasons,
      stations,
    };
  }

  /** Where a stored family's misfit comes from, section by section (`decompose`). */
  export interface IDecomposition {
    /** By observed section, in the order given. */
    rows: {
      /** Station, mm. */
      s: number;

      /** The stored family's largest and mean radial miss at the section's vertices, mm, and the phase of the largest, radians. */
      joint: { maximumMm: number; meanMm: number; phase: number };

      /** The section fitted alone under the same admissibility: the layout's own capacity. Null where no admissible fit was found. */
      alone: { maximumMm: number; meanMm: number; least: number } | null;

      /** The alone fits' values projected onto 1, 2 and 4 times the stored knots and read back at this station: the knots' capacity. */
      longitudinal: {
        maximumMm: number;
        meanMm: number;
        admissible: boolean;
      }[];

      /** Mean radial miss of the stored family at the section's invented points and at its skin points, mm, and the invented points' share of the vertex weight. */
      weighting: { inventedMm: number; skinMm: number; share: number } | null;
    }[];

    /** At every dense station of the stored family, each arc whose tangent-meeting share stands within `slack` of the margin, and each share field within `slack` of its edge. */
    binding: {
      s: number;
      kind: "meeting" | "share";
      index: number;
      value: number;
    }[];
  }

  /**
   * Decompose a stored family's misfit into its sources (Nocedal and Wright's active-set view): what the layout can do on each section
   * alone, what the knots can carry of those per-section fits, which admissibility constraints are active at the stored optimum, and how
   * the misfit splits between invented points and skin.
   *
   * @param rows Observed sections by increasing station.
   * @param stored The stored family's knots and values.
   * @param layout The family's layout.
   * @param margin The admissibility margin it was fitted under.
   * @param invented By row, which of its points are invented (not skin), or null where all are skin.
   */
  export function decompose(
    rows: readonly IRow[],
    stored: {
      knots: readonly number[];
      values: readonly (readonly number[])[];
    },
    layout: C.ILayout,
    margin: number,
    invented: readonly (readonly boolean[] | null)[],
  ): IDecomposition {
    const units: C.Unit[] = C.units(layout);
    function read(
      knots: readonly number[],
      values: readonly (readonly number[])[],
      s: number,
    ): number[] {
      return values.map((field: readonly number[]): number =>
        S.evaluate(
          S.create([...knots], [...field]),
          Math.max(knots[0]!, Math.min(knots.at(-1)!, s)),
        ),
      );
    }
    function misses(t: number[], row: IRow): number[] | null {
      const section: IAutoMovieViewChain.ISection = C.chain(t, layout);
      if (section.fault !== null) return null;
      return row.points.map((p: C.P): number =>
        Math.abs(
          Q.radius(section, Math.atan2(p[1], p[0])) - Math.hypot(p[0], p[1]),
        ),
      );
    }
    function summary(
      e: number[] | null,
    ): { maximumMm: number; meanMm: number } {
      return e === null
        ? { maximumMm: Infinity, meanMm: Infinity }
        : {
            maximumMm: Math.max(...e),
            meanMm:
              e.reduce((a: number, b: number): number => a + b, 0) / e.length,
          };
    }

    // Each section alone: two copies one millimetre apart on their own two knots, so the fit holds one section at every station.
    const alone: (number[] | null)[] = rows.map(
      (row: IRow): number[] | null => {
        const copy: IRow = { ...row, heldout: false };
        const result: IResult = fit(
          [copy, { ...copy, s: row.s + 1 }],
          [row.s, row.s + 1],
          layout,
          2,
          undefined,
          margin,
        );
        return result.fault === null
          ? result.values.map((field: number[]): number => field[0]!)
          : null;
      },
    );
    // Those per-section fields projected onto a knot vector by linear least squares over the sections that have one, headings unwrapped.
    const kept: number[] = rows
      .map((_: IRow, i: number): number => i)
      .filter((i: number): boolean => alone[i] !== null);
    for (let f: number = 0; f < units.length; ++f) {
      if (units[f] !== "angle") continue;
      for (let k: number = 1; k < kept.length; ++k) {
        const previous: number = alone[kept[k - 1]!]![f]!;
        while (alone[kept[k]!]![f]! - previous > Math.PI)
          alone[kept[k]!]![f]! -= 2 * Math.PI;
        while (alone[kept[k]!]![f]! - previous < -Math.PI)
          alone[kept[k]!]![f]! += 2 * Math.PI;
      }
    }
    function project(knots: number[]): number[][] | null {
      const M: number = knots.length;
      const cardinals: IAutoMovieNaturalCubicSpline[] = knots.map(
        (_: number, m: number): IAutoMovieNaturalCubicSpline =>
          S.create(
            knots,
            knots.map((__: number, k: number): number => (k === m ? 1 : 0)),
          ),
      );
      const B: number[][] = kept.map((i: number): number[] =>
        cardinals.map((c: IAutoMovieNaturalCubicSpline): number =>
          S.evaluate(c, rows[i]!.s),
        ),
      );
      const gram: number[][] = zeros(M, M);
      for (const b of B)
        for (let m: number = 0; m < M; ++m)
          for (let n: number = 0; n < M; ++n) gram[m]![n]! += b[m]! * b[n]!;
      const values: number[][] = [];
      for (let f: number = 0; f < units.length; ++f) {
        const right: number[] = new Array<number>(M).fill(0);
        kept.forEach((i: number, k: number): void => {
          for (let m: number = 0; m < M; ++m)
            right[m]! += B[k]![m]! * alone[i]![f]!;
        });
        const solved: number[] | null = solve(
          gram.map((r: number[]): number[] => [...r]),
          right,
        );
        if (solved === null) return null;
        values.push(solved);
      }
      return values;
    }
    function finer(knots: readonly number[]): number[] {
      return knots.flatMap((k: number, i: number): number[] =>
        i === 0 ? [k] : [(knots[i - 1]! + k) / 2, k],
      );
    }
    const vectors: number[][] = [
      [...stored.knots],
      finer(stored.knots),
      finer(finer(stored.knots)),
    ];
    const projected: (number[][] | null)[] = vectors.map(project);

    const out: IDecomposition["rows"] = rows.map(
      (row: IRow, i: number): IDecomposition["rows"][number] => {
        const joint: number[] | null = misses(
          read(stored.knots, stored.values, row.s),
          row,
        );
        const worst: number =
          joint === null ? -1 : joint.indexOf(Math.max(...joint));
        const own: number[] | null =
          alone[i] === null ? null : misses(alone[i]!, row);
        const flags: readonly boolean[] | null = invented[i] ?? null;
        let weighting: IDecomposition["rows"][number]["weighting"] = null;
        if (
          joint !== null &&
          flags !== null &&
          flags.length === row.points.length
        ) {
          const n: number = row.points.length;
          const weight: number[] = row.points.map(
            (p: C.P, k: number): number => {
              const [a, b]: C.P[] = [
                row.points[(k + n - 1) % n]!,
                row.points[(k + 1) % n]!,
              ];
              return (
                (Math.hypot(p[0] - a[0], p[1] - a[1]) +
                  Math.hypot(b[0] - p[0], b[1] - p[1])) /
                2
              );
            },
          );
          function mean(
            missed: readonly number[],
            marks: readonly boolean[],
            pick: boolean,
          ): number {
            const ks: number[] = missed
              .map((_: number, k: number): number => k)
              .filter((k: number): boolean => marks[k] === pick);
            return ks.length === 0
              ? 0
              : ks.reduce(
                  (sum: number, k: number): number => sum + missed[k]!,
                  0,
                ) / ks.length;
          }
          const total: number = weight.reduce(
            (a: number, b: number): number => a + b,
            0,
          );
          weighting = {
            inventedMm: mean(joint, flags, true),
            skinMm: mean(joint, flags, false),
            share:
              weight.reduce(
                (sum: number, w: number, k: number): number =>
                  sum + (flags[k] ? w : 0),
                0,
              ) / total,
          };
        }
        return {
          s: row.s,
          joint: {
            ...summary(joint),
            phase:
              worst < 0
                ? NaN
                : Math.atan2(row.points[worst]![1], row.points[worst]![0]),
          },
          alone:
            own === null
              ? null
              : {
                  ...summary(own),
                  least: Math.min(...leastMeetings(alone[i]!, layout)),
                },
          longitudinal: projected.map(
            (
              values: number[][] | null,
              v: number,
            ): { maximumMm: number; meanMm: number; admissible: boolean } => {
              if (values === null)
                return {
                  maximumMm: Infinity,
                  meanMm: Infinity,
                  admissible: false,
                };
              const t: number[] = read(vectors[v]!, values, row.s);
              const e: number[] | null = misses(t, row);
              return {
                ...summary(e),
                admissible:
                  e !== null && Math.min(...leastMeetings(t, layout)) >= margin,
              };
            },
          ),
          weighting,
        };
      },
    );

    // The constraints active at the stored optimum, every `DENSE_MM` over its knots.
    const slack: number = 0.02;
    const binding: IDecomposition["binding"] = [];
    for (
      let s: number = stored.knots[0]!;
      s <= stored.knots.at(-1)! + 1e-9;
      s += DENSE_MM
    ) {
      const t: number[] = read(stored.knots, stored.values, s);
      leastMeetings(t, layout).forEach((m: number, j: number): void => {
        if (m < margin + slack)
          binding.push({ s, kind: "meeting", index: j, value: m });
      });
      t.forEach((v: number, f: number): void => {
        if (units[f] === "share" && (v < EDGE + slack || v > 1 - EDGE - slack))
          binding.push({ s, kind: "share", index: f, value: v });
      });
    }
    return { rows: out, binding };
  }

  /** An error record for a result that holds no family. */
  const NONE: IError = {
    maximumMm: Infinity,
    meanMm: Infinity,
    rmsMm: Infinity,
  };

  /** A rows-by-columns zero matrix. */
  function zeros(rows: number, columns: number): number[][] {
    return Array.from({ length: rows }, (): number[] =>
      new Array<number>(columns).fill(0),
    );
  }

  /** One round of the fit's step search (`descend`): the Gauss-Newton system at the current point and how a trial is judged. */
  export interface IDescent {
    /** `J^T W J` with its ridge and barrier terms, over the variables. */
    normal: readonly (readonly number[])[];

    /** `J^T W r` with its ridge and barrier terms. */
    gradient: readonly number[];

    /** Marquardt's damping at the round's start. */
    lambda: number;

    /** Whether a variable is held where it stands. */
    held?: (a: number) => boolean;

    /** The cost at the current point. */
    current: number;

    /** A trial step judged: its cost, or null with the constraints it crossed when it is refused. */
    trial: (delta: readonly number[]) => ITrial;

    /** Told when a damped system is not positive definite. */
    singular?: () => void;
  }

  /** A trial step as judged (`IDescent.trial`). */
  export interface ITrial {
    /** Its cost, or null when it is refused. */
    cost: number | null;

    /**
     * For a refused trial, the admissibility constraints it crosses, each with its value before the step (positive inside), after it,
     * and its gradient before it, read from the judgement that refused it; absent or empty when it was refused for another reason.
     */
    crossed?: () => ICrossed[];
  }

  /** A candidate judged at every dense station once (`fit`). */
  interface IJudged {
    /** Admissible raw and as stored. */
    admitted: boolean;

    /** Admissible raw. */
    raw: boolean;

    /** The first dense station whose chain is refused, or -1. */
    fault: number;

    /** Each dense station's raw margins (`margins`), null where a margin is not finite. */
    margins: (number[] | null)[];
  }

  /** A constraint a trial step crosses (`IDescent.crossed`). */
  export interface ICrossed {
    /** Which constraint: the same key for the same constraint in every trial of a round. */
    key: string;

    /** Its value at the current point, positive inside. */
    value: number;

    /** Its value at the trial point, negative once crossed. */
    after: number;

    /** Its gradient at the current point, over the variables. */
    gradient: number[];
  }

  /** The step a round accepts, its cost and the damping the next round starts from. */
  export interface IDescended {
    /** The step. */
    delta: number[];

    /** The cost after it. */
    cost: number;

    /** The damping for the next round. */
    lambda: number;
  }

  /** How far inside the wall a slid step aims for a constraint it approaches from farther in; one nearer is held where it stands (`descend`). */
  export const SLIDE_INSIDE: number = 1e-3;

  /** Second-order corrections a slid step takes at most before the attempt is given up (`descend`). */
  const SLIDE_CORRECTIONS: number = 4;

  /**
   * One round of Levenberg-Marquardt with Marquardt's diagonal scaling: the damped Gauss-Newton step, tried with the damping raised
   * fourfold up to twelve times until a trial is admitted and lowers the cost; the damping then falls threefold. Null when none is.
   *
   * A trial that crosses the admissible region's wall (`ITrial.crossed`) is not only shortened: it slides along the wall. The step is
   * solved again with every constraint it crossed held as an equality, halfway to the wall from far inside and where it stands within
   * `SLIDE_INSIDE` of it (the active-set step;
   * Nocedal and Wright, Numerical Optimization, ch. 16), through the Schur complement of the damped system; a constraint it crosses again,
   * by the wall's curvature, takes the second-order correction (ibid., ch. 15.6), its target lowered by the linearisation's miss, and the
   * newly crossed join the held set. The projected Levenberg-Marquardt method (Kanzow, Yamashita and Fukushima, J. Comput. Appl. Math. 172,
   * 2004, 375-397) projects the free step onto the region instead; it needs a cheap projection, and this region is bounded by margins read
   * through every section's chain at every dense station, so the step holds the crossed margins linearised instead. Only shortened, a step whose direction leaves the region creeps to the wall and stops there for
   * every damping: the face's lips stopped so on a tangent meeting at the mouth's corner, 4e-7 inside its margin, every round after.
   */
  export function descend(d: IDescent): IDescended | null {
    const N: number = d.gradient.length;
    let lambda: number = d.lambda;
    for (let attempt: number = 0; attempt < 12; ++attempt) {
      const A: number[][] = d.normal.map(
        (row: readonly number[], a: number): number[] => {
          const copy: number[] = [...row];
          copy[a] = row[a]! * (1 + lambda) + 1e-12 + (d.held?.(a) === true ? 1e12 : 0);
          return copy;
        },
      );
      const delta: number[] | null = solve(
        A.map((row: number[]): number[] => [...row]),
        Array.from(
          { length: N },
          (_: unknown, a: number): number => -d.gradient[a]!,
        ),
      );
      if (delta === null) d.singular?.();
      else {
        const judged: ITrial = d.trial(delta);
        if (judged.cost !== null && judged.cost < d.current) return { delta, cost: judged.cost, lambda: Math.max(lambda / 3, 1e-9) };
        if (judged.cost === null && judged.crossed !== undefined) {
          const slid: { delta: number[]; cost: number } | null = slide(
            A,
            delta,
            judged.crossed,
            d,
          );
          if (slid !== null) return { ...slid, lambda: Math.max(lambda / 3, 1e-9) };
        }
      }
      lambda *= 4;
    }
    return null;
  }

  /** The step `free` solved again with the constraints it crosses held (`descend`); null when no admitted, cheaper step is found. */
  function slide(A: readonly (readonly number[])[], free: readonly number[], first: () => ICrossed[], d: IDescent): { delta: number[]; cost: number } | null {
    const held: Map<string, { gradient: number[]; target: number }> = new Map();
    // `A^-1 g_i` for each held gradient, read once.
    const solved: Map<string, number[]> = new Map();
    let step: number[] = [...free];
    // The constraints the last refused trial crossed, read from its own judgement.
    let reader: () => ICrossed[] = first;
    for (let correction: number = 0; correction <= SLIDE_CORRECTIONS; ++correction) {
      const crossed: ICrossed[] = reader();
      if (crossed.length === 0) return null;
      for (const c of crossed) {
        const row = held.get(c.key);
        // The linear model's miss at the trial is the curvature's: the next solve aims that much short (the second-order correction).
        if (row !== undefined) row.target -= c.after - (c.value + dot(row.gradient, step));
        else {
          // A constraint far inside is approached halfway; one within `SLIDE_INSIDE` of the wall is held where it stands, so the step runs
          // along the wall. Pushed back to `SLIDE_INSIDE` from the wall, the step paid more than its slide gained near the best point and
          // was refused 0.013 short of it on the made disk.
          const aim: number = c.value < SLIDE_INSIDE
            ? c.value
            : Math.max(c.value / 2, SLIDE_INSIDE);
          held.set(c.key, { gradient: c.gradient, target: aim - c.value });
          const column: number[] | null = solve(
            A.map((r: readonly number[]): number[] => [...r]),
            c.gradient,
          );
          if (column === null) return null;
          solved.set(c.key, column);
        }
      }
      // Minimise the damped model with `G delta = target`: `delta = free - A^-1 G^T nu`, `(G A^-1 G^T) nu = G free - target`. Neighbouring
      // stations hold nearly the same constraint, so the Schur complement takes a ridge of 1e-10 of its mean diagonal.
      const keys: string[] = [...held.keys()];
      const S: number[][] = keys.map((i: string): number[] =>
        keys.map((j: string): number =>
          dot(held.get(i)!.gradient, solved.get(j)!),
        ),
      );
      const ridge: number = 1e-10 * Math.max(1e-300, S.reduce((sum: number, row: number[], i: number): number => sum + row[i]!, 0) / keys.length);
      S.forEach((row: number[], i: number): void => void (row[i]! += ridge));
      const nu: number[] | null = solve(
        S,
        keys.map(
          (key: string): number => dot(held.get(key)!.gradient, free) - held.get(key)!.target,
        ),
      );
      if (nu === null) return null;
      step = free.map((v: number, a: number): number => v - keys.reduce((sum: number, key: string, i: number): number => sum + nu[i]! * solved.get(key)![a]!, 0));
      const judged: ITrial = d.trial(step);
      if (judged.cost !== null) return judged.cost < d.current ? { delta: step, cost: judged.cost } : null;
      if (judged.crossed === undefined) return null;
      reader = judged.crossed;
    }
    return null;
  }

  function dot(a: readonly number[], b: readonly number[]): number {
    let sum: number = 0;
    for (let i: number = 0; i < a.length; ++i) sum += a[i]! * b[i]!;
    return sum;
  }

  /** Solve a symmetric positive-definite system by Cholesky factorisation in place; null when it is not positive definite. */
  export function solve(A: number[][], b: number[]): number[] | null {
    const n: number = b.length;
    for (let j: number = 0; j < n; ++j) {
      const row: number[] = A[j]!;
      let d: number = row[j]!;
      for (let k: number = 0; k < j; ++k) d -= row[k]! * row[k]!;
      if (!(d > 0)) return null;
      const root: number = Math.sqrt(d);
      row[j] = root;
      for (let i: number = j + 1; i < n; ++i) {
        const other: number[] = A[i]!;
        let v: number = other[j]!;
        for (let k: number = 0; k < j; ++k) v -= other[k]! * row[k]!;
        other[j] = v / root;
      }
    }
    const x: number[] = [...b];
    for (let i: number = 0; i < n; ++i) {
      let v: number = x[i]!;
      for (let k: number = 0; k < i; ++k) v -= A[i]![k]! * x[k]!;
      x[i] = v / A[i]![i]!;
    }
    for (let i: number = n - 1; i >= 0; --i) {
      let v: number = x[i]!;
      for (let k: number = i + 1; k < n; ++k) v -= A[k]![i]! * x[k]!;
      x[i] = v / A[i]![i]!;
    }
    return x;
  }
}
