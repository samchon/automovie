import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { compareFormationWork } from "./compareFormationWork.ts";
import { compareRows } from "./compareRows.ts";
import { markFormations } from "./markFormations.ts";
import { markWorkload } from "./markWorkload.ts";

const stage = { wallMs: 1, cpuMs: 1 };
const sample = {
  ...stage, frames: 181, budgetMs: 1000 / 60, missedFrames: 0,
  p50Ms: 0.001, p95Ms: 0.002, p99Ms: 0.003, maxMs: 0.01,
  heapUsedBeforeBytes: 1024, heapUsedAfterBytes: 1060,
};
const row: IMotionRow = {
  workload: "formations", input: { count: "12", variant: "turn" },
  outcome: "measured", fps: 60, duration: 3, inputHash: "input", outputHash: "output",
  matrixBuffers: 1, batches: 2, drawCalls: 1, editedTiers: 2,
  initialBytes: 768, initialCalls: 1, matrixBytes: 768, editedBytes: 64, editedCalls: 1,
  expectedDeliveryHash: "delivered", deliveryHash: "delivered",
  repeatVersions: 0, heldVersions: 0, editVersions: 1, repeatedBytes: 0, repeatedCalls: 0,
  preparation: stage, compile: stage, build: stage, first: stage, verify: stage, release: stage,
  observation: stage, completeObserved: stage, complete: stage, delivery: stage,
  deliveredFirst: stage, deliveredEdit: stage, materials: 1, images: 0,
  posePreparation: stage, poseBuild: stage, poseRelease: stage, particleBuild: stage,
  sample, repeat: sample, deliveredSample: sample, deliveredRepeat: sample,
  unchangedPose: sample, joint: sample, morph: sample, material: sample, particles: sample,
  playbackCalls: 61, playbackBytes: 3904,
  hostMatrixCopies: { allocated: 1, freed: 1, retained: 0, buffers: 0, peak: 768 },
  placementMatrixCopies: { allocated: 1, freed: 1, retained: 0, buffers: 0, peak: 768 },
  work: {
    "formation.placement.initialMatrixWrites": 12, "formation.placement.slotSamples": 407,
    "formation.start.initialMatrixWrites": 12,
    "formation.start.slotSamples": 1, "formation.start.slotMatrixWrites": 1,
    "formation.start.slotRanges": 1, "formation.start.slotVersions": 1,
    "formation.start.placementSnapshots": 1, "formation.start.tierBoundsInvalidations": 2,
    "formation.edit.slotComparisons": 2, "formation.playback.slotComparisons": 1202,
    "formation.playback.tierBoundsInvalidations": 122,
    "formation.repeat.slotSamples": 181, "formation.repeat.slotComparisons": 1629,
    "formation.edit.slotSamples": 1, "formation.edit.slotMatrixWrites": 1,
    "formation.edit.slotRanges": 1, "formation.edit.slotVersions": 1,
    "formation.edit.placementSnapshots": 1, "formation.edit.tierBoundsInvalidations": 2,
    "formation.playback.slotSamples": 181, "formation.playback.slotMatrixWrites": 61,
    "formation.playback.slotRanges": 61, "formation.playback.slotVersions": 61,
    "formation.playback.placementSnapshots": 61,
    "formation.start.boundChecks": 2, "formation.start.boundSpheres": 2,
    "formation.repeat.boundChecks": 362, "formation.edit.boundSpheres": 2,
    "formation.playback.boundSpheres": 122,
  },
};

