import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieViewerInspector, AutoMovieViewerInspectorPlayhead } from "../../index";
import { joinInspectorCommands } from "./joinInspectorCommands";

describe("inspector keyboard controls", (): void => {
  function playhead(duration: number = 4): AutoMovieViewerInspectorPlayhead {
    const control = new AutoMovieViewerInspectorPlayhead();
    control.setDuration(duration);
    return control;
  }

  function press(
    control: AutoMovieViewerInspectorPlayhead,
    key: string,
    fps: number | null = 24,
    overrides: Partial<AutoMovieViewerInspector.IHandleKeyEvent> = {},
    commands?: readonly AutoMovieViewerInspector.ICommand[],
  ): AutoMovieViewerInspector.IHandleKeyResult {
    return AutoMovieViewerInspector.handleKey(
      {
        key, ctrlKey: false, altKey: false, metaKey: false, target: null, ...overrides,
      },
      control,
      fps,
      commands,
    );
  }

  const ignored = { handled: false, seconds: null };

  test("ignores unmapped keys, modifiers, answered presses and an input method", (): void => {
    const control = playhead();
    control.seek(1);
    const before = control.getSnapshot();
    for (const key of ["q", "toString", "constructor"])
      assert.deepEqual(press(control, key), ignored);
    for (const field of [
      "ctrlKey", "altKey", "metaKey", "defaultPrevented", "isComposing",
    ] as const)
      assert.deepEqual(press(control, "l", 24, { [field]: true }), ignored);
    assert.equal(control.getSnapshot(), before);
  });

  test("toggles and moves in either case of a letter", (): void => {
    const control = playhead();
    for (const key of [" ", "k", "K"]) {
      assert.deepEqual(press(control, key), { handled: true, seconds: null });
      assert.equal(control.getSnapshot().playing, true);
      press(control, key);
      assert.equal(control.getSnapshot().playing, false);
    }
    assert.equal(press(control, "j").seconds, 0);
    assert.equal(press(control, "L", 24, { shiftKey: true }).seconds, 1);
    assert.equal(press(control, "J").seconds, 0);
    assert.equal(press(control, "End").seconds, 4);
    assert.equal(press(control, "l").seconds, 4);
    assert.equal(press(control, "Home").seconds, 0);
  });

  test("steps to the boundary passed and the one ahead, and pauses there", (): void => {
    const control = playhead(5.6);
    control.seek(1.06);
    control.play();
    assert.equal(press(control, ",", 12).seconds, 1);
    assert.equal(control.getSnapshot().playing, false);
    control.seek(1.06);
    assert.equal(press(control, ".", 12).seconds, 13 / 12);
    assert.equal(press(control, ",", 12).seconds, 1);
    assert.equal(press(control, "End", 12).seconds, 5.6);
    assert.equal(press(control, ",", 12).seconds, 67 / 12);
    assert.equal(press(control, ".", 12).seconds, 5.6);
    assert.equal(press(control, ".", 12).seconds, 5.6);
  });

  test("returns to the same frame at a fractional rate and at a thousand frames per second", (): void => {
    const control = playhead(10);
    const rate: number = 24_000 / 1_001;
    let seconds: number | null = null;
    for (let step: number = 0; step < 20; ++step)
      ({ seconds } = press(control, ".", rate));
    assert.equal(seconds, 20_020 / 24_000);
    for (let step: number = 0; step < 20; ++step)
      ({ seconds } = press(control, ",", rate));
    assert.equal(seconds, 0);
    assert.equal(press(control, ".", 1_000).seconds, 0.001);
  });

  test("steps no frame without a subject", (): void => {
    const control = playhead();
    control.seek(1);
    for (const key of [",", "."])
      assert.deepEqual(press(control, key, null), ignored);
    assert.equal(control.getSnapshot().seconds, 1);
  });

  test("leaves a key to a control inside the inspector, not to one around it", (): void => {
    const control = playhead();
    const element = { name: "control" };
    const target = { closest: (): unknown => element };
    assert.deepEqual(press(control, "l", 24, { target }), ignored);
    assert.deepEqual(
      press(control, "l", 24, { target, root: { contains: () => true } }),
      ignored,
    );
    assert.equal(
      press(control, "l", 24, { target, root: { contains: () => false } }).seconds,
      1,
    );
    assert.equal(press(control, "l", 24, { target: { closest: () => null } }).seconds, 2);
  });

  test("keeps named keys literal and preserves first conflicts for shift wildcards", () => {
    const control = playhead();
    const command = (id: string, key: AutoMovieViewerInspector.ICommandKey, seconds: number):
      AutoMovieViewerInspector.ICommand => ({
        id, label: id, keys: [key], run: ({ dispatch }) => dispatch({ type: "time", seconds }),
      });
    const bindings = [
      command("upper", { key: "Custom" }, 1), command("lower", { key: "custom" }, 2),
      command("alt", { key: "Custom", alt: true }, 3),
    ];
    assert.equal(press(control, "Custom", 24, {}, bindings).seconds, 1);
    assert.equal(press(control, "custom", 24, {}, bindings).seconds, 2);
    assert.equal(press(control, "Custom", 24, { altKey: true }, bindings).seconds, 3);
    const shifted = [command("first", { key: "Q", shift: true }, 2),
      command("second", { key: "q", shift: false }, 1)];
    assert.equal(press(control, "q", 24, {}, shifted).seconds, 1);
    assert.throws(() => joinInspectorCommands([...shifted, command("any", { key: "q" }, 3)]),
      /"first" and "any" both answer/u);
  });

  test("reads distinct host keys once when joining commands", () => {
    const counts = [8, 16].map((size) => {
      let reads = 0;
      joinInspectorCommands(Array.from({ length: size }, (_, at) => ({
        id: `host.${at}`, label: "host",
        keys: [{ get key(): string { ++reads; return `Input${at}`; } }],
        run: () => {},
      })));
      return reads;
    });
    assert.deepEqual(counts, [8, 16]);
  });

  test("runs a host's added command and its replacement of an own one", (): void => {
    const control = playhead();
    const next: AutoMovieViewerInspector.ICommand = {
      id: "event.next", label: "Next event", keys: [{ key: "n" }],
      run: ({ dispatch }): void => dispatch({ type: "time", seconds: 3 }),
    };
    assert.deepEqual(press(control, "N", 24, {}, [next]), { handled: true, seconds: 3 });
    const moved: AutoMovieViewerInspector.ICommand = {
      ...next, id: "playback.on", keys: [{ key: "n", ctrl: true }],
    };
    assert.deepEqual(press(control, "l", 24, {}, [moved]), ignored);
    assert.equal(press(control, "n", 24, { ctrlKey: true }, [moved]).seconds, 3);
    assert.throws(
      () => press(control, "l", 24, {}, [{ ...next, keys: [{ key: "L" }] }]),
      /"playback\.on" and "event\.next" both answer/u,
    );
  });
});
