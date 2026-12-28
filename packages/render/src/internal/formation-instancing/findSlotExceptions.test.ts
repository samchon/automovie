import type { IAutoMovieFormationSlotMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPopulationBatch } from "./IPopulationBatch";
import type { IPopulationChunk } from "./IPopulationChunk";
import { findSlotExceptions } from "./findSlotExceptions";

describe("findSlotExceptions", (): void => {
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
