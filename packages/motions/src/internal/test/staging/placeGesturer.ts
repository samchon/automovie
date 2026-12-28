import type { AutoMovieBodySide, IAutoMovieRigAxis, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieRigSite, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { ORIGIN } from "../../statement/ORIGIN";
import { placeStrider } from "./placeStrider";
import { rotatedBy } from "./rotatedBy";

/** Metres from the elbow to the wrist, from there to the middle of the palm and to the roots of the fingers. */
const FOREARM: number = 0.26;
const PALM: number = 0.07;
const KNUCKLES: number = 0.1;

/** Metres of the three bones of a finger. */
const BONES: readonly [number, number, number] = [0.045, 0.028, 0.02];

/**
 * A strider that also has hands with five digits, a neck, a head and two eyes, for what looks, points and shows.
 *
 * The palms of its hanging arms look at the thighs and its thumbs point ahead, as those of a person do. `+Y` of a palm
 * leaves the skin and `+Z` of it goes to the fingers, and `+Y` of a tip goes on along its digit. All this has no mass.
 */
export function placeGesturer(id: string, armScale: number = 1): IAutoMovieStagingBody {
  const strider: IAutoMovieStagingBody = placeStrider(id);
  if (strider.rig.type !== "rig") throw new Error("A strider has a rig of its own.");
  const level = rotatedBy("y", 0);
  const axis = (name: string, direction: Partial<IAutoMovieVector3>, least: number, most: number): IAutoMovieRigAxis =>
    ({ id: name, motion: "turn", direction: { ...ORIGIN, ...direction }, range: { least, most }, rest: 0, speed: 1080, acceleration: 10800 });
  const joint = (name: string, parent: string, place: Partial<IAutoMovieVector3>, ...axes: readonly IAutoMovieRigAxis[]): IAutoMovieRigJoint =>
    ({ id: name, parent, child: name, frame: { position: { ...ORIGIN, ...place }, rotation: level }, motion: { type: "axes", axes } });
  const looks = (name: string, parent: string, place: Partial<IAutoMovieVector3>, twist: number, flexion: number): IAutoMovieRigJoint =>
    joint(name, parent, place, axis("twist", { y: 1 }, -twist, twist), axis("flexion", { x: 1 }, -flexion, flexion));
  const joints: readonly IAutoMovieRigJoint[] = [
    looks("neck", "chest", { y: 0.28 }, 40, 30),
    looks("head", "neck", { y: 0.1 }, 40, 30),
    ...SIDES.flatMap((side): readonly IAutoMovieRigJoint[] => {
      const out: number = outOf(side);
      const hand: string = `${side}Hand`;
      const [first, second] = BONES;
      // A finger hangs down and folds to the palm, and a thumb points ahead and folds across it.
      return [
        looks(`${side}Eye`, "head", { x: 0.03 * out, y: 0.06, z: 0.08 }, 40, 30),
        joint(hand, `${side}LowerArm`, { y: -FOREARM * armScale }, axis("twist", { y: 1 }, -90, 90), axis("flexion", { z: -out }, -70, 70), axis("abduction", { x: 1 }, -25, 25)),
        joint(`${side}ThumbMetacarpal`, hand, { y: -0.03, z: 0.03 }, axis("flexion", { y: -out }, 0, 60), axis("abduction", { x: 1 }, -30, 30)),
        joint(`${side}ThumbProximal`, `${side}ThumbMetacarpal`, { z: first }, axis("flexion", { y: -out }, 0, 80)),
        joint(`${side}ThumbDistal`, `${side}ThumbProximal`, { z: second }, axis("flexion", { y: -out }, 0, 80)),
        ...FINGERS.flatMap(([finger, ahead]): readonly IAutoMovieRigJoint[] => [
          joint(`${side}${finger}Proximal`, hand, { y: -KNUCKLES, z: ahead }, axis("flexion", { z: -out }, 0, 95), axis("abduction", { x: ahead > 0 ? -1 : 1 }, -30, 30)),
          joint(`${side}${finger}Intermediate`, `${side}${finger}Proximal`, { y: -first }, axis("flexion", { z: -out }, 0, 110)),
          joint(`${side}${finger}Distal`, `${side}${finger}Intermediate`, { y: -second }, axis("flexion", { z: -out }, 0, 80)),
        ]),
      ];
    }),
  ];
  const [, , third] = BONES;
  const site = (name: string, on: string, place: Partial<IAutoMovieVector3>, rotation = level): IAutoMovieRigSite =>
    ({ id: name, surface: { type: "point" }, on: { type: "link", id: on, frame: { position: { ...ORIGIN, ...place }, rotation } } });
  const { rig } = strider;
  const limbs = (rig.joints ?? []).map((one): IAutoMovieRigJoint => {
    if (one.id === "chest") return looks("chest", one.parent, one.frame.position, 45, 30);
    if (!one.id.endsWith("LowerArm")) return one;
    const { frame } = one;
    return { ...one, frame: { ...frame, position: { ...frame.position, y: frame.position.y * armScale } } };
  });
  const sites = (rig.sites ?? []).filter(({ id }) => !id.endsWith("Palm"));
  const ends = SIDES.flatMap((side) => ["Heel", "ToePads"].map((part) => ({
    id: side + (part === "Heel" ? "Heel" : "Toes"), from: "trunk", site: side + part,
    rest: {
      position: { x: 0.09 * outOf(side), y: -0.9, z: part === "Heel" ? -0.04 : 0.14 },
      rotation: rotatedBy("z", 180),
    },
  })));
  const parts = [...rig.links, ...sites, ...joints].flatMap(({ id }) => {
    if (!id.startsWith("left")) return [];
    const other = `right${id.slice(4)}`;
    return [{ from: id, to: other }, { from: other, to: id }];
  });
  for (const name of ["Palm", "ThumbTip", ...FINGERS.map(([finger]) => `${finger}Tip`)])
    parts.push({ from: `left${name}`, to: `right${name}` }, { from: `right${name}`, to: `left${name}` });
  return {
    ...strider,
    rig: {
      ...rig,
      links: [...rig.links, ...joints.map(({ child }): IAutoMovieRigLink => ({ id: child, mass: { mass: 0, centre: ORIGIN, moments: ORIGIN, products: ORIGIN }, solids: [] }))],
      joints: [...limbs, ...joints],
      ends,
      carriers: [{ link: "trunk", ends: ends.map(({ id }) => id) }],
      channels: ["mouthSmile", "cheekSquint", "eyeSquint", "eyeBlink"].flatMap((name) =>
        ["Left", "Right"].map((side) => ({ id: name + side, unit: "share" as const, rest: 0, range: { least: 0, most: 1 } }))),
      symmetries: [{
        id: "mirror", map: { type: "mirror", point: ORIGIN, normal: { ...ORIGIN, x: 1 } }, parts,
        // A turn about Y or Z changes sign unless the axis itself already changes sides.
        values: [...limbs, ...joints].flatMap(({ id, motion }) => motion.type !== "axes" ? [] : motion.axes.flatMap((axis) => {
          if (axis.direction.x !== 0 || (axis.id === "flexion" && (id.endsWith("Hand") || /Thumb|Index|Middle|Ring|Little/.test(id)))) return [];
          return [{ coordinate: { of: id, axis: axis.id }, factor: -1, offset: 0 }];
        })),
      }],
      sites: [
        ...sites,
        ...SIDES.flatMap((side): readonly IAutoMovieRigSite[] => {
          const half: number = outOf(side) / 2;
          return [
            site(`${side}Palm`, `${side}Hand`, { y: -PALM }, { x: 0.5, y: -half, z: half, w: 0.5 }),
            site(`${side}ThumbTip`, `${side}ThumbDistal`, { z: third }, rotatedBy("x", 90)),
            ...FINGERS.map(([finger]) => site(`${side}${finger}Tip`, `${side}${finger}Distal`, { y: -third }, rotatedBy("x", 180))),
          ];
        }),
      ],
    },
  };
}

const SIDES: readonly AutoMovieBodySide[] = ["left", "right"];
const outOf = (side: AutoMovieBodySide): 1 | -1 => (side === "left" ? 1 : -1);

/** The fingers and how far their roots lie ahead in a hanging hand, metres. */
const FINGERS: readonly (readonly [string, number])[] = [["Index", 0.03], ["Middle", 0.01], ["Ring", -0.01], ["Little", -0.03]];
