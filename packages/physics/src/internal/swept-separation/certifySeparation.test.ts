import { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { ISeparationMotion } from "./ISeparationMotion";
import { certifySeparation } from "./certifySeparation";

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const capsule = (halfLength: number, radius: number, y: number = 0): IAutoMoviePhysicalShape =>
  ({ id: "rod", material: "skin", transform: { position: { x: 0, y, z: 0 }, rotation: STILL }, kind: "capsule", halfLength, radius });
const ball = (radius: number): IAutoMoviePhysicalShape =>
  ({ id: "ball", material: "skin", transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL }, kind: "sphere", radius });
const prop = (shape: IAutoMoviePhysicalShape): Separation.ISeparationBody =>
  ({ bones: ["prop"], segments: [{ bone: "prop", shapes: [shape] }] });
const still = (): ISeparationMotion.ITravel => ({ bones: new Float64Array(2), metres: 0, radians: 0 });

/** A ball of 0.1 that runs along x past a ball of 0.1, `aside` from its path. */
const passing = (aside: number) => {
  const reads: number[] = [];
  const set = Separation.prepareSeparationSet({ bodies: [prop(ball(0.1)), prop(ball(0.1))], gap: () => 0 });
  const motion: ISeparationMotion = {
    from: 2, to: 3,
    place(time) {
      reads.push(time);
      return [Float64Array.of(4 * (time - 2.3), 0, 0, 0, 0, 0, 1), Float64Array.of(0, aside, 0, 0, 0, 0, 1)];
    },
    travel: (from, to) => [{ ...still(), metres: 4 * (to - from) }, still()],
  };
  return { set, motion, reads };
};

describe("certifySeparation", () => {
  it("finds an overlap strictly between two clear ends, at its deepest", () => {
    const { set, motion } = passing(0.15);
    const [breach, ...rest] = certifySeparation(set, motion, 1e-4);
    assert.equal(rest.length, 0);
    // The centres pass at 2.3 s, 0.15 m apart.
    assert.ok(breach!.distance >= -0.05 && breach!.distance <= -0.05 + 1e-4, `${breach!.distance}`);
    assert.ok(Math.abs(breach!.time - 2.3) < 2e-3);
  });

  it("proves a near miss and does no more work than its margin needs", () => {
    const narrow = passing(0.202);
    assert.deepEqual(certifySeparation(narrow.set, narrow.motion, 1e-4), []);
    const wide = passing(1);
    assert.deepEqual(certifySeparation(wide.set, wide.motion, 1e-4), []);
    assert.ok(wide.reads.length < 12 && wide.reads.length < narrow.reads.length / 4);
    // Beyond the whole travel the first placement is a proof.
    const far = passing(5);
    assert.deepEqual(certifySeparation(far.set, far.motion, 1e-4), []);
    assert.deepEqual(far.reads, [2]);
  });

  it("leaves a shortfall within the slack to the proof", () => {
    const { set, motion } = passing(0.199);
    assert.deepEqual(certifySeparation(set, motion, 2e-3), []);
    assert.equal(certifySeparation(set, motion, 5e-4).length, 1);
  });

  it("reports a pair that already fails at an end, and skips an excluded one", () => {
    const { set, motion } = passing(0.15);
    const late = { ...motion, from: 2.31 };
    const [breach] = certifySeparation(set, late, 1e-4);
    assert.ok(Math.abs(breach!.time - 2.31) < 2e-3 && breach!.distance < -0.044);
    assert.deepEqual(certifySeparation(set, late, 1e-4, () => true), []);
  });

  it("bounds a part that its root and its own bone both turn", () => {
    // A rod hangs from a bone 0.5 m from the root. The root turns by a, the
    // bone by 2 a, both about z.
    const body: Separation.ISeparationBody = { bones: ["root", "arm"], segments: [{ bone: "arm", shapes: [capsule(0.2, 0.02, -0.2)] }] };
    const posts = [0.3, 0.55, 0.8, 1.2];
    for (const x of posts) for (const y of [-0.5, -0.1, 0.4]) {
      const set = Separation.prepareSeparationSet({ bodies: [body, prop(ball(0.05))], gap: () => 0.01 });
      const place = (time: number): Float64Array[] => {
        const a = time * 1.5, s = Math.sin(a / 2), c = Math.cos(a / 2);
        return [Float64Array.of(0, 0, 0, 0, 0, s, c, 0.5 * Math.cos(a), 0.5 * Math.sin(a), 0, 0, 0, Math.sin(1.5 * a), Math.cos(1.5 * a)),
          Float64Array.of(x, y, 0, 0, 0, 0, 1)];
      };
      const motion: ISeparationMotion = { from: 0, to: 1, place, travel: (from, to) => [
        { bones: Float64Array.of(0, 0, 0, 3 * (to - from)), metres: 0, radians: 1.5 * (to - from) }, still()] };
      const out = Separation.createSeparation();
      let least = Infinity;
      for (let i = 0; i <= 4000; ++i) {
        set.read(0, place(i / 4000), out);
        least = Math.min(least, out.distance);
      }
      const [breach] = certifySeparation(set, motion, 1e-4);
      // The samples miss the least by at most what half a step travels.
      if (least < 0.01 - 1e-4) assert.ok(breach !== undefined && Math.abs(breach.distance - least) < 1e-3);
      else assert.equal(breach, undefined);
    }
  });

  it("keeps a floor's proof when only the body moves", () => {
    const floor: Separation.ISeparationBody = { bones: ["floor"], segments: [{ bone: "floor",
      shapes: [{ kind: "half-space", transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } }] }] };
    const set = Separation.prepareSeparationSet({ bodies: [prop(ball(0.1)), floor], gap: () => 0 });
    const hop = (depth: number): ISeparationMotion => ({ from: 0, to: 1,
      place: (time) => [Float64Array.of(time, 0.1 + 0.4 * (2 * time - 1) ** 2 - depth, 0, 0, 0, 0, 1), Float64Array.of(0, 0, 0, 0, 0, 0, 1)],
      travel: (from, to) => [{ ...still(), metres: 2 * (to - from) }, still()] });
    assert.deepEqual(certifySeparation(set, hop(-0.003), 1e-4), []);
    const [breach] = certifySeparation(set, hop(0.02), 1e-4);
    assert.ok(Math.abs(breach!.distance + 0.02) <= 1e-4);
  });

  it("refuses a travel that does not shrink with its interval", () => {
    const { set, motion } = passing(0.202);
    // Greater than both ends' separations together, so that they prove nothing.
    assert.throws(() => certifySeparation(set, { ...motion, travel: () => [{ ...still(), metres: 10 }, still()] }, 1e-4), RangeError);
  });
});
