import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

import { controlDisplayFrame } from "./controlDisplayFrame";

/** A separately clocked original producer with an observable mount base. */
function mount() {
  const camera = new THREE.PerspectiveCamera(42, 1.5, 0.1, 100);
  camera.position.set(1, 2, 3);
  const operations: Array<["base" | "draw", number] | ["release", boolean] | "hold"> = [];
  let wall: number = 1000;
  let last: number = wall;
  let seconds: number = 3;
  let playing: boolean = true;
  const owner = controlDisplayFrame({
    camera,
    currentSeconds: () => seconds,
    assertActive: () => {},
    rebase: (at) => {
      operations.push(["base", at]);
      last = wall;
    },
    redraw: (at) => {
      operations.push(["draw", at]);
      seconds = at;
      last = wall;
    },
    freezeCompleted: () => {
      operations.push("hold");
      return (resume) => {
        operations.push(["release", resume]);
        if (!resume) playing = false;
      };
    },
  });
  return {
    camera,
    owner,
    operations,
    elapse: (duration: number): void => {
      wall += duration;
    },
    pause: (): void => {
      playing = false;
    },
    move: (at: number): void => {
      seconds = at;
    },
    tick: (): void => owner.frame(() => {
      if (playing) seconds += (wall - last) / 1000;
      last = wall;
      operations.push(["draw", seconds]);
    }),
  };
}

void test("transfers a native camera and completed source time as one frame", () => {
  const { owner, camera, operations, move } = mount();
  const saved = owner.control.capture();
  move(9);
  camera.position.set(8, 9, 10);
  owner.control.restore(saved);
  owner.control.redraw!();
  assert.deepEqual(camera.position.toArray(), [1, 2, 3]);
  assert.equal(owner.control.capture().elapsedSeconds, 3);
  assert.deepEqual(operations, [["base", 3], ["draw", 3], ["draw", 3]]);
  for (const invalid of [
    { ...saved, elapsedSeconds: -1 },
    { ...saved, camera: { ...saved.camera, type: "unknown" } },
  ]) {
    assert.throws(() => owner.control.restore(invalid), /transfer/i);
    assert.deepEqual(owner.control.capture(), saved);
  }
  assert.deepEqual(operations, [["base", 3], ["draw", 3], ["draw", 3]]);
});

void test("holds one original producer across nested leases and excludes the held wall time", () => {
  const { owner, operations, elapse, tick, pause, move } = mount();
  const first = owner.control.freeze!();
  const second = owner.control.freeze!();
  const saved = owner.control.capture();
  elapse(30_000);
  tick();
  assert.deepEqual(operations, ["hold"]);
  owner.control.redraw!();
  move(12);
  owner.control.restore(saved);
  first();
  first();
  tick();
  assert.deepEqual(operations, ["hold", ["draw", 3], ["base", 3], ["draw", 3]]);
  second();
  second();
  elapse(125);
  tick();
  assert.equal(owner.control.capture().elapsedSeconds, 3.125);
  assert.deepEqual(operations.slice(-3), [["base", 3], ["release", true], ["draw", 3.125]]);

  const ending = owner.control.freeze!();
  pause();
  elapse(14_000);
  ending();
  elapse(500);
  tick();
  assert.equal(owner.control.capture().elapsedSeconds, 3.125);

  const afterDisposal = owner.control.freeze!();
  owner.control.freeze!();
  owner.dispose();
  owner.dispose();
  afterDisposal();
  assert.deepEqual(operations.filter((entry) => Array.isArray(entry) && entry[0] === "release"), [
    ["release", true], ["release", true], ["release", false],
  ]);
  for (const operation of [
    owner.control.capture,
    () => owner.control.restore(saved),
    owner.control.redraw!,
    owner.control.freeze!,
    tick,
  ]) assert.throws(operation, /closed/i);
});

