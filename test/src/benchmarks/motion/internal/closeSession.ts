/** Keep the failed request as the primary cause even when closing its compiler fails. */
export function closeSession(
  session: { close(): void },
  failure?: { readonly cause: unknown },
): void {
  try {
    session.close();
  } catch (error) {
    if (!failure) throw error;
    throw new AggregateError(
      [failure.cause, error],
      "Both the request and close failed",
      failure,
    );
  }
  if (failure) throw failure.cause;
}
