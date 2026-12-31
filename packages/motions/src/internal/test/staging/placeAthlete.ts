import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigSite, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { ORIGIN } from "../../statement/ORIGIN";
import { SIDES } from "../../whole-body/SIDES";
import { STAGED_PEOPLE } from "./STAGED_PEOPLE";
import { placeGesturer } from "./placeGesturer";
import { placeStrider } from "./placeStrider";
import { rotatedBy } from "./rotatedBy";

/** Millimetres of the unscaled strider, from the ground to 0.12 m above the head joint. */
const STATURE: number = 1695;

/**
 * A strider at the stated stature and mass. The trunk bears all the mass as in the original rig.
 * Floor work also needs the palms, knees and the front and back of the trunk.
 * A guard needs the fists and the places on the face they protect.
 * A flat seat faces down in the standing pose. A rounded seat faces out
 * from the hip centre so the pelvis can roll onto the lower back.
 */
export function placeAthlete(
  id: string,
  size: keyof typeof STAGED_PEOPLE,
  parts: "feet" | "floor" | "grip" | "aim" | "guard",
  seat: "flat" | "rounded" = "flat",
): IAutoMovieStagingBody {
  const body: IAutoMovieStagingBody = parts === "feet" ? placeStrider(id) : placeGesturer(id);
  if (body.rig.type !== "rig" || !body.start) throw new Error("The strider stands on its own rig.");
  const { rig, start } = body;
  const { measures, massKg } = STAGED_PEOPLE[size];
  const scale: number = measures.stature / STATURE;
  const scaled = ({ x, y, z }: IAutoMovieVector3, factor: number = scale): IAutoMovieVector3 =>
    ({ x: x * factor, y: y * factor, z: z * factor });
  const keep = (name: string): boolean => parts === "aim" ||
    (!name.endsWith("Eye") && (parts === "grip" || parts === "guard" || !/(Thumb|Index|Middle|Ring|Little)/.test(name)));
  const site = (name: string, link: string, y: number, z: number, rotation: IAutoMovieQuaternion): IAutoMovieRigSite => ({
    id: name, surface: { type: "point" },
    on: { type: "link", id: link, frame: { position: { ...ORIGIN, y, z }, rotation } },
  });
  // The cheeks sit below the eyes (0.06 m above the head joint), the jaw below the cheeks.
  const face: readonly IAutoMovieRigSite[] = parts !== "guard" ? [] : SIDES.flatMap((side) => {
    const out = side === "left" ? 1 : -1;
    return ([["Jaw", -0.04, 0.05], ["Cheek", 0.02, 0.07]] as const).map(
      ([part, y, z]): IAutoMovieRigSite => ({
        id: side + part, surface: { type: "point" },
        on: { type: "link", id: "head", frame: {
          position: { x: out * 0.06, y, z }, rotation: rotatedBy("z", -90 * out),
        } },
      }),
    );
  });
  const support: readonly IAutoMovieRigSite[] = parts === "feet" ? [] : [
    ...face,
    site("seat", "trunk", -0.09, -0.04, seat === "flat"
      ? rotatedBy("z", 180)
      : AutoMovieGeometryQuaternion.multiply(rotatedBy("x", AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(0.04, 0.09))), rotatedBy("z", 180))),
    site("lowerBack", "trunk", 0.1, -0.1, rotatedBy("x", -90)),
    site("upperBack", "chest", 0.1, -0.1, rotatedBy("x", -90)),
    site("headBack", "head", 0.05, -0.1, rotatedBy("x", -90)),
    site("abdomen", "trunk", 0.15, 0.1, rotatedBy("x", 90)),
    site("sternum", "chest", 0.1, 0.1, rotatedBy("x", 90)),
    ...SIDES.flatMap((side) => [
      site(`${side}Knee`, `${side}LowerLeg`, 0, 0.05, rotatedBy("x", 90)),
      site(`${side}ThighFront`, `${side}UpperLeg`, -0.3, 0.06, rotatedBy("x", 90)),
      site(`${side}Knuckles`, `${side}Hand`, -0.1, 0, rotatedBy("x", 180)),
      ...(parts === "aim" ? [site(`${side}IndexPad`, `${side}IndexDistal`, -0.012, 0, rotatedBy("x", 180))] : []),
    ]),
  ];
  return {
    ...body,
    start: { ...start, place: { ...start.place, position: scaled(start.place.position) } },
    rig: {
      ...rig,
      ...(parts === "guard" ? { channels: [
        ...(rig.channels ?? []),
        ...["eyeWideLeft", "eyeWideRight", "browOuterUpLeft", "browOuterUpRight", "browInnerUp", "jawOpen"].map(
          (name) => ({ id: name, unit: "share" as const, rest: 0, range: { least: 0, most: 1 } }),
        ),
      ] } : {}),
      // Use the same friction as figureRig, including on the palms and fingers.
      materials: [{ id: "skin", friction: 0.62 }],
      ends: (rig.ends ?? []).map((end) => ({
        ...end, rest: { ...end.rest, position: scaled(end.rest.position) },
      })),
      symmetries: (rig.symmetries ?? []).map((one) => ({
        ...one,
        parts: [
          ...one.parts.filter(({ from, to }) => keep(from) && keep(to)),
          ...support.flatMap(({ id }) => {
            if (!id.startsWith("left")) return [];
            const other = `right${id.slice(4)}`;
            return [{ from: id, to: other }, { from: other, to: id }];
          }),
        ],
        values: one.values.filter(({ coordinate }) => keep(coordinate.of)),
      })),
      links: rig.links.filter(({ id }) => keep(id)).map((link) => {
        const { mass } = link;
        if (!mass || mass.mass === 0) return link;
        const inertia: number = scale * scale * massKg / mass.mass;
        return {
          ...link,
          mass: { mass: massKg, centre: scaled(mass.centre), moments: scaled(mass.moments, inertia), products: scaled(mass.products, inertia) },
        };
      }),
      joints: (rig.joints ?? []).filter(({ child }) => keep(child)).map((joint) => ({
        ...joint, frame: { ...joint.frame, position: scaled(joint.frame.position) },
      })),
      sites: [...(rig.sites ?? []), ...support].filter(({ id }) => keep(id)).map((one) => {
        const { on, surface } = one;
        if (on.type !== "link") throw new Error("Every support belongs to a link.");
        return {
          ...one,
          material: "skin",
          on: { ...on, frame: { ...on.frame, position: scaled(on.frame.position) } },
          surface: surface.type === "patch"
            ? { ...surface, outline: surface.outline.map(({ x, z }) => ({ x: scale * x, z: scale * z })) }
            : surface,
        };
      }),
    },
  };
}
