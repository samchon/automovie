import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPlayhead,
  type IAutoMovieViewerInspectorAction,
} from "../index";
import { createInspectorReportStore } from "../internal/inspection/createInspectorReportStore";
import { createPageRecording } from "../internal/test/viewer/createPageRecording";
import { InspectorMountRecording } from "../internal/test/viewer/InspectorMountRecording";

describe("AutoMovieViewerInspector", (): void => {
  afterEach((): void => {
    vi.unstubAllGlobals();
  });

  test("showFinding pauses before seeking so witnesses outside a playing interval are not clamped", (): void => {
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(10);
    playhead.set({ interval: [4, 7] });
    playhead.play();

    const witness: IAutoMovieInspectionDiagnostics.IObservation = {
      time: { filmTime: 1.5 },
      finding: {
        check: "collision",
        key: "foot-floor",
        code: "scene-penetration",
        paths: ["hero/foot", "stage/floor"],
        category: "error",
        confidence: "confirmed",
        message: "Foot crosses floor.",
        witness: {},
      },
    };
    const actions: IAutoMovieViewerInspectorAction[] = [];
    AutoMovieViewerInspector.showFinding({
      observation: witness,
      paths: ["hero", "hero/foot"],
      playhead,
      dispatch: (action): void => {
        assert.equal(playhead.getSnapshot().playing, false);
        assert.equal(playhead.getSnapshot().seconds, 1.5);
        actions.push(action);
      },
    });

    assert.equal(playhead.getSnapshot().playing, false);
    assert.equal(playhead.getSnapshot().seconds, 1.5);
    assert.deepEqual(actions, [
      { type: "locate", seconds: 1.5, label: ["!hero/foot"] },
      { type: "refuse", error: "Not drawn at this second: stage/floor" },
    ]);
  });

  test("handleKey forwards non-time command actions to dispatch and refuses them when dispatch is omitted", (): void => {
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(5);
    const custom: AutoMovieViewerInspector.ICommand = {
      id: "host.note",
      label: "Flag note",
      keys: [{ key: "n" }],
      run: ({ dispatch }): void =>
        dispatch({ type: "refuse", error: "needs review" }),
    };

    const event: AutoMovieViewerInspector.IHandleKeyEvent = {
      key: "n",
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      target: null,
    };
    assert.throws(
      (): void => {
        AutoMovieViewerInspector.handleKey(event, playhead, 24, [custom]);
      },
      /refuse/u,
    );

    const seen: IAutoMovieViewerInspectorAction[] = [];
    const result = AutoMovieViewerInspector.handleKey(
      event,
      playhead,
      24,
      [custom],
      (action): void => void seen.push(action),
    );
    assert.deepEqual(result, { handled: true, seconds: null });
    assert.deepEqual(seen, [{ type: "refuse", error: "needs review" }]);
  });

  test("ownReports returns deeply frozen descriptors isolated across stores", (): void => {
    const own = AutoMovieViewerInspector.ownReports();
    assert.equal(Object.isFrozen(own), true);
    assert.equal(Object.isFrozen(own.labels), true);
    assert.equal(Object.isFrozen(own.labels.initial), true);
    assert.equal(Object.isFrozen(own.labels.initial.labels), true);
    assert.throws((): void => {
      (own.labels.initial.labels as unknown[]).push("leaked");
    }, TypeError);

    const storeA = createInspectorReportStore();
    const storeB = createInspectorReportStore();
    storeA.publish(own.error, "only-a");
    assert.equal(storeA.read(own.error), "only-a");
    assert.equal(storeB.read(own.error), null);
    assert.deepEqual(storeB.read(own.labels).labels, []);
  });

  test("buildPathTree orders paths by first appearance, counts objects, and handles empty input", (): void => {
    assert.deepEqual(AutoMovieViewerInspector.buildPathTree([]), []);
    const tree = AutoMovieViewerInspector.buildPathTree([
      "room/desk",
      "room/desk/mug",
      "room/desk",
    ]);
    assert.equal(tree.length, 1);
    assert.equal(tree[0]!.path, "room");
    assert.equal(tree[0]!.drawn, false);
    assert.equal(tree[0]!.children[0]!.path, "room/desk");
    assert.equal(tree[0]!.children[0]!.objects, 2);
    assert.equal(tree[0]!.children[0]!.children[0]!.path, "room/desk/mug");
  });

  test("createAddressWriter updates history only when query changes", (): void => {
    const location: Pick<Location, "pathname" | "search" | "hash"> = {
      pathname: "/review/",
      search: "",
      hash: "#clip",
    };
    const writes: string[] = [];
    const write = AutoMovieViewerInspector.createAddressWriter({
      location,
      history: {
        state: { keep: 1 },
        replaceState: (_entry, _title, url): void => {
          writes.push(String(url));
          location.search = new URL(String(url), "https://viewer.test").search;
        },
      },
    });
    write("at=2");
    write("at=2");
    write("");
    write("");
    assert.deepEqual(writes, ["/review/?at=2#clip", "/review/#clip"]);
  });

  test("createSoundReader escapes relative paths and refuses missing or HTML responses", async (): Promise<void> => {
    const requested: string[] = [];
    const responses: Response[] = [
      new Response(new Uint8Array([9, 8])),
      new Response(null, { status: 404 }),
      new Response("<html>", { headers: { "content-type": "text/html" } }),
    ];
    vi.stubGlobal("fetch", (url: URL): Promise<Response> => {
      requested.push(url.href);
      return Promise.resolve(responses.shift()!);
    });
    const read = AutoMovieViewerInspector.createSoundReader("http://host/take/");
    assert.deepEqual([...(await read("audio/cue #2.wav"))], [9, 8]);
    assert.deepEqual(requested, ["http://host/take/audio/cue%20%232.wav"]);
    await assert.rejects(read("missing.wav"), /no sound file/u);
    await assert.rejects(read("index.wav"), /no sound file/u);
  });

  test("stopTime, createState, reduceState, formatAddress and readAddress round-trip and preserve refusals", (): void => {
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(4);
    playhead.seek(2.25);
    playhead.play();
    assert.equal(
      AutoMovieViewerInspector.stopTime(true, playhead.getSnapshot()),
      null,
    );
    playhead.pause();
    assert.equal(
      AutoMovieViewerInspector.stopTime(false, playhead.getSnapshot()),
      null,
    );
    assert.deepEqual(
      AutoMovieViewerInspector.stopTime(true, playhead.getSnapshot()),
      { type: "time", seconds: 2.25 },
    );

    const req = AutoMovieViewerInspector.readAddress("?at=1.5&views=front@ortho&label=hero");
    const formatted = AutoMovieViewerInspector.formatAddress(req);
    assert.deepEqual(AutoMovieViewerInspector.readAddress(formatted), req);
    assert.throws((): void => {
      AutoMovieViewerInspector.readAddress("?at=not-a-number");
    });

    const initial = AutoMovieViewerInspector.createState("?at=1&label=stage");
    assert.equal(initial.error, null);
    const updated = AutoMovieViewerInspector.reduceState(initial, {
      type: "time",
      seconds: 2.5,
    });
    assert.deepEqual(updated.request.sampling, { kind: "at", seconds: [2.5] });
    const refused = AutoMovieViewerInspector.reduceState(updated, {
      type: "text",
      text: "at=bad",
    });
    assert.ok(refused.error !== null);
    assert.deepEqual(refused.request.sampling, { kind: "at", seconds: [2.5] });
  });

  test("formatCommand and offerCommand format shell commands and refuse unknown shells by name", (): void => {
    const req = AutoMovieViewerInspector.readAddress("at=1.5");
    const posix = AutoMovieViewerInspector.formatCommand(req);
    assert.ok(posix.text.includes("automovie"));
    const ps = AutoMovieViewerInspector.formatCommand(req, {
      command: ["pnpm", "run", "capture"],
      shell: "powershell",
    });
    assert.ok(ps.text.includes("pnpm"));
    assert.throws(
      (): void => {
        AutoMovieViewerInspector.formatCommand(req, {
          shell: "csh" as AutoMovieViewerInspector.CommandShell,
        });
      },
      /No command can be written for the shell "csh"/u,
    );

    const offers = AutoMovieViewerInspector.offerCommand(
      ["automovie", "capture"],
      "powershell",
    );
    assert.equal(offers[0]!.id, "powershell");
    assert.ok(offers[0]!.format(["--at", "1.5"]).text !== null);
    assert.throws(
      (): void => {
        AutoMovieViewerInspector.offerCommand(
          ["automovie", "capture"],
          "csh" as AutoMovieViewerInspector.CommandShell,
        );
      },
      /No command can be written for the shell "csh"/u,
    );
  });

  test("mountScene disposes late-arriving subjects and releases cleanly on dispose", async (): Promise<void> => {
    const host = new InspectorMountRecording.Host();
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const request = AutoMovieViewerInspector.readAddress("at=0.25");
    const stale = new InspectorMountRecording.Subject(2);
    const staleReport = new InspectorMountRecording.Report();
    AutoMovieViewerInspector.mountScene({
      name: "first",
      subject: stale,
      request,
      playhead,
      host,
      report: staleReport,
    }).dispose();

    const active = new InspectorMountRecording.Subject(2);
    const activeReport = new InspectorMountRecording.Report();
    const mounted = AutoMovieViewerInspector.mountScene({
      name: "second",
      subject: active,
      request,
      playhead,
      host,
      report: activeReport,
    });
    try {
      await stale.arrive();
      await active.arrive();
      assert.equal(stale.disposed, 1);
      assert.equal(staleReport.facts.length, 0);
      assert.equal(activeReport.facts.length, 1);
    } finally {
      mounted.dispose();
    }
    assert.equal(active.disposed, 1);
    assert.equal(host.frames.size, 0);
  });

  test("createCanvasHost completes all cleanup and preserves single and aggregate errors on observer throw", (): void => {
    const observerError: Error = new Error("public observer disconnect failed");
    let observerDisconnects: number = 0;
    let resizeRemoves: number = 0;
    let allocationsListenerRemoves: number = 0;
    let lostContextCalls: number = 0;
    let contextCalls: number = 0;
    let resizeListener: (() => void) | undefined;
    let allocationsClearListener: (() => void) | undefined;

    class ThrowingObserver {
      public observe(): void {}
      public disconnect(): void {
        ++observerDisconnects;
        throw observerError;
      }
    }

    let nextCode: number = 2000;
    const glBacking: Record<string, unknown> = {
      getExtension: (name: string): object | null =>
        name === "WEBGL_lose_context"
          ? {
              loseContext: (): void => {
                ++lostContextCalls;
              },
            }
          : null,
    };
    const glDouble: object = new Proxy(glBacking, {
      get(target, key): unknown {
        if (key in target) return target[key as string];
        if (typeof key === "string") {
          if (key === key.toUpperCase()) {
            const code: number = nextCode++;
            target[key] = code;
            return code;
          }
          const stub = (): void => {};
          target[key] = stub;
          return stub;
        }
        return undefined;
      },
    });

    const canvas = {
      clientWidth: 640,
      clientHeight: 360,
      getContext: (): object => ({}),
      ownerDocument: {
        defaultView: {
          devicePixelRatio: 2,
          ResizeObserver: ThrowingObserver,
          addEventListener: (event: string, listener: () => void): void => {
            if (event === "resize") resizeListener = listener;
          },
          removeEventListener: (event: string, listener: () => void): void => {
            if (event === "resize") {
              assert.equal(listener, resizeListener);
              ++resizeRemoves;
            }
          },
          getComputedStyle: (): { lineHeight: string } => ({ lineHeight: "16px" }),
        },
        createElement: (): object => ({
          addEventListener: (event: string, listener: () => void): void => {
            if (event === "webglcontextlost" && allocationsClearListener === undefined)
              allocationsClearListener = listener;
          },
          removeEventListener: (event: string, listener: () => void): void => {
            if (event === "webglcontextlost" && listener === allocationsClearListener)
              ++allocationsListenerRemoves;
          },
          getContext: (): object | null => {
            ++contextCalls;
            return contextCalls === 3 || contextCalls === 4 ? null : glDouble;
          },
        }),
      },
    } as unknown as HTMLCanvasElement;

    const host = AutoMovieViewerInspector.createCanvasHost(canvas);
    assert.deepEqual(host.size(), {
      width: 640,
      height: 360,
      pixelRatio: 2,
      caption: 16,
    });
    assert.throws(
      (): unknown => host.createRenderer(true),
      /Error creating WebGL context/u,
    );
    assert.ok(allocationsClearListener !== undefined);
    assert.throws(
      (): void => host.dispose!(),
      (error: unknown): boolean => error === observerError,
    );
    assert.deepEqual(
      [observerDisconnects, resizeRemoves, allocationsListenerRemoves, lostContextCalls],
      [1, 1, 1, 1],
    );
    // Repeated dispose after a throwing dispose does not re-run cleared steps.
    host.dispose!();
    assert.deepEqual(
      [observerDisconnects, resizeRemoves, allocationsListenerRemoves, lostContextCalls],
      [1, 1, 1, 1],
    );

    // Multiple throws aggregate into AggregateError while still losing the WebGL context.
    const resizeError: Error = new Error("public resize remove failed");
    let multiLost: number = 0;
    let multiContext: object | null = null;
    const multiCanvas = {
      clientWidth: 320,
      clientHeight: 180,
      getContext: (): object => ({}),
      ownerDocument: {
        defaultView: {
          devicePixelRatio: 1,
          ResizeObserver: ThrowingObserver,
          addEventListener: (): void => {},
          removeEventListener: (): void => {
            throw resizeError;
          },
          getComputedStyle: (): { lineHeight: string } => ({ lineHeight: "0px" }),
        },
        createElement: (): object => ({
          addEventListener: (): void => {},
          removeEventListener: (): void => {},
          getContext: (): object | null =>
            multiContext && {
              getExtension: (name: string): object | null =>
                name === "WEBGL_lose_context"
                  ? {
                      loseContext: (): void => {
                        ++multiLost;
                      },
                    }
                  : null,
            },
        }),
      },
    } as unknown as HTMLCanvasElement;
    const multiHost = AutoMovieViewerInspector.createCanvasHost(multiCanvas);
    assert.throws((): unknown => multiHost.createRenderer(), /WebGL/u);
    multiContext = {};
    assert.throws(
      (): void => multiHost.dispose!(),
      (error: unknown): boolean =>
        error instanceof AggregateError &&
        error.errors.length === 2 &&
        error.errors[0] === observerError &&
        error.errors[1] === resizeError,
    );
    assert.equal(multiLost, 1);
  });

  test("mountScene resizes multi-view pictures cleanly and finishes all teardown when renderer disposal throws", async (): Promise<void> => {
    const recording = createPageRecording();
    const rendererError: Error = new Error("renderer dispose failed");
    let rendererDisposed: number = 0;
    const host = {
      ...recording.host,
      createRenderer: (): ReturnType<typeof recording.host.createRenderer> => {
        const created = recording.host.createRenderer();
        const originalDispose = created.renderer.dispose.bind(created.renderer);
        created.renderer.dispose = (): void => {
          ++rendererDisposed;
          originalDispose();
          throw rendererError;
        };
        return created;
      },
    };
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const request = AutoMovieViewerInspector.readAddress("views=front;left;top&at=0.25");
    const subject = new InspectorMountRecording.Subject(2);
    const report = new InspectorMountRecording.Report();
    const mounted = AutoMovieViewerInspector.mountScene({
      name: "multi-view",
      subject,
      request,
      playhead,
      host,
      report,
    });
    await subject.arrive();
    await recording.clock.run(0);
    assert.equal(recording.placed.length, 3);

    // Resizing replaces all three multi-view pictures cleanly through followInspectorSize.
    recording.clock.width = 800;
    await recording.clock.run(16);
    assert.equal(recording.placed.length, 6);
    assert.deepEqual(report.errors, []);

    // Disposing still releases the subject and cancels pending frames even when renderer.dispose throws.
    assert.throws(
      (): void => mounted.dispose(),
      (error: unknown): boolean => error === rendererError,
    );
    assert.equal(rendererDisposed, 1);
    assert.equal(subject.disposed, 1);
    assert.equal(recording.clock.frames.size, 0);
  });

  test("mountScene releases all held resources when requestFrame and report.error both throw and preserves both failures", async (): Promise<void> => {
    const frameError: Error = new Error("requestFrame failed");
    const reportError: Error = new Error("report.error failed");
    const baseHost = new InspectorMountRecording.Host();
    let frameAttempts: number = 0;
    const host = {
      createRenderer: () => baseHost.createRenderer(),
      cancelFrame: (handle: number): void => baseHost.cancelFrame(handle),
      size: () => baseHost.size(),
      requestFrame: (): number => {
        ++frameAttempts;
        throw frameError;
      },
    };
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const request = AutoMovieViewerInspector.readAddress("at=0.25&shade=clay");
    const subject = new InspectorMountRecording.Subject(2);
    let errorCalls: number = 0;
    const report = Object.assign(new InspectorMountRecording.Report(), {
      error: (message: string | null): void => {
        if (message !== null) {
          ++errorCalls;
          throw reportError;
        }
      },
    });
    const mounted = AutoMovieViewerInspector.mountScene({
      name: "throwing-reporter-request-frame",
      subject,
      request,
      playhead,
      host,
      report,
    });
    await subject.arrive();

    // Every held resource was released despite report.error throwing, and report.error was called only once.
    assert.equal(frameAttempts, 1);
    assert.equal(errorCalls, 1);
    assert.equal(baseHost.renderers.length, 1);
    assert.equal(baseHost.renderers[0]!.disposed, 1);
    assert.equal(subject.disposed, 1);
    // Inspection override (clay MeshLambertMaterial) was restored back to the subject's original MeshBasicMaterial.
    const hero = subject.instance!.scene.getObjectByName("hero") as {
      material?: { type?: string };
    };
    assert.equal(hero.material?.type, "MeshBasicMaterial");

    // Teardown surfaces both the triggering frameError and reportError without double-disposing held resources.
    assert.throws(
      (): void => mounted.dispose(),
      (error: unknown): boolean =>
        error instanceof AggregateError &&
        error.errors.length === 2 &&
        error.errors[0] === frameError &&
        error.errors[1] === reportError,
    );
    assert.equal(baseHost.renderers[0]!.disposed, 1);
    assert.equal(subject.disposed, 1);
    // Second dispose is a clean no-op.
    mounted.dispose();
  });

  test("mountScene disposes subject and preserves both errors when initial seek rejects and report.error throws", async (): Promise<void> => {
    const seekError: Error = new Error("initial seek failed");
    const reportError: Error = new Error("report.error failed on seek");
    const host = new InspectorMountRecording.Host();
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const request = AutoMovieViewerInspector.readAddress("at=0.25");
    const subject = new InspectorMountRecording.Subject(2);
    const originalCreate = subject.create.bind(subject);
    let errorCalls: number = 0;
    const report = Object.assign(new InspectorMountRecording.Report(), {
      error: (message: string | null): void => {
        if (message !== null) {
          ++errorCalls;
          throw reportError;
        }
      },
    });
    const mounted = AutoMovieViewerInspector.mountScene({
      name: "throwing-reporter-seek",
      subject: {
        create: async () => {
          const instance = await originalCreate();
          instance.seek = (): Promise<void> => Promise.reject(seekError);
          return instance;
        },
      },
      request,
      playhead,
      host,
      report,
    });
    await subject.arrive();

    assert.equal(errorCalls, 1);
    assert.equal(subject.disposed, 1);
    assert.equal(host.renderers.length, 0);
    assert.throws(
      (): void => mounted.dispose(),
      (error: unknown): boolean =>
        error instanceof AggregateError &&
        error.errors.length === 2 &&
        error.errors[0] === seekError &&
        error.errors[1] === reportError,
    );
    assert.equal(subject.disposed, 1);
    mounted.dispose();
  });

  test("mountScene recovers cleanly when a resize fails and then reverts to the prior size and request", async (): Promise<void> => {
    const recording = createPageRecording();
    let badRatio: boolean = false;
    const host = {
      ...recording.host,
      size: () => ({
        ...recording.host.size(),
        pixelRatio: badRatio ? 0 : 1,
      }),
    };
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const reqA = AutoMovieViewerInspector.readAddress("views=front;left&at=0.25");
    const subject = new InspectorMountRecording.Subject(2);
    const report = new InspectorMountRecording.Report();
    const mounted = AutoMovieViewerInspector.mountScene({
      name: "revert-after-failure",
      subject,
      request: reqA,
      playhead,
      host,
      report,
    });
    try {
      await subject.arrive();
      await recording.clock.run(0);
      assert.equal(recording.placed.length, 2);
      assert.deepEqual(report.errors, []);

      // Failing resize reports the error without leaving the mount broken.
      badRatio = true;
      await recording.clock.run(16);
      assert.equal(report.errors.length, 1);

      // Reverting back to the original size and equivalent request paints cleanly.
      badRatio = false;
      mounted.apply(AutoMovieViewerInspector.readAddress("views=front;left&at=0.5"));
      await recording.clock.run(32);
      assert.equal(recording.placed.length, 4);
    } finally {
      mounted.dispose();
    }
    assert.equal(subject.disposed, 1);
  });
});
