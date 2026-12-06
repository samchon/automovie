import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { orderHumanTracks } from "./orderHumanTracks";

function joint(bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack {
  return {
    type: "joint",
    bone,
    start: 0,
    end: 1,
    angles: { times: [0], width: 3, degree: 0, coefficients: [0, 0, 0] },
    blend: "replace",
  };
}

function root(input: string): IAutoMovieMotionHumanPreparedTrack {
  return {
    type: "root",
    input,
    start: 0,
    end: 1,
    position: { times: [0], width: 3, degree: 0, coefficients: [0, 0, 0] },
    rotation: { times: [0], width: 4, degree: 0, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
  };
}

function input(name: string): IAutoMovieMotionHumanPreparedInput {
  return { name, target: { type: "root", entity: name } };
}

test("orders tracks by rank, keeping the authored order within a rank", () => {
  const hand = joint("leftHand");
  const spine = joint("spine");
  const foot = joint("rightFoot");
  const head = joint("head");
  const ordered = orderHumanTracks([hand, spine, foot, head], []);
  assert.deepEqual(ordered, [spine, head, hand, foot]);
});

test("binds each input-driven track to the first input of its name, or -1", () => {
  const ordered = orderHumanTracks(
    [root("cart"), root("pallet"), root("missing")],
    [input("pallet"), input("cart"), input("pallet")],
  );
  assert.deepEqual(
    ordered.map((track): number | undefined => (track.type === "root" ? track.source : undefined)),
    [1, 0, -1],
  );
});
