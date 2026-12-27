import type { IFormatQuantityProps } from "./IFormatQuantityProps";

/**
 * Prepare the printing of numbers that share a unit, a resolution and a way they are
 * shown, as `formatQuantity` prints one.
 *
 * The browser builds a number format from its tables of the language, so what prints
 * again and again, such as a running clock, keeps one.
 *
 * @returns A writer of one number with its unit.
 */
export function prepareQuantityFormat(
  { resolution, unit, steady, locale = readPageLanguage() }: IFormatQuantityProps = {},
): (value: number) => string {
  const [scale, name]: readonly [number, string | undefined] =
    resolution !== undefined && unit === "m"
      ? (LENGTHS.find(
          ([factor]: readonly [number, string]): boolean =>
            decimalsOf(resolution * factor) <= 3,
        ) ?? SMALLEST_LENGTH)
      : [1, unit];
  const digits: number | null =
    resolution === undefined ? null : decimalsOf(resolution * scale);
  // No sign stands between the thousands.
  const format: Intl.NumberFormat = new Intl.NumberFormat(locale, {
    ...(digits === null
      ? { maximumSignificantDigits: 6 }
      : {
          maximumFractionDigits: digits,
          minimumFractionDigits: steady === true ? digits : 0,
        }),
    useGrouping: false,
  });
  return (value: number): string => {
    if (Math.abs(value) === Infinity)
      return value < 0 ? "-infinite" : "infinite";
    const scaled: number = value * scale;
    const zero: boolean =
      digits === null ? scaled === 0 : Number(scaled.toFixed(digits)) === 0;
    return join(format.format(zero ? 0 : scaled), name);
  };
}

/** The smallest unit a length is printed in. */
const SMALLEST_LENGTH: readonly [number, string] = [1e6, "µm"];

/** How many of each unit a metre is, the largest unit first. */
const LENGTHS: readonly (readonly [number, string])[] = [
  [1, "m"],
  [1e3, "mm"],
  SMALLEST_LENGTH,
];

/** Fewest decimal places whose step is not above the resolution, at most 20. */
function decimalsOf(resolution: number): number {
  let digits: number = 0;
  // A resolution a rounding residue below a power of ten is that power.
  while (digits < 20 && Number(`1e-${digits}`) > resolution * (1 + 1e-9))
    ++digits;
  return digits;
}

/** The language the page declares, or that of the inspector's own words. */
function readPageLanguage(): string {
  return typeof document === "undefined"
    ? "en"
    : document.documentElement.lang || "en";
}

function join(text: string, unit: string | undefined): string {
  if (unit === undefined || unit === "") return text;
  return unit === "°" ? `${text}${unit}` : `${text} ${unit}`;
}
