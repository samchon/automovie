import { test_engine_physics_resolve_impact as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_resolve_impact.test";

/**
 * `resolveImpact` resolves the impulse between two bodies along a contact
 * normal.
 *
 * Body: mass 1, at rest, restitution 0.2, hardness 0.5, penetrability 0.1. Body
 * A moves at 10 along +Z towards B, normal (0, 0, 1).
 *
 * Scenarios:
 *
 * 1. The closing speed is 10, the impulse along z is 5 and both bodies leave at z
 *    = 5 (the inelastic share of equal masses).
 * 2. A mass of 0 or -1 on either body is refused.
 * 3. A zero contact normal is refused.
 * 4. A restitution, hardness or penetrability of -0.1 or 1.1 on either body is
 *    refused.
 * 5. Its kinds, from the material heuristic: a hard, bouncy pair (restitution and
 *    hardness 0.9) closing at 10 is a `bounce`, the striker slowing to about
 *    0.95 and the target leaving at about 9.05; a 0.08 kg arrow at 40 into a
 *    soft 75 kg torso (penetrability 0.7) is an `embed`, the arrow stopping
 *    short of 1 and the torso under 0.3; into penetrability 0.9 it goes
 *    `through` above 20, and at 10 it embeds; bodies already separating
 *    `deflect` with no impulse; a slow, soft, non-penetrable scuff at 4
 *    `deflect`s inelastically, both leaving at 2.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes signed closing speed, momentum transfer, material result kinds and refusal for invalid mass, normal or material values.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the impulse resolver on equal bodies, high restitution, an arrow with different target penetrabilities, separating bodies and a slower scuff.
 * @evidence contracts/development/testing.md#independent-expectations Equal masses in an inelastic 10 m/s collision share 5 m/s. Explicit speed ranges distinguish bounce, embed and penetration while separating motion gives zero impulse.
 */
export function test_engine_physics_resolve_impact(): void {
  verify();
}
