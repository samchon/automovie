import { nclose } from "@automovie/config";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CLEARANCE_ROUNDS } from "../pose-clearance/HUMAN_CLEARANCE_ROUNDS";
import { projectPickUpApproach } from "./projectPickUpApproach";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("a free wrist shares clearance with swivel and twist at a constrained key", () => {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  const angle: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180;
  function score(turn: number, roll: number, at: IAutoMovieVector3): number {
    return Math.max(0, 9 - at.x / h - (turn - roll) / angle);
  }
  function admit(turn: number, roll: number, at: IAutoMovieVector3): number[] | undefined {
    if (score(turn, roll, at) > 0 || at.x > 4 * h) return undefined;
    return [turn / angle, -roll / angle, at.x / h, at.y, at.z];
  }
  assert.equal(projectPickUpApproach(origin, 0.04, 0, false, score, admit), undefined);
  const placed = projectPickUpApproach(origin, 0.04, 0, true, score, admit);
  assert.ok(placed);
  // The plane normal in refinement units is (1, -1, 1). Moving one
  // unit beyond its projection adds 1/sqrt(3) on each active axis.
  for (const axis of placed.slice(0, 3))
    assert.ok(nclose(axis, 3 + 1 / Math.sqrt(3), 1e-12));
  assert.deepEqual(placed.slice(3), [0, 0]);
});

test("a change of active pair and a failed rate constraint retain earlier clearance", () => {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  function collision(_turn: number, _roll: number, at: IAutoMovieVector3): number {
    return Math.max(0, 8 - at.x / h, 4 - at.y / h);
  }
  // The previous key sits six units farther along z and admits three
  // units of travel before impact. The first clear pose is still too fast.
  function speed(_turn: number, _roll: number, at: IAutoMovieVector3): number {
    return Math.max(0, Math.abs(6 - at.z / h) - 3);
  }
  const attempts: IAutoMovieVector3[] = [];
  function admit(turn: number, roll: number, at: IAutoMovieVector3): IAutoMovieVector3 | undefined {
    attempts.push(at);
    if (collision(turn, roll, at) > 0 || speed(turn, roll, at) > 0) return undefined;
    return at;
  }
  const result = projectPickUpApproach(origin, 0.04, 0, true, collision, admit, speed);
  assert.ok(result);
  assert.ok(attempts[0]!.z < 3 * h);
  assert.ok(result.x >= 8 * h && result.y >= 4 * h);
  assert.ok(result.z >= 3 * h && result.z <= 9 * h);
});

test("a blocked flat region and a rejected replay both refuse a projection", () => {
  assert.equal(projectPickUpApproach(origin, 0.04, 0, true, () => 1, () => true), undefined);
  assert.equal(projectPickUpApproach(origin, 0.04, 0, true, () => 0, () => undefined), undefined);
});

test("a projection can stop between a collision and a nearby travel or playback limit", () => {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  for (const delayed of [false, true]) {
    let submissions: number = 0;
    function limit(_turn: number, _roll: number, point: IAutoMovieVector3): number {
      return Math.max(0, point.x / h - 4.4);
    }
    function local(turn: number, roll: number, point: IAutoMovieVector3): number {
      return Math.max(0, 4 - point.x / h, delayed ? 0 : limit(turn, roll, point));
    }
    function admit(turn: number, roll: number, point: IAutoMovieVector3): number | undefined {
      ++submissions;
      return point.x >= 4 * h && limit(turn, roll, point) === 0 ? point.x / h : undefined;
    }
    const fitted: number | undefined = projectPickUpApproach(
      origin, 0.04, 0, delayed, local, admit, delayed ? limit : undefined,
    );
    // The first two full steps land at 5 and 3.25. The midpoint is 4.125.
    assert.ok(fitted !== undefined && nclose(fitted, 4.125, 1e-12));
    assert.equal(submissions, delayed ? 2 : 1);
  }
});

test("a closed gap stays refused within the original projection budget", () => {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  let probes: number = 0;
  let submissions: number = 0;
  const result: boolean | undefined = projectPickUpApproach(
    origin, 0.04, 0, false,
    (_turn: number, _roll: number, point: IAutoMovieVector3): number => {
      ++probes;
      return Math.max(4 - point.x / h, point.x / h - 3);
    },
    (_turn, _roll, _point, _wrist, _flanks, clear): undefined => {
      ++submissions;
      assert.equal(clear, undefined, "the final unscored proposal still needs a spatial check");
      assert.ok(probes >= 7 * HUMAN_CLEARANCE_ROUNDS);
      return undefined;
    },
  );
  assert.equal(result, undefined);
  assert.ok(submissions <= 1);
  // Six central probes per round, one current point and at most one
  // midpoint before each subsequent round.
  assert.ok(probes <= 8 * HUMAN_CLEARANCE_ROUNDS - 1);
});

