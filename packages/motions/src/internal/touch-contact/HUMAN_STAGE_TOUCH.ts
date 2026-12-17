/** Fixed parameters shared by the authored row and its contact clock. */
export const HUMAN_STAGE_TOUCH = {
  slap: { effector: "palm", kind: "tap", count: 1, tangent: "across" },
  backhand: { effector: "handBack", kind: "tap", count: 1, tangent: "across" },
  poke: { effector: "forefinger", kind: "tap" },
  shove: { effector: "palm", kind: "press", count: 1 },
  stageSlap: {
    effector: "palm",
    kind: "tap",
    count: 1,
    tangent: "across",
    clear: 0.5,
  },
} as const;
