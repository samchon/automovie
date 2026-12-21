import type { AutoMovieCompiler } from "@automovie/compiler";
import { createProfileCompiler } from "../profileCompiler";
import { AutoMovieArchetypeShirt as Shirt } from "@automovie/archetypes";
import type { IAutoMovieGarmentCut, IAutoMovieMotionMovementClothDressing } from "@automovie/interface";
import {
  AutoMovieMotionGarmentClosures as Closures,
  AutoMovieMotionGarmentDressing as Dressing,
} from "@automovie/motions";

import {
  admitted,
  compileMovement,
  origin,
  profileEntityLocation,
  type IProfileEntityPlan,
  type ProfileEntityFactory,
} from "./plan";

/** Draft and cut a shirt through the model compiler. */
function shirtCut(): IAutoMovieGarmentCut {
  const quarters: Shirt.IQuarters = {
    frontLeft: 0.24,
    frontRight: 0.24,
    backLeft: 0.24,
    backRight: 0.24,
  };
  const ease: Shirt.IQuarters = {
    frontLeft: 0.02,
    frontRight: 0.02,
    backLeft: 0.02,
    backRight: 0.02,
  };
  const garment = Shirt.draft(profileEntityLocation, {
    left: { shoulder: 0.2, arm: 0.28, ease: 0.06, length: 0.6, cuff: 0.28, passage: 0.22 },
    chest: quarters,
    chestEase: ease,
    hip: quarters,
    hipEase: ease,
    levels: [],
    allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
    torso: 0.65,
    depth: 0.21,
    frontDrop: 0.08,
    backDrop: 0.03,
    halfNeck: 0.09,
    placket: 0.025,
    band: 0.035,
    segments: 8,
    stations: [0.1, 0.3, 0.5],
    density: 0.16,
  });
  const compiler: AutoMovieCompiler = createProfileCompiler();
  try {
    return admitted(compiler.model.product(garment, { type: "cut" }));
  } finally {
    compiler.close();
  }
}

/** Pull the slider from the lower stop with the right facing held still. */
function closeZip(): IProfileEntityPlan {
  const cut: IAutoMovieGarmentCut = shirtCut();
  if (cut.topology === null) throw new Error("Missing shirt garment topology");
  const moved = compileMovement(
    Closures.prepare({
      garment: "shirt",
      performer: "wearer",
      topology: cut.topology,
      sites: cut.closures,
      mechanism: { type: "zipper", width: 0.006 },
      strokes: [
        {
          type: "zip",
          start: 0,
          end: 1,
          travel: 1,
          grip: "right",
          brace: "left",
        },
      ],
    }),
  );
  if (moved.cloth === undefined) throw new Error("Missing garment closure cloth reader");
  return {
    duration: 1,
    read: (t: number) => moved.cloth!(t),
  };
}

/** Transfer a moving shirt while independent hand envelopes cross the two cuffs. */
function dress(): IProfileEntityPlan {
  const cut: IAutoMovieGarmentCut = shirtCut();
  if (cut.topology === null) throw new Error("Missing shirt garment topology");
  const anchor = { type: "world" as const, transform: origin };
  const supports: IAutoMovieMotionMovementClothDressing.ISupport[] = [
    { owner: "hanger", start: 0, end: 2, particle: 0, anchor },
    { owner: "grip", start: 1, end: 5.5, particle: 1, anchor },
    { owner: "wearer", start: 5, end: 7.5, particle: 2, anchor },
    { owner: "grip", start: 7, end: 11, particle: 1, anchor },
    { owner: "hanger", start: 10, end: 12, particle: 0, anchor },
  ];
  const passages: IAutoMovieMotionMovementClothDressing.IPassage[] = [];
  for (const direction of ["enter", "remove"] as const)
    for (const side of ["left", "right"] as const) {
      const time: number = (direction === "enter" ? 3 : 8) + (side === "left" ? 0 : 1);
      passages.push({
        limb: `${side}Hand`,
        opening: `${side}.cuff`,
        start: time - 0.5,
        time,
        end: time + 0.5,
        direction,
      });
    }
  const moved = compileMovement(
    Dressing.prepare({
      item: "shirt",
      garment: "shirt",
      topology: cut.topology,
      supports,
      passages,
    }),
  );
  if (moved.cloth === undefined) throw new Error("Missing garment dressing cloth reader");
  return {
    duration: 12,
    read: (t: number) => moved.cloth!(t),
  };
}

export const garmentFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionGarmentClosures.prepare": closeZip,
  "AutoMovieMotionGarmentDressing.prepare": dress,
};
