import type { IHumanClearancePair } from "./IHumanClearancePair";
import type { CertifyHumanHandSequenceDistance as Distance } from "./CertifyHumanHandSequenceDistance";

export interface ICertifyHumanHandSequencePair extends IHumanClearancePair {
  distances: readonly Distance[];
}
