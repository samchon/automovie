import { compilePairedGrips } from "../part-composition/compilePairedGrips";

export const prepareRidingGrips: ReturnType<typeof compilePairedGrips<string>> = compilePairedGrips<string>("layer");
