import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieSequence, IAutoMovieShot } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderFilm } from "../../film/AutoMovieRenderFilm";
import { planCaptionSidecar } from "../caption-text/planCaptionSidecar";
import { sliceCaptionSidecar } from "../caption-text/sliceCaptionSidecar";
import { planPoseKeypointSidecar } from "../capture-evidence/planPoseKeypointSidecar";
import { planRenderSequence } from "../chunked-sequence/planRenderSequence";
import { statelessFilm } from "../compiler-services/statelessFilm";
import { describeDrawScene } from "../draw-session/describeDrawScene";
import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import { createTestProduction } from "../test/engine/createTestProduction";
import { prepareNestedPlay } from "./prepareNestedPlay";

test.each([8, 16])("one layout supplies %i named and central seeks including graphics", async (count) => {
  const base = createTestProduction(Array.from({ length: count }, (_, i) => ({
    shot: "repeat", duration: 1, start: i % 2,
  })));
  let reads = 0;
  const reader = {
    ...base,
    get layout() {
      ++reads;
      return structuredClone(base.layout);
    },
  };
  const shots: number[] = [];
  const mounted = await AutoMovieRenderFilm.subject("layer", {
    durationSeconds: count, fps: 24,
    create: async () => ({
      scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), playback: { production: reader },
      seek() {}, seekShot(_shot, time) { shots.push(time); }, dispose() {},
    }),
  }).create();
  try {
    for (let i = count - 1; i >= 0; --i) {
      await mounted.seek(i + 0.25);
      await mounted.seekShot!("repeat", i % 2 + 0.25, i + 0.25, "play-" + i);
    }
    assert.deepEqual(shots, Array.from({ length: count }, (_, i) => (count - 1 - i) % 2 + 0.25));
    assert.equal(reads, 1);
  } finally {
    mounted.dispose();
  }
});

function sequence(binding: boolean, preparation: boolean): IAutoMovieSequence {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const shot: IAutoMovieShot = {
    type: "shot", id: "target", name: null, subjects: [],
    scene: {
      type: "scene", id: "stage", name: null, environment: null,
      staging: {
        type: "staging", id: "trial", clearance: null,
        gravity: { x: 0, y: -9.80665, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        end: { type: "instant", id: "stop" },
        statements: [{ type: "instant", id: "stop", at: { type: "second", second: 4 } }],
        bodies: [{ id: "mark", fixed: true, start: { in: { type: "world" }, place: frame },
          rig: { type: "rig", id: "point", links: [{ id: "mark", mass: null, solids: [] }] } }],
      },
    },
    source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: binding ? 5 : 4 } },
    events: [{ id: "cue", kind: "arrival", subjects: ["mark"], at: { type: "second", seconds: 2 } }],
    placement: { type: "fixed", frame: { ...frame, position: { x: 0, y: 0, z: 4 } } },
    solve: { type: "track" }, lightSet: null, focus: { type: "distance", metres: 4 },
    lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
    exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
    clearance: { type: "refuse", radius: 0.1 },
  };
  return {
    type: "sequence", id: "cut", name: null, rate: { numerator: 24000, denominator: 1001 },
    entries: [{ type: "play", id: "first", shot, transition: null, playbackRate: 2,
      trim: { type: "seconds", start: 1, duration: 2 }, requiredEvents: [preparation ? "missing" : "cue"] }],
  };
}

