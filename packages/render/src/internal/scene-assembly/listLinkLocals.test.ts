import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { expect, test } from "vitest";

import { listLinkLocals } from "./listLinkLocals";
import { readRigRest } from "./readRigRest";

const QUARTER: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

function near(found: IAutoMovieRigidTransform, position: IAutoMovieVector3, rotation: IAutoMovieQuaternion): void {
  for (const axis of ["x", "y", "z"] as const) expect(found.position[axis]).toBeCloseTo(position[axis], 12);
  for (const axis of ["x", "y", "z", "w"] as const) expect(found.rotation[axis]).toBeCloseTo(rotation[axis], 12);
}

test("reads each link in the one that it hangs on, also when a rig lists them out of order", (): void => {
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser({
    root: { position: { x: 1, y: 0, z: 0 }, rotation: QUARTER },
    rig: {
      type: "rig", id: "crane", location: { file: "crane.ts", line: 1, column: 1 },
      links: ["hook", "arm", "post"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        { id: "hook", parent: "arm", child: "hook", frame: { position: { x: 2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes", axes: [{ id: "drop", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: null, rest: 0.5 }] } },
        { id: "arm", parent: "post", child: "arm", frame: { position: { x: 0, y: 3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 90 }] } },
      ],
    },
  });
  const locals: readonly IAutoMovieRigidTransform[] = listLinkLocals(poser.rig, poser.rest.frames);
  const at = (id: string): IAutoMovieRigidTransform => locals[poser.rig.links.findIndex((link) => link.id === id)]!;
  near(at("post"), { x: 1, y: 0, z: 0 }, QUARTER);
  near(at("arm"), { x: 0, y: 3, z: 0 }, QUARTER);
  near(at("hook"), { x: 2, y: -0.5, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
});

test("reads a rig at rest with parents first, and its links in the model", (): void => {
  const { links, bones } = readRigRest({
    root: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    rig: {
      type: "rig", id: "lamp", location: { file: "lamp.ts", line: 1, column: 1 },
      links: ["shade", "foot"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [{ id: "shade", parent: "foot", child: "shade", frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        motion: { type: "axes", axes: [] } }],
    },
  });
  assert.deepEqual(links.map(({ id, parent }) => [id, parent]), [["foot", null], ["shade", "foot"]]);
  near(links[1]!.local, { x: 0, y: 0.5, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  assert.equal(bones[1]!.bone, "shade");
  expect(bones[1]!.worldPosition.y).toBeCloseTo(1.5, 12);
});
