import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPlayhead,
  type IAutoMovieViewerInspectorAction,
} from "../index";
import { createInspectorReportStore } from "../internal/inspection/createInspectorReportStore";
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
});
