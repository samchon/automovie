import type {
  IAutoMovieCompiledFormationHero,
  IAutoMovieFormationSlotMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPopulationBatch } from "./IPopulationBatch";
import type { IPopulationChunk } from "./IPopulationChunk";
import { findSlotExceptions } from "./findSlotExceptions";

function chunk(slots: readonly number[]): IPopulationChunk {
  const members = slots.map((slot) => ({ slot: { slot } }));
  return {
    runtime: { start: slots[0]!, count: slots.length },
    batches: [{ members } as unknown as IPopulationBatch],
  } as unknown as IPopulationChunk;
}

describe("findSlotExceptions", (): void => {
  test("takes a member out while its hero stands and tells each exchange", (): void => {
    const rest = { rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
    const hero = (slot: number, from?: number, to?: number): IAutoMovieCompiledFormationHero => ({
      slot, actor: `hero-${slot}`, transform: { translation: { x: 0, y: 0, z: 0 }, ...rest },
      ...(from !== undefined && { from }), ...(to !== undefined && { to }),
    });
    // The member of a hero of the whole shot is not drawn, so it has no exception.
    const found = findSlotExceptions([chunk([1, 2, 3])], [], "crowd", [hero(0), hero(1, 2, 4), hero(3, 5)], [2]);
    assert.deepEqual(found.map(({ member }) => member.slot.slot), [1, 3, 2]);
    const [guest, late, rider] = found;
    // In either direction of the clock the hero stands from its start until before its end.
    for (const seconds of [[1.99, 2, 3.99, 4], [4, 3.99, 2, 1.99]])
      for (const t of seconds) assert.equal(guest!.sample(t).present, t < 2 || t >= 4, `at ${t}`);
    assert.deepEqual([late!.sample(4.99).present, late!.sample(5).present, late!.sample(90).present], [true, false, false]);
    for (const [start, end, switches] of [
      [0, 1.9, false], [1, 2, true], [2, 3, false], [3, 4, true], [4, 9, false], [0, 9, true],
    ] as const)
      assert.equal(guest!.variation(start, end)?.switches ?? false, switches, `from ${start} to ${end}`);
    // What only something else carries holds one state of its own.
    assert.equal(rider!.sample(3).present, true);
    assert.equal(rider!.variation(0, 9), null);
  });

  test("indexes overlapping chunks in one pass instead of linear-scanning chunks and members per slot", (): void => {
    let memberReads: number = 0;
    const chunks: IPopulationChunk[] = Array.from({ length: 50 }, (_, c) => {
      const start: number = c * 40;
      const rawMembers = Array.from({ length: 40 }, (_, i) => ({
        slot: {
          slot: start + i,
          position: { x: i, y: 0, z: c },
          facingDeg: 0,
          scale: 1,
        },
        variation: { scale: 1, facingDeg: 0, paletteIndex: 0 },
      }));
      const members = new Proxy(rawMembers, {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++memberReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const batch = { members } as unknown as IPopulationBatch;
      return {
        runtime: { start, count: 40 },
        batches: [batch],
      } as unknown as IPopulationChunk;
    });

    const slots: number[] = Array.from({ length: 20 }, (_, i) => 25 * 40 + i * 2);
    const cues: IAutoMovieFormationSlotMotion[] = [
      {
        id: "lift",
        formation: "crowd",
        slots,
        start: 0,
        end: 1,
        easing: "linear",
        from: { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 },
        to: { present: true, offset: { x: 0, y: 1, z: 0 }, facingOffsetDeg: 0 },
      },
    ];

    const found = findSlotExceptions(chunks, cues, "crowd");
    assert.deepEqual(
      found.map((entry) => entry.member.slot.slot),
      slots,
    );
    // One pass over the 40 members of chunk 25 (<= 80 reads), not 20 linear findIndex scans (~400+).
    assert.ok(memberReads <= 80, `expected <= 80 member reads, got ${memberReads}`);
  });
});