test("an unhelpful midpoint preserves the full step across a plateau", () => {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  const result: number | undefined = projectPickUpApproach(
    origin, 0.04, 0, false,
    (_turn: number, _roll: number, point: IAutoMovieVector3): number => {
      const x: number = point.x / h;
      return x <= 1 ? 4 - x : Math.max(0, Math.min(5, 9 - x));
    },
    (_turn: number, _roll: number, point: IAutoMovieVector3): number => point.x / h,
  );
  // The first proposal at 5 ties the origin. The midpoint at 2.5 is
  // flat and worse. Continuing from 5 reaches the clear side at 10.
  assert.ok(result !== undefined && nclose(result, 10, 1e-12));
});

test("four independent flank probes share one obstruction fit", (): void => {
  const angle: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180;
  let fits: number = 0;
  const moved: number | undefined = projectPickUpApproach(
    origin, 0.04, 0, true,
    (): number => { ++fits; return 0; },
    (_turn: number, _roll: number, _point: IAutoMovieVector3, _wrist: IAutoMovieVector3,
      [incoming]: readonly [number, number]): number | undefined => incoming >= angle ? incoming : undefined,
    (_turn: number, _roll: number, _point: IAutoMovieVector3, _wrist: IAutoMovieVector3,
      [incoming]: readonly [number, number]): number => Math.max(0, 1 - incoming / angle),
  );
  assert.ok(moved !== undefined && nclose(moved, 2 * angle, 1e-12));
  // Initial fit, ten central probes and next fit. The four flank
  // probes all reuse the initial fit without another obstruction query.
  assert.equal(fits, 12);
});

test("a free hand can turn at the obstacle and brake on opposite flanks", () => {
  const angle: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180;
  const result = projectPickUpApproach(
    origin, 0.04, 0, true,
    (_turn, _roll, _point, wrist) => Math.max(0, 4 - wrist.y / angle),
    (_turn, _roll, _point, wrist, [left, right]) =>
      wrist.y >= 4 * angle && left >= 3 * angle && right <= -2 * angle
        ? [wrist.y, left, right] : undefined,
    (_turn, _roll, _point, _wrist, [left, right]) =>
      Math.max(0, 3 - left / angle, 2 + right / angle),
    true,
  );
  assert.ok(result);
  assert.ok(result[0]! >= 4 * angle && result[1]! >= 3 * angle && result[2]! <= -2 * angle);
});

test("a midpoint tying the active limit needs neither a full fit nor a replay", () => {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  let midpoints: number = 0;
  let fits: number = 0;
  let replays: number = 0;
  // The first rejection activates a speed limit of 4 at the origin.
  // Its gradient sends the next step to x=5. The midpoint at 2.5
  // already ties the limit in travel, so the full step survives.
  const result = projectPickUpApproach(
    origin, 0.04, 0, false,
    (_turn: number, _roll: number, point: IAutoMovieVector3, _wrist: IAutoMovieVector3,
      cutoff?: number): number => {
      const x: number = point.x / h;
      const travel: number = x > 1 && x <= 5 ? 4 : 0;
      if (cutoff !== undefined && travel >= cutoff) {
        ++midpoints;
        return travel;
      }
      ++fits;
      return Math.max(travel, x > 1 ? 9 - x : 0);
    },
    (_turn, _roll, point, _wrist, _flanks, clear) => {
      assert.equal(clear, point);
      return point.x >= 9 * h ? point.x / h : undefined;
    },
    (_turn, _roll, point) => {
      ++replays;
      return Math.max(0, 4 - point.x / h);
    },
  );
  assert.ok(result !== undefined && nclose(result, 10, 1e-12));
  assert.equal(midpoints, 1);
  // Two rounds of six central probes and one full step, plus the origin.
  assert.equal(fits, 15);
  assert.equal(replays, 15);
});

test("an approach clears a corner without dropping the shallower contact", () => {
  const h = AutoMovieCoreFilmTolerance.REFINEMENT;
  let admissions = 0;
  let scores = 0;
  const point = projectPickUpApproach(
    origin, 20 * h, 0, false,
    (_turn, _roll, at, _wrist, _cutoff, rows) => {
      ++scores;
      const left = 6 - at.x / h;
      const bottom = 2 - at.y / h;
      rows?.set(0, left);
      rows?.set(1, bottom);
      return Math.max(0, left, bottom);
    },
    (_turn, _roll, at) => {
      ++admissions;
      return at;
    },
  );
  assert.ok(point);
  assert.equal(admissions, 1);
  // Initial score, both directions on three axes, one common fit.
  assert.equal(scores, 8);
  assert.ok(point.x >= 6 * h && point.y >= 2 * h);
  assert.equal(point.z, 0);
});
