import { test_archetype_mirror_board as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_mirror_board.test";

/**
 * Mirrors and wall boards hang at their sources' sizes and heights.
 *
 * Scenarios:
 *
 * 1. Over 200 seeds a wall mirror's glass is exactly one of Bobrick's seven
 *    standard sizes, 18 x 30 to 24 x 72 in, width and height together, each
 *    drawn; its bottom edge at the ADA's 40 in, its face 3/4 in off the wall.
 * 2. A standing mirror is IKEA IKORNNES's 52 x 167 x 52 cm.
 * 3. Over 200 seeds each board is exactly one of its maker's standard sizes,
 *    height and width together, each drawn: Ghent M1's eleven, Claridge's
 *    eleven and Ghent 059's five. A whiteboard's base stands at the classroom
 *    standard's 915 mm, its tray 3 1/8 in out; a blackboard's and a notice
 *    board's bottoms lie on the floor's line, the notice board with no tray.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies wall- and floor-standing mirrors and each fitted board, including source sizes, lower edges and trays.
 * @evidence contracts/development/testing.md#behavioral-verification Builds every public fixture type, checks the observed whole catalogue sizes over the seed sweep and reads geometry and contacts. The mounted mirror's offset, the standing mirror's footprint and tray presence distinguish the branch results.
 * @evidence contracts/development/testing.md#independent-expectations Uses the stated Bobrick, IKEA, Ghent and Claridge sizes and the sourced ADA and classroom mounting heights. Height and width are paired for each model.
 */
export function test_archetype_mirror_board(): void {
  verify();
}
