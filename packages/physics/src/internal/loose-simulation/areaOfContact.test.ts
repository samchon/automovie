import assert from "node:assert/strict";
import { test } from "vitest";

import { areaOfContact } from "./areaOfContact";

/** Independent high-accuracy composite Simpson quadrature of cylinder segment area / depth via y = r * u^2. */
function referenceCylinderArea(radius: number, depth: number): number {
  const capDepth: number = Math.min(depth, radius);
  const uMax: number = Math.sqrt(capDepth / radius);
  const panels: number = 512;
  const h: number = uMax / panels;
  const integrand = (u: number): number => {
    const u2: number = u * u;
    return 4 * radius * radius * u2 * Math.sqrt(2 - u2);
  };
  let capIntegral: number = 0;
  for (let i: number = 0; i < panels; ++i) {
    const a: number = i * h;
    const b: number = (i + 1) * h;
    capIntegral += ((b - a) / 6) * (integrand(a) + 4 * integrand(0.5 * (a + b)) + integrand(b));
  }
  const fullIntegral: number =
    depth > radius ? capIntegral + 2 * radius * (depth - radius) : capIntegral;
  return fullIntegral / depth;
}

test("cylinder and ball contact area and growth remain accurate and positive down to sub-picometre depths without cancellation", (): void => {
  const radius: number = 0.004;
  const edge: number = 0.08;
  // Reproduce the exact shallow grazing depth where atan2(wide, rest) - wide * rest cancels to negative noise.
  const tiny: number = 4.336808689942018e-19;
  const tinyRead = areaOfContact({ edge, round: 0, radius }, tiny);
  const expectedTinyArea: number = (edge / 2) * (4 / 3) * Math.sqrt(2 * radius * tiny);
  const expectedTinyGrowth: number = (edge / 2) * (2 / 3) * Math.sqrt((2 * radius) / tiny);
  assert.ok(tinyRead.area > 0, `expected positive area at tiny depth, got ${tinyRead.area}`);
  assert.ok(tinyRead.growth > 0, `expected positive growth at tiny depth, got ${tinyRead.growth}`);
  assert.ok(
    Math.abs(tinyRead.area - expectedTinyArea) <= 4 * Number.EPSILON * expectedTinyArea,
    `tiny area ${tinyRead.area} vs ${expectedTinyArea}`,
  );
  assert.ok(
    Math.abs(tinyRead.growth - expectedTinyGrowth) <= 4 * Number.EPSILON * expectedTinyGrowth,
    `tiny growth ${tinyRead.growth} vs ${expectedTinyGrowth}`,
  );

  // Check across shallow series, crossover boundary (1/64), mid-radius, exact radius, and deep immersion.
  const ratios: readonly number[] = [
    1e-16,
    1e-12,
    1e-6,
    1e-3,
    1 / 64 - 1e-9,
    1 / 64,
    1 / 64 + 1e-9,
    0.25,
    0.75,
    1,
    1.5,
    10,
  ];
  for (const ratio of ratios) {
    const depth: number = radius * ratio;
    const cyl = areaOfContact({ edge, round: 0, radius }, depth);
    assert.ok(cyl.area > 0 && cyl.growth > 0, `non-positive cylinder result at ratio=${ratio}`);
    if (ratio >= 1e-6) {
      const refArea: number = (edge / 2) * referenceCylinderArea(radius, depth);
      assert.ok(
        Math.abs(cyl.area - refArea) <= 1e-9 * refArea,
        `ratio=${ratio}: area ${cyl.area} vs quadrature ${refArea}`,
      );
    }
    // Verify growth equals d(area)/d(depth) via central difference at every non-seam point.
    if (ratio !== 1) {
      const h: number = depth * 1e-6;
      const numGrowth: number =
        (areaOfContact({ edge, round: 0, radius }, depth + h).area -
          areaOfContact({ edge, round: 0, radius }, depth - h).area) /
        (2 * h);
      assert.ok(
        Math.abs(cyl.growth - numGrowth) <= 1e-5 * cyl.growth,
        `ratio=${ratio}: growth ${cyl.growth} vs finite difference ${numGrowth}`,
      );
    }

    // Verify ball-only contact against exact spherical cap volume / depth and its derivative.
    const ball = areaOfContact({ edge: 0, round: 1, radius }, depth);
    const refBallArea: number = depth < radius
      ? Math.PI * depth * (radius - depth / 3)
      : Math.PI * radius * radius * (1 - radius / (3 * depth));
    const refBallGrowth: number = depth < radius
      ? Math.PI * (radius - (2 * depth) / 3)
      : (Math.PI * radius * radius * radius) / (3 * depth * depth);
    assert.ok(Math.abs(ball.area - refBallArea) <= 4 * Number.EPSILON * refBallArea);
    assert.ok(Math.abs(ball.growth - refBallGrowth) <= 4 * Number.EPSILON * refBallGrowth);
  }

  // Verify dimensional rescaling invariance across length scales.
  for (const scale of [1 / 256, 64]) {
    for (const ratio of [1e-12, 1 / 64, 0.5, 2]) {
      const base = areaOfContact({ edge, round: 0.75, radius }, radius * ratio);
      const scaled = areaOfContact(
        { edge: edge * scale, round: 0.75, radius: radius * scale },
        radius * ratio * scale,
      );
      assert.ok(Math.abs(scaled.area - base.area * scale * scale) <= 8 * Number.EPSILON * scaled.area);
      assert.ok(Math.abs(scaled.growth - base.growth * scale) <= 8 * Number.EPSILON * scaled.growth);
    }
  }
});
