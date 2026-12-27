import type { IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";

import { placeReacher } from "./placeReacher";

/**
 * A reacher with a jaw beside its tip, which slides along X.
 *
 * The value of `jaw` is the distance of its face from the middle of the arm, and it starts open at 0.1 m.
 */
export function placeJawedReacher(props: Parameters<typeof placeReacher>[0]): IAutoMovieStagingBody {
  const body: IAutoMovieStagingBody = placeReacher(props);
  assert.ok(body.rig.type === "rig" && body.start !== undefined);
  const { links, joints = [] } = body.rig;
  const middle = { x: 0, y: 0, z: 0 };
  const level = { x: 0, y: 0, z: 0, w: 1 };
  return {
    ...body, start: { ...body.start, values: [...(body.start.values ?? []), { of: "jaw", value: 0.1 }] },
    rig: {
      ...body.rig,
      links: [...links, {
        id: "jaw", mass: { mass: 0.1, centre: middle, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: middle },
        solids: [{ kind: "box", id: "jawHull", material: "steel", halfExtents: { x: 0.005, y: 0.03, z: 0.02 }, transform: { position: { x: 0.005, y: -0.03, z: 0.03 }, rotation: level } }],
      }],
      joints: [...joints, {
        id: "jaw", parent: "far", child: "jaw", frame: { position: { x: 0, y: 0, z: props.length }, rotation: level },
        motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 0.1 }, rest: 0.1 }] },
      }],
    },
  };
}
