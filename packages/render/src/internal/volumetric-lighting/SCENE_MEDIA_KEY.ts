/**
 * The `userData` key under which `applySceneMedia` attaches the media of a
 * scene to a built `three.js` scene, and from which `readSceneMedia` reads
 * them back.
 *
 * `three.js` has no participating-medium object, so the declaration rides on
 * the scene the way the film's other scene-wide facts do, where every host that
 * draws the scene can find it.
 */
export const SCENE_MEDIA_KEY: string = "automovieMedia";
