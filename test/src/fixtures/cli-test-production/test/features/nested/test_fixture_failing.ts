/** Always fails, so the run reports a failure. */
export function test_fixture_failing(): void {
  throw new Error("The fixture failure.");
}
