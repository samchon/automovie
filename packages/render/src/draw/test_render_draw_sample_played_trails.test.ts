import {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawPlacement,
  AutoMovieRenderInspection,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";
import * as THREE from "three";

import { InspectionScene } from "../../../../tooling/test-runner/src/support/render/InspectionScene";
import { createRecordedFilmSubject } from "../../../../tooling/test-runner/src/support/render/createRecordedFilmSubject";
import { nrows } from "../../../../tooling/test-runner/src/support/render/nrows";

/**
 * A hard cut separates even a persistent object from its previous placement.
 * The two selected paths use one placement per grid time. The draw host
 * restores the exact present frame after sampling and uses its selected marks
 * for the same world bounds. An empty request needs only that final placement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the hard-cut identity, shared placements and settled-frame expectations.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises both the shared public sampler and normal Draw placement on a two-shot scene. Also refuses invalid reach and excess patterns before any placement.
 * @evidence contracts/development/testing.md#independent-expectations Shot A draws hero at x=-1 before output 2 s. Shot B puts the same object at x=1 from 2 s. The independent sensor uses x=2t, so the requested grid gives 3, 4 and 5 metres with no line across the cut. The hand-written seek order includes one shared grid placement per second.
 */
export async function test_render_draw_sample_played_trails(): Promise<void> {
  const { subject, calls } = createRecordedFilmSubject({
    transition: null,
    seekShot: true,
    optics: false,
  });
  const sensor: THREE.Group = new THREE.Group();
  sensor.name = "sensor";
  subject.scene.add(sensor);
  const seek = subject.seek;
  subject.seek = async (seconds: number): Promise<void> => {
    await seek(seconds);
    sensor.position.set(seconds * 2, 0, -5);
  };
  const request = InspectionScene.ask({
    trail: ["hero", "sensor", "hero"],
    reach: 0.5,
    ticks: 2,
    marks: ["trail", "trail/now"],
  });
  const draw = new AutoMovieRenderDrawPlacement("two shots", subject, {
    localClippingEnabled: false,
  });
  const segments = await AutoMovieRenderDraw.samplePlayedTrails(
    "two shots",
    subject,
    request,
    2,
  );
  expectSeeks(calls, [2, 1.5, 2, 2.5]);
  TestValidator.equals(
    "segment identities",
    segments.map(({ path, stationary }) => [path, stationary]),
    [
      ["hero", true],
      ["hero", true],
      ["sensor", true],
      ["sensor", false],
    ],
  );
  TestValidator.predicate(
    "segment clocks",
    nrows(
      segments.map(({ times }) => times),
      [[1.5], [2, 2.5], [1.5], [2, 2.5]],
    ),
  );
  TestValidator.predicate(
    "segment positions",
    nrows(
      segments.map(({ positions }) => positions),
      [
        [-1, 0, -5],
        [1, 0, -5, 1, 0, -5],
        [3, 0, -5],
        [4, 0, -5, 5, 0, -5],
      ],
    ),
  );
  assert.deepEqual(
    AutoMovieRenderInspection.markTrails(segments, 2)
      .filter(({ kind }) => kind === "trail/now")
      .map(({ shape }) => shape),
    [
      { type: "points", points: [1, 0, -5] },
      { type: "points", points: [4, 0, -5] },
    ],
  );
  calls.length = 0;
  const handle = await draw.inspect(request, 2);
  expectSeeks(calls, [2, 1.5, 2, 2.5, 2]);
  assert.equal(sensor.position.x, 4);
  assert.equal(handle.bounds(null)?.max.x, 5);
  draw.restore();

  calls.length = 0;
  const empty = InspectionScene.ask({ trail: [], marks: [] });
  assert.deepEqual(
    await AutoMovieRenderDraw.samplePlayedTrails(
      "two shots",
      subject,
      empty,
      2,
    ),
    [],
  );
  await assert.rejects(
    AutoMovieRenderDraw.samplePlayedTrails(
      "two shots",
      subject,
      { ...request, reach: 0 },
      2,
    ),
    /not positive/u,
  );
  await assert.rejects(
    AutoMovieRenderDraw.samplePlayedTrails(
      "two shots",
      subject,
      { ...request, trail: new Array<string>(17).fill("hero") },
      2,
    ),
    /16 path patterns/u,
  );
  assert.deepEqual(calls, []);
  await draw.inspect(empty, 2);
  expectSeeks(calls, [2]);
  draw.restore();
}

/* Every call is a seek, at the expected seconds within rounding. */
function expectSeeks(
  calls: readonly { name: string; numbers: readonly number[] }[],
  seconds: readonly number[],
): void {
  TestValidator.equals(
    "every placement is a seek",
    calls.map(({ name, numbers }) => [name, numbers.length]),
    seconds.map(() => ["seek", 1]),
  );
  TestValidator.predicate(
    "seek seconds",
    nrows(
      calls.map(({ numbers }) => [...numbers]),
      seconds.map((value: number) => [value]),
    ),
  );
}
