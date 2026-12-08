/**
 * Encode a JSON-serializable value into UTF-8 bytes without assembling one
 * monolithic JavaScript string, so records whose text exceeds V8's string
 * length limit still serialize cleanly.
 */
export function encodeCaptureRecordJson(value: unknown): Uint8Array {
  const encoder: TextEncoder = new TextEncoder();
  const comma: Uint8Array = encoder.encode(",");
  const colon: Uint8Array = encoder.encode(":");
  const openArray: Uint8Array = encoder.encode("[");
  const closeArray: Uint8Array = encoder.encode("]");
  const openObject: Uint8Array = encoder.encode("{");
  const closeObject: Uint8Array = encoder.encode("}");
  const nullBytes: Uint8Array = encoder.encode("null");
  const chunks: Uint8Array[] = [];
  let total: number = 0;

  function push(bytes: Uint8Array): void {
    chunks.push(bytes);
    total += bytes.byteLength;
  }

  function write(current: unknown): void {
    const resolved: unknown =
      current !== null &&
      typeof current === "object" &&
      "toJSON" in current &&
      typeof (current as { toJSON?: unknown }).toJSON === "function"
        ? (current as { toJSON: () => unknown }).toJSON()
        : current;
    if (resolved === null) {
      push(nullBytes);
      return;
    }
    if (typeof resolved !== "object") {
      const encoded: string | undefined = JSON.stringify(resolved);
      push(encoded === undefined ? nullBytes : encoder.encode(encoded));
      return;
    }
    if (Array.isArray(resolved)) {
      push(openArray);
      for (let i: number = 0; i < resolved.length; ++i) {
        if (i > 0) push(comma);
        write(resolved[i]);
      }
      push(closeArray);
      return;
    }
    push(openObject);
    let first: boolean = true;
    for (const [key, entry] of Object.entries(
      resolved as Record<string, unknown>,
    )) {
      if (
        entry === undefined ||
        typeof entry === "function" ||
        typeof entry === "symbol"
      )
        continue;
      if (!first) push(comma);
      first = false;
      push(encoder.encode(JSON.stringify(key)));
      push(colon);
      write(entry);
    }
    push(closeObject);
  }

  write(value);
  const output: Uint8Array = new Uint8Array(total);
  let offset: number = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return output;
}
