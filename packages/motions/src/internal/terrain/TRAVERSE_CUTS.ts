import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

export const TRAVERSE_CUTS: ReturnType<typeof defineHumanCuts> = defineHumanCuts(
  {
    rows: [
      {
        target: "traverseTerrain",
        window: { start: "arrived", end: 1 },
        blend: "deliberate",
        keep: ["stanceFoot"],
      },
    ],
  },
);
