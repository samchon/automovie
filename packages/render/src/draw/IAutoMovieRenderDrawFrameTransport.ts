/**
 * Host-provided binary transport for transferring raw top-down RGBA frame
 * buffers from the draw page to the Node host over loopback HTTP without
 * Base64 or CDP JSON serialization.
 */
export interface IAutoMovieRenderDrawFrameTransport {
  /**
   * Reserve one raw RGBA `POST` and return its loopback endpoint for `id`.
   */
  url(id: string): string;

  /**
   * Consume the reservation and return its uploaded bytes, if any.
   */
  take(id: string): Uint8Array | undefined;

  /**
   * End the reservation and release its bytes even if its upload is pending.
   */
  discard(id: string): void;
}
