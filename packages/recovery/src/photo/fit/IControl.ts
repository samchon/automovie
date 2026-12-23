import type { MpfbModifier } from "./MpfbModifier";

export interface IControl {
  modifier: MpfbModifier;
  initial: number;
  error: number;
  value: number;
}
