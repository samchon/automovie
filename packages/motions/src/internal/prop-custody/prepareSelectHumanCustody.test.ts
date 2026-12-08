import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";
import type { IHumanCustody } from "./IHumanCustody";
import {
  prepareSelectHumanCustody,
} from "./prepareSelectHumanCustody";

/**
 * `prepareSelectHumanCustody` prepares a reader of who carries a prop from its
 * sorted grip spans: the latest grip still holding it; the same performer's
 * other hand only steadies it; with none holding, the one released last left
 * it; and `since` is the last closure strictly before the second.
 *
 * Scenarios:
 *
 * 1. A grip closing exactly at the second does not carry yet: the prop is where
 *    the previous carrier, released at 1 s, left it.
 * 2. Inside two hands of one performer, the later is the steadying hand.
 * 3. Another performer's later grip takes the prop over (a handover).
 * 4. After every release, the last to let go left it.
 * 5. A socket grip closing at the second carries there only when asked.
 * 6. A wearable leaves the hand for the head at the exact stroke. Once on the head
 *    it keeps its carrier after the hand withdraws.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The custody cases distinguish an exact closure, a steadying hand, a new performer, the last release, and socket and wear ownership at their boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Sorted typed spans feed `prepareSelectHumanCustody`. Its reader takes exact seconds and the socket admission flag. The checks compare returned identities and the earlier closure instant.
 * @evidence contracts/development/testing.md#independent-expectations An opening hand at exact closure leaves the previous released carrier current for the query. A second hand by the same performer steadies, but a later performer replaces the carrier. The head takes the wearable exactly at 2 s and keeps it at 3 s.
 */
describe("prepareSelectHumanCustody", () => {
  test("reads the carrier, steadying hand, last releaser and last closure from grip spans", () => {
    function grip(
      subject: string,
      side: "left" | "right",
      start: number,
      end: number,
    ): IAutoMovieMotionHumanPerformanceState.IGrip {
      return {
        subject,
        side,
        start,
        end,
      };
    }
    const first: IAutoMovieMotionHumanPerformanceState.IGrip = grip(
      "ann",
      "right",
      0,
      1,
    );
    const second: IAutoMovieMotionHumanPerformanceState.IGrip = grip(
      "ann",
      "left",
      0.5,
      2,
    );
    const third: IAutoMovieMotionHumanPerformanceState.IGrip = grip(
      "bob",
      "right",
      1.5,
      3,
    );
    const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] = [
      first,
      second,
      third,
    ];
    const select = prepareSelectHumanCustody(grips);

    // 1. Closing grips carry only after they close.
    const closing: IHumanCustody = prepareSelectHumanCustody([
      first,
      grip("ann", "right", 1.2, 2),
    ])(1.2, false);
    assert.ok(closing.active === undefined &&
        closing.released === first &&
        closing.since === 0, "a grip closing now does not carry yet");

    // 2. Two hands of one performer.
    const both: IHumanCustody = select(0.75, false);
    assert.ok(both.active === first && both.steady === second && both.since === 0.5, "the other hand steadies");

    // 3. A handover.
    const handed: IHumanCustody = select(1.75, false);
    assert.ok(handed.active === third && handed.steady === undefined, "another performer's grip takes over");

    // 4. After every release.
    const left: IHumanCustody = select(4, false);
    assert.ok(left.active === undefined && left.released === third && left.since === 1.5, "the last release leaves it");

    // 5. A socket closing now.
    const socket: IAutoMovieMotionHumanPerformanceState.IGrip = {
      subject: "rack",
      side: "right",
      mount: { prop: "rack", point: "peg" },
      start: 2,
      end: Infinity,
    };
    const selectSocket = prepareSelectHumanCustody([socket]);
    assert.ok(selectSocket(2, false).active === undefined &&
        selectSocket(2, true).active === socket, "a socket closing now carries only when asked");

    // 6. A wear span carries at closure even though a grip does not.
    const carry: IAutoMovieMotionHumanPerformanceState.IGrip = grip(
      "ann",
      "right",
      1,
      2,
    );
    const head: IAutoMovieMotionHumanPerformanceState.IGrip = {
      subject: "ann",
      side: "right",
      bone: "head",
      start: 2,
      end: Infinity,
    };
    const wearable = prepareSelectHumanCustody([carry, head]);
    assert.ok(wearable(1.75, false).active === carry &&
        wearable(2, false).active === head &&
        wearable(3, false).active === head, "the head takes the wearable at the stroke and keeps it");
  });
});

