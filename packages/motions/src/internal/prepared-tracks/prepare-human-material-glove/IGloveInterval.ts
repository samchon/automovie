import type { IBodyEnvelope } from "./IBodyEnvelope";

export interface IGloveInterval {
  time: number;
  faces: readonly IBodyEnvelope[];
}
