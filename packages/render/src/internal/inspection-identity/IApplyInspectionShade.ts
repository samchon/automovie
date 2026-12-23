/** An applied shade: refresh it after a scene change, restore it at the end. */
export interface IApplyInspectionShade {
  effects: number;
  update: () => void;
  restore: () => void;
}
