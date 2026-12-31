/** Open a locale's number format without grouping or a separate unit. */
export function openQuantityFormat(
  locale: string,
  digits: number | null,
  steady: boolean,
): Intl.NumberFormat {
  return new Intl.NumberFormat(locale, {
    ...(digits === null
      ? { maximumSignificantDigits: 6 }
      : {
          maximumFractionDigits: digits,
          minimumFractionDigits: steady ? digits : 0,
        }),
    useGrouping: false,
  });
}
