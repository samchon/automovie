import type { AutoMovieCompilerSide, IAutoMovieStagedSample } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { partFrames } from "./partFrames";

/**
 * Read named parts and joint values of an immutable play. Adjacent frame and value
 * requests at the same instant use one sample. Never expose that sample through the public reader.
 */
export function readPlayed({ motion, report, reader }: Required<Pick<IPlayedActs, "motion" | "report" | "reader">>): Required<IPlayedActs> {
  const bodies = new Map(motion.bodies.map(({ id }, index) => [id, index]));
  let last: { second: number; side: AutoMovieCompilerSide; sample: IAutoMovieStagedSample } | undefined;
  const sampleAt = (second: number, side: AutoMovieCompilerSide): IAutoMovieStagedSample => {
    if (last === undefined || !Object.is(second, last.second) || last.side !== side)
      last = { second, side, sample: reader.read({ second, side }) };
    return last.sample;
  };
  const pose: Required<IPlayedActs>["pose"] = (id, at, side = "right") => {
    const index: number = bodies.get(id) ?? -1;
    const rig = motion.bodies[index]?.rig;
    assert.ok(rig !== undefined, `no body ${id}`);
    const reading = typeof at === "number" ? sampleAt(at, side) : at;
    const sample = reading.bodies[index];
    assert.ok(sample?.type === "present", `${id} is absent at ${reading.second}`);
    return partFrames(rig, sample.frames);
  };
  return {
    motion, report, reader, pose,
    frame: (id, part, second, side) => pose(id, second, side)(part),
    second: (name) => {
      const found = motion.instants.find(({ statement }) => statement.path.join("/") === name)?.second;
      assert.ok(typeof found === "number", `${name} has no second`);
      return found;
    },
    value: (id, joint, second, axis, side = "right") => {
      const index: number = bodies.get(id) ?? -1;
      const rig = motion.bodies[index]?.rig;
      assert.ok(rig, `no body ${id}`);
      const controls = (rig.whole?.rig ?? rig.rig).controls;
      const control = controls && Object.hasOwn(controls, joint) ? controls[joint] : undefined;
      const of = control?.target ?? joint;
      const requested = control?.axisId ?? axis;
      if (control?.axisId !== undefined && axis !== undefined)
        assert.equal(axis, control.axisId, `axis of ${joint}`);
      let place: number = -1;
      let count: number = 0;
      for (const [i, coordinate] of rig.coordinates.entries())
        if (coordinate.of === of && (requested === undefined || coordinate.axis === requested)) {
          place = i;
          ++count;
        }
      assert.equal(count, 1, `${id} has ${count} coordinates ${joint} ${axis ?? ""}`);
      const sample = sampleAt(second, side).bodies[index];
      assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
      return sample.values[place] ?? assert.fail(joint);
    },
  };
}
