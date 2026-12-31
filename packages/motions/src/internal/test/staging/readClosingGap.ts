import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import { AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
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
  const { motion, reader, pose } = played;
  assert.ok(reader && pose);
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
        return { id, link, core: AutoMovieGeometrySeparationOperations.prepareSeparationCore(shape) };
      });
    });
  };
  const a = cores(actor, links);
  const b = cores(other, motion.bodies[other]!.rig.links.map(({ id }) => id));
  const work = AutoMovieGeometrySeparationOperations.createSeparationWorkspace([...a, ...b].map(({ core }) => core));
  const out = AutoMovieGeometrySeparationOperations.createSeparation();
  const distance = (frames: Float64Array, to: Float64Array) => {
    let least = Infinity;
    let part = "";
    for (const one of a) for (const two of b) {
      assert.ok(AutoMovieGeometrySeparationOperations.separateCores(one.core, frames, 7 * one.link, two.core, to, 7 * two.link, Infinity, work, out));
      if (out.distance < least) {
        least = out.distance;
        part = one.id;
      }
    }
    return { least, part };
  };
  const sample = (second: number, side: "left" | "right") => {
    const reading = reader.read({ second, side });
    const poses = reading.bodies;
    const first = poses[actor];
    const secondBody = poses[other];
    assert.ok(first?.type === "present" && secondBody?.type === "present");
    return { first, secondBody, reading };
  };
  const want = { links: Int32Array.from(a, ({ link }) => link) };
  return (start: number, end: number, steps: number) => {
    const left = sample(start, "right");
    const right = sample(end, "left");
    const from = left.first.values;
    const to = right.first.values;
    const linearAt = (step: number, { secondBody, reading }: ReturnType<typeof sample>) => {
      const t = step / steps;
      const values = step === 0 ? from : step === steps ? to : from.map((value, i) => value + t * (to[i]! - value));
      const candidate = AutoMovieKinematicsTreeSweep.sweep({
        rig, want, pose: { body: actor, root: pose(body, reading)(null), values, velocity: null, rates: null },
      });
      assert.ok(candidate.success);
      return distance(candidate.value.frames, secondBody.frames);
    };
    // Keep only distances. A diagnostic can read an interior pose again on demand.
    const results = Array.from({ length: steps + 1 }, (_, step) => {
      const second = step === steps ? end : start + step / steps * (end - start);
      const at = step === 0 ? left : step === steps ? right : sample(second, "right");
      const shown = distance(at.first.frames, at.secondBody.frames);
      if (step === 0 || step === steps) assert.deepEqual(linearAt(step, at), shown);
      return { second, shown };
    });
    const compare = ({ second, shown }: (typeof results)[number], step: number) => {
      let linear = step === 0 || step === steps ? shown : undefined;
      return {
        second, shown,
        get linear() {
          linear ??= linearAt(step, sample(second, "right"));
          return linear;
        },
      };
    };
    const rows = results.map(compare);
    const worst = (which: "shown" | "linear") => rows.reduce((least, row) =>
      row[which].least < least[which].least ? row : least,
    );
    return {
      start, end, first: rows[0]!.shown, last: rows.at(-1)!.shown, shown: worst("shown"),
      get linear() { return worst("linear"); },
    };
  };
}
