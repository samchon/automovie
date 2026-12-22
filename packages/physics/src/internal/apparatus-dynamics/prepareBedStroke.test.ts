import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsApparatusOperations as Apparatus } from "../../operations/AutoMoviePhysicsApparatusOperations";
import type { IBedSpringLoad } from "./IBedSpringLoad";
import { LEG_EXTENSION } from "./LEG_EXTENSION";
import { prepareBedContact } from "./prepareBedContact";
import { prepareBedStroke } from "./prepareBedStroke";
import { restBedDepth } from "./restBedDepth";

const g: number = Gravity.STANDARD;
const loads: readonly IBedSpringLoad[] = [
  { mass: 50, linear: 4000, cubic: 3000 },
  { mass: 70, linear: 5000, cubic: 9000 },
  { mass: 90, linear: 7000, cubic: 0 },
];

test("a contact that leaves faster than it came is paid for by the legs", () => {
  for (const load of loads)
    for (const [before, after] of [[2.5, 3.5], [4, 4.6], [3, 3]] as const) {
      const passive: number = prepareBedContact(load, before).duration + prepareBedContact(load, after).duration;
      const stroke = prepareBedStroke(load, { depth: 0, speed: before }, { depth: 0, speed: -after },
        LEG_EXTENSION, { crouch: 0, duration: passive })!;
      const met = stroke.at(0), left = stroke.at(stroke.duration);
      assert.equal(met.crouch, stroke.crouch);
      assert.ok(nclose(met.bed.speed ** 2, before ** 2 + 2 * g * stroke.crouch, 1e-9));
      assert.ok(nclose(left.bed.depth, 0, 1e-6) && nclose(left.bed.speed, -after, 1e-5));
      assert.equal(left.crouch, 0);
      if (before === after) assert.ok(nclose(stroke.crouch, 0, 1e-6) && nclose(stroke.duration, passive, 1e-6));
      else assert.ok(stroke.crouch > 0 && stroke.crouch < 0.4);
    }
});

test("a bout rises, builds up and comes to rest without a jump of the mass, the legs or the bed", () => {
  for (const load of loads) {
    const bout = Apparatus.prepareBedBout({ load, push: 0.3, keep: 0.7, apex: 0.7, count: 5 })!;
    assert.deepEqual(bout.flights.map(({ height }) => Math.round(height * 1e6) / 1e6), [0.3, 0.51, 0.657, 0.7, 0.7]);
    // The legs add less at each contact, and nothing between equal flights.
    const [dip, ...rest] = bout.crouches;
    const landing: number = rest.pop()!;
    assert.ok(dip! > 0 && dip! < 0.4 && landing > dip! && landing < 0.5);
    for (let i: number = 1; i < rest.length; ++i) assert.ok(rest[i]! < rest[i - 1]!);
    assert.ok(nclose(rest.at(-1)!, 0, 1e-6));

    const h: number = 1e-5;
    const ends: number[] = [0, bout.duration, ...bout.flights.flatMap(({ takeoff, touchdown }) => [takeoff, touchdown])];
    for (const second of ends) {
      const before = bout.at(second - h), after = bout.at(second + h);
      assert.ok(nclose(before.drop, after.drop, 1e-3) && nclose(before.fall, after.fall, 1e-2));
      assert.ok(nclose(before.crouch, after.crouch, 1e-3) && nclose(before.bed.depth, after.bed.depth, 1e-3));
    }
    for (const second of [0, bout.duration]) {
      const { drop, fall, crouch, bed } = bout.at(second);
      assert.ok(nclose(drop, restBedDepth(load), 1e-6) && nclose(fall, 0, 1e-6) && nclose(crouch, 0, 1e-9));
      assert.ok(nclose(bed.depth, drop, 1e-9));
    }
    for (const { apex, height } of bout.flights) assert.ok(nclose(bout.at(apex).drop, -height, 1e-12));

    // Weight and the bed's force alone move the mass centre, at every instant.
    for (let second: number = 0.0137; second < bout.duration; second += 0.0531) {
      if (ends.some((end) => Math.abs(end - second) < 1e-3)) continue;
      const { bed, drop, crouch } = bout.at(second);
      const step: number = 1e-4;
      const pull: number = (bout.at(second + step).fall - bout.at(second - step).fall) / (2 * step);
      const push: number = (bed.depth * (load.linear + load.cubic * bed.depth ** 2)) / load.mass;
      assert.ok(nclose(pull, g - push, 2e-2));
      if (bed.depth > 0) assert.ok(nclose(drop, bed.depth + crouch, 1e-12));
    }
  }
});
