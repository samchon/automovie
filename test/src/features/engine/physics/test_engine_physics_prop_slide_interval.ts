import { PhysicalPropSlideFixture } from "../../internal/PhysicalPropSlideFixture";

const { refused, slide } = PhysicalPropSlideFixture;

/**
 * A prop slide requires a forward read window.
 *
 * Scenarios:
 *
 * 1. A reversed or zero-length window refuses even when the prop is holding
 *    on a level plane and would otherwise stop at the start.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the clock admission rule and the otherwise resting input.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public slide on a level plane just before and at its start second and reads the refusal axis and kind.
 * @evidence contracts/development/testing.md#independent-expectations Both supplied end seconds fail the strictly forward clock condition, independently of the prop's speed or the plane's friction.
 */
export function test_engine_physics_prop_slide_interval(): void {
  for (const end of [0.99, 1])
    refused(
      slide({ x: 0, y: 1, z: 0 }, 0.5, { x: 0, y: 0, z: 0 }, end, 1),
      "interval",
      "end",
    );
}
