/**
 * Every C0 control, tab and line terminators included, and DEL: the characters
 * that would break a WebVTT annotation off its line.
 */
export const WEBVTT_SINGLE_LINE_CONTROLS: RegExp = /[\u0000-\u001f\u007f]/gu;
