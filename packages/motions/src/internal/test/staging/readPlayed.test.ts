import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../statement/ORIGIN";
import { assertInRange } from "./assertInRange";
import { assertNear } from "./assertNear";
import { initialFrames } from "./initialFrames";
import { placeReacher } from "./placeReacher";
import { playActs } from "./playActs";
import { readPlayed } from "./readPlayed";
import { REACHER_HEIGHT } from "./REACHER_HEIGHT";

test.each([8, 16])("Defer sample readers for checks that consume only played timing (%i reads)", (count) => {
  const body = placeReacher({ id: "bar", at: ORIGIN, length: 0.25 });
  const source = playActs({ seconds: 1, gravity: 0, bodies: [body], statements: [] });
  const { motion, report } = source;
  let builds = 0;
  const played = readPlayed({ motion, report, get reader() { ++builds; return source.reader; } });
  for (let i = 0; i < count; ++i)
    for (const { statement, second } of motion.instants)
      if (second !== null) assert.equal(played.second(statement.path.join("/")), second);
  assert.equal(builds, 0);
  const at = { second: 0.5, side: "left", rates: true } as const;
  assert.deepEqual(played.reader.read(at), source.reader.read(at));
  assert.deepEqual(played.frame("bar", "tip", 0.5), source.frame("bar", "tip", 0.5));
  assert.equal(builds, 1);
  const refused = readPlayed({ motion, report, get reader(): never { throw new Error("reader refused"); } });
  assert.throws(() => refused.frame("bar", "tip", 0), /reader refused/);
});

test.each([8, 16])("a play resolves names once across %i samples and keeps unused channels cold", (count) => {
  const body = placeReacher({ id: "bar", at: ORIGIN, length: 0.25, values: { lift: 20 } });
  const source = playActs({ seconds: 1, gravity: 0, bodies: [body], statements: [] });
  const before = source.motion.bodies[0]!;
  const rig = before.rig;
  const seen = { body: 0, site: 0, link: 0, joint: 0, moment: 0 };
  const played = readPlayed({ ...source, motion: {
    ...source.motion,
    instants: source.motion.instants.map(({ statement, ...instant }) => ({
      ...instant, statement: { ...statement, get path() { ++seen.moment; return statement.path; } },
    })),
    bodies: [{ ...before, get id() { ++seen.body; return before.id; }, rig: {
      ...rig,
      rig: { ...rig.rig, sites: rig.rig.sites!.map((site) => ({
        ...site, get id() { ++seen.site; return site.id; },
      })) },
      links: rig.links.map((link) => ({ ...link, get id() { ++seen.link; return link.id; } })),
      coordinates: rig.coordinates.map((coordinate) => ({
        ...coordinate, get of() { ++seen.joint; return coordinate.of; },
      })),
    } }],
  } });
  const setup = { ...seen };
  for (let i = 0; i < count; ++i) assert.equal(played.second("start"), 0);
  const clock = { ...seen };
  for (let i = 0; i < count; ++i) assert.deepEqual(played.frame("bar", null, i / count).position, ORIGIN);
  const roots = { ...seen };
  for (let i = 0; i < count; ++i) {
    const at = i / count;
    assert.deepEqual(played.frame("bar", "tip", at), source.frame("bar", "tip", at));
    assert.equal(played.value("bar", "lift", at), 20);
    assert.equal(played.value("bar", "lift", at, "about"), 20);
  }
  const moment = source.motion.instants.findIndex(({ statement }) => statement.path.join("/") === "start") + 1;
  const cold = { body: 0, site: 0, link: 0, joint: 0, moment: 0 };
  assert.deepEqual({ setup, clock, roots, seen }, {
    setup: cold, clock: { ...cold, moment }, roots: { ...cold, moment, body: 1 },
    seen: { body: 1, site: 1, link: rig.links.findIndex(({ id }) => id === "far") + 1, joint: 3, moment },
  });
  assert.throws(() => played.second("not there"), /has no second/);
  assert.throws(() => played.value("bar", "lift", 0.5, "wrong"), /0 coordinates/);
});

test("read the three joints and frames from one sample per instant and side of each play", (): void => {
  const make = (lift: number) => {
    const body = placeReacher({ id: "bar", at: ORIGIN, length: 0.25, values: { lift } });
    const source = playActs({ seconds: 1, gravity: 0, bodies: [body], statements: [] });
    const initial = initialFrames(body);
    const { y, z } = initial("tip").position;
    const first = lift * Math.PI / 180;
    const last = (lift - 80) * Math.PI / 180;
    assertNear(y, REACHER_HEIGHT + 0.25 * (AutoMovieGeometryMath.sin(first) + AutoMovieGeometryMath.sin(last)), "two bar height", 1e-10);
    assertNear(z, 0.25 * (AutoMovieGeometryMath.cos(first) + AutoMovieGeometryMath.cos(last)), "two bar reach", 1e-10);
    for (const part of [null, "near", "far", "tip"])
      assert.deepEqual(initial(part), source.frame("bar", part, 0));
    const requests: (readonly [number, AutoMovieCompilerSide])[] = [];
    const played = readPlayed({
      ...source,
      reader: {
        batch: (batch) => source.reader.batch(batch),
        read(request) {
          requests.push([request.second, request.side ?? "right"]);
          return source.reader.read(request);
        },
      },
    });
    return { source, played, requests, lift };
  };
  const a = make(10);
  const b = make(30);
  const times = [[1, "left"], [0, "right"], [0.5, "right"], [0.5, "left"], [0, "left"]] as const;
  for (const [second, side] of times)
    for (const { source, played, lift } of [a, b]) {
      const sample = source.reader.read({ second, side });
      const frame = source.pose("bar", sample)("tip");
      assert.deepEqual(played.frame("bar", "tip", second, side), frame);
      assert.equal(played.value("bar", "lift", second, undefined, side), lift);
      assert.throws(() => played.frame("bar", "missing", second, side), /has no missing/);
      assert.deepEqual(played.pose("bar", second, side)("tip"), frame);
    }
  for (const { played, requests } of [a, b]) {
    assert.deepEqual(requests, times);
    assertInRange(played, "bar", 0, 1);
    assert.equal(requests.length, times.length + 200);
  }
});
