/**
 * Throw the refusal of a value: the key, the text and what is accepted.
 */
export function refuseCapturePlanValue(
  key: string,
  text: string,
  accepted: string,
): never {
  throw new Error(`Capture ${key} "${text}" is not ${accepted}`);
}
