/**
 * Write some characters of a text as their percent codes, UTF-8 byte by byte.
 *
 * @reference RFC 3986, section 2.1.
 * @param text The text.
 * @param characters The characters written as codes.
 */
export function escapeInspectionText(text: string, characters: string): string {
  return [...text]
    .map((character: string): string =>
      characters.includes(character)
        ? [...new TextEncoder().encode(character)]
            .map(
              (byte: number): string =>
                `%${byte.toString(16).toUpperCase().padStart(2, "0")}`,
            )
            .join("")
        : character,
    )
    .join("");
}
