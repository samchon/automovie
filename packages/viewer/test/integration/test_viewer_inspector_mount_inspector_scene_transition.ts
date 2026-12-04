import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMoviePlaybackEvent,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPlayhead,
  type IAutoMovieViewerInspectorScene,
  type IAutoMovieViewerInspectorSceneHost,
} from "@automovie/viewer";
import { TestValidator } from "../../../../test/src/support/TestValidator";
import type * as THREE from "three";

import { AutoMovieInspectorTransition } from "../../src/internal/inspection/AutoMovieInspectorTransition";
import { createRecordedFilmSubject } from "../../../../test/src/features/internal/createRecordedFilmSubject";
import { filmResponseRendererFields } from "../../../../test/src/features/internal/filmResponseRendererFields";
import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * The Viewer places last the shot a painted picture shows most of, so its
 * diagnostics and requested marks follow that shot, as the draw page's records do.
 *
 * Scenarios, on shot A from 0 to 2 s on its clock 1 + t and shot B from 1 s
 * through a one-second cross dissolve, with a subject that observes its placed
 * samples:
 *
 * 1. Painting 1.25 s, the dissolve's first half, places the outgoing A by
 *    `seekShot` at its own clock and then observes the sample, which offers no
 *    synchronous `place`, and reads the requested marks, with no `seek` after it.
 * 2. Painting 1.75 s, its second half, places the live B by `seek`, and the sample
 *    offers `place`. A cue-only request skips the mark read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States both halves of the dissolve and what synchronous placement each sample can expose after selecting a played source cue.
 * @evidence contracts/development/testing.md#behavioral-verification Mounts the inspector around the supplied two-shot subject, drives its playhead and checks the recorded place, seek and observation calls.
 * @evidence contracts/development/testing.md#independent-expectations The one-second dissolve begins at output one. At 1.25 the outgoing shot dominates and supplies requested marks from its own placement. At 1.75 the incoming shot dominates and can use normal placement, and the cue-only request needs no marks.
 */