test("the counted frame guard rejects repeated writes even when versions and hashes agree", () => {
  const baseline = { ...row, repeatedBytes: 181 * 64, repeatedCalls: 181, repeatVersions: 181 };
  const judge = (change: Partial<IMotionRow>) => compareRows(
    { compare: compareFormationWork, required: () => ["outputHash"], exact: true },
    [baseline], [{ ...row, ...change }],
    () => { throw new Error("The comparison must use the rows alone"); },
  );
  assert.equal(judge({}).status, "equal");
  for (const [name, value] of Object.entries({
    "placement.slotSamples": 406, "start.slotRanges": 0, "start.slotVersions": 0,
    "start.placementSnapshots": 0, "playback.tierBoundsInvalidations": 121,
    "edit.slotComparisons": 1, "playback.slotComparisons": 1201,
    "repeat.slotMatrixWrites": 1, "repeat.slotRanges": 1, "repeat.slotSamples": 0,
    "repeat.tierBoundsInvalidations": 2, "repeat.placementSnapshots": 1,
    "edit.slotVersions": 2, "edit.slotMatrixWrites": 0, "edit.tierBoundsInvalidations": 1,
    "edit.arrangementMatrixWrites": 12, "playback.slotMatrixWrites": 60,
    "repeat.boundSpheres": 2, "edit.boundSpheres": 24, "playback.boundSpheres": 362,
  })) {
    const key = "formation." + name;
    const verdict = judge({ work: { ...row.work, [key]: value } });
    assert.equal(verdict.status, "fault");
    assert.ok(verdict.faults.some((fault) => fault.includes(key)));
  }
  for (const change of [
    { repeatedBytes: 64 }, { editedCalls: 2 }, { editVersions: 0 },
    { deliveryHash: "wrong slot" }, { initialCalls: 2 },
    { placementMatrixCopies: { ...row.placementMatrixCopies as object, retained: 64 } },
    { playbackBytes: 3903 }, { deliveredSample: { ...sample, frames: 180 } },
    { hostMatrixCopies: { ...row.hostMatrixCopies as object, retained: 768 } },
    { work: undefined },
  ]) assert.equal(judge(change).status, "fault");
});

test("the counted frame guard reconciles strict misses with every reported rank", () => {
  // At 181 frames the nearest ranks are 91, 172, 180 and 181. A frame
  // exactly on its deadline still belongs to the timely prefix.
  for (const [timely, late, field] of [
    [0, 1, "maxMs"], [1, 2, "p99Ms"], [9, 10, "p95Ms"], [90, 91, "p50Ms"],
  ] as const) {
    for (const [actual, wrong] of [[timely, late], [late, timely]] as const) {
      const durations = Array.from({ length: 181 }, (_, i) =>
        sample.budgetMs + Number(i < actual)).reverse();
      const playback = {
        ...sample, missedFrames: actual, p50Ms: durations[90], p95Ms: durations[171],
        p99Ms: durations[179], maxMs: durations[180],
      };
      for (const stage of ["joint", "morph", "material", "unchangedPose", "particles", "sample",
        "repeat", "deliveredRepeat", "deliveredSample"]) {
        const good = { ...row, [stage]: playback };
        assert.deepEqual(compareFormationWork(good, good), []);
        const invalid = { ...row, [stage]: { ...playback, missedFrames: wrong } };
        assert.deepEqual(compareFormationWork(invalid, invalid), ["base", "head"].map(
          (side) => `${side}.${stage}.missedFrames contradicts ${field}`,
        ));
      }
    }
  }
});

test("the counted frame guard rejects the same missing measurement on both revisions", () => {
  for (const [stageName, field] of [
    ["delivery", "cpuMs"], ["release", "wallMs"], ["poseRelease", "wallMs"],
    ["morph", "frames"], ["repeat", "missedFrames"], ["deliveredSample", "p99Ms"],
    ["sample", "budgetMs"], ["particles", "heapUsedAfterBytes"],
  ] as const) {
    const changed = { ...row, [stageName]: { ...row[stageName] as object, [field]: undefined } };
    const faults = compareFormationWork(changed, changed);
    for (const side of ["base", "head"])
      assert.ok(faults.some((fault) => fault.includes([side, stageName, field].join("."))));
  }
});

