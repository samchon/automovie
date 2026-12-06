/**
 * Every C0 control but tab, LF and CR, and DEL: the characters a caption may
 * not carry into its presentation.
 */
export const PROHIBITED_CAPTION_CONTROLS: RegExp =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu;