export async function test_viewer_inspector_mount_inspector_scene_transition(): Promise<void> {
  const recorded: createRecordedFilmSubject.IDouble = createRecordedFilmSubject(
    {
      transition: { kind: "crossDissolve", duration: 1 },
      seekShot: true,
      optics: false,
    },
  );
  const calls: createRecordedFilmSubject.ICall[] = recorded.calls;
  const subject: IAutoMovieRenderDrawScene = {
    ...recorded.subject,
    playedCues: [0, 1].map(
      (entry: number): IAutoMoviePlaybackEvent => ({
        id: "contact",
        kind: "attach",
        source: "scriptedCue",
        time: entry === 0 ? 2.25 : 0.75,
        shotTime: entry === 0 ? 2.25 : 0.75,
        globalTime: entry === 0 ? 1.25 : 1.75,
        entry,
        shot: entry === 0 ? "shot:a" : "shot:b",
        actor: "actor",
        target: "actor",
        object: null,
        point: null,
        actionIndex: 0,
        reaction: null,
      }),
    ),
    place: (seconds: number): void => {
      calls.push({ name: "place", shot: null, numbers: [seconds] });
    },
    inspectPlaced: (
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): IAutoMovieInspectionDiagnostics => {
      calls.push({
        name: "inspect",
        shot: null,
        numbers: [sample.time.filmTime, sample.place === undefined ? 0 : 1],
      });
      return {
        scope: "film",
        time: sample.time,
        findings: [],
        coverage: [],
      };
    },
    markKinds: ["contact"],
    marks: (seconds: number): readonly IAutoMovieMark[] => {
      calls.push({ name: "marks", shot: null, numbers: [seconds] });
      return [];
    },
  };
  let frame: ((nowMs: number) => void) | undefined;
  const host: IAutoMovieViewerInspectorSceneHost = {
    size: (): IAutoMovieViewerInspectorSceneHost.ISize => ({
      width: 320,
      height: 180,
      pixelRatio: 1,
    }),
    requestFrame: (callback: (nowMs: number) => void): number => {
      frame = callback;
      return 1;
    },
    cancelFrame: (): void => {
      frame = undefined;
    },
    createRenderer: (): IAutoMovieViewerInspectorSceneHost.ICreated => ({
      compositor: null,
      renderer: {
        ...filmResponseRendererFields(),
        localClippingEnabled: false,
        setPixelRatio: (): void => {},
        setSize: (): void => {},
        dispose: (): void => {},
        render: (_object: THREE.Object3D, _camera: THREE.Camera): void => {},
      },
    }),
  };
  const errors: string[] = [];
  const refusals: string[] = [];
  const playhead: AutoMovieViewerInspectorPlayhead =
    new AutoMovieViewerInspectorPlayhead();
  const mounted: IAutoMovieViewerInspectorScene =
    AutoMovieViewerInspector.mountScene({
      subject: {
        create: async (): Promise<IAutoMovieRenderDrawScene> => subject,
      },
      name: "film",
      request: AutoMovieViewerInspector.readAddress(
        "cue=contact&entry=0&marks=contact",
      ),
      playhead,
      host,
      report: {
        ready: (): void => {},
        legend: (): void => {},
        labels: (): void => {},
        error: (message: string | null): void => {
          if (message !== null) errors.push(message);
        },
        refused: (_request, reason): void => {
          refusals.push(reason);
        },
      },
    });

  // 1. The dissolve's first half.
  await settle();
  calls.length = 0;
  frame!(0);
  await settle();
  const first: createRecordedFilmSubject.ICall[] = calls.splice(0);
  TestValidator.predicate(
    "the outgoing shot is placed last and observed without place",
    errors.length === 0 &&
      same(first, [
        step("seekShot", "shot:a", 2.25, 1.25),
        step("inspect", null, 1.25, 0),
        step("marks", null, 1.25),
      ]),
  );

  // 2. The dissolve's second half.
  mounted.apply(AutoMovieViewerInspector.readAddress("cue=contact"));
  TestValidator.predicate(
    "ambiguous cue preserves the accepted second",
    refusals[0]?.includes("entry 0 at 1.25 s, entry 1 at 1.75 s") === true &&
      playhead.getSnapshot().seconds === 1.25,
  );
  mounted.apply(AutoMovieViewerInspector.readAddress("cue=contact&entry=1"));
  frame!(16);
  await settle();
  const second: createRecordedFilmSubject.ICall[] = calls.splice(0);
  mounted.dispose();
  TestValidator.predicate(
    "the live entry is placed last and observed with place without reading marks",
    errors.length === 0 &&
      same(second, [
        step("seek", null, 1.75),
        step("inspect", null, 1.75, 1),
      ]),
  );

  const fade: createRecordedFilmSubject.IDouble = createRecordedFilmSubject({
    transition: { kind: "fade", duration: 1 },
    seekShot: true,
    optics: false,
  });
  const clearing: string[] = [];
  const compositor: Pick<THREE.WebGLRenderer, "setRenderTarget" | "clear"> = {
    setRenderTarget: (
      target: Parameters<THREE.WebGLRenderer["setRenderTarget"]>[0],
    ): void => {
      if (target === null) clearing.push("default target");
    },
    clear: (): void => {
      clearing.push("clear");
    },
  };
  const transition: AutoMovieInspectorTransition =
    new AutoMovieInspectorTransition();
  function paint(): void {
    clearing.push("paint");
  }
  try {
    await transition.place({
      name: "film",
      instance: fade.subject,
      request: AutoMovieViewerInspector.readAddress("at=1.5").inspection,
      compositor: compositor as THREE.WebGLRenderer,
      seconds: 1.5,
      paint,
    });
    const composited: boolean = transition.finish(paint);
    TestValidator.predicate(
      "the fade's zero-weight live layer still supplies the shown placement",
      composited &&
        !transition.byShot &&
        same(fade.calls, [step("seek", null, 1.5)]),
    );
    TestValidator.equals("midpoint clears without a paint", clearing, [
      "default target",
      "clear",
    ]);
  } finally {
    transition.dispose();
  }
}

/** A step with its name, its shot and its numbers. */
function step(
  name: string,
  shot: string | null = null,
  ...numbers: number[]
): createRecordedFilmSubject.ICall {
  return { name, shot, numbers };
}

/** Whether two step lists agree in names and shots, and in numbers to 1e-9. */
function same(
  actual: readonly createRecordedFilmSubject.ICall[],
  expected: readonly createRecordedFilmSubject.ICall[],
): boolean {
  return (
    actual.length === expected.length &&
    actual.every(
      (entry: createRecordedFilmSubject.ICall, index: number): boolean =>
        entry.name === expected[index]!.name &&
        entry.shot === expected[index]!.shot &&
        entry.numbers.length === expected[index]!.numbers.length &&
        entry.numbers.every((value: number, k: number): boolean =>
          nclose(value, expected[index]!.numbers[k]!, 1e-9),
        ),
    )
  );
}

/** Let every pending promise reaction run: a macrotask follows the queue. */
function settle(): Promise<void> {
  return new Promise<undefined>((resolve: (value: undefined) => void): void => {
    setImmediate((): void => resolve(undefined));
  });
}
