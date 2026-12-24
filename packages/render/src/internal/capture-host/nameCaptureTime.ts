import type { IAutoMovieCaptureTime } from "@automovie/interface";

/**
 * Name an instant so that two different ones never share a name.
 *
 * A second on the subject's frame grid is `f` and its frame. Any other second
 * is `t` and the shortest decimal that reads back as the same number, with `_`
 * for the point and no exponent, so it stands in a file name.
 *
 * @reference ECMAScript, Number::toString: the fewest digits that return the same number; https://tc39.es/ecma262/#sec-numeric-types-number-tostring
 */
export function nameCaptureTime(time: IAutoMovieCaptureTime): string {
  if (time.frame !== null) return `f${time.frame}`;
  const [mantissa, exponent]: string[] = String(time.seconds).split("e");
  if (exponent === undefined) return `t${mantissa!.replace(".", "_")}`;
  const power: number = Number(exponent);
  return power > 0
    ? `t${BigInt(time.seconds)}`
    : `t0_${"0".repeat(-power - 1)}${mantissa!.replace(".", "")}`;
}
