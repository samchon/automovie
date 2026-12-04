import { test_archetype_gates as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_gates.test";

/**
 * A tripod turnstile and a swing speed gate stand at Boon Edam's sizes, their
 * lane one of the maker's passages.
 *
 * Scenarios:
 *
 * 1. Over 200 seeds a turnstile's lane is exactly one of the Trilock's 457, 508
 *    and 559 mm, each drawn, centred on the origin beside its cabinet's face,
 *    its cabinet 965 mm high, and its arm at 838 mm reaching 416 mm into the
 *    lane from the cabinet's face.
 * 2. Over 200 seeds a speed gate's lane is exactly the Speedlane's 615 or 915 mm
 *    between its two cabinets' faces, each drawn, the cabinets 1035 mm high,
 *    the wings from 200 to 940 mm and meeting at the lane's middle.
 * 3. On both, `passage` is the lane's width and the cabinets' height, and `top`
 *    lies on the `-X` cabinet's top.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the turnstile arm and speed-gate wing dimensions, each catalogue lane width and the passage's centre and height.
 * @evidence contracts/development/testing.md#behavioral-verification Builds gates over the seed sweep and measures actual lane, cabinet and moving-barrier geometry. Reads passage and top contacts for the one-cabinet arm and both-cabinet wings.
 * @evidence contracts/development/testing.md#independent-expectations Uses Boon Edam's literal lane widths, 965 and 1035 mm cabinet heights and stated arm and wing sizes. Each passage frame must describe the clear lane between its measured side boundaries.
 */
export function test_archetype_gates(): void {
  verify();
}
