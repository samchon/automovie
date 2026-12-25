/**
 * Send bytes to the host's loopback endpoint as one binary `POST`.
 *
 * The bytes are copied before this returns its promise, so the caller may write
 * into them at once.
 */
export async function postDrawBytes(
  endpoint: string,
  bytes: Uint8Array,
): Promise<void> {
  const { buffer }: Uint8Array = bytes;
  // Chromium 151's inspector_network_agent.cc (FormDataToString) sends
  // inline POST bytes over CDP too, but leaves Blob data out of the event.
  const body: Blob = new Blob([
    buffer instanceof ArrayBuffer
      ? new Uint8Array<ArrayBuffer>(buffer, bytes.byteOffset, bytes.byteLength)
      : new Uint8Array(bytes),
  ]);
  const response: Response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body,
  });
  if (!response.ok)
    throw new Error(
      `Binary transport POST to ${endpoint} failed with HTTP ${response.status}`,
    );
}
