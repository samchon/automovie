import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITree } from "./ITree";
import { face } from "./face";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const TREE: ITree = {
  subject: "oak",
  bole: { foot: { x: 1, y: 0.5, z: -2 }, radius: 0.25 },
  branches: [],
};
const TOWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  for (const k of ["x", "y", "z"] as const) assert.ok(Math.abs(a[k] - b[k]) < 1e-12, `${k}: ${a[k]} vs ${b[k]}`);
}

test("faces the bole straight on at the height above its foot", () => {
  close(face(TREE, 1.2, TOWARD, 0), { x: 1, y: 1.7, z: -1.75 });
});

test("slides an arc length around the bole to the right of the facing", () => {
  // A quarter turn is an arc of r·π/2; right of +Z is −X.
  close(face(TREE, 0, TOWARD, (0.25 * Math.PI) / 2), { x: 0.75, y: 0.5, z: -2 });
});

test("keeps every point on the bole's surface", () => {
  for (const aside of [-0.4, -0.1, 0.05, 0.3]) {
    const p: IAutoMovieVector3 = face(TREE, 0.8, TOWARD, aside);
    assert.ok(Math.abs(Math.hypot(p.x - 1, p.z + 2) - 0.25) < 1e-12);
    assert.equal(p.y, 1.3);
  }
});
