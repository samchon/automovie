import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { settleRequestPass } from "../render-passes/settleRequestPass";
import { formatInspectionRequest } from "./formatInspectionRequest";
import { parseInspectionRequest } from "./parseInspectionRequest";

describe("parseInspectionRequest", (): void => {
  function read(values: readonly (readonly [string, string])[]): IAutoMovieInspectionRequest {
    const map: Map<string, string> = new Map(values);
    return parseInspectionRequest((key: string): string | undefined => map.get(key));
  }

  function again(request: IAutoMovieInspectionRequest): IAutoMovieInspectionRequest {
    return read(formatInspectionRequest(request));
  }

  test("asks for nothing when every key is absent", (): void => {
    assert.deepEqual(read([]), {
      parts: [],
      hide: [],
      shade: "beauty",
      settings: {},
      surface: true,
      marks: [],
      sliver: null,
      section: null,
      layers: [],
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
      collisions: undefined,
    });
  });

  test("reads which parts are tested against each other", (): void => {
    const request: IAutoMovieInspectionRequest = read([["collisions", "motion"]]);
    assert.equal(request.collisions, "motion");
    assert.deepEqual(formatInspectionRequest(request), [["collisions", "motion"]]);
    assert.throws((): unknown => read([["collisions", "all"]]), /not none, required, frame or motion/u);
  });

  test("reads the depth and pose presets and round-trips the non-defaults", (): void => {
    const request: IAutoMovieInspectionRequest = read([
      ["shade", "depth"],
      ["depth", "linear:0,20"],
      ["pose", "neck-4"],
    ]);
    assert.deepEqual(request.settings, {
      depth: "linear:0,20",
      pose: "neck-4",
    });
    assert.deepEqual(formatInspectionRequest(request), [
      ["shade", "depth"],
      ["depth", "linear:0,20"],
      ["pose", "neck-4"],
    ]);
    assert.deepEqual(again(request).settings, request.settings);
    // The defaults are never written.
    const defaults: IAutoMovieInspectionRequest = read([["shade", "depth"], ["depth", "relative"], ["pose", "bone-segments"]]);
    assert.deepEqual(defaults.settings, {});
    assert.deepEqual(formatInspectionRequest(defaults), [["shade", "depth"]]);
    assert.equal(settleRequestPass(again(defaults)).values.range, "relative");
    assert.deepEqual(formatInspectionRequest(read([])), []);
  });

  test("reads a depth range in metres, writes it back and refuses one no law draws", (): void => {
    for (const text of ["linear:0,0.35", "inverse:0.2,5000", "inverse:0,5"]) {
      const request: IAutoMovieInspectionRequest = read([["depth", text]]);
      assert.deepEqual(request.settings, { depth: text });
      assert.deepEqual(formatInspectionRequest(request), [["depth", text]]);
    }
    for (const text of ["inverse:5,1", "linear:5,1"])
      assert.throws((): unknown => read([["depth", text]]), /depth range needs/u, text);
    assert.throws(
      (): unknown => read([["depth", "inverse:-1,5"]]),
      /^Error: Inspection depth near "-1" is not a number in m of at least 0$/u,
    );
    assert.throws(
      (): unknown => read([["depth", "linear:a,1"]]),
      /^Error: Inspection depth near "a" is not a number in m of at least 0$/u,
    );
  });

  test("keeps the settings of a subject's pass only in a request that draws it", (): void => {
    const drawn: IAutoMovieInspectionRequest = read([
      ["shade", "speed"],
      ["speed", "12"],
    ]);
    assert.deepEqual([drawn.shade, drawn.settings], ["speed", { speed: "12" }]);
    assert.deepEqual(again(drawn), drawn);
    assert.deepEqual(formatInspectionRequest({ ...drawn, shade: "clay" }), [["shade", "clay"]]);
    assert.deepEqual(read([["speed", "12"]]).settings, {});
  });

  test("refuses a shade that no pass can be named", (): void => {
    assert.throws((): unknown => read([["shade", "a b"]]), /shade "a b" is not the name of a pass/u);
    assert.throws((): unknown => read([["shade", "grid"]]), /"grid" has the name of a request key/u);
  });

  test("reads a grid and a corner underlay with their defaults and options", (): void => {
    // The table's defaults: a 1 m step on the floor at 0, and half opacity.
    const plain: IAutoMovieInspectionRequest = read([
      ["grid", "-1,-2,2,1"],
      ["underlay", "plan:0,0,8,6"],
    ]);
    assert.deepEqual(
      [plain.grid, plain.underlay],
      [
        { min: { x: -1, z: -2 }, max: { x: 2, z: 1 }, y: 0, step: 1 },
        { kind: "corners", name: "plan", min: { x: 0, z: 0 }, max: { x: 8, z: 6 }, y: 0, opacity: 0.5 },
      ],
    );
    const options: IAutoMovieInspectionRequest = read([
      ["grid", "0,0,3,3@step=0.5@ y =0.1"],
      ["underlay", " plan :0,0,8,6@opacity=0.4@y=0.01"],
    ]);
    assert.deepEqual(
      [options.grid?.step, options.grid?.y, options.underlay?.name, options.underlay?.y, options.underlay?.opacity],
      [0.5, 0.1, "plan", 0.01, 0.4],
    );
    assert.deepEqual(again(plain), plain);
    assert.deepEqual(again(options), options);
  });

  test("reads an underlay's two pins and writes them back as pins", (): void => {
    const pinned: IAutoMovieInspectionRequest = read([["underlay", "bar@pin=0,0,0,0@pin=400,0,0,8@opacity=0.3"]]);
    assert.deepEqual(pinned.underlay, {
      kind: "pins",
      name: "bar",
      pins: [
        { pixel: { u: 0, v: 0 }, floor: { x: 0, z: 0 } },
        { pixel: { u: 400, v: 0 }, floor: { x: 0, z: 8 } },
      ],
      y: 0,
      opacity: 0.3,
    });
    assert.deepEqual(formatInspectionRequest(pinned), [["underlay", "bar@pin=0,0,0,0@pin=400,0,0,8@y=0@opacity=0.3"]]);
    assert.deepEqual(again(pinned), pinned);
  });

  test("refuses a grid or underlay it cannot draw", (): void => {
    const refusals: readonly (readonly [string, string])[] = [
      ["grid", "2,0,1,1"],
      ["grid", "0,1,1,0"],
      ["grid", "0,0,1"],
      ["grid", "0,0,1,1,1"],
      ["grid", "0,0,1,x"],
      ["grid", "0,0,1,1@step=0"],
      ["grid", "0,0,1,1@step"],
      ["grid", "0,0,1,1@step=1@step=2"],
      ["grid", "0,0,1,1@size=2"],
      ["underlay", "plan:0,0,1,1@opacity=1.5"],
      ["underlay", "plan:0,0,1,1@opacity=0"],
      ["underlay", "plan:1,0,1,1"],
      ["underlay", "plan:0,0,1,1@y=1@y=2"],
      ["underlay", ":0,0,1,1"],
      ["underlay", "@pin=0,0,1,1@pin=5,5,2,2"],
      ["underlay", "bar@pin=0,0,1,1@pin=5,5,2,2@tilt=3"],
      ["underlay", "bar@pin=0,0,1,1@pin=5,5,2,2@opacity=2"],
      ["underlay", "bar@pin=10,20,0,0@pin=10,20,5,0"],
      ["underlay", "bar@pin=0,0,3,4@pin=100,0,3,4"],
      ["underlay", "bar@pin=0,0,0,0"],
      ["underlay", "bar@pin=0,0,0,0@pin=1,0,1,0@pin=2,0,2,0"],
      ["underlay", "bar@pin=0,0,0@pin=1,0,1,0"],
    ];
    for (const refused of refusals)
      assert.throws(
        (): unknown => read([refused]),
        /^Error: Inspection (grid|underlay) ".*" is n(ot|either) /u,
        refused.join("="),
      );
  });

  test("reads pick points in order, writes them back and refuses a point outside the frame or without both fractions", (): void => {
    assert.deepEqual(read([["pick", "0.5:0.25, 1:0"]]).pick, [
      { u: 0.5, v: 0.25 },
      { u: 1, v: 0 },
    ]);
    assert.deepEqual(formatInspectionRequest(read([["pick", "0.5:0.25, 1:0"]])), [["pick", "0.5:0.25,1:0"]]);
    for (const refused of ["1.5:0", "0.5", "0.5:-0.1"])
      assert.throws((): unknown => read([["pick", refused]]), Error, refused);
  });

  // A subject may have a pass of any name, so an unknown one is refused where the subject is known.
  test("names the key, the text and what is accepted for unknown settings or an unknown switch", (): void => {
    assert.equal(read([["shade", "glass"]]).shade, "glass");
    assert.throws((): unknown => read([["xray", "maybe"]]), /xray/u);
    assert.throws((): unknown => read([["depth", "metric"]]), /Inspection depth range "metric" is not one of .*\brelative\b/u);
    // A subject may have a keypoint set of that name, so it decides.
    assert.deepEqual(read([["pose", "coco18"]]).settings, { pose: "coco18" });
    assert.equal(
      settleRequestPass({ shade: "pose", settings: { pose: "coco18" } }).values.keypoints,
      "coco18",
    );
  });
});
