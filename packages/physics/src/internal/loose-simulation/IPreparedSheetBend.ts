/** Where one triangle's folds act in the sheet and in its local solve. */
export interface IPreparedSheetBend {
  /** Global point numbers in the order the folds first use them. */
  readonly points: readonly number[];

  /** Offset of each corner's three entries, four corners per fold. */
  readonly seats: readonly number[];
}
