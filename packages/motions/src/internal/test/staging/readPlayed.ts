import type { AutoMovieCompilerSide, IAutoMovieResolvedRig, IAutoMovieStagedSample } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { indexNames } from "./indexNames";
import { partFrames } from "./partFrames";

/**
 * Read named parts and joint values of an immutable play. Adjacent frame and value
 * requests at the same instant use one sample. Never expose that sample through the public reader.
 */
export function readPlayed(props: Required<Pick<IPlayedActs, "motion" | "report" | "reader">>): Required<IPlayedActs> {
  const { motion, report } = props;
  let reader: IPlayedActs["reader"];
  const prepared = () => reader ??= props.reader;
  const bodies = indexNames(motion.bodies, ({ id }) => id);
  const instants = indexNames(motion.instants, ({ statement }) => statement.path.join("/"));
  const parts: ReturnType<typeof partFrames.prepare>[] = [];
  const joints: ReturnType<typeof indexJoints>[] = [];
  let last: { second: number; side: AutoMovieCompilerSide; sample: IAutoMovieStagedSample } | undefined;
  const sampleAt = (second: number, side: AutoMovieCompilerSide): IAutoMovieStagedSample => {
    if (last === undefined || !Object.is(second, last.second) || last.side !== side)
      last = { second, side, sample: prepared().read({ second, side }) };
    return last.sample;
  };
  const pose: Required<IPlayedActs>["pose"] = (id, at, side = "right") => {
    const index = bodies(id);
    const rig = motion.bodies[index]?.rig;
    assert.ok(rig !== undefined, `no body ${id}`);
    const reading = typeof at === "number" ? sampleAt(at, side) : at;
    const sample = reading.bodies[index];
    assert.ok(sample?.type === "present", `${id} is absent at ${reading.second}`);
    parts[index] ??= partFrames.prepare(rig);
    return partFrames(rig, sample.frames, parts[index]);
  };
  return {
    motion, report, get reader() { return prepared(); }, pose,
    frame: (id, part, second, side) => pose(id, second, side)(part),
    second: (name) => {
      const found = motion.instants[instants(name)]?.second;
      assert.ok(typeof found === "number", `${name} has no second`);
      return found;
    },
    value: (id, joint, second, axis, side = "right") => {
      const index = bodies(id);
      const rig = motion.bodies[index]?.rig;
      assert.ok(rig, `no body ${id}`);
      const controls = (rig.whole?.rig ?? rig.rig).controls;
      const control = controls && Object.hasOwn(controls, joint) ? controls[joint] : undefined;
      const of = control?.target ?? joint;
      const requested = control?.axisId ?? axis;
      if (control?.axisId !== undefined && axis !== undefined)
        assert.equal(axis, control.axisId, `axis of ${joint}`);
      joints[index] ??= indexJoints(rig);
      const match = joints[index].get(of)?.get(requested);
      const count = match?.count ?? 0;
      assert.equal(count, 1, `${id} has ${count} coordinates ${joint} ${axis ?? ""}`);
      const sample = sampleAt(second, side).bodies[index];
      assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
      return sample.values[match!.place] ?? assert.fail(joint);
    },
  };
}

/** An omitted axis matches every coordinate of the joint. Null names a channel. */
function indexJoints(rig: IAutoMovieResolvedRig) {
  type Axis = string | null | undefined;
  type Entry = { place: number; count: number };
  const joints = new Map<string, Map<Axis, Entry>>();
  for (const [place, { of, axis }] of rig.coordinates.entries()) {
    let axes = joints.get(of);
    if (axes === undefined) {
      axes = new Map<Axis, Entry>();
      joints.set(of, axes);
    }
    for (const key of [undefined, axis]) {
      const known = axes.get(key);
      if (known === undefined) axes.set(key, { place, count: 1 });
      else ++known.count;
    }
  }
  return joints;
}
