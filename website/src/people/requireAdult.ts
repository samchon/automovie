import { FIGURE_RANGES } from "./FIGURE_RANGES";

/** Only adults enter the cast, before rounding their ages for display. */
export function requireAdult(years: number, name: string): void {
  if (!(years >= FIGURE_RANGES.age[0])) throw new Error(`${name} must be an adult`);
}
