import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieRigAxis, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieRigSite, IAutoMovieStagingBody, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";

import { ORIGIN } from "../../statement/ORIGIN";
import { rotatedBy } from "./rotatedBy";

/** Metres of a thigh and of a shank, and of an ankle over the ground. */
const BONE: number = 0.42;
const ANKLE: number = 0.06;

/** Metres of the hips over the ground as it stands, by which its knees are bent a little. */
const HEIGHT: number = 0.895;

/**
 * A body on two legs that stands on the ground with hanging arms, faces +Z and has the part names of a person.
 *
 * The back bends above the hips so the chest can lean while the hips face ahead. The feet bend
 * at the toes. The trunk of 60 kg has all the mass, with its centre 0.2 m
 * over the hips, so the limbs change neither where the mass is nor how it turns.
 */
export function placeStrider(id: string): IAutoMovieStagingBody {
  const level = rotatedBy("y", 0);
  const axis = (name: string, direction: Partial<IAutoMovieVector3>, least: number, most: number): IAutoMovieRigAxis =>
    ({ id: name, motion: "turn", direction: { ...ORIGIN, ...direction }, range: { least, most }, rest: 0, speed: 1080, acceleration: 10800 });
  const link = (name: string): IAutoMovieRigLink => ({ id: name, mass: { mass: 0, centre: ORIGIN, moments: ORIGIN, products: ORIGIN }, solids: [] });
  const joint = (name: string, parent: string, place: Partial<IAutoMovieVector3>, ...axes: readonly IAutoMovieRigAxis[]): IAutoMovieRigJoint =>
    ({ id: name, parent, child: name, frame: { position: { ...ORIGIN, ...place }, rotation: level }, motion: { type: "axes", axes } });
  /** A flat patch that looks down. */
  const under = (name: string, on: string, y: number, z: number, wide: number, long: number): IAutoMovieRigSite => ({
    id: name, material: "rubber",
    surface: { type: "patch", outline: [{ x: -wide, z: -long }, { x: wide, z: -long }, { x: wide, z: long }, { x: -wide, z: long }] },
    on: { type: "link", id: on, frame: { position: { x: 0, y, z }, rotation: rotatedBy("z", 180) } },
  });
  /** One turned so far and the shank by twice that keep the sole level under the hips. */
  const bent: number = (AutoMovieGeometryMath.acos((HEIGHT - ANKLE) / (2 * BONE)) * 180) / Math.PI;
  const sided = SIDES.map((side) => {
    const out: number = side === "left" ? 1 : -1;
    const [thigh, shank, foot, toes, upperArm, lowerArm] = ["UpperLeg", "LowerLeg", "Foot", "Toes", "UpperArm", "LowerArm"].map((part) => `${side}${part}`) as [string, string, string, string, string, string];
    return {
      links: [thigh, shank, foot, toes, upperArm, lowerArm].map(link),
      joints: [
        // A hip bends as the thigh comes up ahead, and an ankle as the toes do.
        joint(thigh, "trunk", { x: 0.09 * out }, axis("abduction", { z: 1 }, -40, 40), axis("twist", { y: 1 }, -40, 40), axis("flexion", { x: -1 }, -30, 120)),
        joint(shank, thigh, { y: -BONE }, axis("flexion", { x: 1 }, 0, 150)),
        joint(foot, shank, { y: -BONE }, axis("inversion", { z: 1 }, -25, 25), axis("flexion", { x: -1 }, -60, 40)),
        joint(toes, foot, { y: -ANKLE, z: 0.12 }, axis("flexion", { x: -1 }, -30, 80)),
        joint(upperArm, "chest", { x: 0.18 * out, y: 0.1 }, axis("x", { x: -1 }, -60, 170), axis("y", { z: -1 }, -90, 90), axis("twist", { y: 1 }, -80, 80)),
        joint(lowerArm, upperArm, { y: -0.3 }, axis("flexion", { x: -1 }, 0, 145)),
      ],
      sites: [
        under(`${side}Sole`, foot, -ANKLE, 0.03, 0.04, 0.09),
        under(`${side}Heel`, foot, -ANKLE, -0.04, 0.025, 0.02),
        under(`${side}ToePads`, toes, 0, 0.02, 0.04, 0.02),
        {
          id: `${side}Palm`, surface: { type: "point" },
          on: { type: "link", id: lowerArm, frame: { position: { ...ORIGIN, y: -0.33 }, rotation: { x: 0.5, y: -out / 2, z: out / 2, w: 0.5 } } },
        },
      ] satisfies readonly IAutoMovieRigSite[],
      values: [{ of: thigh, axis: "flexion", value: bent }, { of: shank, value: 2 * bent }, { of: foot, axis: "flexion", value: bent }] satisfies readonly IAutoMovieStagingValue[],
    };
  });
  return {
    id,
    start: { in: { type: "world" }, place: { position: { ...ORIGIN, y: HEIGHT }, rotation: level }, values: sided.flatMap(({ values }) => values) },
    rig: {
      type: "rig", id,
      materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        // As a bar of 0.8 m, which turns about its long axis much more easily.
        { id: "trunk", mass: { mass: 60, centre: { ...ORIGIN, y: 0.2 }, moments: { x: 3.2, y: 0.8, z: 3.2 }, products: ORIGIN }, solids: [] },
        link("waist"), link("chest"), ...sided.flatMap(({ links }) => links),
      ],
      joints: [
        joint("waist", "trunk", { y: 0.05 }, axis("flexion", { x: 1 }, -20, 45)),
        joint("chest", "waist", { y: 0.25 }, axis("twist", { y: 1 }, -45, 45)),
        ...sided.flatMap(({ joints }) => joints),
      ],
      sites: sided.flatMap(({ sites }) => sites),
    },
  };
}

const SIDES: readonly AutoMovieBodySide[] = ["left", "right"];
