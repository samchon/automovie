import { compilePairedGrips } from "../../part-composition/compilePairedGrips";

export const prepareRopeGrips: ReturnType<typeof compilePairedGrips<string>> = compilePairedGrips<string>("layerDrive");
