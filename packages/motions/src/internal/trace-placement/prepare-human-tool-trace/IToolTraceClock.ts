export type IToolTraceClock =
  | { type: "pace"; speed: number; limit: number }
  | { type: "window"; end: number; ratios?: readonly number[] };
