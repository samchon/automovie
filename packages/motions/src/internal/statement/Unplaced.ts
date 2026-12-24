/** Each member of a union without its source position. */
export type Unplaced<T> = T extends unknown ? Omit<T, "location"> : never;
