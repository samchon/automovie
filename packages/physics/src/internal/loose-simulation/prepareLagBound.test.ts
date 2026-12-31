import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { swingChain } from "../test/swingChain";
import type { ILagCourse } from "./ILagCourse";
import type { ILagMiss } from "./ILagMiss";
import type { ILagSum } from "./ILagSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseLagged } from "./ILooseLagged";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { beginLag } from "./beginLag";
import { courseOfLag } from "./courseOfLag";
import { hangThirds } from "./hangThirds";
import { prepareLag } from "./prepareLag";
import { prepareLagBound } from "./prepareLagBound";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { swingLag } from "./swingLag";

describe("The bound of a step of the lag", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const [wide, lag]: readonly [number, number] = [1 / 4, 0.4];
  /** x and y of the held point by the powers of the second. */
  const held: readonly (readonly number[])[] = [[0, 0, 3, -1], [0, 0, -1, 0.5]];
  /** The farthest point has the lag that is stated, and the nearer ones come back as pendulums of their lengths do. */
  const rates: readonly number[] = [1, 2, 3, 4].map((k) => (2 / lag) * Math.sqrt(4 / k));

  function curve(kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve {
    return { kind, width: rows.length as 3 | 4, times: Float64Array.of(0, 10), coefficients: Float64Array.from(rows.flatMap((row) => [0, 1, 2, 3].map((k) => row[k] ?? 0))) };
  }

  /** A cord of four links that hangs without weight below a root that gains speed. */
  function prepare(): { readonly one: ILooseCase; readonly parts: ILooseLag } {
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig", id: "one", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }],
        loose: [{
          type: "cord", id: "cord", closed: false, radius: 0.004, density: 0.1, stretch: null, bend: 0, twist: 0, material: "hemp", lag,
          rest: Float64Array.from([0, 1, 2, 3, 4].flatMap((k) => [0, -k * wide, 0])), fixed: [{ link: "root", points: Uint32Array.of(0) }],
        }],
      },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    const one: ILooseCase = prepareLoose(createFindingReport(LOOSE), {
      bodies: [{ body: 0, loose: [0], shape: [], rig, pieces: { body: 0, interval: { start: 0, end: 10 }, holder: -1, place: curve("place", [...held, [0]]), attitude: curve("attitude", [[0], [0], [0], [1]]), coordinates: [], still: new Float64Array(0) } }],
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 2 }, start: "settled", most: Infinity,
    });
    const parts: ILooseLag = prepareLag(one);
    return { one: { ...one, movers: parts.movers }, parts };
  }

  test("a step stays within it at every second, and a short one is proved to stay within the tolerance", (): void => {
    const { one, parts } = prepare();
    const gain = (second: number): readonly [number, number] => [6 - 6 * second, -2 + 3 * second];
    const root = (second: number): readonly [number, number, number] =>
      [second * second * (3 - second), second * second * (second / 2 - 1), 0];
    const goes = (second: number): readonly [number, number, number] =>
      [second * (6 - 3 * second), second * (1.5 * second - 2), 0];
    /** Bring what is told from the held point to the axes of the world. */
    const beside = (values: readonly number[], from: readonly [number, number, number]): Float64Array =>
      Float64Array.from(values, (value, k) => value + from[k % 3]!);

    const begin: number = 0.3;
    // By then the chain turns, and each link by another rate.
    const before = swingChain(rates, wide, gain, rates.flatMap(() => [0, 0]), 0, begin);
    const state: ILooseState = {
      ...beginLag(one, parts, "settled", 1 / 60).state,
      places: beside(before.places, root(begin)),
      speeds: beside(before.speeds, goes(begin)),
    };
    const span: ILooseSpan = prepareSpan(one, 0, 2, state, undefined, true);
    const boundOf: ReturnType<typeof prepareLagBound> = prepareLagBound(one, parts);
    const found: number[] = [];
    for (const seconds of [1 / 240, 1 / 120, 1 / 60, 1 / 30]) {
      const end: number = begin + seconds;
      const hung: ReturnType<typeof hangThirds> = hangThirds(one, parts, span.base, begin, end);
      const course: ILagCourse = courseOfLag(seconds, hung);
      const miss: ILagMiss = boundOf(begin, end, hung, span.base(begin), span.base(end), false);
      const metres: number = Math.max(miss.held, miss.part(state, course, seconds));
      const { begun, places, speeds }: ILooseLagged = swingLag(one, span, parts, state, begin, end, course);

      let worst: number = 0;
      for (let k: number = 1; k <= 16; ++k) {
        const share: number = k / 16;
        const second: number = begin + share * seconds;
        const exact: Float64Array = beside(swingChain(rates, wide, gain, before.links, begin, second, 400).places, root(second));
        for (let at: number = 0; at < exact.length; at += 3) {
          // The cubic between both ends, as a reader of the stored movement takes it.
          const off: readonly number[] = [at, at + 1, at + 2].map((axis) => {
            const [from, to, leads, leaves]: readonly number[] = [begun.places[axis]!, places[axis]!, begun.speeds[axis]! * seconds, speeds[axis]! * seconds];
            const left: number = 1 - share;
            return left * left * ((1 + 2 * share) * from! + share * leads!) + share * share * ((1 + 2 * left) * to! - left * leaves!) - exact[axis]!;
          });
          worst = Math.max(worst, Math.hypot(...off));
        }
      }
      found.push(worst);
      assert.ok(worst <= metres, `A step of ${seconds} s leaves the law by ${worst} m and is bounded by ${metres} m`);
      if (seconds === 1 / 240) assert.ok(metres < 0.001, `A step of ${seconds} s is only bounded by ${metres} m`);
    }
    assert.ok(found.at(-1)! > 1e-8, `The longest step misses only ${found.at(-1)} m, so nothing was bounded`);
  });

  test("a step within which the distances themselves change has no bound", (): void => {
    const { one, parts } = prepare();
    const { state } = beginLag(one, parts, "settled", 1 / 60);
    const span: ILooseSpan = prepareSpan(one, 0, 2, state, undefined, true);
    const seconds: number = 1 / 240;
    const hung: ReturnType<typeof hangThirds> = hangThirds(one, parts, span.base, 0, seconds);
    const begun: Float64Array = span.base(0);
    const miss: ILagMiss = prepareLagBound(one, parts)(0, seconds, hung, begun, begun.map((value) => 0.99 * value), false);
    assert.equal(miss.divides, false);
    assert.equal(miss.part(state, courseOfLag(seconds, hung), seconds), Infinity);
    assert.equal(miss.carry(state, courseOfLag(seconds, hung), seconds, empty()), Infinity);
  });

  function empty(): ILagSum {
    const single = (): Float64Array => new Float64Array(5);
    return { across: single(), quick: single(), rates: single(), places: single(), speeds: single(), gains: single(), shifts: single() };
  }

  /**
   * Follow the chain from second 0.3 on in steps of one length, and compare each end with another chain by its own equations.
   *
   * @param lean Radians, and radians per second, by which each link of the followed chain is off at the begin.
   * @returns The greatest error, and the bound of the last step.
   */
  function follow(steps: number, seconds: number, lean: number): readonly [worst: number, last: number] {
    const { one, parts } = prepare();
    const gain = (second: number): readonly [number, number] => [6 - 6 * second, -2 + 3 * second];
    const root = (second: number): readonly number[] => [second * second * (3 - second), second * second * (second / 2 - 1), 0];
    const goes = (second: number): readonly number[] => [second * (6 - 3 * second), second * (1.5 * second - 2), 0];
    const beside = (values: readonly number[], from: readonly number[]): Float64Array => Float64Array.from(values, (value, k) => value + from[k % 3]!);
    const begin: number = 0.3;
    const { links } = swingChain(rates, wide, gain, rates.flatMap(() => [0, 0]), 0, begin);
    const [own, other] = [0, lean].map((off) => swingChain(rates, wide, gain, links.map((value) => value + off), begin, begin));
    let state: ILooseState = {
      ...beginLag(one, parts, "settled", 1 / 60).state,
      places: beside(other!.places, root(begin)),
      speeds: beside(other!.speeds, goes(begin)),
    };
    const sum: ILagSum = empty();
    for (const [k, rate] of rates.entries()) {
      const apart = (of: "places" | "speeds"): number => Math.hypot(...[3, 4, 5].map((axis) => other![of][3 * k + axis]! - own![of][3 * k + axis]!));
      sum.across[k + 1] = apart("places");
      sum.quick[k + 1] = apart("speeds") + rate * apart("places");
      sum.rates[k + 1] = rate;
    }
    const span: ILooseSpan = prepareSpan(one, 0, 2, state, undefined, true);
    const boundOf: ReturnType<typeof prepareLagBound> = prepareLagBound(one, parts);
    let [worst, metres]: [number, number] = [0, 0];
    for (let step: number = 0; step < steps; ++step) {
      const [from, to]: readonly number[] = [begin + step * seconds, begin + (step + 1) * seconds];
      const hung: ReturnType<typeof hangThirds> = hangThirds(one, parts, span.base, from!, to!);
      const course: ILagCourse = courseOfLag(to! - from!, hung);
      metres = boundOf(from!, to!, hung, span.base(from!), span.base(to!), false).carry(state, course, to! - from!, sum);
      const { places, speeds }: ILooseLagged = swingLag(one, span, parts, state, from!, to!, course);
      state = { ...state, places, speeds };
      const exact: Float64Array = beside(swingChain(rates, wide, gain, links, begin, to!, 1000).places, root(to!));
      for (let at: number = 0; at < exact.length; at += 3) {
        const off: number = Math.hypot(...[at, at + 1, at + 2].map((axis) => places[axis]! - exact[axis]!));
        assert.ok(off <= metres, `Behind step ${step} of ${seconds} s point ${at / 3} is off by ${off} m and bounded by ${metres} m`);
        worst = Math.max(worst, off);
      }
    }
    return [worst, metres];
  }

  test("what many steps add up to stays below its bound, which falls with the length of a step", (): void => {
    const [[coarse, wider], [, closer]] = [follow(30, 1 / 120, 0), follow(60, 1 / 240, 0)];
    assert.ok(coarse! > 0 && closer! < wider! && wider! < Infinity, `${wider} m and ${closer} m`);
  });

  test("an error at the begin is carried along a turning chain and never above its bound", (): void => {
    const [worst, last] = follow(48, 1 / 240, 1e-3);
    // The last point begins with about four links times a thousandth of a radian.
    assert.ok(worst > 5e-4 && last < Infinity, `${worst} m, bounded by ${last} m`);
  });
});
