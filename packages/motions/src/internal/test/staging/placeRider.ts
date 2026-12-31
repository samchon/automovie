import type { IAutoMovieStagingBody } from "@automovie/interface";

import { LEVEL } from "../../statement/LEVEL";
import { checkVaried } from "./checkVaried";
import { placeAthlete } from "./placeAthlete";
import { rotatedBy } from "./rotatedBy";

/** Athlete with floor/seat sites and right-leg capsules for mount clearance; unused right arm omitted. */
export function placeRider(who: checkVaried.Who, stance: "standing" | "astride" = "standing"): IAutoMovieStagingBody {
  const base = placeAthlete(who, "m-average", "floor");
  if (base.rig.type !== "rig") throw new Error("expected inline rig");
  const drop = (name: string): boolean => /^(rightUpperArm|rightLowerArm|rightHand|rightPalm|rightKnuckles|neck|head)/.test(name);
  const legSolids = new Set(["rightUpperLeg", "rightLowerLeg", "rightFoot"]);
  const links = base.rig.links.filter(({ id }) => !drop(id)).map((link) => legSolids.has(link.id) ? {
    ...link,
    solids: [{
      kind: "capsule" as const, id: `${link.id}Hull`, material: "skin", radius: 0.012, halfLength: 0.06,
      transform: link.id === "rightFoot"
        ? { position: { x: 0, y: -0.05, z: 0.03 }, rotation: rotatedBy("x", 90) }
        : { position: { x: 0, y: -0.1, z: 0 }, rotation: LEVEL },
    }],
  } : link);
  // On the 74 cm bench the knees spread ten degrees. The ankles level the soles
  // after both the sideways tilt and the bend. The left elbow wraps round the hold.
  const astride = {
    in: { type: "world" as const },
    place: { position: { x: 0, y: 0.83323, z: -0.03 }, rotation: LEVEL },
    values: [
      { of: "leftUpperArm", axis: "x", value: -19.613 },
      { of: "leftUpperArm", axis: "y", value: -15.712 },
      { of: "leftLowerArm", value: 109.311 },
      ...(["left", "right"] as const).flatMap((side) => {
        const out = side === "left" ? 1 : -1;
        return [
          { of: `${side}UpperLeg`, axis: "abduction", value: out * 10 },
          { of: `${side}UpperLeg`, axis: "flexion", value: 25.864 },
          { of: `${side}LowerLeg`, value: 51.728 },
          { of: `${side}Foot`, axis: "inversion", value: -out * 11.087 },
          { of: `${side}Foot`, axis: "flexion", value: 25.443 },
        ];
      }),
    ],
  };
  return checkVaried.aside(who, {
    ...base,
    start: stance === "astride" ? astride : base.start!,
    rig: {
      ...base.rig,
      channels: [],
      symmetries: [],
      links,
      joints: (base.rig.joints ?? []).filter(({ child }) => !drop(child)),
      sites: (base.rig.sites ?? []).filter(({ id }) => !drop(id)),
    },
  });
}
