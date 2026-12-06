import type { IAutoMovieInspectionUnderlay } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cornerUnderlay } from "./cornerUnderlay";
import { parseInspectionRequestUnderlay } from "./parseInspectionRequestUnderlay";
import { pinUnderlay } from "./pinUnderlay";

test("reads a name before a colon as a corner underlay", () => {
  const underlay: IAutoMovieInspectionUnderlay | null = parseInspectionRequestUnderlay("plan:0,1,4,3@y=0.5@opacity=0.8");
  assert.deepEqual(underlay, { kind: "corners", name: "plan", min: { x: 0, z: 1 }, max: { x: 4, z: 3 }, y: 0.5, opacity: 0.8 });
  assert.deepEqual(cornerUnderlay(" map :0,0,1,1", 5), { kind: "corners", name: "map", min: { x: 0, z: 0 }, max: { x: 1, z: 1 }, y: 0, opacity: 0.5 });
});

test("reads pins when no colon comes before the first switch", () => {
  const underlay: IAutoMovieInspectionUnderlay | null = parseInspectionRequestUnderlay("site@pin=0,0,10,20@pin=100,50,12,21");
  assert.deepEqual(underlay, {
    kind: "pins",
    name: "site",
    pins: [
      { pixel: { u: 0, v: 0 }, floor: { x: 10, z: 20 } },
      { pixel: { u: 100, v: 50 }, floor: { x: 12, z: 21 } },
    ],
    y: 0,
    opacity: 0.5,
  });
  assert.equal(parseInspectionRequestUnderlay(null), null);
  assert.equal(parseInspectionRequestUnderlay(undefined), null);
});

test("refuses empty names, inverted corners, bad opacity and repeated options", () => {
  for (const text of [":0,0,1,1", "plan:1,0,0,1", "plan:0,0,1,1@opacity=0", "plan:0,0,1,1@opacity=1.5", "plan:0,0,1,1@y=1@y=2", "plan:0,0,1"])
    assert.throws(() => cornerUnderlay(text, text.indexOf(":")), { message: /^Inspection underlay ".*" is neither name:x0,z0,x1,z1 in metres/ });
});

test("refuses pins that are not two distinct image and floor points", () => {
  for (const text of [
    "site@pin=0,0,1,1",
    "site@pin=0,0,1,1@pin=0,0,2,2",
    "site@pin=0,0,1,1@pin=5,5,1,1",
    "site@pin=0,0,1@pin=5,5,2,2",
    "@pin=0,0,1,1@pin=5,5,2,2",
    "site@pin=0,0,1,1@pin=5,5,2,2@tilt=3",
    "site@pin=0,0,1,1@pin=5,5,2,2@opacity=2",
  ])
    assert.throws(() => pinUnderlay(text), { message: /^Inspection underlay ".*" is neither name:x0,z0,x1,z1 nor name@pin=/ });
});
