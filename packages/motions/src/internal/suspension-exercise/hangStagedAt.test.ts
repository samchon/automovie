import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHangStaged } from "./IHangStaged";
import { hangStagedAt } from "./hangStagedAt";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function staged(subject: string, name: string): IHangStaged {
  return {
    subject,
    name,
    target: { type: "site", entity: subject, site: name },
    frame: () => FRAME,
  };
}

test("finds the place staged under a subject's name", () => {
  const places: IHangStaged[] = [staged("bars", "low"), staged("bars", "high"), staged("rings", "low")];
  assert.equal(hangStagedAt(places, "bars", "high"), places[1]);
  assert.equal(hangStagedAt(places, "rings", "low"), places[2]);
});

test("reads a name only on its own subject", () => {
  const places: IHangStaged[] = [staged("bars", "low")];
  assert.equal(hangStagedAt(places, "rings", "low"), undefined);
  assert.equal(hangStagedAt(places, "bars", "high"), undefined);
  assert.equal(hangStagedAt([], "bars", "low"), undefined);
});
