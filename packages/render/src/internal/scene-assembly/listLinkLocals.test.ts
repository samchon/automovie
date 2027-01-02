import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listLinkLocals } from "./listLinkLocals";
import { readRigRest } from "./readRigRest";

const QUARTER: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const CLOSE: number = 10 ** -12 / 2;

function near(found: IAutoMovieRigidTransform, position: IAutoMovieVector3, rotation: IAutoMovieQuaternion): void {
  for (const axis of ["x", "y", "z"] as const) assert.ok(Math.abs(found.position[axis] - position[axis]) < CLOSE);
  for (const axis of ["x", "y", "z", "w"] as const) assert.ok(Math.abs(found.rotation[axis] - rotation[axis]) < CLOSE);
}

test("reads each link in the one that it hangs on, also when a rig lists them out of order", (): void => {
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser({
    root: { position: { x: 1, y: 0, z: 0 }, rotation: QUARTER },
    rig: {
      type: "rig", id: "crane",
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
  const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser({
    root: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    rig: {
      type: "rig", id: "lamp",
      links: ["shade", "foot"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [{ id: "shade", parent: "foot", child: "shade", frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        motion: { type: "axes", axes: [] } }],
    },
  });
  const { links, bones } = readRigRest(poser);
  assert.deepEqual(links.map(({ id, parent }) => [id, parent]), [["foot", null], ["shade", "foot"]]);
  near(links[1]!.local, { x: 0, y: 0.5, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  assert.equal(bones[1]!.bone, "shade");
  assert.ok(Math.abs(bones[1]!.worldPosition.y - 1.5) < CLOSE);
});
