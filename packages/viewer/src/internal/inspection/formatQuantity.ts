/**
 * Print a number with as many digits as its source resolves.
 *
 * Two values one `resolution` apart always print differently, and no digit
 * below it is printed. A length in metres is printed in the largest of m, mm
 * and µm that needs at most three decimal places for its resolution. Without a
 * resolution the number has six significant digits.
 *
 * @param value The number.
 * @param props Its unit, its resolution and how it is shown.
 * @returns The number with its unit, or in words when it is not finite.
 */
export function formatQuantity(
  value: number,
  props: IFormatQuantityProps = {},
): string {
  if (Object.is(value, NaN)) return "not a number";
  if (Math.abs(value) === Infinity) return value < 0 ? "-infinite" : "infinite";
  const { resolution, unit } = props;
  const locale: string = props.locale ?? readPageLanguage();
  if (resolution === undefined)
    return join(
      open(locale, { maximumSignificantDigits: 6 }).format(value === 0 ? 0 : value),
      unit,
    );
  const [scale, name]: readonly [number, string | undefined] =
    unit === "m"
      ? (LENGTHS.find(
          ([factor]: readonly [number, string]): boolean =>
            decimalsOf(resolution * factor) <= 3,
        ) ?? SMALLEST_LENGTH)
      : [1, unit];
  const digits: number = decimalsOf(resolution * scale);
  const scaled: number = value * scale;
  return join(
    open(locale, {
      maximumFractionDigits: digits,
      minimumFractionDigits: props.steady === true ? digits : 0,
    }).format(Number(scaled.toFixed(digits)) === 0 ? 0 : scaled),
    name,
  );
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

const FORMATS: Map<string, Intl.NumberFormat> = new Map();

/** The number format of a language, opened once. */
function open(
  locale: string,
  options: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const key: string = `${locale} ${JSON.stringify(options)}`;
  let format: Intl.NumberFormat | undefined = FORMATS.get(key);
  if (format === undefined) {
    format = new Intl.NumberFormat(locale, { ...options, useGrouping: false });
    FORMATS.set(key, format);
  }
  return format;
}

function join(text: string, unit: string | undefined): string {
  if (unit === undefined || unit === "") return text;
  return unit === "°" ? `${text}${unit}` : `${text} ${unit}`;
}

interface IFormatQuantityProps {
  /** Unit printed after the number; metres may become a smaller length unit. */
  readonly unit?: string | undefined;

  /** Smallest step of the value that has a meaning, in its unit. */
  readonly resolution?: number | undefined;

  /**
   * Keep the zeros at the end, so a readout that changes does not jump; not by
   * default.
   */
  readonly steady?: boolean;

  /** Language of the number; the page's by default. */
  readonly locale?: string;
}
