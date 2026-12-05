export interface IInspectionSurfacesFailure {
  /**
   * The triangles to read exceed the budget.
   */
  success: false;

  /**
   * How far the budget fell short.
   */
  reason: string;
}
