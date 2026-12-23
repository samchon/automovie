/** Fields of an operator's options table, by their place in the published schema. */
export interface ITfliteOptions {
  /** A boolean or enumeration field, or its default when the file omits it. */
  byte(index: number, absent: number): number;

  /** An integer field, or its default when the file omits it. */
  int(index: number, absent: number): number;

  /** A floating point field, or its default when the file omits it. */
  float(index: number, absent: number): number;
}
