import markRaw from '../../../design/deepfield/mark.svg?raw';
import markSmallRaw from '../../../design/deepfield/mark-small.svg?raw';

/** Parse one of our own bundled SVG strings into an element. Never used with external input. */
export function svg(markup: string): SVGSVGElement {
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const el = document.importNode(doc.documentElement, true) as unknown as SVGSVGElement;
  el.setAttribute('aria-hidden', 'true');
  return el;
}

/** The Deep Field glyph (ts-glyph), single colour via currentColor. */
export function mark(size: number): SVGSVGElement {
  const el = svg(size >= 24 ? markRaw : markSmallRaw);
  el.setAttribute('class', 'ts-glyph');
  el.setAttribute('width', String(size));
  el.setAttribute('height', String(size));
  return el;
}

const CHECK =
  '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4l2.6 2.6L9 1.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DOT =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="currentColor"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg>';
const RING =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="currentColor"/></svg>';

export const checkIcon = (): SVGSVGElement => svg(CHECK);
export const calloutIcon = (alert: boolean): SVGSVGElement => svg(alert ? RING : DOT);