/** Open an original source with opt-in failure ports for boundary checks. */
function custom(
  ports: Partial<AutoMovieViewerDisplay.IFrameControlRequest>,
): AutoMovieViewerDisplay.IFrameControl {
  return controlDisplayFrame({
    camera: new THREE.PerspectiveCamera(),
    currentSeconds: () => 2,
    assertActive: () => {},
    rebase: () => {},
    redraw: () => {},
    ...ports,
  });
}

void test("preserves acquisition and release failures without inventing another lease", () => {
  const acquisition = new Error("source acquire failed");
  const refused = custom({ freezeCompleted: () => { throw acquisition; } });
  assert.throws(refused.control.freeze!, (error) => error === acquisition);
  let drew: boolean = false;
  refused.frame(() => {
    drew = true;
  });
  assert.equal(drew, true);

  const baseFault = new Error("mount failed to rebase");
  const releaseFault = new Error("producer refused resume");
  const attempts: boolean[] = [];
  const failed = custom({
    rebase: () => { throw baseFault; },
    freezeCompleted: () => (resume) => {
      attempts.push(resume);
      throw releaseFault;
    },
  });
  const release = failed.control.freeze!();
  let aggregate: AggregateError | undefined;
  assert.throws(release, (error) => {
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors, [baseFault, releaseFault]);
    aggregate = error;
    return true;
  });
  assert.throws(release, (error) => error === aggregate);
  assert.throws(() => failed.frame(() => assert.fail("uncertain source drew")), (error) => error === aggregate);
  failed.dispose();
  assert.deepEqual(attempts, [true]);

  const terminal = custom({
    freezeCompleted: () => (resume) => {
      attempts.push(resume);
      throw releaseFault;
    },
  });
  const late = terminal.control.freeze!();
  for (const _ of [0, 1])
    assert.throws(terminal.dispose, (error) => error === releaseFault);
  late();
  assert.deepEqual(attempts, [true, false]);
});

void test("rolls the borrowed camera and base back when the original source refuses a redraw", () => {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(1, 2, 3);
  let seconds: number = 2;
  const bases: number[] = [];
  const refusal = new Error("source refuses the first instant");
  const owner = custom({
    camera,
    currentSeconds: () => seconds,
    rebase: (at) => { bases.push(at); },
    redraw: (at) => {
      if (at === 0) throw refusal;
      seconds = at;
    },
  });
  const original = owner.control.capture();
  camera.position.set(5, 6, 7);
  const alternative = owner.control.capture();
  owner.control.restore(original);
  assert.throws(() => owner.control.restore({ ...alternative, elapsedSeconds: 0 }), (error) => error === refusal);
  assert.deepEqual(owner.control.capture(), original);
  assert.deepEqual(bases.slice(-2), [0, 2]);
  owner.control.restore({ ...alternative, elapsedSeconds: 3 });
  assert.deepEqual(camera.position.toArray(), [5, 6, 7]);
  assert.equal(owner.control.capture().elapsedSeconds, 3);
});

void test("retains the original source refusal first even if both independent rollbacks fail", () => {
  const camera = new THREE.PerspectiveCamera();
  const source = new Error("source changed camera ownership");
  const base = new Error("prior mount base cannot be restored");
  const times: number[] = [];
  const parent = new THREE.Group();
  const owner = custom({
    camera,
    rebase: (at) => {
      times.push(at);
      if (at === 2) throw base;
    },
    redraw: () => {
      parent.add(camera);
      throw source;
    },
  });
  const saved = owner.control.capture();
  assert.throws(() => owner.control.restore({ ...saved, elapsedSeconds: 0 }), (error) => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.errors.length, 3);
    assert.equal(error.errors[0], source);
    assert.match(String(error.errors[1]), /detached auto-updating/);
    assert.equal(error.errors[2], base);
    return true;
  });
  assert.deepEqual(times, [0, 2]);
  camera.removeFromParent();
  owner.dispose();
});
