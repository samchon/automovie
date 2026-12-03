import { TestValidator } from "@nestia/e2e";

import { FamilyConicExcursion } from "../../../reference-conics/FamilyConicExcursion";
import { FamilyConicSection } from "../../../reference-conics/FamilyConicSection";

/**
 * A section's readings that stand in a pocket, a concavity at least a set share as deep as its mouth on the section's convex hull, are
 * told from those in a shallower valley (`FamilyConicExcursion.pockets`): a nostril is a pocket of the nose's section, the cutter's skin
 * and no observation of the nose, while the valley beside the nose's flank is the nose's own skin. On f1 the nostrils measure 0.25 to
 * 0.81 and every other concavity of the nose at most 0.17, against the share of 0.2: both sides of that margin are pinned here.
 *
 * Fixture: 360 readings, one a degree, round a circle of radius 10 mm, with four concavities, each read at the share 0.2:
 *
 * - 30 to 40 degrees: the readings fall to radius 4 mm, a notch about 6 mm deep under a mouth of about 1.7 mm.
 * - 60 to 90 degrees: a V whose sides run straight from the circle at 60 and at 90 degrees to a floor point at 75 degrees, 0.17 of the
 *   mouth (the chord from 60 to 90 degrees, 5.18 mm) under that chord: the deepest valley f1's nose has outside its nostrils.
 * - 150 to 210 degrees: a smooth valley, up to 1 mm deep under a mouth of about 10 mm.
 * - 240 to 270 degrees: the same V at 0.25 of its mouth: f1's shallowest nostril.
 *
 * Scenarios:
 *
 * 1. Every reading in the notch and in the V at 0.25 is a pocket's.
 * 2. No reading in the V at 0.17 is, nor in the smooth valley, nor any on the circle away from them.
 * 3. Closed over its pockets (`FamilyConicExcursion.mouthed`), each pocket's reading stands on its own ray on the chord across the
 *    pocket's mouth, from the circle at 29 to 41 degrees and at 240 to 270, and every other reading is kept as it is.
 *
 * @evidence contracts/development/testing.md#behavioral-verification `FamilyConicExcursion.pockets` runs directly on a made polygon of readings round the origin.
 * @evidence contracts/development/testing.md#independent-expectations Each V's depth under its mouth is set exactly by its floor point's distance from the chord, at 0.17 and 0.25 either side of the share; the notch and the smooth valley stand far either side.
 * @evidence contracts/development/common.md#meaningful-documentation The comment states the contract, the fixture and each scenario's expectation.
 */
export function test_recovery_fitting_section_pockets(): void {
  function at(degrees: number, r: number): FamilyConicSection.P {
    const phi: number = (Math.PI * degrees) / 180;
    return [r * Math.cos(phi), r * Math.sin(phi)];
  }
  // A V from the circle at `a` degrees to a floor point under the chord's middle at `share` of the chord, and back to the circle at `b`:
  // the reading on the ray at `degrees` where it meets the V's side.
  function v(a: number, b: number, share: number, degrees: number): FamilyConicSection.P {
    const [A, B]: FamilyConicSection.P[] = [at(a, 10), at(b, 10)];
    const mouth: number = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const middle: FamilyConicSection.P = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const inward: number = Math.hypot(...middle);
    const floor: FamilyConicSection.P = [
      middle[0] - (share * mouth * middle[0]) / inward,
      middle[1] - (share * mouth * middle[1]) / inward,
    ];
    const [p, q]: FamilyConicSection.P[] = degrees <= (a + b) / 2
      ? [A, floor]
      : [floor, B];
    const d: FamilyConicSection.P = at(degrees, 1);
    // The ray t d meets p + u (q - p): solve by cross products.
    const e: FamilyConicSection.P = [q[0] - p[0], q[1] - p[1]];
    const t: number = (p[0] * e[1] - p[1] * e[0]) / (d[0] * e[1] - d[1] * e[0]);
    return [t * d[0], t * d[1]];
  }
  const points: FamilyConicSection.P[] = Array.from(
    { length: 360 },
    (_: unknown, degrees: number): FamilyConicSection.P => {
      if (degrees >= 30 && degrees <= 40) return at(degrees, 4);
      if (degrees > 60 && degrees < 90) return v(60, 90, 0.17, degrees);
      if (degrees > 240 && degrees < 270) return v(240, 270, 0.25, degrees);
      const valley: number =
        degrees > 150 && degrees < 210
          ? Math.sin((Math.PI * (degrees - 150)) / 60)
          : 0;
      return at(degrees, 10 - valley);
    },
  );
  const pocket: boolean[] = FamilyConicExcursion.pockets(points, 0.2);
  function inside(k: number, from: number, to: number): boolean {
    return k > from && k < to;
  }

  // 1.
  TestValidator.predicate(
    "notch and nostril-deep V are pockets",
    pocket.slice(30, 41).every((x: boolean): boolean => x) &&
      pocket.slice(241, 270).every((x: boolean): boolean => x),
  );

  // 2.
  TestValidator.predicate(
    "flank-deep V, valley and circle are not",
    pocket.every(
      (x: boolean, k: number): boolean =>
        !x || (k >= 30 && k <= 40) || inside(k, 240, 270),
    ),
  );

  // 3.
  const closed: FamilyConicSection.P[] = FamilyConicExcursion.mouthed(
    points,
    pocket,
  );
  function mouth(degrees: number, a: number, b: number): number {
    // The ray at `degrees` meets the chord from the circle at `a` to the circle at `b` at this radius.
    const [A, B]: FamilyConicSection.P[] = [at(a, 10), at(b, 10)];
    const d: FamilyConicSection.P = at(degrees, 1);
    const e: FamilyConicSection.P = [B[0] - A[0], B[1] - A[1]];
    return (A[0] * e[1] - A[1] * e[0]) / (d[0] * e[1] - d[1] * e[0]);
  }
  TestValidator.predicate(
    "pockets closed on their mouths, the rest kept",
    closed.every((p: FamilyConicSection.P, k: number): boolean => {
      const phi: number = Math.atan2(p[1], p[0]);
      const along: boolean = Math.abs(Math.atan2(Math.sin(phi - (Math.PI * k) / 180), Math.cos(phi - (Math.PI * k) / 180))) < 1e-9;
      const r: number = Math.hypot(p[0], p[1]);
      if (k >= 30 && k <= 40) return along && Math.abs(r - mouth(k, 29, 41)) < 1e-9;
      if (inside(k, 240, 270)) return along && Math.abs(r - mouth(k, 240, 270)) < 1e-9;
      return p[0] === points[k]![0] && p[1] === points[k]![1];
    }),
  );
}
