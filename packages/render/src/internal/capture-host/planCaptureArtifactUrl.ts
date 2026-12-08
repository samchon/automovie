/**
 * Configure a review URL for capture.
 *
 * Require HTTP loopback. Remove autoplay and preserve unrelated options.
 */
export function planCaptureArtifactUrl(
  requested: string,
  parameters: Readonly<Record<string, string>>,
): string {
  const result: URL = new URL(requested);
  if (
    result.protocol !== "http:" ||
    !["127.0.0.1", "localhost", "[::1]"].includes(result.hostname)
  )
    throw new Error("Capture requires a local HTTP review page");
  for (const [key, value] of Object.entries(parameters))
    result.searchParams.set(key, value);
  result.searchParams.delete("play");
  return result.href;
}
