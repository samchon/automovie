import { answer } from "../helpers/answer";

/** Passes when the extensionless helper import resolved. */
export function test_fixture_passing(): void {
  if (answer() !== 42) throw new Error("The helper returned the wrong answer.");
}
