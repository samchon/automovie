import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieContactReceipt, IAutoMovieMark, IAutoMovieMarkArrows, IAutoMoviePhysicalOwnershipEvent } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMoviePhysicsCompositionContact } from "./AutoMoviePhysicsCompositionContact";

describe("AutoMoviePhysicsCompositionContact.prepareMarkContacts", (): void => {
  /** The arrows a contact mark draws; any other shape is a wrong mark. */
  function arrows(mark: IAutoMovieMark): IAutoMovieMarkArrows {
    if (mark.shape.type !== "arrows")
      throw new Error(`${mark.path} draws ${mark.shape.type}, not arrows`);
    return mark.shape;
  }

  /**
   * Solved contacts acting at one second become one arrow per collider at their
   * contact points, along the force each collider receives, as long as the mean
   * force times the stated scale; other contacts draw nothing.
   *
   * Scenarios:
   *
   * 1. A solver receipt whose step at 1.0 s carries 0.5 N s over 0.01 s, a mean
   *    force of 50 N, at (1, 0, 0) with its normal +Y from the hand toward the
   *    wall, drawn at 1.005 s with 0.002 m per newton, gives two `contact` arrows
   *    from (1, 0, 0) of length 0.1 m: the hand's, at the hand's path, along -Y,
   *    and the wall's, at the wall's path, along +Y.
   * 2. The same receipt drawn at 0.99 s, before its step, at 1.02 s, after the
   *    step's duration, and a geometric receipt draw nothing; a step with a
   *    positive separation draws nothing.
   * 3. Of two steps, the later one at or before the drawn second is read.
   * 4. A nonpositive scale and an acting step with no duration are refused.
   * 5. With the hand dynamic and the wall without ownership history, a stated zero
   *    flags only the hand, a transfer the hand received flags nothing, the
   *    wall's stated zero never flags, and an unstated transfer flags nothing;
   *    with the wall dynamic too both zeros flag; a hand made authored or
   *    returning before the step, a hand whose only event comes after it, and a
   *    call without ownership flag nothing.
   * 6. Under a 0.05 m maximum the 0.1 m arrows keep their directions at 0.05 m as
   *    unflagged `contact/clamped` marks labelled with the clamp and the 25 N
   *    they stand for at least; under a 0.1 m or 0.2 m maximum they stay
   *    `contact` at 0.1 m. A nonpositive maximum is refused.
   */
  test("solved contacts acting at one second become one arrow per collider at their contact points, along the force each collider receives, as long as the mean force times the stated scale; other contacts draw nothing", (): void => {
    function step(
      seconds: number,
      impulse: number,
      duration: number,
      separation: number = 0,
    ): IAutoMovieContactReceipt.ISample {
      return {
        start: seconds,
        end: seconds + duration,
        impulse,
        point: { x: 1, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        separation,
        compression: 0,
      };
    }
    function receipt(
      source: "solver" | "geometric",
      samples: ReturnType<typeof step>[],
    ): IAutoMovieContactReceipt {
      return {
        id: "c1",
        source,
        start: 1,
        end: 1.1,
        a: { body: "hero", bone: "leftHand", shape: "palm", material: "skin" },
        b: { body: "wall", bone: "root", shape: "slab", material: "stone" },
        point: { x: 1, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        impulse: source === "solver" ? 0.5 : null,
        separation: 0,
        compression: 0,
        samples,
      };
    }
    function mark(
      receipts: IAutoMovieContactReceipt[],
      seconds: number,
    ): IAutoMovieMark[] {
      return AutoMoviePhysicsCompositionContact.prepareMarkContacts({
        receipts,
        metresPerNewton: 0.002,
      })(seconds);
    }

    // 1. One acting contact.
    const acting: IAutoMovieMark[] = mark(
      [receipt("solver", [step(1, 0.5, 0.01)])],
      1.005,
    );
    assert.deepEqual(acting.map((m: IAutoMovieMark) => [m.kind, m.path, arrows(m).origins]), [
        ["contact", "hero/leftHand/contact/c1", [1, 0, 0]],
        ["contact", "wall/root/contact/c1", [1, 0, 0]],
      ], "one contact mark per collider");
    const [hand, wall] = acting.map(
      (m: IAutoMovieMark): readonly number[] => arrows(m).vectors,
    );
    assert.ok([hand!, wall!].every(
        (vector: readonly number[], index: number): boolean =>
          nclose(vector[0]!, 0, 1e-12) &&
          nclose(vector[1]!, index === 0 ? -0.1 : 0.1, 1e-12) &&
          nclose(vector[2]!, 0, 1e-12),
      ), `the hand is pushed 0.1 m along -Y and the wall along +Y: ${hand!.join(",")} / ${wall!.join(",")}`);

    // 2. Nothing acting.
    assert.deepEqual([
        mark([receipt("solver", [step(1, 0.5, 0.01)])], 0.99).length,
        mark([receipt("solver", [step(1, 0.5, 0.01)])], 1.02).length,
        mark([receipt("geometric", [step(1, 0.5, 0.01)])], 1.005).length,
        mark([receipt("solver", [step(1, 0.5, 0.01, 0.001)])], 1.005).length,
      ], [0, 0, 0, 0], "before, after, geometric and separated contacts draw nothing");

    // 3. The later step.
    const later: IAutoMovieMark[] = mark(
      [receipt("solver", [step(1, 0.5, 0.01), step(1.01, 1, 0.01)])],
      1.015,
    );
    assert.ok(nclose(arrows(later[1]!).vectors[1]!, 0.2, 1e-12), "the later step is read");

    // 4. Refusals.
    for (const scale of [0, -1])
      assert.throws((): void => {
        AutoMoviePhysicsCompositionContact.prepareMarkContacts({
          receipts: [],
          metresPerNewton: scale,
        });
      }, `a scale of ${scale} is refused`);
    assert.throws((): void => {
        mark([receipt("solver", [step(1, 0.5, 0)])], 1);
      }, "an acting step with no duration is refused");
    const prepared = AutoMoviePhysicsCompositionContact.prepareMarkContactsOutcome({
      receipts: [
        { ...receipt("solver", [step(1, 0.5, 0)]), id: "invalid" },
        receipt("solver", [step(1, 0.5, 0.01)]),
      ],
      metresPerNewton: 0.002,
    });
    assert.ok(prepared.success);
    const partial = prepared.value(1.005);
    assert.equal(partial.success, false);
    assert.deepEqual(partial.errors.map(({ kind, path, value }) => [kind, path, value]), [
      ["range", "$input.receipts[0].samples[0].end", 1],
    ]);
    assert.deepEqual(partial.value, acting, "the valid receipt retains its actual arrows");

    // 5. A solved impulse that a dynamic side did not receive.
    function event(
      body: string,
      bone: string,
      seconds: number,
      kind: IAutoMoviePhysicalOwnershipEvent["kind"],
    ): IAutoMoviePhysicalOwnershipEvent {
      return { body, bone, time: seconds, kind };
    }
    const handDynamic: IAutoMoviePhysicalOwnershipEvent[] = [
      event("hero", "leftHand", 0, "dynamic"),
    ];
    function transferred(
      appliedImpulse: { a: number; b: number } | undefined,
      ownership: IAutoMoviePhysicalOwnershipEvent[] | undefined,
    ): boolean[] {
      return AutoMoviePhysicsCompositionContact.prepareMarkContacts({
        receipts: [
          receipt("solver", [
            {
              ...step(1, 0.5, 0.01),
              ...(appliedImpulse === undefined ? {} : { appliedImpulse }),
            },
          ]),
        ],
        metresPerNewton: 0.002,
        ...(ownership === undefined ? {} : { ownership }),
      })(1.005).map((m: IAutoMovieMark): boolean => m.flagged);
    }
    assert.deepEqual([
        transferred({ a: 0, b: 0 }, handDynamic),
        transferred({ a: 0.5, b: 0 }, handDynamic),
        transferred({ a: 0, b: 0.5 }, handDynamic),
        transferred(undefined, handDynamic),
        transferred({ a: 0, b: 0 }, [
          ...handDynamic,
          event("wall", "root", 0, "dynamic"),
        ]),
        transferred({ a: 0, b: 0 }, [
          ...handDynamic,
          event("hero", "leftHand", 0.9, "authored"),
        ]),
        transferred({ a: 0, b: 0 }, [
          ...handDynamic,
          event("hero", "leftHand", 0.9, "return"),
        ]),
        transferred({ a: 0, b: 0 }, [event("hero", "leftHand", 1.5, "dynamic")]),
        transferred({ a: 0, b: 0 }, undefined),
      ], [
        [true, false],
        [false, false],
        [true, false],
        [false, false],
        [true, true],
        [false, false],
        [false, false],
        [false, false],
        [false, false],
      ], "only a dynamic side's stated zero is flagged");

    // 6. A clamp keeps the direction, shortens the arrow and declares itself.
    // A binary-exact step puts the unclamped arrow exactly on the 0.1 m limit.
    function clamp(maximumLength: number): IAutoMovieMark[] {
      return AutoMoviePhysicsCompositionContact.prepareMarkContacts({
        receipts: [receipt("solver", [step(1, 50 / 128, 1 / 128)])],
        metresPerNewton: 0.002,
        maximumLength,
      })(1.005);
    }
    const short: IAutoMovieMark[] = clamp(0.05);
    assert.deepEqual(short.map((m: IAutoMovieMark) => [m.kind, m.label, m.color, m.flagged]), [
        [
          "contact/clamped",
          "contact force clamped at 0.05 m (at least 25 N)",
          0x007a6a,
          false,
        ],
        [
          "contact/clamped",
          "contact force clamped at 0.05 m (at least 25 N)",
          0x007a6a,
          false,
        ],
      ], "a 0.1 m arrow under a 0.05 m maximum is clamped and labelled");
    assert.ok(short.every((m: IAutoMovieMark, index: number): boolean => {
        const vector: readonly number[] = arrows(m).vectors;
        return (
          nclose(vector[0]!, 0, 1e-12) &&
          nclose(vector[1]!, index === 0 ? -0.05 : 0.05, 1e-12) &&
          nclose(vector[2]!, 0, 1e-12)
        );
      }), "the clamped arrows keep their directions at 0.05 m");
    for (const maximum of [0.1, 0.2]) {
      const marks = clamp(maximum);
      assert.deepEqual(marks.map((mark) => mark.kind), ["contact", "contact"], `contact kind at maximum ${maximum}`);
      assert.ok(nclose(arrows(marks[0]!).vectors[1]!, -0.1, 1e-12) &&
          nclose(arrows(marks[1]!).vectors[1]!, 0.1, 1e-12), `unclamped arrow lengths at maximum ${maximum}`);
    }
    for (const maximum of [0, -1])
      assert.throws((): void => {
          clamp(maximum);
        }, `a maximum length of ${maximum} is refused`);
  });
});