test("retains binding and preparation findings through edits, close and an exact Render seek", async () => {
  const compiler = new AutoMovieCompiler({ capacity: 0 });
  const film = statelessFilm();
  function prepare(binding: boolean, preparation: boolean, first = false) {
    const input = sequence(binding, preparation);
    const edit = first ? compiler.add(input) : compiler.update(input);
    assert.ok(edit.success);
    const result = compiler.film.prepare("cut");
    assert.ok(result.success);
    assert.deepEqual(result.warnings?.map((row) => row.producer) ?? [],
      [...(binding ? ["film.bind"] : []), ...(preparation ? ["film.events"] : [])]);
    return result;
  }
  function check(result: ReturnType<typeof prepare>) {
    const events = film.events(result.value);
    assert.deepEqual(events.warnings, result.warnings);
    assert.deepEqual(film.schedule(result.value).warnings, result.warnings);
    assert.deepEqual(events.value?.map((event) => [event.id, event.productionSecond]), [["cue", 0.5]]);
    if (events.warnings?.length) Reflect.set(events.warnings[0]!, "reason", "changed");
    assert.deepEqual(film.events(result.value).warnings, result.warnings);
  }
  const retained = (() => {
    try {
      const bound = prepare(true, false, true);
      const prepared = prepare(false, true);
      const both = prepare(true, true);
      const clean = prepare(false, false);
      const undo = prepare(true, true);
      assert.deepEqual(film.events(undo.value), film.events(both.value));
      for (const result of [bound, prepared, both, clean, undo]) {
        check(result);
        assert.deepEqual(compiler.film.schedule(result.value).warnings, result.warnings);
        assert.deepEqual(compiler.film.events(result.value).warnings, result.warnings);
      }
      return both;
    } finally {
      compiler.close();
    }
  })();
  check(retained);
  const reader = retained.value;
  const resolve = prepareNestedPlay(reader, preparePlacedPlay(reader).first);
  for (const local of [3, 1, 2, 1.125, 2]) {
    const target = resolve("target", local)!;
    assert.deepEqual(target, { entryId: "first", filmSeconds: (local - 1) / 2, exactClock: true });
    assert.equal(reader.layer(target.entryId, target.filmSeconds).value?.view.shotSecond, local);
  }
  assert.equal(resolve("target", 0.5)?.exactClock, false);
  assert.equal(resolve("target", 3.5)?.exactClock, false);
  const seeks: number[] = [];
  const mounted = await AutoMovieRenderFilm.subject("retained", {
    durationSeconds: 1, fps: 24000 / 1001,
    create: async () => ({
      scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(),
      playback: { production: reader }, seek: (time) => { seeks.push(time); }, dispose() {},
    }),
  }).create();
  try {
    const subject = describeDrawScene("retained", mounted);
    const sidecar = planPoseKeypointSidecar({ production: reader });
    const captions = planCaptionSidecar({
      production: reader,
      script: { logline: "Arrival", theme: "Arrival", beats: [] },
    });
    const chunk = sliceCaptionSidecar(captions, 1, 3);
    const plan = planRenderSequence({
      production: reader,
      spec: {
        target: reader.sequenceId,
        frameFormat: { fps: 24000 / 1001, width: 64, height: 36 },
        toneMapping: "none", codec: "h264", pixelFormat: "yuv420p", crf: 20,
      },
    });
    assert.equal(sidecar.frameCount, subject.schedule!.frames.length);
    assert.ok(sidecar.frames.length > 0);
    assert.equal(captions.frameCount, sidecar.frameCount);
    assert.equal(plan.frameCount, sidecar.frameCount);
    assert.equal(chunk.frameCount, 2);
    assert.deepEqual(chunk.scheduleFindings, retained.warnings);
    Reflect.set(chunk.scheduleFindings![0]!, "reason", "changed after slicing");
    assert.deepEqual(captions.scheduleFindings, retained.warnings);
    assert.deepEqual(plan.scheduleFindings, retained.warnings);
    assert.deepEqual(subject.scheduleFindings, retained.warnings);
    assert.deepEqual(sidecar.scheduleFindings, retained.warnings);
    Reflect.set(subject.scheduleFindings![0]!, "reason", "changed after capture");
    assert.deepEqual(sidecar.scheduleFindings, retained.warnings);
    assert.deepEqual(describeDrawScene("retained", mounted).scheduleFindings, retained.warnings);
    await mounted.seek(0.5625);
    assert.equal(seeks.at(-1), 0.5625);
    const inspected = mounted.inspectPlaced?.({
      time: { filmTime: 0.5625 }, scene: mounted.scene, camera: mounted.camera,
      width: mounted.width, height: mounted.height, mode: "viewer",
    });
    const cues = inspected?.findings.filter((row) => row.check === "playback-cue-admission");
    assert.deepEqual(cues?.map((row) => row.source), retained.warnings);
    assert.deepEqual(cues?.map((row) => row.blocks), [false, false]);
    assert.deepEqual(inspected?.coverage.filter((row) => row.check === "playback-cue-admission")
      .map((row) => row.key), cues?.map((row) => row.key));
  } finally {
    mounted.dispose();
  }
});
