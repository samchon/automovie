import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IOpenScope } from "./IOpenScope";
import { extendInspectionEpisodes } from "./extendInspectionEpisodes";
import { reduceInspectionEpisodes } from "./reduceInspectionEpisodes";

describe("reduceInspectionEpisodes", (): void => {
  /** The sample at output frame `frame` of a 24 fps shot that starts at film zero. */
  function at(frame: number, shot: string = "shot"): IAutoMovieInspectionDiagnostics.ITime {
    return { filmTime: frame / 24, outputFrame: frame, shot: { path: shot, time: frame / 24 } };
  }

  function finding(
    confidence: IAutoMovieInspectionDiagnostics.IFinding["confidence"] = "confirmed",
    category: IAutoMovieInspectionDiagnostics.IFinding["category"] = "error",
    time?: IAutoMovieInspectionDiagnostics.ITime,
  ): IAutoMovieInspectionDiagnostics.IFinding {
    return {
      check: "contact",
      key: "gap",
      code: "contact-gap",
      paths: ["hero/hand"],
      category,
      confidence,
      message: "gap",
      witness: time === undefined ? {} : { time },
    };
  }

  const checked: IAutoMovieInspectionDiagnostics.ICoverage = { check: "contact", key: "gap", paths: ["hero/hand"], required: true, success: true };
  const deferred: IAutoMovieInspectionDiagnostics.ICoverage = {
    check: "contact",
    key: "gap",
    paths: ["hero/hand"],
    required: true,
    success: false,
    type: "deferred",
    reason: "budget",
  };

  function packet(
    time: IAutoMovieInspectionDiagnostics.ITime,
    findings: IAutoMovieInspectionDiagnostics.IFinding[],
    coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [checked],
    scope: string = "hero",
  ): IAutoMovieInspectionDiagnostics {
    return { scope, time, coverage, findings };
  }

  /** Each episode as its first frame, last frame, sample count and worst confidence. */
  function spans(audit: IAutoMovieInspectionDiagnostics.IAudit): unknown[] {
    return audit.episodes.map((episode) => [
      episode.scope,
      episode.first.time.outputFrame,
      episode.last.outputFrame,
      episode.samples,
      episode.worst.finding.confidence,
    ]);
  }

  test("extends an episode over checked consecutive frames and ends it at a clear sample", (): void => {
    const repeated: IAutoMovieInspectionDiagnostics = packet(at(1), [finding("confirmed")]);
    const audit = reduceInspectionEpisodes([
      packet(at(0), [finding("candidate")]),
      repeated,
      // The same sample drawn by a second capture cell counts once.
      repeated,
      packet(at(2), [finding("candidate")]),
      packet(at(3), []),
      packet(at(4), [finding("candidate")]),
    ]);
    // The first observation stays first; the confirmed one is the worst.
    assert.deepEqual(spans(audit), [
      ["hero", 0, 2, 3, "confirmed"],
      ["hero", 4, 4, 1, "candidate"],
    ]);
    assert.equal(audit.episodes[0]?.first.finding.confidence, "candidate");
    assert.equal(audit.observedOutputFrames, 5);
    assert.deepEqual(
      audit.coverage.map((range) => [range.first.outputFrame, range.last.outputFrame, range.samples]),
      [[0, 4, 5]],
    );
  });

  test("breaks continuity at a skipped frame, an unchecked sample, a deferral or another shot clock", (): void => {
    const cases: readonly (readonly [string, IAutoMovieInspectionDiagnostics])[] = [
      ["skipped frame", packet(at(2), [finding()])],
      ["unchecked", packet(at(1), [finding()], [])],
      ["deferred", packet(at(1), [finding()], [deferred])],
      ["new occurrence", packet({ ...at(1), shot: { path: "shot", time: 0 } }, [finding()])],
    ];
    for (const [name, next] of cases) {
      const audit = reduceInspectionEpisodes([packet(at(0), [finding()]), next]);
      assert.equal(audit.episodes.length, 2, name);
    }
  });

  test("a caller that joins samples as they come gets the episodes of the whole run", (): void => {
    const packets: readonly IAutoMovieInspectionDiagnostics[] = [
      packet(at(0), [finding("candidate")]),
      packet(at(1), [finding("confirmed")]),
      packet(at(2), [finding("candidate")]),
    ];
    let open: IOpenScope | undefined;
    const found = packets.map((sample) => (open = extendInspectionEpisodes(sample, open)).found[0]!);
    assert.equal(new Set(found).size, 1);
    assert.deepEqual(found[0], reduceInspectionEpisodes(packets).episodes[0]);
    assert.equal(open?.shotClock, packets[0]!.time);
    // Nothing leads to a sample that names no earlier one.
    assert.notEqual(extendInspectionEpisodes(packets[2]!, undefined).found[0], found[0]);
  });

  test("splits coverage at a policy change while a checked episode continues", (): void => {
    const audit = reduceInspectionEpisodes([
      packet(at(0), [finding()], [checked]),
      packet(at(1), [finding()], [{ ...checked, required: false }]),
    ]);
    assert.deepEqual(spans(audit), [["hero", 0, 1, 2, "confirmed"]]);
    assert.deepEqual(
      audit.coverage.map((range) => [range.first.outputFrame, range.coverage.required]),
      [
        [0, true],
        [1, false],
      ],
    );
  });

  test("keeps concurrent scopes in separate episodes", (): void => {
    const audit = reduceInspectionEpisodes([
      packet(at(0), [finding()], [checked], "hero"),
      packet(at(0), [finding()], [checked], "double"),
      packet(at(1), [finding()], [checked], "hero"),
      packet(at(1), [finding()], [checked], "double"),
    ]);
    assert.deepEqual(spans(audit), [
      ["hero", 0, 1, 2, "confirmed"],
      ["double", 0, 1, 2, "confirmed"],
    ]);
  });

  test("keeps a witness's own clock and never joins sparse off-grid samples", (): void => {
    const between: IAutoMovieInspectionDiagnostics.ITime = { filmTime: 0.5 / 24, shot: { path: "other", time: 0 } };
    const [episode] = reduceInspectionEpisodes([packet(at(0), [finding("confirmed", "error", between)])]).episodes;
    assert.ok(episode !== undefined);
    assert.equal(episode.first.time, between);
    assert.equal(episode.sampledShotClock, false);
    const sparse = reduceInspectionEpisodes([
      packet({ filmTime: 0.1 }, [finding()]),
      packet({ filmTime: 0.2 }, [finding()]),
    ]);
    assert.equal(sparse.episodes.length, 2);
    assert.equal(sparse.observedOutputFrames, 0);
  });

  test("blocks only on a confirmed error and leaves only required deferred or unsupported coverage unresolved", (): void => {
    const gates = (findings: IAutoMovieInspectionDiagnostics.IFinding[], coverage: IAutoMovieInspectionDiagnostics.ICoverage[], expected?: number): boolean[] => {
      const audit = reduceInspectionEpisodes([packet(at(0), findings, coverage)], expected);
      return [audit.hasBlockingFinding, audit.unresolvedRequiredCoverage];
    };
    assert.deepEqual(gates([finding("candidate")], [checked]), [false, false]);
    assert.deepEqual(gates([finding("confirmed", "warning")], [checked]), [false, false]);
    assert.deepEqual(gates([finding("candidate", "warning")], [checked]), [false, false]);
    assert.deepEqual(gates([finding()], [checked]), [true, false]);
    assert.deepEqual(gates([], [deferred]), [false, true]);
    assert.deepEqual(gates([], [{ ...deferred, type: "unsupported" }]), [false, true]);
    assert.deepEqual(gates([], [{ ...deferred, type: "excluded" }]), [false, false]);
    assert.deepEqual(gates([], [{ ...deferred, required: false, type: "unsupported" }]), [false, false]);
    // One observed frame of an expected two is unresolved coverage.
    assert.deepEqual(gates([], [checked], 2), [false, true]);
    assert.deepEqual(gates([], [checked], 1), [false, false]);
  });

  test("refuses unordered, conflicting, duplicated or off-schedule samples", (): void => {
    const cases: readonly (readonly [IAutoMovieInspectionDiagnostics[], number | undefined, string])[] = [
      [[packet(at(1), []), packet(at(0), [])], undefined, "Inspection samples must be ordered by film seconds."],
      [[packet(at(0), []), packet(at(0), [finding()])], undefined, "Repeated inspection sample has conflicting evidence."],
      [[packet(at(2), [])], 2, "Inspection output frame is outside the expected schedule."],
      [[packet(at(0), []), packet({ ...at(0), filmTime: 0.5 }, [])], undefined, "Inspection output indices must agree with the film clock."],
      [[packet(at(0), [], [checked, checked])], undefined, "Inspection sample has duplicate coverage for one obligation."],
      [[packet(at(0), [finding(), finding()])], undefined, "Inspection sample has duplicate evidence for one finding."],
      [[], 0, "Expected inspection output frames must be a positive integer."],
    ];
    for (const [packets, expected, message] of cases)
      assert.throws((): unknown => reduceInspectionEpisodes(packets, expected), { message }, message);
  });
});
