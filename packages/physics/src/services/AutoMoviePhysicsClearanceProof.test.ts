import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "./AutoMoviePhysicsClearanceProof";

describe("The distance of solids over time", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const ball = (radius: number): AutoMoviePhysicsClearancePreparing.ILink => ({
    parent: -1, line: null,
    solids: [{ kind: "sphere", id: "ball", material: "stone", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
  });
  const prepare = (links: readonly AutoMoviePhysicsClearancePreparing.ILink[]): AutoMoviePhysicsClearancePreparing.IPrepared => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(prepared.success);
    return prepared.value;
  };
  /** The second ball stands 0.5 metres beside the straight way of the first one. */
  const pass = (gap: number, speed: number): AutoMoviePhysicsClearanceProof.IAnswer => {
    const answer = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepare([ball(0.1), ball(0.2)]), pairs: [{ type: "apart", a: 0, b: 1, gap }],
      domain: [{ from: 0, to: 2 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 10000,
      place: (at, out) => out.set([speed * ((at[0] ?? 0) - 1), 0, 0, 0, 0, 0, 1, 0, 0.5, 0, 0, 0, 0, 1]),
      vary: (from, to, out) => out.set([speed * ((to[0] ?? 0) - (from[0] ?? 0)), 0, 0, 0, 0, 0]),
    });
    assert.ok(answer.success);
    const [first] = answer.value;
    assert.ok(first);
    return first;
  };

  test("a passage that is wide enough is proven", (): void => {
    const answer = pass(0.19, 4);
    assert.equal(answer.type, "clear");
    assert.ok(answer.least <= 0.2 && answer.least >= 0.189);
    assert.equal(answer.spans.length, 0);
  });

  test("a passage that is too narrow is found at its nearest place, however fast it is", (): void => {
    for (const speed of [4, 400]) {
      const answer = pass(0.25, speed);
      assert.equal(answer.type, "below");
      const [span] = answer.spans;
      assert.ok(span?.worst && Math.abs((span.worst.at[0] ?? 0) - 1) < 0.01);
      assert.ok(Math.abs(span.worst.distance - 0.2) < 0.001);
      // The centres are then 0.55 metres apart, so the ball is 0.2291 metres before the middle.
      assert.ok(Math.abs((span.from[0] ?? 0) - (1 - 0.2291 / speed)) < 0.005);
    }
  });

  test("a pose that is not admitted neither breaks a gap nor proves one", (): void => {
    const ask = (admitted: number): AutoMoviePhysicsClearanceProof.IAnswer | undefined => {
      const answer = AutoMoviePhysicsClearanceProof.prove({
        bodies: prepare([ball(0.1), ball(0.2)]), pairs: [{ type: "apart", a: 0, b: 1, gap: 0.25 }],
        domain: [{ from: 0, to: 2 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 10000,
        place: (at, out) => out.set([4 * ((at[0] ?? 0) - 1), 0, 0, 0, 0, 0, 1, 0, 0.5, 0, 0, 0, 0, 1]),
        vary: (from, to, out) => out.set([4 * ((to[0] ?? 0) - (from[0] ?? 0)), 0, 0, 0, 0, 0]),
        empty: (from) => (from[0] ?? 0) >= admitted,
      });
      assert.ok(answer.success);
      return answer.value[0];
    };
    // The balls come too near between 0.94 and 1.06.
    assert.equal(ask(2)?.type, "below");
    assert.equal(ask(0.5)?.type, "clear");
    assert.equal(ask(0)?.type, "undecided");
  });

  test("a motion without a bound is not tested", (): void => {
    const answer = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepare([ball(0.1), ball(0.2)]), pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      domain: [{ from: 0, to: 1 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 100,
      place: (_, out) => out.set([5, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]),
      vary: (_from, _to, out) => out.fill(Infinity),
    });
    assert.ok(answer.success);
    assert.equal(answer.value[0]?.type, "untested");
  });
});
