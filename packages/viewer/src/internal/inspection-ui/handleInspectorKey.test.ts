import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieViewerInspector, AutoMovieViewerInspectorPlayhead } from "../../index";

describe("inspector keyboard controls", (): void => {
  function playhead(duration = 4): AutoMovieViewerInspectorPlayhead {
    const control = new AutoMovieViewerInspectorPlayhead();
    control.setDuration(duration);
    return control;
  }

  function press(
    control: AutoMovieViewerInspectorPlayhead,
    key: string,
    fps: number | null = 24,
    overrides: Partial<AutoMovieViewerInspector.IHandleKeyEvent> = {},
  ): AutoMovieViewerInspector.IHandleKeyResult {
    return AutoMovieViewerInspector.handleKey({
      key, ctrlKey: false, altKey: false, metaKey: false, target: null, ...overrides,
    }, control, fps);
  }

  test("ignores unmapped keys and modifiers without publishing a change", (): void => {
    const control = playhead();
    control.seek(1);
    const before = control.getSnapshot();
    for (const key of ["q", "toString", "constructor"])
      assert.deepEqual(press(control, key), { handled: false, seconds: null });
    for (const modifier of ["ctrlKey", "altKey", "metaKey"] as const)
      assert.deepEqual(press(control, "l", 24, { [modifier]: true }), {
        handled: false, seconds: null,
      });
    assert.equal(control.getSnapshot(), before);
  });

  test("leaves focused controls alone and toggles or seeks outside them", (): void => {
    const control = playhead();
    const slider = {
      closest: (selectors: string): unknown =>
        selectors.split(",").map((entry) => entry.trim()).includes("[role=slider]")
          ? {} : null,
    };
    assert.deepEqual(press(control, " ", 24, { target: slider }), {
      handled: false, seconds: null,
    });
    assert.equal(control.getSnapshot().playing, false);
    for (const key of [" ", "k", "K"]) {
      assert.deepEqual(press(control, key), { handled: true, seconds: null });
      assert.equal(control.getSnapshot().playing, true);
      press(control, key);
      assert.equal(control.getSnapshot().playing, false);
    }
    assert.equal(press(control, "j").seconds, 0);
    assert.equal(press(control, "L").seconds, 1);
    assert.equal(press(control, "J").seconds, 0);
    assert.equal(press(control, "End").seconds, 4);
    assert.equal(press(control, "l").seconds, 4);
    assert.equal(press(control, "Home").seconds, 0);
  });

  test("steps from the displayed frame and keeps a nonintegral endpoint distinct", (): void => {
    const control = playhead(5.6);
    control.seek(1.06);
    control.play();
    assert.equal(press(control, ",", 12).seconds, 1);
    assert.equal(control.getSnapshot().playing, false);
    control.seek(1.06);
    assert.equal(press(control, ".", 12).seconds, 14 / 12);
    assert.equal(press(control, "End", 12).seconds, 5.6);
    assert.equal(press(control, ",", 12).seconds, 67 / 12);
    assert.equal(press(control, ".", 12).seconds, 5.6);
    assert.equal(press(control, ".", 12).seconds, 5.6);
    control.seek(1);
    assert.equal(press(control, ",", null).seconds, 1 - 1 / 24);
  });

  test("leaves keys with focused controls and their descendants", (): void => {
    const control = playhead();
    control.seek(1);
    const snapshot = control.getSnapshot();
    for (const match of ["button", "summary", "a[href]", "input", "[role=slider]"]) {
      const ancestor = { selector: match };
      const focused = {
        closest: (selectors: string): unknown =>
          selectors.split(",").map((entry) => entry.trim()).includes(match)
            ? ancestor
            : null,
      };
      for (const key of [" ", "l"])
        assert.deepEqual(press(control, key, 24, { target: focused }), {
          handled: false,
          seconds: null,
        });
    }
    assert.equal(control.getSnapshot(), snapshot);
    assert.equal(press(control, "l", 24, { target: { closest: () => null } }).seconds, 2);
    assert.equal(press(control, "Home", 24).seconds, 0);
    control.seek(1);
    control.play();
    assert.equal(press(control, ".").seconds, 25 / 24);
    assert.equal(control.getSnapshot().playing, false);
    assert.equal(press(control, ",").seconds, 1);
  });
});
