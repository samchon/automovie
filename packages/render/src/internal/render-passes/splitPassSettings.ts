/** The values of a pass's settings text in their order, each still as text. */
export function splitPassSettings(text: string): string[] {
  const colon: number = text.indexOf(":");
  return (
    colon === -1
      ? [text]
      : [text.slice(0, colon), ...text.slice(colon + 1).split(",")]
  ).map((token: string): string => token.trim());
}
