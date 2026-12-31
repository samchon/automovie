import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { ORIGIN } from "../../statement/ORIGIN";
import { placeGesturer } from "./placeGesturer";
import { rotatedBy } from "./rotatedBy";

/**
 * A wrist and its five digits. Each phalanx carries a round pad at the middle of its bone.
 *
 * @param palm Also give the hand a palm: a box from the wrist to the roots of the fingers, as broad as the outer roots
 *   with their pads and two pads thick, whose face is the plane of the palm site.
 */
export function gripHand(scale: number, palm: boolean = false): IAutoMovieStagingBody {
  const { rig } = placeGesturer("a");
  assert.ok(rig.type === "rig");
  const scaled = ({ x, y, z }: IAutoMovieVector3) => ({ x: x * scale, y: y * scale, z: z * scale });
  const digit = (id: string) => /^right(Thumb|Index|Middle|Ring|Little)/.test(id);
  const links = rig.links.filter(({ id }) => id === "rightHand" || digit(id)).map((link): IAutoMovieRigLink => {
    // The palm site looks along +X of the hand, so the box lies behind it.
    if (link.id === "rightHand" && palm) return { ...link, solids: [{
      id: "rightPalmBlock", kind: "box", material: "skin", halfExtents: scaled({ x: 0.008, y: 0.05, z: 0.038 }),
      transform: { position: scaled({ x: -0.008, y: -0.05, z: 0 }), rotation: rotatedBy("y", 0) },
    }] };
    if (!digit(link.id)) return link;
    const next = rig.joints?.find(({ parent }) => parent === link.id);
    const axis = link.id.startsWith("rightThumb") ? "z" : "y";
    const length = next?.frame.position[axis] ?? (axis === "z" ? 0.02 : -0.02);
    const position = scaled({ ...ORIGIN, [axis]: length / 2 });
    return { ...link, solids: [{
      id: link.id + "Pad", kind: "sphere", material: "skin", radius: 0.008 * scale, transform: { position, rotation: rotatedBy("y", 0) },
    }] };
  });
  return {
    id: "a", fixed: true,
    rig: {
      type: "rig", id: "hand", materials: [{ id: "skin", friction: 0.6 }], links,
      joints: rig.joints!.filter(({ id }) => digit(id)).map((joint) => ({
        ...joint, frame: { ...joint.frame, position: scaled(joint.frame.position) },
      })),
      sites: rig.sites!.filter(({ id }) => id === "rightPalm").map((site) => {
        const { on } = site;
        assert.ok(on.type === "link");
        return { ...site, on: { ...on, frame: { ...on.frame, position: scaled(on.frame.position) } } };
      }),
    },
  };
}

/** Degrees at which a joint counts as at the end of its range. */
export const RANGE_END = 0.01;

/** Metres within which a digit touches: a finger of a tenth of a metre that turns by so many degrees. */
export const TOUCHES = ((RANGE_END * Math.PI) / 180) * 0.1;

/** A regulation baseball and one that is 3 mm larger, metres. */
export const RADII = [0.0368, 0.0398] as const;

/**
 * Undo the two rotations of the thumb base in millimetres at unit hand scale.
 * B and C are the components of the ball centre in the plane of the last hinges.
 */
export function thumbGeometry(scale: number, radius: number) {
  const r = radius * 1000 / scale;
  const q = r + 8;
  const sin = (angle: number) => AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(angle));
  const cos = (angle: number) => AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(angle));
  const square = (x: number) => x * x;
  const b = (m: number) => r * cos(m) + 30 * sin(m);
  const c = (m: number, a: number) => (r * sin(m) - 30 * cos(m)) * cos(a) + 40 * sin(a);
  const squared = (m: number, a: number, p: number, d?: number) => {
    const x = d === undefined ? 14 * sin(p) : 28 * sin(p) + 10 * sin(p + d);
    const z = 45 + (d === undefined ? 14 * cos(p) : 28 * cos(p) + 10 * cos(p + d));
    return square(r) + square(40) + square(30) + square(x) + square(z) - 2 * (b(m) * x + c(m, a) * z);
  };
  return { b, c, squared, sin, cos, square, q, r };
}
