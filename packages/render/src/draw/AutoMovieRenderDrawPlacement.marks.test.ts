import type {
  IAutoMovieConstraintError,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionReader,
  IAutoMovieStagedLoad,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawPlacement,
  AutoMovieRenderFilm,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawScene,
} from "../index";
import { createTestProduction } from "../internal/test/engine/createTestProduction";
import { stageTestProduction } from "../internal/test/engine/stageTestProduction";

const plain = AutoMovieRenderInspectionRequest.parseRequest(() => undefined);

test("forwards binding and read findings to each placement observer", async (): Promise<void> => {
  const events: string[] = [];
  const fault = (reason: string): IAutoMovieConstraintError => ({
    domain: "constraint", path: "$.source", value: 0, severity: "warning", kind: "missing",
    expected: "A measured contact.", reason, fix: "Record the point.",
  });
  const subject: IAutoMovieRenderDrawScene = {
    scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(), markKinds: ["contact"],
    durationSeconds: 4, fps: 24, width: 160, height: 90, dispose: () => {},
    seek: async (seconds) => { events.push("seek " + seconds); },
    prepareMarks: (asks, report) => {
      assert.ok(asks("contact") && !asks("force"));
      events.push("bound");
      report?.([fault("binding")]);
      return (seconds) => {
        report?.([fault("first " + seconds)]);
        report?.([fault("last " + seconds)]);
        return [];
      };
    },
  };
  assert.equal(AutoMovieRenderDraw.prepareInspectionMarks(subject, plain), undefined);
  assert.equal(AutoMovieRenderDraw.reportMarkFindings(undefined, "stage", { filmTime: 0 }, []), undefined);
  const page = new AutoMovieRenderDrawPlacement("stage", subject, { localClippingEnabled: false });
  try {
    await page.inspect(plain, 0);
    for (const t of [1, 2]) {
      await page.inspect({ ...plain, marks: ["contact"] }, t,
        () => { events.push("placed " + t); }, undefined, undefined,
        (items) => { events.push(...items.map(({ reason }) => t + ": " + reason)); });
    }
    assert.deepEqual(events, [
      "seek 0", "bound",
      "seek 1", "placed 1", "1: binding", "1: first 1", "1: last 1",
      "seek 2", "placed 2", "2: binding", "2: first 2", "2: last 2",
    ]);
  } finally {
    page.restore();
  }
  const constraints: IAutoMovieConstraintError[] = [];
  const selected = AutoMovieRenderDraw.prepareInspectionMarks(
    subject, { ...plain, marks: ["contact"] }, (items) => { constraints.push(...items); },
  );
  assert.deepEqual(constraints, []);
  assert.deepEqual(selected?.(3), []);
  const packet = AutoMovieRenderDraw.reportMarkFindings(undefined, "stage", { filmTime: 3 }, constraints);
  assert.equal(packet?.scope, "stage");
  assert.equal(packet?.time.filmTime, 3);
  assert.deepEqual(packet?.findings.map(({ message }) => message), ["binding", "first 3", "last 3"]);
  assert.deepEqual(packet?.findings.map(({ source }) => source), constraints);
  assert.deepEqual(packet?.coverage.map(({ key }) => key), ["$.source#0", "$.source#1", "$.source#2"]);
});

