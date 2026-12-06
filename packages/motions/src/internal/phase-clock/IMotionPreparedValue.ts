/**
 * A prepared value's reader.
 */
export interface IMotionPreparedValue<T> {
  /**
   * The value: the prepared one, or one built from the performance as placed
   * so far before the plan is prepared.
   * Returns: The value.
   */
  read(): T;

  /**
   * Solve the value, from what the performance holds now.
   * Returns: The value solved.
   */
  prepare(): T;

  /**
   * Clear the prepared value: what it was solved on has changed.
   */
  clear(): void;
}
