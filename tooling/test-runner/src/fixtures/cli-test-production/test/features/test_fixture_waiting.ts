/** Passes after an awaited turn. */
export async function test_fixture_waiting(): Promise<void> {
  await Promise.resolve();
}
