import type { IMotionRow } from "../IMotionRow.ts";

/**
 * The old implementation is the control, including any redundant writes it made.
 * Both deliveries must leave no buffer alive. The candidate must perform exactly
 * one copy per changed slot and none on replay.
 */
export function compareFormationWork(base: IMotionRow, head: IMotionRow): string[] {
  const faults: string[] = [];
  const expect = (key: string, actual: unknown, wanted: unknown): void => {
    if (actual !== wanted) faults.push(`${key}: expected ${wanted}, received ${actual}`);
  };
  const slots = Number(head.input.count);
  const stride = 16 * Float32Array.BYTES_PER_ELEMENT;
  const edits = 1 + Number(head.fps);
  const frames = 1 + Number(head.fps) * Number(head.duration);
  for (const [side, row] of [["base", base], ["head", head]] as const) {
    // A missing statistic on both sides cannot be detected by comparing
    // the keys of the two rows. Check the full frame schedule separately.
    const turn = row.input.variant === "turn";
    const timing = (stage: string, playback: boolean): void => {
      const record = row[stage] as Readonly<Record<string, number>> | undefined;
      const name = side + "." + stage + ".";
      const read = (field: string): number => {
        const value = record?.[field];
        if (value === undefined || !Number.isFinite(value) || value < 0) {
          faults.push(name + field + " missing or invalid");
          return NaN;
        }
        return value;
      };
      read("wallMs");
      read("cpuMs");
      if (!playback) return;
      expect(name + "frames", record?.frames, frames);
      const budget = 1000 / Number(row.fps);
      expect(name + "budgetMs", record?.budgetMs, budget);
      const missed = read("missedFrames");
      if (!Number.isSafeInteger(missed) || missed > frames) faults.push(name + "missedFrames outside playback");
      read("heapUsedBeforeBytes");
      read("heapUsedAfterBytes");
      let previous = 0;
      for (const [field, share] of [
        ["p50Ms", 0.5], ["p95Ms", 0.95], ["p99Ms", 0.99], ["maxMs", 1],
      ] as const) {
        const current = read(field);
        if (current < previous) faults.push(name + field + " out of order");
        // A duration equal to the deadline belongs to the timely prefix of the sorted frames.
        if (Number.isFinite(current) && Number.isSafeInteger(missed) && missed <= frames &&
            (current > budget) !== (Math.ceil(frames * share) > frames - missed))
          faults.push(name + "missedFrames contradicts " + field);
        previous = current;
      }
    };
    for (const stage of [
      "preparation", "compile", "build", "first", "verify", "release",
      "complete", "completeObserved", "observation", "delivery", "deliveredFirst", "deliveredEdit",
      ...(turn ? ["posePreparation", "poseBuild", "poseRelease", "particleBuild"] : []),
    ]) timing(stage, false);
    for (const stage of [
      "sample", "repeat", "deliveredRepeat", "deliveredSample",
      ...(turn ? ["unchangedPose", "joint", "morph", "material", "particles"] : []),
    ]) timing(stage, true);
    expect(side + ".fps", row.fps, 60);
    expect(side + ".duration", row.duration, 3);
    // Agreement between two empty lifecycles does not establish delivery.
    // Each population has a visible, materialized batch and an edited tier.
    for (const key of ["matrixBuffers", "batches", "materials", "editedTiers", "drawCalls", "images"]) {
      const value = row[key];
      const minimum = key === "images" ? 0 : 1;
      if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimum)
        faults.push(side + "." + key + " missing or invalid");
    }
    if (row.work !== undefined && (row.work === null || typeof row.work !== "object"))
      faults.push(side + ".work missing or invalid");
    expect(side + ".initialBytes", row.initialBytes, slots * stride);
    expect(side + ".initialCalls", row.initialCalls, row.matrixBuffers);
    if (typeof row.expectedDeliveryHash !== "string" || !row.expectedDeliveryHash.length)
      faults.push(side + " missing delivery witness");
    expect(side + ".deliveryHash", row.deliveryHash, row.expectedDeliveryHash);
    expect(side + ".matrixBytes", row.matrixBytes, slots * stride);
    expect(side + ".editVersions", row.editVersions, 1);
    expect(side + ".editedBytes", row.editedBytes, stride);
    expect(side + ".editedCalls", row.editedCalls, 1);
    for (const phase of ["placementMatrixCopies", "hostMatrixCopies"]) {
      const memory = row[phase] as Readonly<Record<string, number>> | undefined;
      const prefix = side + "." + phase;
      expect(prefix + ".peak", memory?.peak, slots * stride);
      expect(prefix + ".allocated", memory?.allocated, row.matrixBuffers);
      expect(prefix + ".freed", memory?.freed, row.matrixBuffers);
      expect(prefix + ".retained", memory?.retained, 0);
      expect(prefix + ".buffers", memory?.buffers, 0);
    }
    if (row.work) {
      // Both runs must exercise the real sites, even if the control
      // spends more work than the candidate on repeated samples.
      const check = (name: string, wanted: number): void => {
        const key = "formation." + name;
        expect(side + "." + key, row.work?.[key], wanted);
      };
      for (const phase of ["placement", "start"])
        check(phase + ".initialMatrixWrites", slots);
      for (const [phase, samples] of Object.entries({
        start: 1, repeat: frames, edit: 1, playback: frames,
      }))
        check(phase + ".slotSamples", samples);
      // Initial frame, warm-up, playback, seven time points in four
      // orders, two holds, repeat setup, repeats and one changed edit.
      check("placement.slotSamples", 1 + 12 + frames + 7 * 4 + 2 + 1 + frames + 1);
    }
  }
  for (const key of ["heldVersions", "repeatVersions", "repeatedBytes", "repeatedCalls"])
    expect(key, head[key], 0);
  expect("playbackCalls", head.playbackCalls, edits);
  expect("playbackBytes", head.playbackBytes, edits * stride);
  for (const key of ["batches", "drawCalls", "matrixBuffers", "editedTiers", "materials", "images"])
    expect(key, head[key], base[key]);
  expect("counted control", base.work !== undefined, head.work !== undefined);
  if (head.work) {
    const work = head.work;
    // A repeated request must reach the sampler. Absence of the whole probe
    // cannot look like zero writes. One version covers all the visible tiers.
    const count = (phase: string, name: string, wanted: number): void => {
      const key = `formation.${phase}.${name}`;
      expect(key, work[key] ?? 0, wanted);
    };
    count("start", "slotComparisons", 0);
    count("start", "tierBoundsInvalidations", Number(head.editedTiers));
    count("repeat", "slotComparisons", 9 * frames);
    count("edit", "slotComparisons", 2);
    count("playback", "slotComparisons", 2 * edits + 9 * (frames - edits));
    count("playback", "tierBoundsInvalidations", edits * Number(head.editedTiers));
    for (const name of ["slotMatrixWrites", "slotRanges", "slotVersions", "placementSnapshots"]) {
      count("start", name, 1);
      count("repeat", name, 0);
      count("edit", name, 1);
      count("playback", name, edits);
    }
    count("repeat", "tierBoundsInvalidations", 0);
    count("edit", "tierBoundsInvalidations", Number(head.editedTiers));
    // A version that keeps the spheres itself builds one again only where a
    // member moved. How many meshes it looks at to find them is a record.
    if (work["formation.start.boundChecks"] !== undefined) {
      count("repeat", "boundSpheres", 0);
      count("edit", "boundSpheres", Number(head.editedTiers));
      count("playback", "boundSpheres", edits * Number(head.editedTiers));
    }
    for (const phase of ["start", "repeat", "edit", "playback"]) {
      count(phase, "arrangementMatrixWrites", 0);
      count(phase, "arrangementVersions", 0);
      if (phase !== "start") count(phase, "initialMatrixWrites", 0);
    }
  }
  return faults;
}
