import { openQuantityFormat } from "./openQuantityFormat";
import { prepareQuantityFormat } from "./prepareQuantityFormat";

/** Prepare one reader for the numeric quantities of a panel or report. */
export function prepareQuantitySeries(): typeof prepareQuantityFormat {
  // Unit and scale affect the values, not the browser's printing rules.
  // Hold at most one language, six significant digits and 0 to 20
  // fractional digits with and without trailing zeros.
  let language: string | undefined;
  const formats: Map<number, Intl.NumberFormat> = new Map();
  function read(locale: string, digits: number | null, steady: boolean): Intl.NumberFormat {
    if (language !== locale) {
      formats.clear();
      language = locale;
    }
    const key: number = digits === null ? -1 : steady ? digits * 2 : digits * 2 + 1;
    let format: Intl.NumberFormat | undefined = formats.get(key);
    if (format === undefined) {
      format = openQuantityFormat(locale, digits, steady);
      formats.set(key, format);
    }
    return format;
  }
  return (props) => prepareQuantityFormat(props, read);
}
