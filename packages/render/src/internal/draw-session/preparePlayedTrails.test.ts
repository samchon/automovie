import { nrows, ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawPlacement,
  AutoMovieRenderInspection,
  type IAutoMovieRenderDrawScene,
} from "../../index";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { compileTestProduction } from "../test/engine/compileTestProduction";
import { InspectionScene } from "../test/render/InspectionScene";
import { createRecordedFilmSubject } from "../test/render/createRecordedFilmSubject";

/**
 * A hard cut separates even a persistent object from its previous placement.
 * The two selected paths use one placement per grid time. The draw host
 * restores the exact present frame after sampling and uses its selected marks
 * for the same world bounds. An empty request needs only that final placement.
 *
 */
test("separates a hard cut, restores the present frame and shares one placement per grid time", async (): Promise<void> => {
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
  expectSeeks(calls, [2, 1.5, 2.5]);
  assert.deepEqual(segments.map(({ path, stationary }) => [path, stationary]),
    [
      ["hero", true],
      ["hero", true],
      ["sensor", true],
      ["sensor", false],
    ],
  );
  assert.ok(nrows(
      segments.map(({ times }) => times),
      [[1.5], [2, 2.5], [1.5], [2, 2.5]],
      ulps(4, 4),
    ),
  );
  assert.ok(nrows(
      segments.map(({ positions }) => positions),
      [
        [-1, 0, -5],
        [1, 0, -5, 1, 0, -5],
        [3, 0, -5],
        [4, 0, -5, 5, 0, -5],
      ],
      ulps(5, 2, "single"),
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
  expectSeeks(calls, [2, 1.5, 2.5, 2]);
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
  assert.deepEqual(calls, []);
  await draw.inspect(empty, 2);
  expectSeeks(calls, [2]);
  draw.restore();
});

/*
 * The window of 0.5 s at four ticks a second holds the ticks 1.75 to 2.5 about
 * 2.0625 s and about 2.125 s, and 1.75 to 2.75 about 2.25 s. A picture of
 * another shape projects every sample anew.
 */
test("places only itself and the entering ticks for the next drawn second", async (): Promise<void> => {
  const { subject, calls } = createRecordedFilmSubject({
    transition: null,
    seekShot: true,
    optics: false,
  });
  const request = InspectionScene.ask({ trail: ["hero"], reach: 0.5, ticks: 4 });
  const sample = AutoMovieRenderDraw.prepareTrails("two shots", subject);
  for (const [seconds, seeks] of [
    [2.0625, [2.0625, 1.75, 2, 2.25, 2.5]],
    [2.125, [2.125]],
    [2.25, [2.25, 2.75]],
  ] as const) {
    calls.length = 0;
    const kept = await sample(request, seconds);
    expectSeeks(calls, seeks);
    assert.deepEqual(kept, await AutoMovieRenderDraw.samplePlayedTrails("two shots", subject, request, seconds));
  }
  calls.length = 0;
  subject.width *= 2;
  await sample(request, 2.25);
  expectSeeks(calls, [2.25, 1.75, 2, 2.5, 2.75]);
});

/** Every call is a seek, at the expected seconds within rounding. */
function expectSeeks(
  calls: readonly { name: string; numbers: readonly number[] }[],
  seconds: readonly number[],
): void {
  assert.deepEqual(calls.map(({ name, numbers }) => [name, numbers.length]),
    seconds.map(() => ["seek", 1]),
  );
  assert.ok(nrows(
      calls.map(({ numbers }) => [...numbers]),
      seconds.map((value: number) => [value]),
      ulps(4, 4),
    ),
  );
}

/**
 * Both draw hosts use the authoritative motion-trail sampler. It records the
 * real played clock and every channel registered for the path. A changed
 * support ends a segment. A subject without a source still gives the clock and
 * the projection. Authored breaks split played samples and explicit same-entry
 * continuity can preserve a measured supported origin across a remount.
 *
 */
test("records the played clock and what the owners read of the placed object", async (): Promise<void> => {
  const { subject: stock, calls } = createRecordedFilmSubject({
    transition: null,
    seekShot: true,
    optics: false,
  });
  const hero = stock.scene.getObjectByName("hero")!;
  const deck = new THREE.Group();
  deck.name = "deck";
  const socket = new THREE.Object3D();
  const anchor: IAutoMovieVector3 = { x: 0.2, y: 0, z: 0.15 };
  socket.position.set(anchor.x, anchor.y, anchor.z);
  deck.add(socket);
  stock.scene.add(deck);
  const detached = new THREE.Group();
  detached.name = "detached";
  const seek = stock.seek;
  let reads: number = 0;
  const subject: IAutoMovieRenderDrawScene<never> = {
    ...stock,
    seek: async (seconds: number): Promise<void> => {
      await seek(seconds);
      hero.position.set(seconds, 0.2, -5);
      hero.rotation.y = Math.PI / 6;
      deck.position.set(-1 + seconds / 4, 0, 0.2);
      deck.rotation.y = seconds / 4;
      stock.camera.position.copy(hero.position).add(new THREE.Vector3(0, 2, 4));
      stock.camera.lookAt(hero.position);
    },
    motionTrails: {
      channels: [
        {
          owner: "the cycle",
          path: "hero",
          id: "phase",
          label: "Phase",
          unit: "cycle",
          type: "scalar",
          read: ({ time }): number | null =>
            time.shot!.time === 0 ? null : time.shot!.time / 10,
        },
        {
          owner: "the body",
          path: "hero",
          id: "forward",
          label: "Forward",
          unit: "1",
          type: "vector",
          space: "world",
          read: ({ object }): IAutoMovieVector3 =>
            new THREE.Vector3(0, 0, 1).transformDirection(object.matrixWorld),
        },
        {
          owner: "a check",
          path: "deck",
          id: "phase",
          label: "Of another object",
          unit: "1",
          type: "scalar",
          read: (): never => {
            throw new Error("the deck is not selected");
          },
        },
      ],
      continuity(sample) {
        reads++;
        assert.strictEqual(sample.object, hero);
        return {
          segment: "walk",
          support: {
            socket,
            support: sample.time.filmTime <= 2 ? deck : detached,
            anchor,
          },
        };
      },
    },
  };
  const request = InspectionScene.ask({
    trail: ["hero"],
    marks: ["trail"],
    reach: 0.5,
    ticks: 2,
  });
  const trails = await AutoMovieRenderDraw.samplePlayedTrails(
    "two shots",
    subject,
    request,
    2,
  );
  assert.equal(reads, 3);
  assert.deepEqual(
    trails.map(({ times }) => times),
    [[1.5], [2], [2.5]],
  );
  assert.deepEqual(
    trails.map(({ positions }) => positions),
    [
      [1.5, 0.2, -5],
      [2, 0.2, -5],
      [2.5, 0.2, -5],
    ],
  );
  const sampled = trails.flatMap(({ samples }) => samples!);
  assert.deepEqual(
    sampled.map(({ time, entry }) => [time.outputFrame, entry, time.shot]),
    [
      [36, 0, { path: "shot:a", time: 2.5 }],
      [48, 1, { path: "shot:b", time: 0 }],
      [60, 1, { path: "shot:b", time: 0.5 }],
    ],
  );
  for (const element of sampled) {
    assert.equal(element.projection.status, "in-frame");
    if (element.projection.status === "in-frame") {
      assertNear(element.projection.ndc.x, 0);
      assertNear(element.projection.ndc.y, 0);
    }
  }
  // The second trail is the one sample whose phase its owner does not know. The
  // third rests on a support that is not in the scene, so nothing is measured.
  assert.deepEqual(
    trails.map(({ channels }) => channels.map(({ id }) => id)),
    [
      ["phase", "forward", "support", "support.place", "support.gap", "support.slip"],
      ["forward", "support", "support.place", "support.gap", "support.slip"],
      ["phase", "forward", "support"],
    ],
  );
  const resting = trails[1]!.channels;
  assert.deepEqual(resting[1]?.values, ["deck"]);
  assert(resting[2]?.type === "vector" && resting[2].unit === "m");
  assertNear(resting[2].values[0]?.x, anchor.x);
  assertNear(resting[2].values[0]?.y, anchor.y);
  assertNear(resting[2].values[0]?.z, anchor.z);
  assert(resting[3]?.type === "scalar" && resting[4]?.type === "scalar");
  assertNear(resting[3].values[0] ?? undefined, 0);
  assertNear(resting[4].values[0] ?? undefined, 0);
  assert.deepEqual(trails[2]!.channels[2]?.values, ["not found"]);
  assert.deepEqual(trails[0]?.channels[0], {
    type: "scalar",
    id: "phase",
    label: "Phase",
    unit: "cycle",
    values: [0.25],
  });
  for (const { channels } of trails) {
    const forward = channels.find(({ id }) => id === "forward");
    assert(forward?.type === "vector" && forward.space === "world");
    assertNear(forward.values[0]?.x, 0.5);
    assertNear(forward.values[0]?.z, Math.sqrt(3) / 2);
  }

  calls.length = 0;
  assert.deepEqual(
    await AutoMovieRenderDraw.samplePlayedTrails(
      "two shots",
      subject,
      { ...request, trail: [] },
      2,
    ),
    [],
  );
  assert.equal(reads, 3);
  assert.equal(calls.length, 0);
  const sourceless: IAutoMovieRenderDrawScene<never> = {
    ...stock,
    seek: subject.seek,
  };
  const earlier = await AutoMovieRenderDraw.samplePlayedTrails(
    "two shots",
    sourceless,
    request,
    2,
  );
  // A thing nobody registered anything for still has its clock and projection.
  assert.deepEqual(earlier.map(({ channels }) => channels), [[], []]);
  assert.deepEqual(earlier.flatMap(({ samples }) => samples), sampled);
  const faults = (): string[] =>
    readDrawFaults(subject.scene).map(({ message }): string => message);
  await AutoMovieRenderDraw.samplePlayedTrails(
      "two shots",
      {
        ...subject,
        motionTrails: {
          channels: [0, 1].map(() => subject.motionTrails!.channels![0]!),
        },
      },
      request,
      2,
  );
  assert.match(faults().join(), /^The trail channel "phase" of "hero" is registered by the cycle and by the cycle[^"]*$/u);
  await AutoMovieRenderDraw.samplePlayedTrails(
      "two shots",
      {
        ...subject,
        motionTrails: {
          ...subject.motionTrails!,
          channels: [{ ...subject.motionTrails!.channels![0]!, id: "support" }],
        },
      },
      request,
      2,
  );
  assert.match(faults().join(), /^The trail channel "support" of "hero" is registered by the cycle and by the bound support[^"]*$/u);
  await checkAuthoredBoundaries();
});

function assertNear(actual: number | undefined, expected: number): void {
  assert(actual !== undefined && Math.abs(actual - expected) < 1e-10);
}

/** Check break and remount on the same admitted clock without further seeks. */
async function checkAuthoredBoundaries(): Promise<void> {
  type ICase =
    | "permitted"
    | "unproven"
    | "different-token"
    | "unsupported-anchor"
    | "different-support"
    | "missing"
    | "teleport"
    | "cut";
  const grid = [0, 0.25, 0.5, 0.75, 1];
  const ordinaryGap = [
    [0, 0.25],
    [0.5, 0.75, 1],
  ];
  assert.ok(nrows(await observe("permitted"), [grid], ulps(4, 4)),
  );
  assert.ok(nrows(await observe("unproven"), ordinaryGap, ulps(4, 4)),
  );
  assert.ok(nrows(await observe("different-token"), ordinaryGap, ulps(4, 4)),
  );
  assert.ok(nrows(await observe("unsupported-anchor"), ordinaryGap, ulps(4, 4)),
  );
  assert.ok(nrows(await observe("different-support"), ordinaryGap, ulps(4, 4)),
  );
  assert.ok(nrows(await observe("missing"), [[0], [0.5, 0.75, 1]], ulps(4, 4)),
  );
  assert.ok(nrows(await observe("teleport"), [
      [0, 0.25, 0.5],
      [0.75, 1],
    ], ulps(4, 4)),
  );
  assert.ok(nrows(await observe("cut"), [[1.75], [2, 2.25]], ulps(4, 4)),
  );

  async function observe(fixture: ICase): Promise<number[][]> {
    const { subject: stock, calls } = createRecordedFilmSubject({
      transition: null,
      seekShot: true,
      optics: false,
    });
    const prior = stock.scene.getObjectByName("hero")!;
    const replacement = prior.clone();
    const deck = new THREE.Group();
    const otherDeck = new THREE.Group();
    deck.name = "deck";
    otherDeck.name = "other-deck";
    deck.position.set(0, 0, -5);
    otherDeck.position.set(0, 0, -5);
    const socket = new THREE.Object3D();
    deck.add(socket);
    stock.scene.add(deck, otherDeck);
    const token = Object.freeze({ role: "hero" });
    const otherToken = Object.freeze({ role: "hero" });
    const anchor = { x: 0, y: 0, z: 0 };
    const originChanged = { x: 0.5, y: 0, z: 0 };
    const cut = fixture === "cut";
    const request = InspectionScene.ask({
      trail: ["hero"],
      reach: cut ? 0.25 : 0.5,
      ticks: 4,
    });
    const subject: IAutoMovieRenderDrawScene<never> = {
      ...stock,
      ...(fixture === "teleport"
        ? {
            trailDiscontinuities: [{ shot: "shot:a", seconds: 1.625 }],
            // The film service tells a declared break only of a film that it prepared.
            production: compileTestProduction([
              { shot: "shot:a", start: 1, duration: 2 },
              { shot: "shot:b", duration: 4 },
            ]),
          }
        : {}),
      async seek(seconds): Promise<void> {
        await stock.seek(seconds);
        stock.scene.remove(prior, replacement);
        if (fixture === "missing" && seconds === 0.25) return;
        const actor =
          fixture === "teleport" || seconds < (cut ? 2 : 0.5)
            ? prior
            : replacement;
        actor.position.set(
          fixture === "teleport" && seconds >= 0.75 ? 3 : 0,
          0,
          -5,
        );
        stock.scene.add(actor);
      },
      motionTrails: {
        continuity({ object }) {
          return {
            ...(fixture === "unproven"
              ? {}
              : {
                  compatibleRemount:
                    fixture === "different-token" && object === replacement
                      ? otherToken
                      : token,
                }),
            support: {
              socket,
              support:
                fixture === "different-support" && object === replacement
                  ? otherDeck
                  : deck,
              anchor:
                fixture === "unsupported-anchor" && object === replacement
                  ? originChanged
                  : anchor,
            },
          };
        },
      },
    };
    const at = cut ? 2 : 0.5;
    const trails = await AutoMovieRenderDraw.samplePlayedTrails(
      "two shots",
      subject,
      request,
      at,
    );
    assert.deepEqual(
      calls
        .filter(({ name }) => name === "seek")
        .map(({ numbers }) => numbers[0]),
      cut ? [2, 1.75, 2.25] : [0.5, 0, 0.25, 0.75, 1],
    );
    assert(
      trails.every(
        (trail) => trail.times.length === trail.samples?.length,
      ),
    );
    return trails.map((trail) => trail.times);
  }
}
