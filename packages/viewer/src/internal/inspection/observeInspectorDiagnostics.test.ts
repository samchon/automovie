import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionMarks } from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_INCIDENT_APPEND_TOKENS } from "./INSPECTOR_INCIDENT_APPEND_TOKENS";
import { INSPECTOR_INCIDENT_IDENTITIES } from "./INSPECTOR_INCIDENT_IDENTITIES";
import { INSPECTOR_REPORTS } from "./INSPECTOR_REPORTS";
import { createInspectorReportStore } from "./createInspectorReportStore";
import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import { createInspectorDiagnosticLog } from "./createInspectorDiagnosticLog";
import { disposeInspectorDiagnosticLog } from "./disposeInspectorDiagnosticLog";
import { groupInspectorIncidents } from "./groupInspectorIncidents";
import { observeInspectorDiagnostics } from "./observeInspectorDiagnostics";

describe("observeInspectorDiagnostics", (): void => {
  const still = { playing: false, jump: 0 };

  function finding(
    rank: number,
    patch: Partial<IAutoMovieInspectionDiagnostics.IFinding> = {},
  ): IAutoMovieInspectionDiagnostics.IFinding {
    return {
      check: "contact",
      key: "hand",
      code: "penetration",
      paths: ["hero/hand"],
      category: "error",
      confidence: "confirmed",
      message: "The hand enters the table.",
      witness: { rank },
      ...patch,
    };
  }

  function packet(
    time: IAutoMovieInspectionDiagnostics.ITime,
    findings: readonly IAutoMovieInspectionDiagnostics.IFinding[],
    covered: boolean = true,
  ): IAutoMovieInspectionDiagnostics {
    return {
      scope: "film",
      time,
      findings,
      coverage: covered
        ? [{ check: "contact", key: "hand", required: true, success: true }]
        : [],
    };
  }

  function logged(): {
    log: IInspectorDiagnosticLog;
    incidents: IAutoMovieViewerInspectorScene.IIncident[];
  } {
    const incidents: IAutoMovieViewerInspectorScene.IIncident[] = [];
    return {
      incidents,
      log: createInspectorDiagnosticLog({
        diagnosticIncident: (entry) => incidents.push(entry),
      }),
    };
  }

  test("reports only confirmed errors when first seen", (): void => {
    const { log, incidents } = logged();
    const time = { filmTime: 1, outputFrame: 30 };
    observeInspectorDiagnostics(
      log,
      packet(time, [
        finding(1, { confidence: "candidate", key: "foot" }),
        finding(1, { category: "warning", key: "knee" }),
        finding(1),
      ]),
      still,
    );
    assert.deepEqual(incidents, [
      { kind: "first", observation: { time, finding: finding(1) } },
    ]);
    assert.equal(log.active.size, 1);
  });

  test("replaces a sample of the same scope and second without counting it again", (): void => {
    const { log, incidents } = logged();
    const time = { filmTime: 1, outputFrame: 30 };
    observeInspectorDiagnostics(log, packet(time, []), still);
    for (let replay = 0; replay < 8; ++replay)
      observeInspectorDiagnostics(log, packet(time, [finding(1)]), still);
    assert.deepEqual(incidents, [
      { kind: "first", observation: { time, finding: finding(1) } },
    ]);
    assert.equal([...log.active.values()][0]!.episode.samples, 1);
  });

  test("admits newly finished checks at the same second without counting another frame", (): void => {
    const { log, incidents } = logged();
    const time = { filmTime: 1, outputFrame: 30 };
    const late = finding(4, { key: "foot" });
    const first = packet(time, [finding(1)]);
    const partial: IAutoMovieInspectionDiagnostics = {
      ...first,
      coverage: [...first.coverage, {
        check: "contact", key: "foot", required: true, success: false,
        type: "deferred", code: "time-limit", reason: "No time left.",
      }],
    };
    const finished: IAutoMovieInspectionDiagnostics = {
      ...first, findings: [finding(1), late],
      coverage: [...first.coverage, { check: "contact", key: "foot", required: true, success: true }],
    };
    observeInspectorDiagnostics(log, packet({ filmTime: 29 / 30, outputFrame: 29 }, [finding(2)]), still);
    for (const attempt of [partial, partial, finished, finished])
      observeInspectorDiagnostics(log, attempt, still);
    assert.deepEqual(incidents.map((entry) => entry.kind === "first" ? entry.observation.finding.key : entry.kind),
      ["hand", "foot"]);
    observeInspectorDiagnostics(log, packet({ filmTime: 31 / 30, outputFrame: 31 }, [finding(3)]), still);
    observeInspectorDiagnostics(log, packet({ filmTime: 32 / 30, outputFrame: 32 }, []), still);
    assert.equal(incidents.length, 3);
    const closed = incidents[2]!;
    assert.ok(closed.kind === "episode");
    assert.equal(closed.episode.samples, 3);
    assert.equal(closed.episode.first.time.outputFrame, 29);
    assert.equal(closed.episode.worst.finding.witness.rank, 3);
  });

  const frame = (outputFrame: number): IAutoMovieInspectionDiagnostics.ITime => ({
    filmTime: outputFrame / 30,
    outputFrame,
  });
  /** A sample whose check ran out of time before it told anything. */
  const waiting = (outputFrame: number): IAutoMovieInspectionDiagnostics => ({
    ...packet(frame(outputFrame), []),
    coverage: [{
      check: "contact", key: "hand", required: true, success: false,
      type: "deferred", code: "time-limit", reason: "No time left.",
    }],
  });
  /** The observed span's sample count, its last frame and its worst rank. */
  const spans = (incidents: readonly IAutoMovieViewerInspectorScene.IIncident[]) =>
    incidents.flatMap((incident) =>
      incident.kind === "episode"
        ? [[incident.episode.samples, incident.episode.last.outputFrame, incident.episode.worst.finding.witness.rank]]
        : [],
    );

  test("an instant remains new through hit, clean and restored hit before a known neighbor", () => {
    const { log, incidents } = logged();
    observeInspectorDiagnostics(log, packet(frame(2), [finding(1)]), still);
    observeInspectorDiagnostics(log, packet(frame(3), []), still);
    for (const hits of [[finding(8)], [], [finding(4)]])
      observeInspectorDiagnostics(log, packet(frame(1), hits), still);
    observeInspectorDiagnostics(log, packet(frame(2), [finding(2)]), still);
    observeInspectorDiagnostics(log, packet(frame(3), []), still);
    assert.deepEqual(spans(incidents), [[2, 2, 4]]);
  });

  test("a corrected clean closure replaces the earlier span in one visit", () => {
    const { log, incidents } = logged();
    for (const index of [1, 2]) observeInspectorDiagnostics(log, packet(frame(index), [finding(index)]), still);
    observeInspectorDiagnostics(log, packet(frame(3), []), still);
    assert.deepEqual(spans(incidents), [[2, 2, 2]]);
    for (const rank of [9, 3]) observeInspectorDiagnostics(log, packet(frame(3), [finding(rank)]), still);
    observeInspectorDiagnostics(log, packet(frame(4), []), still);
    assert.deepEqual(spans(incidents), [[2, 2, 2], [3, 3, 3]]);
    const groups = groupInspectorIncidents(incidents);
    assert.equal(groups.length, 1);
    assert.deepEqual(groups[0]!.visits.map(({ order }) => order), [0]);
    assert.equal(groups[0]!.visits[0]!.incident, incidents.at(-1));
  });

  test("revising the first playing sample to paused keeps the following exact frame linked", () => {
    const { log, incidents } = logged();
    observeInspectorDiagnostics(log, packet(frame(1), [finding(7)]), { playing: true, jump: 1 });
    observeInspectorDiagnostics(log, packet(frame(1), [finding(1)]), still);
    observeInspectorDiagnostics(log, packet(frame(2), [finding(2)]), still);
    observeInspectorDiagnostics(log, packet(frame(3), []), still);
    assert.deepEqual(spans(incidents), [[2, 2, 2]]);
    const closed = incidents.at(-1)!;
    assert.ok(closed.kind === "episode");
    assert.equal(closed.basis, "frames");
    assert.equal(closed.episode.first.finding.witness.rank, 1);
    assert.equal(groupInspectorIncidents(incidents)[0]!.visits.length, 1);
  });

  test("a revised opening uses the last playback mode without borrowing the previous span", () => {
    const { log, incidents } = logged();
    const playing = { playing: true, jump: 0 };
    for (const index of [1, 2, 3]) observeInspectorDiagnostics(log, packet(frame(index), [finding(index)]), playing);
    for (const index of [3, 4]) observeInspectorDiagnostics(log, packet(frame(index), [finding(index)]), still);
    observeInspectorDiagnostics(log, packet(frame(5), []), still);
    assert.deepEqual(spans(incidents), [[2, 2, 2], [2, 4, 4]]);
    assert.deepEqual(incidents.flatMap((entry) => entry.kind === "episode" ? [entry.basis] : []), ["playback", "frames"]);
    assert.equal(groupInspectorIncidents(incidents)[0]!.visits.length, 2);
  });

  function checkedFrame(index: number, keys: readonly string[], findings: readonly IAutoMovieInspectionDiagnostics.IFinding[]): IAutoMovieInspectionDiagnostics {
    return {
      ...packet(frame(index), findings),
      coverage: keys.map((key) => ({ check: "contact", key, required: true, success: true })),
    };
  }

  test("only checked findings extend across samples when other keys lack coverage", () => {
    const { log, incidents } = logged();
    for (const index of [1, 2])
      observeInspectorDiagnostics(log, packet(frame(index), [finding(1), finding(2, { key: "foot" })]), still);
    disposeInspectorDiagnosticLog(log);
    assert.deepEqual(incidents.map((row) => row.kind === "first"
      ? [row.kind, row.observation.finding.key]
      : [row.kind, row.episode.first.finding.key, row.episode.samples]),
    [["first", "hand"], ["first", "foot"], ["episode", "hand", 2]]);
  });

  test("disposal reports both rejected closures once and clears the log", () => {
    const errors = [new Error("hand"), new Error("foot")];
    const closed: string[] = [];
    const log = createInspectorDiagnosticLog({
      diagnosticIncident: (entry) => {
        if (entry.kind === "episode") {
          closed.push(entry.episode.first.finding.key);
          throw errors[closed.length - 1];
        }
      },
    });
    for (const index of [1, 2])
      observeInspectorDiagnostics(log, checkedFrame(index, ["hand", "foot"], [finding(1), finding(2, { key: "foot" })]), still);
    assert.throws(() => disposeInspectorDiagnosticLog(log), (error) => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, errors);
      return true;
    });
    disposeInspectorDiagnosticLog(log);
    assert.deepEqual(closed, ["hand", "foot"]);
    assert.equal(log.active.size, 0);
    assert.equal(log.seen.size, 0);
    assert.equal(log.base, undefined);
  });

  test.each([8, 16])("uncovered batch of %i findings publishes openings without fabricated closures", (count) => {
    const store = createInspectorReportStore();
    const kind = INSPECTOR_REPORTS.incidents;
    const log = createInspectorDiagnosticLog({ diagnosticIncident: store.appendIncident });
    const sizes: number[] = [];
    const unsubscribe = store.subscribe(kind, () => { sizes.push(store.read(kind).length); });
    const findings = Array.from({ length: count }, (_, index) => finding(index, { key: "hand" + index }));
    try {
      for (const index of [1, 2, 3])
        store.batchIncidents(() => observeInspectorDiagnostics(log, packet(frame(index), index === 3 ? [] : findings), still));
      disposeInspectorDiagnosticLog(log);
      assert.deepEqual(sizes, [count]);
      assert.deepEqual(store.read(kind).map((item) => item.kind), Array(count).fill("first"));
    } finally {
      unsubscribe();
    }
  });

  for (const count of [8, 16])
    test(`publishes one immutable snapshot per batch for ${count} incident openings and closures`, () => {
      const store = createInspectorReportStore();
      const kind = INSPECTOR_REPORTS.incidents;
      const log = createInspectorDiagnosticLog({ diagnosticIncident: store.appendIncident });
      const snapshots: (typeof kind.initial)[] = [];
      const unsubscribe = store.subscribe(kind, () => { snapshots.push(store.read(kind)); });
      const findings = Array.from({ length: count }, (_, index) => finding(index, { key: "hand" + index }));
      const keys = findings.map(({ key }) => key);
      for (const index of [1, 2, 3])
        store.batchIncidents(() => observeInspectorDiagnostics(log, checkedFrame(index, keys, index === 3 ? [] : findings), still));
      unsubscribe();
      assert.deepEqual(snapshots.map((snapshot) => snapshot.length), [count, 2 * count]);
      const [before, after] = snapshots;
      assert.ok(before && after);
      assert.equal(store.read(kind), after);
      const token = INSPECTOR_INCIDENT_APPEND_TOKENS.get(after);
      assert.ok(token);
      assert.equal(token.previous, INSPECTOR_INCIDENT_APPEND_TOKENS.get(before));
      assert.equal(token.depth, 2);
      assert.equal(token.visits, count);
      assert.equal(Object.values(token).some(Array.isArray), false);
      for (const [index, opening] of before.entries()) {
        const closure = after[count + index]!;
        assert.ok(opening.kind === "first" && closure.kind === "episode");
        assert.equal(after[index], opening);
        const identity = INSPECTOR_INCIDENT_IDENTITIES.get(opening.observation);
        assert.ok(identity);
        assert.equal(INSPECTOR_INCIDENT_IDENTITIES.get(closure.episode.first), identity);
      }
      assert.equal(groupInspectorIncidents(after).length, count);
      assert.equal(groupInspectorIncidents(before).every(({ visits }) => visits[0]!.incident.kind === "first"), true);
    });

  test("holds a run while its instant is unfinished, and goes on with it when a later packet does", (): void => {
    const { log, incidents } = logged();
    observeInspectorDiagnostics(log, packet(frame(29), [finding(1)]), still);
    observeInspectorDiagnostics(log, packet(frame(30), [finding(2)]), still);
    observeInspectorDiagnostics(log, waiting(31), still);
    assert.deepEqual(spans(incidents), []);
    observeInspectorDiagnostics(log, packet(frame(31), [finding(3)]), still);
    assert.deepEqual(spans(incidents), []);
    observeInspectorDiagnostics(log, packet(frame(32), []), still);
    assert.deepEqual(spans(incidents), [[3, 31, 3]]);
    assert.equal(incidents.length, 2);
  });

  test("tells a held run once, when the playhead leaves the instant or the mount ends", (): void => {
    for (const leave of [
      (log: IInspectorDiagnosticLog): void => observeInspectorDiagnostics(log, packet(frame(32), []), still),
      (): void => {},
    ]) {
      const { log, incidents } = logged();
      observeInspectorDiagnostics(log, packet(frame(29), [finding(1)]), still);
      observeInspectorDiagnostics(log, packet(frame(30), [finding(2)]), still);
      observeInspectorDiagnostics(log, waiting(31), still);
      observeInspectorDiagnostics(log, waiting(31), still);
      assert.deepEqual(spans(incidents), []);
      leave(log);
      disposeInspectorDiagnosticLog(log);
      assert.deepEqual(spans(incidents), [[2, 30, 2]]);
    }
  });

  test("joins neighboring checked frames and reports the closed span with its worst witness", (): void => {
    const { log, incidents } = logged();
    const times = [
      { filmTime: 1, outputFrame: 30 },
      { filmTime: 31 / 30, outputFrame: 31 },
      { filmTime: 32 / 30, outputFrame: 32 },
    ];
    observeInspectorDiagnostics(log, packet(times[0]!, [finding(1)]), still);
    observeInspectorDiagnostics(log, packet(times[1]!, [finding(5)]), still);
    observeInspectorDiagnostics(log, packet(times[2]!, [finding(3)]), still);
    assert.equal(incidents.length, 1);
    observeInspectorDiagnostics(log, packet({ filmTime: 33 / 30, outputFrame: 33 }, []), still);
    assert.deepEqual(incidents[1], {
      kind: "episode",
      basis: "frames",
      episode: {
        scope: "film",
        first: { time: times[0], finding: finding(1) },
        worst: { time: times[1], finding: finding(5) },
        last: times[2],
        samples: 3,
      },
      firstSample: times[0],
    });
    assert.equal(log.active.size, 0);
  });

  test("tells the worst witness of a span as a capture of the same samples does", (): void => {
    const { log, incidents } = logged();
    // Both samples find one instant between them, and only the second can place it.
    const time = { filmTime: 1.01 };
    const point = { x: 1, y: 2, z: 3 };
    const samples: IAutoMovieInspectionDiagnostics[] = [
      packet({ filmTime: 1, outputFrame: 30 }, [finding(5, { witness: { rank: 5, time } })]),
      packet({ filmTime: 31 / 30, outputFrame: 31 }, [finding(5, { witness: { rank: 5, time, point } })]),
      packet({ filmTime: 32 / 30, outputFrame: 32 }, []),
    ];
    for (const sample of samples) observeInspectorDiagnostics(log, sample, still);
    const told = incidents[1]!;
    assert.ok(told.kind === "episode");
    assert.deepEqual(told.episode.worst.finding.witness, { rank: 5, time, point });
    const [captured] = AutoMovieRenderInspectionMarks.reduceEpisodes(samples).episodes;
    assert.deepEqual([told.episode.first, told.episode.worst], [captured!.first, captured!.worst]);
  });

  test("ends a span where playback stops, and goes on by frames from there", (): void => {
    const { log, incidents } = logged();
    const playing = { playing: true, jump: 1 };
    observeInspectorDiagnostics(log, packet({ filmTime: 29 / 30, outputFrame: 29 }, [finding(1)]), playing);
    observeInspectorDiagnostics(log, packet({ filmTime: 1, outputFrame: 30 }, [finding(1)]), playing);
    observeInspectorDiagnostics(log, packet({ filmTime: 31 / 30, outputFrame: 31 }, [finding(1)]), { playing: false, jump: 1 });
    observeInspectorDiagnostics(log, packet({ filmTime: 32 / 30, outputFrame: 32 }, [finding(1)]), { playing: false, jump: 1 });
    observeInspectorDiagnostics(log, packet({ filmTime: 33 / 30, outputFrame: 33 }, []), { playing: false, jump: 1 });
    assert.deepEqual(
      incidents.map((incident) => incident.kind === "episode" ? [incident.basis, incident.episode.samples] : incident.kind),
      ["first", ["playback", 2], ["frames", 2]],
    );
  });

  test("restarts an unchecked run without reporting it again", (): void => {
    const { log, incidents } = logged();
    observeInspectorDiagnostics(log, packet({ filmTime: 1, outputFrame: 30 }, [finding(1)], false), still);
    observeInspectorDiagnostics(log, packet({ filmTime: 31 / 30, outputFrame: 31 }, [finding(1)], false), still);
    assert.equal(incidents.length, 1);
    assert.equal([...log.active.values()][0]!.episode.samples, 1);
  });

  test("reports a finding again on an unlinked paused visit but not on replay", (): void => {
    const { log, incidents } = logged();
    observeInspectorDiagnostics(log, packet({ filmTime: 1, outputFrame: 30 }, [finding(1)]), still);
    observeInspectorDiagnostics(log, packet({ filmTime: 2, outputFrame: 60 }, [finding(1)]), still);
    assert.equal(incidents.length, 2);
    observeInspectorDiagnostics(log, packet({ filmTime: 0, outputFrame: 0 }, []), still);
    observeInspectorDiagnostics(log, packet({ filmTime: 1, outputFrame: 30 }, [finding(1)]), still);
    assert.equal(incidents.length, 2);
  });

  test("links playback samples by the playhead's jump", (): void => {
    const { log, incidents } = logged();
    const playing = { playing: true, jump: 1 };
    observeInspectorDiagnostics(log, packet({ filmTime: 1 }, [finding(1)]), playing);
    observeInspectorDiagnostics(log, packet({ filmTime: 1.5 }, [finding(2)]), playing);
    observeInspectorDiagnostics(log, packet({ filmTime: 2 }, [finding(1)]), { playing: true, jump: 2 });
    assert.deepEqual(
      incidents.map((incident) => incident.kind),
      ["first", "episode"],
    );
    const closed = incidents[1]!;
    assert.ok(closed.kind === "episode");
    assert.equal(closed.basis, "playback");
    assert.equal(closed.episode.samples, 2);
    assert.equal(log.active.size, 1);
  });

  test("keeps no state while the report takes no incidents", (): void => {
    const log: IInspectorDiagnosticLog = createInspectorDiagnosticLog({});
    observeInspectorDiagnostics(log, packet({ filmTime: 1, outputFrame: 30 }, [finding(1)]), still);
    assert.equal(log.active.size, 0);
    assert.equal(log.seen.size, 0);
    assert.equal(log.previous, undefined);
  });

  test("reports 500 findings of one frame once each over two playbacks", (): void => {
    const { log, incidents } = logged();
    const findings = Array.from({ length: 500 }, (_: unknown, index: number) =>
      finding(1, { key: `hoof ${index}` }),
    );
    for (const jump of [1, 2]) {
      const playing = { playing: true, jump };
      observeInspectorDiagnostics(log, packet({ filmTime: 1, outputFrame: 30 }, findings), playing);
      observeInspectorDiagnostics(log, packet({ filmTime: 31 / 30, outputFrame: 31 }, []), playing);
    }
    assert.equal(incidents.length, 500);
  });

  test("knows an incident again when a second playback paints other moments of it", (): void => {
    const { log, incidents } = logged();
    for (const seconds of [1, 1.5, 2])
      observeInspectorDiagnostics(log, packet({ filmTime: seconds }, [finding(1)]), { playing: true, jump: 1 });
    observeInspectorDiagnostics(log, packet({ filmTime: 2.5 }, []), { playing: true, jump: 1 });
    const reported: number = incidents.length;
    for (const seconds of [1.2, 1.7])
      observeInspectorDiagnostics(log, packet({ filmTime: seconds }, [finding(1)]), { playing: true, jump: 2 });
    observeInspectorDiagnostics(log, packet({ filmTime: 2.2 }, []), { playing: true, jump: 2 });
    assert.equal(incidents.length, reported);
  });

  test("splits consecutive frames across a shot cut into separate episodes matching reduceEpisodes", (): void => {
    const { log, incidents } = logged();
    const samples: IAutoMovieInspectionDiagnostics[] = [
      packet({ filmTime: 1, outputFrame: 30, shot: { path: "shotA", time: 0 } }, [finding(1)]),
      packet({ filmTime: 31 / 30, outputFrame: 31, shot: { path: "shotA", time: 1 / 30 } }, [finding(4)]),
      packet({ filmTime: 32 / 30, outputFrame: 32, shot: { path: "shotB", time: 0 } }, [finding(2)]),
      packet({ filmTime: 33 / 30, outputFrame: 33, shot: { path: "shotB", time: 1 / 30 } }, [finding(6)]),
      packet({ filmTime: 34 / 30, outputFrame: 34, shot: { path: "shotB", time: 2 / 30 } }, []),
    ];
    for (const sample of samples)
      observeInspectorDiagnostics(log, sample, still);
    const episodes = incidents.filter(
      (incident): incident is Extract<IAutoMovieViewerInspectorScene.IIncident, { kind: "episode" }> =>
        incident.kind === "episode",
    );
    assert.equal(episodes.length, 2);
    assert.equal(episodes[0]!.episode.samples, 2);
    assert.equal(episodes[0]!.episode.last.outputFrame, 31);
    assert.equal(episodes[1]!.episode.samples, 2);
    assert.equal(episodes[1]!.episode.first.time.outputFrame, 32);
    assert.equal(episodes[1]!.episode.last.outputFrame, 33);
  });

  test("matches reduceEpisodes on ordered adjacent frames with several ordered findings", (): void => {
    const { log, incidents } = logged();
    const foot = { key: "foot", paths: ["hero/foot"] };
    const both = (
      time: IAutoMovieInspectionDiagnostics.ITime,
      findings: readonly IAutoMovieInspectionDiagnostics.IFinding[],
    ): IAutoMovieInspectionDiagnostics => ({
      ...packet(time, findings),
      coverage: [
        { check: "contact", key: "hand", required: true, success: true },
        { check: "contact", key: "foot", required: true, success: true },
      ],
    });
    const samples: IAutoMovieInspectionDiagnostics[] = [
      both(frame(29), [finding(1), finding(2, foot)]),
      both(frame(30), [finding(3), finding(1, foot)]),
      both(frame(31), [finding(2), finding(4, foot)]),
      both(frame(32), []),
    ];
    for (const sample of samples) observeInspectorDiagnostics(log, sample, still);
    assert.deepEqual(
      incidents.map((entry) =>
        entry.kind === "first"
          ? ["first", entry.observation.finding.key]
          : ["episode", entry.episode.first.finding.key],
      ),
      [["first", "hand"], ["first", "foot"], ["episode", "hand"], ["episode", "foot"]],
    );
    const reduced = AutoMovieRenderInspectionMarks.reduceEpisodes(samples).episodes;
    const told = new Map(
      incidents
        .filter((entry): entry is Extract<IAutoMovieViewerInspectorScene.IIncident, { kind: "episode" }> => entry.kind === "episode")
        .map((entry) => [entry.episode.first.finding.key, entry]),
    );
    assert.equal(reduced.length, 2);
    for (const captured of reduced) {
      const incident = told.get(captured.first.finding.key);
      assert.ok(incident !== undefined);
      assert.equal(incident.basis, "frames");
      const { scope, first, worst, last, samples } = captured;
      assert.deepEqual(incident.episode, { scope, first, worst, last, samples });
    }
  });

  test("restores the pre-instant base across three revised packets and reports newly finished findings once", (): void => {
    const { log, incidents } = logged();
    observeInspectorDiagnostics(log, packet(frame(29), [finding(1)]), still);
    observeInspectorDiagnostics(log, packet(frame(30), [finding(2)]), still);
    const foot: IAutoMovieInspectionDiagnostics.IFinding = finding(4, {
      key: "foot",
      paths: ["hero/foot"],
    });
    const partial: IAutoMovieInspectionDiagnostics = {
      ...packet(frame(31), [finding(3)]),
      coverage: [
        { check: "contact", key: "hand", required: true, success: true },
        {
          check: "contact", key: "foot", required: true, success: false,
          type: "deferred", code: "time-limit", reason: "No time left.",
        },
      ],
    };
    const finished: IAutoMovieInspectionDiagnostics = {
      ...packet(frame(31), [finding(3), foot]),
      coverage: [
        { check: "contact", key: "hand", required: true, success: true },
        { check: "contact", key: "foot", required: true, success: true },
      ],
    };
    for (const attempt of [partial, partial, finished, finished, finished])
      observeInspectorDiagnostics(log, attempt, still);
    observeInspectorDiagnostics(log, packet(frame(32), []), still);
    assert.deepEqual(
      incidents.map((entry) =>
        entry.kind === "first"
          ? ["first", entry.observation.finding.key, entry.observation.time.outputFrame]
          : [
              "episode",
              entry.episode.first.finding.key,
              entry.episode.samples,
              entry.episode.first.time.outputFrame,
              entry.episode.worst.finding.witness.rank,
              entry.episode.last.outputFrame,
            ],
      ),
      [
        ["first", "hand", 29],
        ["first", "foot", 31],
        ["episode", "hand", 3, 29, 3, 31],
      ],
    );
    assert.equal(log.active.size, 0);
  });

  test("reports paused unlinked visits once, keeps episodes and suppresses replays and reverse seeks", (): void => {
    const { log, incidents } = logged();
    observeInspectorDiagnostics(log, packet(frame(29), [finding(1)]), still);
    observeInspectorDiagnostics(log, packet(frame(30), [finding(2)]), still);
    observeInspectorDiagnostics(log, packet(frame(60), [finding(3)]), still);
    observeInspectorDiagnostics(log, packet(frame(61), []), still);
    observeInspectorDiagnostics(log, packet(frame(30), [finding(2)]), still);
    observeInspectorDiagnostics(log, packet(frame(29), [finding(1)]), still);
    observeInspectorDiagnostics(log, packet(frame(28), []), still);
    assert.deepEqual(
      incidents.map((entry) =>
        entry.kind === "first"
          ? ["first", entry.observation.time.outputFrame, entry.observation.finding.witness.rank]
          : [
              "episode",
              entry.episode.samples,
              entry.episode.first.time.outputFrame,
              entry.episode.last.outputFrame,
            ],
      ),
      [
        ["first", 29, 1],
        ["episode", 2, 29, 30],
        ["first", 60, 3],
      ],
    );
    assert.equal(log.active.size, 0);
  });

  test("merges one revised first visit with its closing episode while keeping the final witness", (): void => {
    const { log, incidents } = logged();
    const revised = packet(frame(1), [finding(4)]);
    const samples = [
      revised,
      packet(frame(2), [finding(2)]),
      packet(frame(3), []),
    ];
    observeInspectorDiagnostics(log, packet(frame(1), [finding(1)]), still);
    observeInspectorDiagnostics(log, revised, still);
    observeInspectorDiagnostics(log, samples[1]!, still);
    observeInspectorDiagnostics(log, samples[2]!, still);
    assert.equal(incidents.length, 2);
    assert.ok(incidents[0]!.kind === "first");
    assert.ok(incidents[1]!.kind === "episode");
    assert.equal(incidents[0]!.observation.finding.witness.rank, 1);
    assert.equal(incidents[1]!.episode.first.finding.witness.rank, 4);
    assert.equal(incidents[1]!.episode.worst.finding.witness.rank, 4);
    const [captured] = AutoMovieRenderInspectionMarks.reduceEpisodes(samples).episodes;
    const { scope, first, worst, last, samples: count } = captured!;
    assert.deepEqual(incidents[1]!.episode, { scope, first, worst, last, samples: count });
    const groups = groupInspectorIncidents(incidents);
    assert.equal(groups.length, 1);
    assert.equal(groups[0]!.visits.length, 1);
    const merged = groups[0]!.visits[0]!.incident;
    assert.ok(merged.kind === "episode");
    assert.equal(merged.episode.samples, 2);
    assert.equal(merged.episode.first.finding.witness.rank, 4);
    assert.equal(merged.episode.worst.finding.witness.rank, 4);
  });

  test("keeps one grouping visit when a frame-1 revision drops and then restores a finding", (): void => {
    const { log, incidents } = logged();
    const foot = (rank: number): IAutoMovieInspectionDiagnostics.IFinding =>
      finding(rank, { key: "foot", paths: ["hero/foot"] });
    const both = (
      time: IAutoMovieInspectionDiagnostics.ITime,
      findings: readonly IAutoMovieInspectionDiagnostics.IFinding[],
    ): IAutoMovieInspectionDiagnostics => ({
      ...packet(time, findings),
      coverage: [
        { check: "contact", key: "hand", required: true, success: true },
        { check: "contact", key: "foot", required: true, success: true },
      ],
    });
    observeInspectorDiagnostics(log, both(frame(1), [finding(1), foot(4)]), still);
    observeInspectorDiagnostics(log, both(frame(1), [finding(2)]), still);
    observeInspectorDiagnostics(log, both(frame(1), [finding(2), foot(5)]), still);
    observeInspectorDiagnostics(log, both(frame(2), [finding(3), foot(6)]), still);
    observeInspectorDiagnostics(log, packet(frame(3), []), still);
    const groups = groupInspectorIncidents(incidents);
    assert.deepEqual(
      groups.map((group): [string, number, number, number] => {
        const latest = group.visits[0]!.incident;
        assert.ok(latest.kind === "episode");
        const rank: number | undefined =
          latest.episode.worst.finding.witness.rank;
        assert.ok(rank !== undefined);
        return [
          group.finding.key,
          group.visits.length,
          latest.episode.samples,
          rank,
        ];
      }),
      [["foot", 1, 2, 6], ["hand", 1, 2, 3]],
    );
    for (const group of groups) {
      const visit = group.visits[0]!.incident;
      assert.ok(visit.kind === "episode");
      assert.equal(visit.episode.first.time.outputFrame, 1);
    }
    assert.equal(log.active.size, 0);
  });

  test("keeps an ordered first-only foot visit followed by the hand episode", (): void => {
    const { log, incidents } = logged();
    const foot = finding(4, { key: "foot", paths: ["hero/foot"] });
    const both = (
      time: IAutoMovieInspectionDiagnostics.ITime,
      findings: readonly IAutoMovieInspectionDiagnostics.IFinding[],
    ): IAutoMovieInspectionDiagnostics => ({
      ...packet(time, findings),
      coverage: [
        { check: "contact", key: "hand", required: true, success: true },
        { check: "contact", key: "foot", required: true, success: true },
      ],
    });
    observeInspectorDiagnostics(log, both(frame(1), [finding(1), foot]), still);
    observeInspectorDiagnostics(log, both(frame(1), [finding(1), foot]), still);
    observeInspectorDiagnostics(log, both(frame(2), [finding(2)]), still);
    observeInspectorDiagnostics(log, packet(frame(3), []), still);
    assert.deepEqual(
      incidents.map((entry) =>
        entry.kind === "first"
          ? ["first", entry.observation.finding.key, entry.observation.time.outputFrame]
          : ["episode", entry.episode.first.finding.key, entry.episode.samples],
      ),
      [["first", "hand", 1], ["first", "foot", 1], ["episode", "hand", 2]],
    );
    const groups = groupInspectorIncidents(incidents);
    assert.deepEqual(
      groups.map((group): [string, string[], number] => [
        group.finding.key,
        group.visits.map(({ incident }) => incident.kind),
        group.visits.length,
      ]),
      [["hand", ["episode"], 1], ["foot", ["first"], 1]],
    );
  });

  test("keeps one grouping visit for a paused unlinked opening with an earlier active run", (): void => {
    const { log, incidents } = logged();
    observeInspectorDiagnostics(log, packet(frame(1), [finding(1)]), still);
    observeInspectorDiagnostics(log, packet(frame(60), [finding(4)]), still);
    observeInspectorDiagnostics(log, packet(frame(60), [finding(5)]), still);
    observeInspectorDiagnostics(log, packet(frame(61), [finding(6)]), still);
    observeInspectorDiagnostics(log, packet(frame(62), []), still);
    assert.deepEqual(
      incidents.map((entry) =>
        entry.kind === "first"
          ? ["first", entry.observation.time.outputFrame, entry.observation.finding.witness.rank]
          : [
              "episode",
              entry.episode.first.time.outputFrame,
              entry.episode.first.finding.witness.rank,
              entry.episode.worst.finding.witness.rank,
              entry.episode.samples,
            ],
      ),
      [
        ["first", 1, 1],
        ["first", 60, 4],
        ["episode", 60, 5, 6, 2],
      ],
    );
    const groups = groupInspectorIncidents(incidents);
    assert.equal(groups.length, 1);
    assert.equal(groups[0]!.visits.length, 2);
    const newest = groups[0]!.visits[0]!.incident;
    assert.ok(newest.kind === "episode");
    assert.equal(newest.episode.samples, 2);
    assert.equal(newest.episode.first.finding.witness.rank, 5);
    assert.equal(newest.episode.worst.finding.witness.rank, 6);
    const older = groups[0]!.visits[1]!.incident;
    assert.ok(older.kind === "first");
    assert.equal(older.observation.time.outputFrame, 1);
  });

  test("closes a sparse playback span at a jump without reporting its single sample again", (): void => {
    const { log, incidents } = logged();
    const playing = { playing: true, jump: 1 };
    observeInspectorDiagnostics(log, packet({ filmTime: 1 }, [finding(1)]), playing);
    observeInspectorDiagnostics(log, packet({ filmTime: 1.5 }, [finding(2)]), playing);
    observeInspectorDiagnostics(log, packet({ filmTime: 2 }, [finding(3)]), { playing: true, jump: 2 });
    observeInspectorDiagnostics(log, packet({ filmTime: 2.5 }, []), { playing: true, jump: 2 });
    assert.deepEqual(
      incidents.map((entry) =>
        entry.kind === "first"
          ? ["first", entry.observation.time.filmTime]
          : ["episode", entry.basis, entry.episode.samples, entry.episode.first.time.filmTime, entry.episode.last.filmTime],
      ),
      [
        ["first", 1],
        ["episode", "playback", 2, 1, 1.5],
      ],
    );
    assert.equal(log.active.size, 0);
  });
});
