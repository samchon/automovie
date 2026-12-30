import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Geometry from "@automovie/geometry";
import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { countWalkCalls } from "./countWalkCalls.ts";
import { createCast } from "./createCast.ts";
import { digest } from "./digest.ts";
import { digestValue } from "./digestValue.ts";
import { keptBytes } from "./keptBytes.ts";
import { loadCast } from "./loadCast.ts";
import { readWalk } from "./readWalk.ts";
import { stringifyObservation } from "./stringifyObservation.ts";
import { walkEdits } from "./walkEdits.ts";

const counter = countWalkCalls();

/** Count the actual SDK requests separately from CPU sampling. Emit each completed request before starting another. */
export const walkAudit: IMotionWorkload<loadCast.ISource & { geometry: typeof Geometry }> &
    Pick<typeof counter, "instrumentBundle"> = {
  instrumentBundle: counter.instrumentBundle,
  name: "walk-audit",
  inputs: [{ count: ["1", "2"], sessions: ["all"] }],
  load: (read) => ({ ...loadCast(read), geometry: read<typeof Geometry>("@automovie/geometry") }),
  required: () => [],
  async run(source, { input, seed, observe, progress, workSinceLast, report }) {
    assert(observe && workSinceLast && progress);
    const count = Number(input.count);
    assert(count === 1 || count === 2);
    const { sessions } = input;
    assert(sessions === "all" || sessions === "retained" || sessions === "fresh");
    const before = keptBytes();
    const open = () => new source.compiler.AutoMovieCompiler({ brands: types, observe });
    const session = open();
    const parity: string[] = [];
    const outputs: Record<string, string> = {};
    const original = new Map<string, string>();
    const record = (phase: string, data: unknown) => progress(phase + ".observed", stringifyObservation(data));
    const measureCalls = <Value>(phase: string, run: () => Value) =>
      counter.measure(run, (calls, stack) => record(phase + ".partial", {
        atUs: Number(process.hrtime.bigint() / 1000n), cpuUs: process.cpuUsage(), calls, stack,
      }));
    const workFor = (name: string) => {
      const work = workSinceLast();
      const read = name.endsWith(".read");
      const undo = name.endsWith("undo");
      for (const [key, amount] of Object.entries(work)) {
        if (!amount || !key.startsWith("walk.")) continue;
        const [, kind, group] = key.split(".");
        const repeated = kind === "opaqueRevisit";
        const calculation = kind === "poseSearch" || kind === "reserveProbe" || kind === "pairProof";
        const singleEdit = name === "distance" || name === "mark";
        const unrelated = group?.split("+").some((id) => id.startsWith("person-") && id !== "person-" + (count - 1));
        if ((calculation && (read || undo || (singleEdit && unrelated))) || (undo && repeated))
          parity.push(name + " " + key + " " + amount);
      }
      return work;
    };
    function capture(owner: AutoMovieCompiler, staging: IAutoMovieStaging) {
      const result = owner.staging.compile({ staging });
      const findings = { errors: result.success ? [] : result.errors, warnings: result.warnings ?? [] };
      const value = result.value;
      if (!value) return { findings, play: null };
      const { motion, report } = value;
      const reader = source.kinematics.AutoMovieKinematicsMotionPlaying.prepare({ motion });
      if (!reader.success) return { findings: { ...findings, reader: reader.errors }, play: null };
      return { findings, play: { motion, report, reader: reader.value } };
    }
    const request = async (name: string, owner: AutoMovieCompiler, staging: IAutoMovieStaging) => {
      progress(name + ".compile");
      const { value: { findings, play }, calls } = measureCalls(name + ".compile", () => capture(owner, staging));
      record(name + ".compile", { findings, calls, work: workFor(name), digest: play?.motion.digest,
        rounds: play?.report.rounds, limits: play?.report.limits, simulated: play?.report.simulated });
      if (findings.errors.length || !play) parity.push(name + " failed");
      if (!play) {
        outputs[name] = digestValue(findings);
        return;
      }
      const { motion, reader, report } = play;
      const seek = () => readWalk(motion, (at) => reader.read(at),
        source.geometry.AutoMovieGeometryRigidTransform, seed, name.endsWith("distance"));
      progress(name + ".read");
      const sample = measureCalls(name + ".read", seek);
      const measure = sample.value;
      if (measure.metrics.length !== count) parity.push(name + " actor count");
      for (const { id, poses } of measure.metrics) {
        if (name === (sessions === "fresh" ? "fresh.original" : "original")) original.set(id, poses);
        const changed = (name.endsWith("distance") || name.endsWith("mark")) && id === "person-" + (count - 1);
        if (!changed && original.get(id) !== poses) parity.push(name + " changed " + id);
      }
      // A retained answer may share objects that a fresh session builds apart.
      const hash = digestValue([motion.digest, report, motion.instants, motion.relations, motion.events, findings, measure.hash]);
      outputs[name] = hash;
      record(name + ".read", { ...measure, hash, calls: sample.calls, work: workFor(name + ".read") });
      for (const miss of measure.misses) parity.push(name + " " + miss);
      return { seek, hash: measure.hash };
    };
    try {
      progress("declare");
      const stage = createCast(session, source, "person", count);
      const edits = walkEdits(stage);
      const inputHash = digest(edits);
      record("declare", { seed, inputHash, count, sessions, work: workSinceLast() });
      if (sessions !== "fresh") {
        const first = await request("original", session, edits.original);
        await request("distance", session, edits.distance);
        await request("undo", session, edits.original);
        if (outputs.undo !== outputs.original) parity.push("undo changed the original");
        if (outputs.distance === outputs.original) parity.push("distance did not change the walk");
        if (first) {
          progress("retained.read");
          const retained = measureCalls("retained.read", first.seek);
          record("retained.read", { hash: retained.value.hash, calls: retained.calls, work: workFor("retained.read") });
          if (first.hash !== retained.value.hash) parity.push("retained reader changed");
        }
      }
      for (const [name, staging] of Object.entries(edits)) {
        if (sessions !== "fresh" && name !== "original" && name !== "distance") {
          await request(name, session, staging);
          await request(name + ".undo", session, edits.original);
          if (outputs[name + ".undo"] !== outputs.original) parity.push(name + " undo changed the original");
        }
        if (sessions === "retained") continue;
        const fresh = open();
        try {
          progress("fresh." + name + ".declare");
          const declared = fresh.replace(stage.declarations);
          assert(declared.success);
          record("fresh." + name + ".declare", { work: workSinceLast() });
          await request("fresh." + name, fresh, staging);
          // Split captures compare these same digests in the profile job.
          if (sessions === "all" && outputs["fresh." + name] !== outputs[name]) parity.push(name + " differs from fresh");
        } finally {
          fresh.close();
          workSinceLast();
        }
      }
      const openBytes = keptBytes() - before;
      record("complete", { outputs, parity, openBytes });
      report({ outcome: "measured", inputHash, outputHash: digest(outputs), outputs, parity, openBytes });
    } finally {
      session.close();
      progress("closed");
    }
  },
};
