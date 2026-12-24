/**
 * Encode a JSON-serializable value into UTF-8 bytes without assembling one
 * monolithic JavaScript string, so records whose text exceeds V8's string
 * length limit still serialize cleanly.
 */
export function encodeCaptureRecordJson(value: unknown): Uint8Array {
  const encoder: TextEncoder = new TextEncoder();
  try {
    const text: string | undefined = JSON.stringify(value);
    return encoder.encode(text === undefined ? "null" : text);
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error;
  }

  const buffer: string[] = [];
  let pendingChars: number = 0;
  const chunks: Uint8Array[] = [];
  let total: number = 0;

  function flush(): void {
    if (buffer.length === 0) return;
    const bytes: Uint8Array = encoder.encode(buffer.join(""));
    chunks.push(bytes);
    total += bytes.byteLength;
    buffer.length = 0;
    pendingChars = 0;
  }

  function push(text: string): void {
    buffer.push(text);
    pendingChars += text.length;
    if (pendingChars >= FLUSH_CHARS) flush();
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
      push("null");
      return;
    }
    if (typeof resolved !== "object") {
      const encoded: string | undefined = JSON.stringify(resolved);
      push(encoded === undefined ? "null" : encoded);
      return;
    }
    if (Array.isArray(resolved)) {
      push("[");
      for (let i: number = 0; i < resolved.length; ++i) {
        if (i > 0) push(",");
        write(resolved[i]);
      }
      push("]");
      return;
    }
    push("{");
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
      if (!first) push(",");
      first = false;
      push(`${JSON.stringify(key)}:`);
      write(entry);
    }
    push("}");
  }

  write(value);
  flush();
  const output: Uint8Array = new Uint8Array(total);
  let offset: number = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return output;
}

/** Buffer threshold in UTF-16 code units before flushing a streamed JSON chunk. */
const FLUSH_CHARS: number = 65_536;
