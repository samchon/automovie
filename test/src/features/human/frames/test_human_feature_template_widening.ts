import { AutoMovieHumanFeatureTemplate as T } from "@automovie/human";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * The feature template's four widenings (face-one-shot.md, "Templates: one
 * record, widened") read their made cases, each expectation computed here
 * from its closed form and not from the template's code. Scenarios:
 *
 * 1. A ridge through three landmarks on a quarter circle of radius 30: its
 *    centre line is the natural cubic through them by chord length, solved
 *    here by hand. A point laid 2 mm off that line along the line's own
 *    across direction reads `y = 2`, its arc length from the middle as `x`
 *    (integrated here by Simpson's rule), and the bump's height at `2 / 4`,
 *    at every place along the ridge's plateau.
 * 2. Two half widths, 4 and 8, on a plateau: the points at +2 and -4 read the
 *    same height. The same unequal sides on the bump are refused, since the
 *    bump's bend across its centre line, `-6 h / b^2`, would differ per side.
 * 3. Two equal ridges in a Y, the branch's start on the stem's middle, blend
 *    1 mm: at the junction the union stands `h + k / 6` (the cubic smooth
 *    maximum's overshoot), not `2 h`; along both centre lines it has no step;
 *    a branch listed before the ridge it joins is refused.
 * 4. A ridge of height 1.5 wrapped half round a cylinder of radius 20,
 *    standing on its host: at every interior landmark its crest stands
 *    `R + h` from the axis. Standing on the frame, the same crest at 30
 *    degrees stands `sqrt(R^2 + 2 R h sin 30 + h^2)`, short of it.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Each scenario reads the public template through its exported functions and compares with an independent closed form; a template that measured across from the chord instead of the line, mixed its sides, summed a branch, or let a host-standing height follow the frame is caught.
 */
export function test_human_feature_template_widening(): void {
  // 1. A curved centre line.
  const R: number = 30;
  const quarter: AutoMovieVector3Tuple[] = [0, Math.PI / 4, Math.PI / 2].map(
    (a: number): AutoMovieVector3Tuple => [R * Math.cos(a), R * Math.sin(a), 0],
  );
  const ridge: T.ITemplate = T.curve(quarter, {
    name: "arc",
    class: "pad",
    segment: "made",
    outward: [0, 0, 1],
    half: 4,
    height: 2,
  });
  const spline = naturalThree(quarter);
  const length: number = simpson(spline.speed, 0, 2 * spline.h, 4000);
  TestValidator.predicate(
    "a ridge's along extent is half its line's arc length",
    Math.abs(ridge.extent.along - length / 2) < 1e-6,
  );
  for (const share of [0.45, 0.7, 1, 1.3, 1.55]) {
    const u: number = share * spline.h;
    const tangent: AutoMovieVector3Tuple = spline.tangent(u);
    const across: AutoMovieVector3Tuple = unit(cross([0, 0, 1], tangent));
    const p: AutoMovieVector3Tuple = add(spline.point(u), scale(across, 2));
    const reading: T.IReading = T.read(ridge, p);
    const x: number = simpson(spline.speed, 0, u, 4000) - length / 2;
    TestValidator.predicate(
      `a point 2 mm off the curved line at ${share} reads y = 2 and its arc length`,
      Math.abs(reading.y - 2) < 1e-9 && Math.abs(reading.x - x) < 1e-6,
    );
    TestValidator.predicate(
      `the ridge's height there is the bump's at 2 / 4 (${share})`,
      Math.abs(T.height(ridge, reading.x, reading.y) - 2 * (1 - 0.25) ** 3) <
        1e-12,
    );
  }

  // 2. Two sides.
  const sided: T.ITemplate = {
    name: "sided",
    class: "pad",
    segment: "made",
    centre: [0, 0, 0],
    along: [1, 0, 0],
    across: [0, 1, 0],
    extent: { along: 10, across: 4 },
    sides: [4, 8],
    flat: 0.2,
    height: 1,
  };
  TestValidator.equals(
    "the points at +2 and -4 read the same height",
    T.height(sided, 0, 2),
    T.height(sided, 0, -4),
  );
  TestValidator.predicate(
    "the plateau's height at half a side is its ramp's",
    Math.abs(T.height(sided, 0, 2) - (1 - smoothstep((0.5 - 0.2) / 0.8))) <
      1e-15,
  );
  TestValidator.error("unequal sides on the bump are refused", () =>
    T.height({ ...sided, flat: undefined }, 0, 2),
  );

  // 3. A branch.
  const h: number = 2;
  const k: number = 1;
  const stem: T.ITemplate = T.curve(
    [
      [-20, 0, 0],
      [0, 0, 0],
      [20, 0, 0],
    ],
    {
      name: "stem",
      class: "pad",
      segment: "made",
      outward: [0, 0, 1],
      half: 3,
      height: h,
    },
  );
  const branch: T.ITemplate = {
    ...T.curve(
      [
        [0, 0, 0],
        [10, 10, 0],
        [20, 20, 0],
      ],
      { name: "branch", class: "pad", segment: "made", outward: [0, 0, 1], half: 3, height: h },
    ),
    joins: { template: "stem", end: "start", blend: k },
  };
  TestValidator.predicate(
    "two equal ridges meet at h + k / 6, not 2 h",
    Math.abs(T.union([stem, branch], [0, 0, 0]) - (h + k / 6)) < 1e-12,
  );
  for (const [name, from, to] of [
    ["stem", [-19, 0, 0], [19, 0, 0]],
    ["branch", [0, 0, 0], [19, 19, 0]],
  ] as [string, AutoMovieVector3Tuple, AutoMovieVector3Tuple][]) {
    let jump: number = 0;
    let before: number = T.union([stem, branch], from);
    for (let i: number = 1; i <= 4000; ++i) {
      const here: number = T.union(
        [stem, branch],
        add(from, scale(sub(to, from), i / 4000)),
      );
      jump = Math.max(jump, Math.abs(here - before));
      before = here;
    }
    // Samples under 0.01 mm apart on fields whose slope stays under 1.3 mm per mm read jumps under 0.013; a step of the smooth
    // maximum's own size, k / 6, would read 0.17.
    TestValidator.predicate(
      `the union has no step along the ${name}'s centre line`,
      jump < 0.05,
    );
  }
  TestValidator.error(
    "a branch listed before the ridge it joins is refused",
    () => T.union([branch, stem], [0, 0, 0]),
  );

  // 4. A height standing on the host.
  const radius: number = 20;
  const rise: number = 1.5;
  const half: AutoMovieVector3Tuple[] = Array.from(
    { length: 13 },
    (_: unknown, i: number): AutoMovieVector3Tuple => [
      radius * Math.cos((i * Math.PI) / 12),
      radius * Math.sin((i * Math.PI) / 12),
      0,
    ],
  );
  const wrapped: T.ITemplate = {
    ...T.curve(half, {
      name: "wrapped",
      class: "pad",
      segment: "made",
      outward: [0, 1, 0],
      half: 3,
      height: rise,
    }),
    stands: "host",
  };
  for (let i: number = 1; i < 12; ++i) {
    const q: AutoMovieVector3Tuple = half[i]!;
    const normal: AutoMovieVector3Tuple = unit(q);
    const crest: AutoMovieVector3Tuple = add(
      q,
      scale(T.direction(wrapped, normal), T.union([wrapped], q, normal)),
    );
    TestValidator.predicate(
      `the host-standing crest at ${i * 15} degrees stands R + h from the axis`,
      Math.abs(Math.hypot(crest[0], crest[1]) - (radius + rise)) < 1e-12,
    );
  }
  const framed: T.ITemplate = { ...wrapped, stands: "frame" };
  const q: AutoMovieVector3Tuple = half[2]!;
  const crest: AutoMovieVector3Tuple = add(
    q,
    scale(T.direction(framed), T.union([framed], q)),
  );
  TestValidator.predicate(
    "the frame-standing crest at 30 degrees falls short of R + h",
    Math.abs(
      Math.hypot(crest[0], crest[1]) -
        Math.sqrt(radius ** 2 + 2 * radius * rise * Math.sin(Math.PI / 6) + rise ** 2),
    ) < 1e-12,
  );
  TestValidator.error("a host-standing template needs the host's normal", () =>
    T.direction(wrapped),
  );

  // 5. Sizes that change along the ridge: landmark heights 1, 2, 3 mm and half widths 3, 4, 5 mm at arc lengths 0, 20 and 40 are
  // linear in the arc length, which the natural cubic reproduces exactly, so at `x` from the middle the crest stands `2 + x / 20` and
  // the half width is `4 + x / 20`; on the plateau (`flat` 0.2) a point at half the half width reads the ramp's share at 0.5.
  const varying: T.ITemplate = {
    ...T.curve(
      [
        [-20, 0, 0],
        [0, 0, 0],
        [20, 0, 0],
      ],
      { name: "varying", class: "pad", segment: "made", outward: [0, 0, 1], half: 5, height: 3, flat: 0.2 },
    ),
    varying: {
      heights: [1, 2, 3],
      sides: [
        [3, 3],
        [4, 4],
        [5, 5],
      ],
    },
  };
  for (const x of [-12, -5, 0, 7.5, 12]) {
    const crest: number = 2 + x / 20;
    const half: number = 4 + x / 20;
    TestValidator.predicate(
      `the varying ridge's crest at ${x} stands 2 + x / 20`,
      Math.abs(T.height(varying, x, 0) - crest) < 1e-12,
    );
    TestValidator.predicate(
      `the varying ridge at half its half width at ${x} reads the ramp at 0.5`,
      Math.abs(T.height(varying, x, -half / 2) - crest * (1 - smoothstep((0.5 - 0.2) / 0.8))) < 1e-12,
    );
  }
  TestValidator.error("a varying ridge needs a size at every landmark", () =>
    T.height(
      {
        ...varying,
        varying: { heights: [1, 2], sides: varying.varying!.sides },
      },
      0,
      0,
    ),
  );
}

/*
 * The natural cubic through three landmarks spaced equally by chord `h`, by
 * hand: the end curvatures are zero and the middle one solves `4 h M1 = 6
 * (P2 - 2 P1 + P0) / h`. On interval `i`, `S(t) = P_i + b_i t + M_i t^2 / 2 +
 * (M_{i+1} - M_i) t^3 / (6 h)` with `b_i = (P_{i+1} - P_i) / h - h (2 M_i +
 * M_{i+1}) / 6`.
 */
function naturalThree(p: AutoMovieVector3Tuple[]): {
  h: number;
  point(u: number): AutoMovieVector3Tuple;
  tangent(u: number): AutoMovieVector3Tuple;
  speed(u: number): number;
} {
  const h: number = Math.hypot(...sub(p[1]!, p[0]!));
  const m: AutoMovieVector3Tuple[] = [
    [0, 0, 0],
    scale(add(sub(p[2]!, scale(p[1]!, 2)), p[0]!), 3 / (2 * h * h)),
    [0, 0, 0],
  ];
  const piece = (u: number): [number, number] => {
    const i: number = u < h ? 0 : 1;
    return [i, u - i * h];
  };
  const b = (i: number): AutoMovieVector3Tuple =>
    sub(
      scale(sub(p[i + 1]!, p[i]!), 1 / h),
      scale(add(scale(m[i]!, 2), m[i + 1]!), h / 6),
    );
  const point = (u: number): AutoMovieVector3Tuple => {
    const [i, t] = piece(u);
    return add(
      add(add(p[i]!, scale(b(i), t)), scale(m[i]!, (t * t) / 2)),
      scale(sub(m[i + 1]!, m[i]!), (t * t * t) / (6 * h)),
    );
  };
  const tangent = (u: number): AutoMovieVector3Tuple => {
    const [i, t] = piece(u);
    return add(
      add(b(i), scale(m[i]!, t)),
      scale(sub(m[i + 1]!, m[i]!), (t * t) / (2 * h)),
    );
  };
  return {
    h,
    point,
    tangent,
    speed: (u: number): number => Math.hypot(...tangent(u)),
  };
}

/*
 * Simpson's rule over `n` (even) intervals.
 */
function simpson(f: (x: number) => number, a: number, b: number, n: number): number {
  const w: number = (b - a) / n;
  let sum: number = f(a) + f(b);
  for (let i: number = 1; i < n; ++i) sum += (i % 2 === 1 ? 4 : 2) * f(a + i * w);
  return (sum * w) / 3;
}

function smoothstep(t: number): number {
  return t * t * t * (10 - 15 * t + 6 * t * t);
}

function add(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function sub(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale(a: AutoMovieVector3Tuple, s: number): AutoMovieVector3Tuple {
  return [a[0] * s, a[1] * s, a[2] * s];
}

function cross(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return scale(a, 1 / Math.hypot(a[0], a[1], a[2]));
}
