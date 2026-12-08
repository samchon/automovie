import type { CertifyHumanHandSequenceDistance as Distance } from "./CertifyHumanHandSequenceDistance";
import type { IHumanClearancePair } from "./IHumanClearancePair";

export interface ICertifyHumanHandSequencePair extends IHumanClearancePair {
  distances: readonly Distance[];
}
