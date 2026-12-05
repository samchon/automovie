/**
 * One evaluation: the function's values and what the solve gave besides.
 */
export interface IPrepareHumanAdaptiveKnotsPoint<T> {
  /**
   * The values, one per component.
   */
  values: readonly number[];

  /**
   * The solve's own result, which seeds the evaluation after it.
   */
  payload: T;
}