test("reports staged load findings on the first requested pass and keeps partial forces", async (): Promise<void> => {
  const origin = { x: 0, y: 0, z: 0 };
  const frame = {
    type: "fixed", body: 0, link: 0, site: -1,
    transform: { position: origin, rotation: { ...origin, w: 1 } },
  } as const;
  const base = stageTestProduction(createTestProduction([{ shot: "yard", duration: 4 }]), {
    "play-0": { bodies: ["cart"], motion: { relations: [{
      statement: { path: ["load"], passes: [] }, interval: { start: 0, end: 4 }, lead: -1, a: frame, b: frame,
    }] } },
  });
  const force: IAutoMovieStagedLoad = {
    type: "loaded", point: origin, force: { ...origin, y: 1 }, moment: origin,
  };
  const warning = {
    domain: "compiler", producer: "film.stagingLoads", severity: "warning", kind: "service",
    path: "$.load", value: null, segments: ["load"], sources: [], iterations: [],
    expected: "Measured mass.", reason: "Mass unavailable.", fix: "State the mass.",
  } as const;
  const error = { ...warning, severity: "error", reason: "No solution." } as const;
  const reads: number[] = [];
  const staging: Pick<IAutoMovieProductionReader, "layer" | "stagingLoads"> = {
    layer: (entryId, seconds) => {
      const result = base.layer(entryId, seconds);
      assert.ok(result.success);
      const { view } = result.value;
      const staged = view.staged!;
      const sample = { ...staged.sample, relations: Int32Array.of(0) };
      return { success: true, value: { ...result.value, view: { ...view, staged: { ...staged, sample } } } };
    },
    stagingLoads: (entryId, seconds, side) => {
      assert.equal(entryId, "play-0");
      assert.equal(side, "right");
      reads.push(seconds);
      if (seconds === 0) return { success: true, value: [force], warnings: [warning] };
      if (seconds === 1) return { success: false, value: [force], errors: [error], warnings: [warning] };
      if (seconds === 2) return { success: false, value: null, errors: [error] };
      return { success: true, value: [null] };
    },
  };
  const production = Object.assign(Object.create(base) as IAutoMovieProductionReader, staging);
  const subject = await AutoMovieRenderFilm.subject("yard", {
    durationSeconds: 4, fps: 24,
    create: async () => ({
      scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(), playback: { production },
      seek: () => {}, dispose: () => {},
    }),
  }).create();
  try {
    for (const second of [0, 1, 2, 3]) {
      await subject.seek(second);
      for (const kind of ["force", "force", "contact"]) {
        const before = AutoMovieRenderDraw.observeAutoMoviePlacedInspection(subject, second, "capture", undefined, false, "none");
        const projected: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">[] = [];
        const constraints: IAutoMovieConstraintError[] = [];
        const read = AutoMovieRenderDraw.prepareInspectionMarks(subject, { ...plain, marks: [kind] },
          (items, source?: typeof projected[number]) => {
            constraints.push(...items);
            if (source) projected.push(source);
          });
        const marks = read!(second);
        const expected = kind === "contact" || second === 3 ? [] : second === 0 ? [warning] : second === 1 ? [error, warning] : [error];
        assert.deepEqual(projected.flatMap(({ findings }) => findings.map(({ source }) => source)), expected);
        assert.deepEqual(constraints, []);
        assert.ok(before);
        assert.ok(before.findings.some(({ code }) => code === "body-undrawn"));
        assert.ok(!before.findings.some(({ check }) => check === "staged-loads"));
        const after = AutoMovieRenderDraw.reportMarkFindings(before, "yard", { filmTime: second }, projected);
        assert.ok(after);
        assert.deepEqual(after.findings, [...before.findings, ...projected.flatMap(({ findings }) => findings)]);
        assert.deepEqual(after.coverage, [...before.coverage, ...projected.flatMap(({ coverage }) => coverage)]);
        if (!expected.length) assert.equal(after, before);
        for (const [index, source] of expected.entries()) {
          const row: IAutoMovieInspectionDiagnostics.IFinding = after.findings[before.findings.length + index]!;
          assert.equal(row.check, "staged-loads");
          assert.equal(row.source, source);
          assert.equal(after.coverage[before.coverage.length + index]?.key, row.key);
        }
        assert.deepEqual(marks.map(({ kind }) => kind), kind === "contact" || second < 2 ? [kind] : []);
      }
    }
    assert.deepEqual(reads, [0, 1, 2, 3]);
  } finally {
    subject.dispose();
  }
});
