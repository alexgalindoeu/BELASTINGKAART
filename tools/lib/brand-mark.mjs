const pieces = [
  ['brand-bowl-top', '#1f3fc4', 'M40 4H64L82 18L79 32L66 45H32L35 32H57L65 25L66 21L59 17H37Z'],
  ['brand-bowl-bottom', '#1f3fc4', 'M32 45H66L86 57L82 73L66 86H24L27 72H59L68 65L69 62L62 58H29Z'],
  ['brand-stem', '#ffd23f', 'M24 4H42L25 86H7Z']
];

const paths = (themed) => pieces.map(([className, color, shape]) =>
  `<path ${themed ? `class="${className}"` : `fill="${color}"`} d="${shape}"/>`
).join('');

export const BRAND_SVG = `<svg class="brand-icon" viewBox="7 4 79 82" aria-hidden="true" focusable="false">${paths(true)}</svg>`;
export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#fff"/><g transform="translate(13 15)">${paths(false)}</g></svg>\n`;
