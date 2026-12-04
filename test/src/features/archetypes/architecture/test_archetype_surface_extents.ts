import { test_archetype_surface_extents as verify } from "../../../integration/archetypes/test_archetype_surface_extents";

/**
 * Every graphic-bearing `screen` and `face` on #4095's explicit producer list
 * states a drawable area, lies on the model's outer surface and reads upright.
 *
 * Scenarios:
 *
 * 1. Each listed producer is built across its kinds, models and three seeds, and
 *    its listed surface states positive finite `width` and `depth`.
 * 2. A ray cast from 5 mm out along the frame's local `+Y` back toward the face
 *    centre meets the drawn model within 1 mm of that centre, and the face it
 *    meets has its outward normal within 1 degree of local `+Y`.
 * 3. Local `-Z` lies within 1 degree of the face's top: model `+Y` projected onto
 *    the measured face plane for an upright face or a laptop lid, and model
 *    `-Z` for a watch dial, a clipboard and a flat sheet as their producers
 *    document.
 * 4. The ATM's screen splits its 381 mm diagonal (width² + depth² = 381² mm²
 *    within 0.5 mm²) and lies on the cabinet's front face, z = 0.400 m.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Lists the surface-bearing producers, expected ray orientation and ATM diagonal and contact conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Builds each public model and casts CPU rays onto its geometry from the authored frame. It reads actual intersection distance and facing and catches hidden, inverted, mirrored or displaced contacts.
 * @evidence contracts/development/testing.md#independent-expectations A ray starting 5 mm along a surface normal reaches its plane after 5 mm. Projected model up gives the surface's top where the plane is tilted. The NCR ATM's exterior dimension and 381 mm diagonal give independent depth and panel checks.
 */
export function test_archetype_surface_extents(): void {
  verify();
}