test("the counted frame guard requires both buffer lifecycles even on matching revisions", () => {
  for (const phase of ["placementMatrixCopies", "hostMatrixCopies"])
    for (const field of ["allocated", "freed", "buffers", "retained", "peak"]) {
      const missing = { ...row, [phase]: { ...row[phase] as object, [field]: undefined } };
      const faults = compareFormationWork(missing, missing);
      for (const side of ["base", "head"])
        assert.ok(faults.some((fault) => fault.includes([side, phase, field].join("."))));
    }
  for (const key of ["matrixBuffers", "batches", "materials", "editedTiers", "drawCalls", "images", "work"]) {
    const missing = { ...row, [key]: null };
    const faults = compareFormationWork(missing, missing);
    for (const side of ["base", "head"])
      assert.ok(faults.some((fault) => fault.includes(side + "." + key)));
  }
  const empty = { allocated: 0, freed: 0, buffers: 0, retained: 0, peak: 768 };
  const impossible = {
    ...row, matrixBuffers: 0, initialCalls: 0, placementMatrixCopies: empty, hostMatrixCopies: empty,
  };
  assert.ok(compareFormationWork(impossible, impossible).some((fault) => fault.includes("matrixBuffers")));
});

test("formation counters refuse missing, repeated or already marked matrix writes", () => {
  const file = "packages/render/src/internal/formation-instancing/buildPopulationBatch.ts";
  const site = "mesh.setMatrixAt(index, props.matrix(slot));";
  const marks = markFormations();
  assert.equal(marks.instrument("elsewhere.ts", site), site);
  const marked = marks.instrument(file, site);
  assert.match(marked, /formation\.initialMatrixWrites/);
  assert.throws(() => marks.instrument(file, site), /Duplicate/);
  assert.throws(() => marks.finish(), /Missing/);
  assert.throws(() => markFormations().instrument(file, marked), /Duplicate/);
  for (const count of [0, 2])
    assert.throws(() => markFormations().instrument(file, site.repeat(count)), /Missing or repeated/);
  const arrangementFile = "packages/render/src/internal/formation-instancing/writePopulationArrangement.ts";
  const arrangementSite = [
    "if (translateOnly && array !== undefined) {",
    "  array[base + 12] = point.x;",
    "} else mesh.setMatrixAt(index, matrix(slot, designed, point, mirrored));",
    "instanceMatrix.needsUpdate = true;",
  ].join("\n");
  const markedArrangement = markFormations().instrument(arrangementFile, arrangementSite);
  assert.equal(markedArrangement.split("formation.arrangementMatrixWrites").length - 1, 2);
  assert.equal(markedArrangement.split("formation.arrangementVersions").length - 1, 1);
  assert.throws(() => markFormations().instrument(arrangementFile, markedArrangement), /Duplicate/);
  assert.throws(() => markFormations().instrument(arrangementFile, "instanceMatrix.needsUpdate = true;"), /Missing or repeated/);
});

test("formation counters cover the actual placement, rewrite and slot owners exactly once", async () => {
  const marker = await markWorkload("formations", [], false);
  assert.ok(marker);
  assert.equal(await markWorkload("formations", undefined, false), undefined);
  const root = "packages/render/src/internal/formation-instancing/";
  for (const name of [
    "buildPopulationBatch", "writePopulationArrangement", "placeSlotExceptions", "showPopulationChunks",
  ]) {
    const file = root + name + ".ts";
    const code = readFileSync(resolve(__dirname, "../../../../..", file), "utf8");
    const marked: string = marker.instrument(file, code);
    assert.throws(() => marker.instrument(file, code), /Duplicate/);
    if (name === "writePopulationArrangement") {
      assert.equal(marked.split("formation.arrangementMatrixWrites").length - 1, 2);
      assert.equal(marked.split("formation.arrangementVersions").length - 1, 1);
    }
    if (name === "showPopulationChunks")
      for (const part of ["batchVisits", "boundChecks", "boundSpheres"])
        assert.equal(marked.split("formation." + part).length - 1, 1);
    if (name === "placeSlotExceptions") {
      assert.equal(marked.split("formation.slotComparisons").length - 1, 9);
      for (const part of ["slotSamples", "slotRanges", "slotMatrixWrites", "slotVersions", "tierBoundsInvalidations"])
        assert.equal(marked.split("formation." + part).length - 1, 1);
    }
  }
  assert.deepEqual(marker.finish(), { formations: true });
});