/**
 * A prepared prop custody reader selects carriers at grip boundaries and
 * between them in shuffled and repeated reads.
 *
 * Scenarios:
 *
 * 1. A worn span from the film's start, a socket closing exactly when a hand
 *    releases, the same performer's other hand steadying, a handover and two
 *    releases ending together are read before, at and after their boundaries,
 *    with both socket settings.
 * 2. Each read gives a fresh record.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The spans exercise worn, held, steadying and mounted custody at closures and releases. The reader returns a fresh record on repeat reads.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares one custody reader on typed spans and checks its returned identities, indices and prior closure at shuffled times.
 * @evidence contracts/development/testing.md#independent-expectations At 3 s the ending hand still holds unless the socket is admitted, and the socket's closure does not advance the earlier closure time. After the tied releases at 5 s the later span supplies the rest.
 */
describe("prepareSelectHumanCustody boundaries", () => {
  test("selects carriers at and between grip boundaries in shuffled and repeated reads", () => {
    type IGrip = IAutoMovieMotionHumanPerformanceState.IGrip;
    const grips: IGrip[] = [
      { subject: "ann", side: "right", bone: "spine", start: -Infinity, end: 1 },
      { subject: "ann", side: "right", start: 1, end: 3 },
      { subject: "ann", side: "left", start: 1.5, end: 2.5 },
      {
        subject: "bob",
        side: "right",
        mount: { prop: "rack", point: "peg" },
        start: 3,
        end: 4,
      },
      { subject: "bob", side: "left", start: 3.5, end: 5 },
      { subject: "cy", side: "right", start: 4, end: 5 },
    ];
    const select = prepareSelectHumanCustody(grips);
    // Carrier indices, with -1 denoting an absent carrier.
    const readings: readonly [
      time: number,
      active: number,
      steady: number,
      released: number,
      since: number,
      socketActive?: number,
    ][] = [
      [4.5, 5, -1, 3, 4],
      [-1, 0, -1, -1, -Infinity],
      [1, 0, -1, -1, -Infinity],
      [0.5, 0, -1, -1, -Infinity],
      [1.5, 1, -1, 0, 1],
      [1.25, 1, -1, 0, 1],
      [2, 1, 2, 0, 1.5],
      [2.5, 1, 2, 0, 1.5],
      [2.75, 1, -1, 2, 1.5],
      [3, 1, -1, 2, 1.5, 3],
      [3.25, 3, -1, 1, 3],
      [3.5, 3, -1, 1, 3],
      [4, 4, -1, 1, 3.5],
      [5, 5, -1, 3, 4],
      [6, -1, -1, 5, 4],
      [3, 1, -1, 2, 1.5, 3],
      [1, 0, -1, -1, -Infinity],
      [-1, 0, -1, -1, -Infinity],
    ];
    for (const takeSocket of [false, true])
      for (const [time, active, steady, released, since, socketActive] of readings) {
        const custody: IHumanCustody = select(time, takeSocket);
        const carrier: number = takeSocket ? (socketActive ?? active) : active;
        assert.ok(custody.active === grips[carrier] &&
            custody.steady === grips[steady] &&
            custody.released === grips[released] &&
            Object.is(custody.since, since), `custody at ${time} s with socket ${takeSocket}`);
        assert.deepStrictEqual(custody.places, { active: carrier, steady, released }, `carrier indices at ${time} s with socket ${takeSocket}`);
      }
    assert.ok(select(2, false) !== select(2, false), "each read is a fresh record");
  });
});
