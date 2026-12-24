/** How one member of an inspection request is read from text and written to it. */
export interface IInspectionText<Value> {
  /**
   * Read the text of the key. Null and undefined mean that the key is absent.
   *
   * @throws When the text is not one the member takes, naming what it takes.
   */
  readonly read: (text: string | null | undefined) => Value;

  /** Write a value as the text that reads back to it, or null for none. */
  readonly write: (value: Value) => string | null;
}
