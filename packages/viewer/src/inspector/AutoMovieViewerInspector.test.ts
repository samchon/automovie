import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";
import {
  AutoMovieViewerInspector,
  type IAutoMovieViewerInspectorAction,
  type IAutoMovieViewerInspectorPathNode,
  type IAutoMovieViewerInspectorState,
} from "../index";

describe("AutoMovieViewerInspector", (): void => {
  test("reads a query with or without its leading question mark", (): void => {
    const expected: IAutoMovieCapturePlanRequest = capture({
      sampling: { kind: "at", seconds: [1] },
    });
    for (const query of ["at=1", "?at=1"])
      assert.deepEqual(AutoMovieViewerInspector.readAddress(query), expected);
  });

  test("names the invalid, empty or repeated query key", (): void => {
    for (const [query, message] of [
      ["colour=1", /"colour"/],
      ["views=", /views/],
      ["?parts=hero/**&unknown=1", /"unknown"/],
      ["?shade=clay&shade=faces", /"shade".*twice/],
    ] as const)
      assert.throws(() => AutoMovieViewerInspector.readAddress(query), message);
  });

  test("initializes a requested state and falls back on a refused address", (): void => {
    assert.deepEqual(AutoMovieViewerInspector.createState("at=1&parts=a"), {
      request: capture(
        { sampling: { kind: "at", seconds: [1] } },
        { parts: ["a"] },
      ),
      error: null,
    });
    for (const [refused, reason] of [
      ["colour=1", /Capture key "colour"/],
      ["unknown=1", /Capture key "unknown"/],
      ["shade=clay&shade=faces", /Capture key "shade" is given twice/],
    ] as const) {
      const state: IAutoMovieViewerInspectorState =
        AutoMovieViewerInspector.createState(refused);
      assert.deepEqual(state.request, capture());
      assert.match(state.error ?? "", reason);
    }
  });

  test("writes a readable request address without losing escaped values", (): void => {
    assert.equal(AutoMovieViewerInspector.formatAddress(capture()), "");
    const request: IAutoMovieCapturePlanRequest = capture(
      { subject: "a&b c" },
      { parts: ["hero/**", "prop"], color: [{ pattern: "hero/arm", color: 0xff8800 }] },
    );
    const address: string = AutoMovieViewerInspector.formatAddress(request);
    assert.ok(address.includes("subject=a%26b%20c"));
    assert.ok(address.includes("parts=hero/**,prop"));
    assert.ok(address.includes("color=hero/arm=ff8800"));
    assert.deepEqual(AutoMovieViewerInspector.readAddress(address), request);
  });

  test("replaces history only when the query changes and keeps the entry state", (): void => {
    const location: Pick<Location, "pathname" | "search" | "hash"> = {
      pathname: "/inspect/",
      search: "",
      hash: "#notes",
    };
    const state: { kept: boolean } = { kept: true };
    const written: [state: unknown, url: string][] = [];
    const write: (text: string) => void =
      AutoMovieViewerInspector.createAddressWriter({
        location,
        history: {
          state,
          replaceState: (entry, _title, url): void => {
            written.push([entry, String(url)]);
            location.search = new URL(String(url), "https://viewer.test").search;
          },
        },
      });
    const request: IAutoMovieCapturePlanRequest = capture(
      { sampling: { kind: "at", seconds: [1.5] }, views: ["front@ortho"] },
      {
        parts: ["hero/**"],
        marks: ["edge"],
        color: [{ pattern: "hero/arm", color: 0xff8800 }],
      },
    );
    const query: string = AutoMovieViewerInspector.formatAddress(request);
    write(query);
    write(query);
    write("");
    write("");
    assert.equal(written.length, 2);
    const address: URL = new URL(written[0]![1], "https://viewer.test");
    assert.equal(address.pathname, "/inspect/");
    assert.equal(address.hash, "#notes");
    assert.deepEqual(Object.fromEntries(address.searchParams), {
      at: "1.5",
      views: "front@ortho",
      parts: "hero/**",
      marks: "edge",
      color: "hero/arm=ff8800",
    });
    assert.equal(written[1]![1], "/inspect/#notes");
    for (const [entry] of written) assert.equal(entry, state);
    assert.deepEqual(AutoMovieViewerInspector.readAddress(address.search), request);
  });

  test("formats capture arguments for POSIX and PowerShell invocation", (): void => {
    function check(
      scenario: string,
      actual: AutoMovieViewerInspector.IFormatCommandResult | string,
      expected: AutoMovieViewerInspector.IFormatCommandResult | string,
    ): void {
      assert.deepEqual(actual, expected, scenario);
    }
    check(
      "a plain option",
      AutoMovieViewerInspector.formatCommand(
        AutoMovieViewerInspector.readAddress("at=1"),
      ),
      { options: ["--at=1"], text: "automovie capture --at=1" },
    );
    check(
      "a quoted option",
      AutoMovieViewerInspector.formatCommand(
        AutoMovieViewerInspector.readAddress(`subject=${encodeURIComponent("a b's")}`),
      ).text,
      "automovie capture '--subject=a b'\\''s'",
    );
    check(
      "PowerShell executable and literal arguments",
      AutoMovieViewerInspector.formatCommand(
        AutoMovieViewerInspector.readAddress(
          `subject=${encodeURIComponent("editor's ‘$cut’")}`,
        ),
        {
          command: [
            "C:\\Program Files\\node.exe",
            "capture",
            "--module=C:\\Film Work\\O'Brien\\subjects.ts",
          ],
          shell: "powershell",
        },
      ),
      {
        options: ["--subject=editor's ‘$cut’"],
        text: "& 'C:\\Program Files\\node.exe' capture '--module=C:\\Film Work\\O''Brien\\subjects.ts' '--subject=editor''s ‘‘$cut’’'",
      },
    );
    check(
      "PowerShell script prefix",
      AutoMovieViewerInspector.formatCommand(AutoMovieViewerInspector.readAddress("at=1"), {
        command: ["pnpm", "run", "capture"],
        shell: "powershell",
      }).text,
      "pnpm run capture --at=1",
    );
  });

  test("lists paths in first appearance order and distinguishes prefixes", (): void => {
    function node(
      name: string,
      path: string,
      pattern: string | null,
      drawn: boolean,
      children: IAutoMovieViewerInspectorPathNode[] = [],
    ): IAutoMovieViewerInspectorPathNode {
      return { name, path, pattern, drawn, children };
    }
    const expected: IAutoMovieViewerInspectorPathNode[] = [
      node("hero", "hero", "hero/**", false, [
        node("torso", "hero/torso", "hero/torso", true, [
          node("arm", "hero/torso/arm", "hero/torso/arm", true),
        ]),
      ]),
      node("prop", "prop", "prop/**", true),
      node("", "", null, true),
    ];
    assert.deepEqual(
      AutoMovieViewerInspector.buildPathTree([
        "hero/torso",
        "hero/torso/arm",
        "prop",
        "hero/torso",
        "",
      ]),
      expected,
    );
    assert.deepEqual(AutoMovieViewerInspector.buildPathTree([]), []);
  });

  describe("reduceState", (): void => {
    const initial: IAutoMovieCapturePlanRequest = capture(
      { sampling: { kind: "even", from: 1, to: 2, rate: 10 }, passes: ["depth", "clay"] },
      { parts: ["a"], shade: "depth", label: ["old"] },
    );

    function check(
      edits: IAutoMovieViewerInspectorAction[],
      expected: IAutoMovieCapturePlanRequest,
      request: IAutoMovieCapturePlanRequest = initial,
    ): void {
      const state: IAutoMovieViewerInspectorState = edits.reduce(
        AutoMovieViewerInspector.reduceState,
        { request, error: "previous refusal" },
      );
      assert.deepEqual(state.request, expected);
      assert.equal(state.error, null);
    }

    test("edits selection idempotently and keeps separate visibility lists", (): void => {
      check(
        [{ type: "select", pattern: "b", on: true }],
        { ...initial, inspection: { ...initial.inspection, parts: ["a", "b"] } },
      );
      check([{ type: "select", pattern: "a", on: true }], initial);
      check(
        [{ type: "select", pattern: "a", on: false }],
        { ...initial, inspection: { ...initial.inspection, parts: [] } },
      );
      check(
        [
          { type: "hide", pattern: "x", on: true },
          { type: "label", pattern: "y", on: true },
          { type: "marks", pattern: "edge", on: true },
        ],
        {
          ...initial,
          inspection: {
            ...initial.inspection,
            hide: ["x"],
            label: ["old", "y"],
            marks: ["edge"],
          },
        },
      );
    });

    test("replaces and clears a color override for the same path", (): void => {
      const tinted: IAutoMovieCapturePlanRequest = {
        ...initial,
        inspection: {
          ...initial.inspection,
          color: [{ pattern: "a", color: 0xff8800 }],
        },
      };
      check(
        [
          { type: "color", pattern: "a", color: 0x00ff00 },
          { type: "color", pattern: "a", color: 0xff8800 },
        ],
        tinted,
      );
      check([{ type: "color", pattern: "a", color: null }], initial, tinted);
    });

    test("changes shade, switches and view without keeping the prior pass", (): void => {
      check(
        [
          { type: "shade", shade: "clay" },
          { type: "switch", key: "surface", on: false },
          { type: "switch", key: "xray", on: true },
          { type: "view", view: "front" },
        ],
        {
          ...initial,
          passes: ["clay"],
          views: ["front"],
          inspection: { ...initial.inspection, shade: "clay", surface: false, xray: true },
        },
      );
    });

    test("uses explicit times over prior ranges or source cues and replaces labels on locate", (): void => {
      check(
        [{ type: "time", seconds: 1.5 }],
        { ...initial, sampling: { kind: "at", seconds: [1.5] } },
      );
      check(
        [{ type: "time", seconds: 1.5 }],
        capture({ sampling: { kind: "at", seconds: [1.5] } }),
        capture({ cue: { id: "contact", entry: 1 } }),
      );
      check(
        [{ type: "locate", seconds: 0.5, label: ["b"] }],
        {
          ...initial,
          sampling: { kind: "at", seconds: [0.5] },
          inspection: { ...initial.inspection, label: ["b"] },
        },
      );
    });

    test("sets and clears the selected subject", (): void => {
      check([{ type: "subject", name: "rook" }], { ...initial, subject: "rook" });
      check(
        [{ type: "subject", name: null }],
        initial,
        { ...initial, subject: "rook" },
      );
    });

    test("retains the request on a refused edit and clears the refusal on a valid one", (): void => {
      const before: IAutoMovieViewerInspectorState = { request: initial, error: null };
      const refused: IAutoMovieViewerInspectorState =
        AutoMovieViewerInspector.reduceState(before, { type: "text", text: "colour=1" });
      assert.equal(refused.request, before.request);
      assert.match(refused.error ?? "", /colour/);
      const invalidView: IAutoMovieViewerInspectorState =
        AutoMovieViewerInspector.reduceState(before, {
          type: "view",
          view: "front@unsupported",
        });
      assert.equal(invalidView.request, before.request);
      assert.match(invalidView.error ?? "", /front@unsupported/);
      assert.deepEqual(
        AutoMovieViewerInspector.reduceState(refused, { type: "text", text: "at=2" }),
        { request: capture({ sampling: { kind: "at", seconds: [2] } }), error: null },
      );
    });

    test("restores the exact request and error supplied by the scene", (): void => {
      const request: IAutoMovieCapturePlanRequest = capture({
        sampling: { kind: "at", seconds: [2] },
      });
      const restored: IAutoMovieViewerInspectorState =
        AutoMovieViewerInspector.reduceState(
          { request: initial, error: null },
          { type: "restore", request, error: "subject refused" },
        );
      assert.equal(restored.request, request);
      assert.equal(restored.error, "subject refused");
    });
  });
});

function capture(
  overrides: Partial<Omit<IAutoMovieCapturePlanRequest, "inspection">> = {},
  inspection: Partial<IAutoMovieInspectionRequest> = {},
): IAutoMovieCapturePlanRequest {
  return {
    subject: null,
    sampling: { kind: "even", from: 0, to: null, rate: 5 },
    events: [],
    window: 3,
    threshold: 10,
    views: ["film"],
    passes: ["beauty"],
    sweep: null,
    margin: 0,
    budget: { longest: 1568, smallest: 200, reduction: "area" },
    round: null,
    compare: null,
    tolerance: 0,
    ...overrides,
    inspection: {
      parts: [],
      hide: [],
      shade: "beauty",
      surface: true,
      marks: [],
      sliver: null,
      section: null,
      xray: false,
      stroke: 3,
      label: [],
      color: [],
      trail: [],
      reach: 1,
      ticks: 5,
      grid: null,
      underlay: null,
      pick: [],
      ...inspection,
    },
  };
}
