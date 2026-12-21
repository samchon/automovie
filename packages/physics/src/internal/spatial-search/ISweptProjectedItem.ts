import type { ISweptBoundedItem } from "./ISweptBoundedItem";

/** One item projected onto the chosen sweep axis with conservative bounds. */
export interface ISweptProjectedItem<T extends ISweptBoundedItem> {
  readonly item: T;
  readonly low: number;
  readonly high: number;
}
