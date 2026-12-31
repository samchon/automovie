import type { IAutoMovieStagingBody } from "@automovie/interface";

/** A 145 g sphere with its centre as the only site. */
export function gripBall(radius: number, id: string = "ball"): IAutoMovieStagingBody {
  const [origin, still, mass] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, 0.145];
  const moment: number = 0.4 * mass * radius * radius;
  return {
    id,
    rig: {
      type: "rig", id, materials: [{ id: "hide", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "ball", mass: { mass, centre: origin, moments: { x: moment, y: moment, z: moment }, products: origin }, solids: [{ kind: "sphere", id: "hull", material: "hide", radius, transform: { position: origin, rotation: still } }] }],
      sites: [{ id: "middle", material: "hide", on: { type: "link", id: "ball", frame: { position: origin, rotation: still } }, surface: { type: "point" } }],
    },
  };
}
