import { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import { AutoMovieKinematicsMotionPlaying, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";

/**
 * Measure the displayed links and the same links with linearly interpolated coordinates.
 * Preserve the drawn root and target at each sample. A negative sample witnesses overlap.
 * A nonnegative sample set proves nothing about the times in between.
 */
export function readClosingGap(
  played: IPlayedActs,
  body: string,
  links: readonly string[],
  target: string,
) {
  const { motion } = played;
  const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(reader.success);
  const actor = motion.bodies.findIndex(({ id }) => id === body);
  const other = motion.bodies.findIndex(({ id }) => id === target);
  const rig = motion.bodies[actor]!.rig;
  const cores = (index: number, parts: readonly string[]) => {
    const model = motion.bodies[index]!.rig;
    return parts.flatMap((id) => {
      const link = model.links.findIndex((item) => item.id === id);
      assert.ok(link >= 0, id);
      const placed = model.rig.links.find((item) => item.id === id)!;
      return placed.solids.map((shape) => {
        assert.ok(shape.kind !== "mesh" && shape.kind !== "terrain");
        return { id, link, core: Separation.prepareSeparationCore(shape) };
      });
    });
  };
  const a = cores(actor, links);
  const b = cores(other, motion.bodies[other]!.rig.links.map(({ id }) => id));
  const work = Separation.createSeparationWorkspace([...a, ...b].map(({ core }) => core));
  const out = Separation.createSeparation();
  const distance = (frames: Float64Array, to: Float64Array) => {
    let least = Infinity;
    let part = "";
    for (const one of a) for (const two of b) {
      assert.ok(Separation.separateCores(one.core, frames, 7 * one.link, two.core, to, 7 * two.link, Infinity, work, out));
      if (out.distance < least) {
        least = out.distance;
        part = one.id;
      }
    }
    return { least, part };
  };
  const sample = (second: number, side: "left" | "right") => {
    const poses = reader.value.read({ second, side }).bodies;
    const first = poses[actor];
    const secondBody = poses[other];
    assert.ok(first?.type === "present" && secondBody?.type === "present");
    return { first, secondBody };
  };
  return (start: number, end: number, steps: number) => {
    const from = sample(start, "right").first.values;
    const to = sample(end, "left").first.values;
    const results = Array.from({ length: steps + 1 }, (_, step) => {
      const t = step / steps;
      const second = step === steps ? end : start + t * (end - start);
      const side = step === steps ? "left" : "right";
      const { first, secondBody } = sample(second, side);
      const values = step === 0 ? from : step === steps ? to : from.map((value, i) => value + t * (to[i]! - value));
      const candidate = AutoMovieKinematicsTreeSweep.sweep({
        rig, want: { links: Int32Array.from(a, ({ link }) => link) },
        pose: { body: actor, root: played.frame(body, null, second, side), values, velocity: null, rates: null },
      });
      assert.ok(candidate.success);
      const shown = distance(first.frames, secondBody.frames);
      const linear = distance(candidate.value.frames, secondBody.frames);
      if (step === 0 || step === steps) assert.deepEqual(linear, shown);
      return { second, shown, linear };
    });
    const worst = (which: "shown" | "linear") => results.reduce((least, row) =>
      row[which].least < least[which].least ? row : least,
    );
    return { start, end, first: results[0]!.shown, last: results.at(-1)!.shown, shown: worst("shown"), linear: worst("linear") };
  };
}
