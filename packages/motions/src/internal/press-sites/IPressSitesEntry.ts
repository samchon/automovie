/** One contact's resolved press stops relative to the row's time origin. */
export interface IPressSitesEntry {
  index: number;
  time: number;
  touch: number;
  lift: number;
  rest: number;
  travel: number;
}
