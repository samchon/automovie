import { test_archetype_sign_post_face as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_sign_post_face.test";

/**
 * The STOP sign's blank is the R1-1 regular octagon of its model's size, and
 * its front carries a `face` surface of that size.
 *
 * Scenarios:
 *
 * 1. For each model, 30 in and 36 in, the blank's front face (its largest model
 *    `z`) holds exactly eight vertices, at equal 45 degree steps about the
 *    blank's centre, all at one radius.
 * 2. The octagon's flats lie across the model's size: its extent along X and along
 *    Y is the size.
 * 3. The `face` affordance is a `surface` whose `width` and `depth` equal the
 *    size, whose frame lies at the blank's centre on its front, and whose local
 *    `+Y` points along model `+Z`.
 * 4. The face's outline is the same octagon in the face's XZ plane: eight points
 *    on the blank's radius at 22.5° + k·45°.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the front vertices, across-flats dimensions and surface frame and outline for both octagonal blanks.
 * @evidence contracts/development/testing.md#behavioral-verification Reads actual mesh vertices and the public producer's face contact. The front plane, eight vertices and ordered outline distinguish a square blank, an incorrectly rotated octagon and a radius based on corner spacing.
 * @evidence contracts/development/testing.md#independent-expectations The FHWA R1-1 blank is a regular octagon whose across-flats dimension equals the nominal 30 or 36 inch size. Its straight flats and eight front points constrain orientation and outline.
 */
export function test_archetype_sign_post_face(): void {
  verify();
}
