import assert from "node:assert/strict";
import * as path from "node:path";

import { bundleForBrowser } from "../../internal/bundleForBrowser";
import type { IFilmOcclusionReport } from "../../internal/render/IFilmOcclusionReport";
import { runOnSoftwareGpu } from "../../internal/render/runOnSoftwareGpu";

/**
 * Read the film's ambient occlusion back from WebGL2: a bare plane stays lit
 * at three angles and two distances, and the floor beside a cylinder, a
 * corner of two walls and the floor of a drilled hole darken as traced rays
 * say at every size and depth.
 */
export async function test_e2e_film_occlusion(): Promise<void> {
  const script: string = await bundleForBrowser(
    path.resolve(__dirname, "../../internal/render/checkFilmOcclusionWebGL2.ts"),
    "FilmOcclusionFixture",
  );
  await runOnSoftwareGpu([script], async (page): Promise<void> => {
    const report: IFilmOcclusionReport = await page.evaluate<IFilmOcclusionReport>(
      "FilmOcclusionFixture.checkFilmOcclusionWebGL2()",
    );
    assert.equal(report.glErrors, 0);
    assert.equal(report.planes.length, 6);
    for (const { tilt, distance, least } of report.planes)
      assert.ok(least >= 1 - OPEN, `A plane at ${tilt} degrees and ${distance} m darkens itself to ${least}`);

    assert.equal(report.corners.length, 3);
    for (const { distance, error } of report.corners)
      assert.ok(error < DARK, `A corner ${distance} m away is off its traced rays by ${error}`);

    assert.equal(report.holes.length, 4);
    for (const [index, { depth, visible, error }] of report.holes.entries()) {
      assert.ok(error < DARK, `The floor of a hole ${depth} radii deep is off its traced rays by ${error}`);
      assert.ok(
        index === 0 || visible < report.holes[index - 1]!.visible,
        `The floor of a hole ${depth} radii deep is no darker than that of a shallower one`,
      );
    }

    // Each failure beside a cylinder shows the whole table, with the worst pixel of each row.
    const table: string = report.contact.map((row): string => JSON.stringify(row)).join(
      "\n",
    );

    // More steps find the horizon closer, so every pixel comes nearer to the
    // traced rays with each doubling until nobody can see the rest.
    const sizes: ReadonlySet<number> = new Set(
      report.contact.map(({ radius }): number => radius),
    );
    assert.equal(sizes.size, 5);
    for (const radius of sizes) {
      const refined: IFilmOcclusionReport.IContact[] = report.contact.filter(
        (row): boolean => row.radius === radius,
      );
      for (const [index, { steps, excess }] of refined.entries())
        assert.ok(
          index === 0 || excess < Math.max(refined[index - 1]!.excess, INVISIBLE),
          `Beside a cylinder of ${radius} m, ${steps} steps are off by ${excess}, no less than half as many\n${table}`,
        );
      const { excess }: IFilmOcclusionReport.IContact = refined.at(-1)!;
      assert.ok(
        excess <= INVISIBLE,
        `Beside a cylinder of ${radius} m a pixel is off its traced rays by ${excess}\n${table}`,
      );
    }

    // The film's own steps answer for each pixel, and for the mean of the crease
    // and of the open floor, beside a wire as beside a wheel.
    const film: IFilmOcclusionReport.IContact[] = report.contact.filter((
      row,
    ): boolean => row.film);
    assert.equal(film.length, sizes.size);
    for (const { radius, excess, crease, open } of film) {
      assert.ok(
        excess <= INVISIBLE,
        `The film is off its traced rays beside ${radius} m by ${excess}\n${table}`,
      );
      assert.ok(
        Math.abs(crease) <= DARK,
        `The crease beside ${radius} m is off its traced rays by ${crease}\n${table}`,
      );
      assert.ok(
        Math.abs(open) <= OPEN,
        `The open floor beside ${radius} m is off its traced rays by ${open}\n${table}`,
      );
    }
  });
}

/**
 * What the settings of a film that states only its radius promise: how far the
 * visibility may lie from traced rays on average where a surface darkens, and
 * where it lies open. A bare plane is open everywhere.
 */
const DARK: number = 0.05;
const OPEN: number = 0.01;

/** Two of the 255 levels of a picture, which is no visible difference. */
const INVISIBLE: number = 2 / 255;
