// Genera src/app/shared/icon/icons.ts con los iconos de Material Symbols
// (redondeados, grosor 400) que usa la app. Así solo se incluyen esos iconos y
// funcionan sin conexión. Para añadir uno, ponlo en la lista y ejecuta
// `npm run icons`. Nombres: https://fonts.google.com/icons?icon.style=Rounded
import { readFileSync, writeFileSync } from 'node:fs';

const ICONS = [
  'add',
  'arrow_back',
  'arrow_upward',
  'calendar_month',
  'check',
  'chevron_left',
  'chevron_right',
  'close',
  'delete',
  'error',
  'favorite',
  'image',
  'inventory_2',
  'logout',
  'menu_book',
  'more_horiz',
  'north_east',
  'pause',
  'photo_camera',
  'play_arrow',
  'refresh',
  'remove',
  'schedule',
  'search',
  'shopping_cart',
  'stop',
  'thumb_down',
  'thumb_up',
  'timer',
  'wifi_off',
];

const dir = 'node_modules/@material-symbols/svg-400/rounded';
const pathOf = (file) => {
  const svg = readFileSync(`${dir}/${file}.svg`, 'utf8');
  const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  if (paths.length === 0) throw new Error(`Sin trazado en ${file}.svg`);
  return paths.join(' ');
};

const entries = ICONS.map(
  (name) =>
    `  ${name}: {\n    outline: '${pathOf(name)}',\n    fill: '${pathOf(`${name}-fill`)}',\n  },`,
);

writeFileSync(
  'src/app/shared/icon/icons.ts',
  `// Archivo generado por scripts/build-icons.mjs: no editar a mano.
// Material Symbols Rounded, grosor 400 (Apache 2.0). Caja 0 -960 960 960.

export const ICONS = {
${entries.join('\n')}
} as const;

export type IconName = keyof typeof ICONS;
`,
);
console.log(`${ICONS.length} iconos escritos en src/app/shared/icon/icons.ts`);
