import { compileSupportedGrip } from "../part-composition/compileSupportedGrip";

export const prepareBullGrip: ReturnType<typeof compileSupportedGrip<"approach" | "handleHeld">> =
  compileSupportedGrip<"approach" | "handleHeld">({ decisive: "handleHeld" });
