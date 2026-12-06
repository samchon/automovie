/** An applied shade: refresh it after a scene change, restore it at the end. */
export interface IApplyInspectionShade {
  update: () => void;
  restore: () => void;
}
