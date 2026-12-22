import { SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import { AutoMovieMotionHumanOffice as Office } from "@automovie/motions";

import { PROFILE_SPECIMENS } from "../profileSpecimens";
import { pose, stage, stock, type HumanCases } from "./stage";

/** Open and shut a laptop on a workbench, standing at its edge. */
export function office(cases: HumanCases): void {
  const { act }: typeof SceneBuild = SceneBuild;
  const lid = {
    laptop: "laptop", hand: "right", steady: "palmRestSteady", gripClosed: 0.14, turn: 1.2,
  } as const;
  /** The laptop lies with its keys toward the performer, its lid turned `hinge` degrees from open. */
  function bench(hinge: number): IAutoMovieMotionPerformance.IProp[] {
    return [
      { ...stock("bench", "createTable", pose(0, 0, 0.72), PROFILE_SPECIMENS.workbench), fixed: true },
      {
        ...stock("laptop", "createLaptop", pose(0, 0, 0), {
          ...PROFILE_SPECIMENS.laptop, opening: Office.LIDS.open.angle,
        }),
        travels: { hinge },
        mounted: {
          prop: "bench",
          point: "top",
          offset: { position: { x: 0, y: 0, z: -0.13 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        },
      },
    ];
  }

  // A turn of the whole opening from open is a shut lid.
  const shut = (): IAutoMovieMotionPerformance.IProp[] => bench(Office.LIDS.open.angle);
  stage(cases, act("openLaptop", lid), shut);
  stage(cases, act("closeLaptop", lid), () => bench(0));
  stage(cases, act("openCloseLaptop", { ...lid, move: { type: "open", angle: 90 } }), shut);
}
