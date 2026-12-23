/**
 * An id a request, a list of passes and a file name can all hold: letters and
 * digits of any script, with dots, hyphens and underscores between them.
 */
export const PASS_ID: RegExp = /^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u;
