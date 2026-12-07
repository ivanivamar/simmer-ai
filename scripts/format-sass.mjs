// Formatea (o comprueba con --check) todos los .sass de src/ con sass-formatter.
// sass-formatter no expande comodines, y en Windows la shell tampoco lo hace.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SassFormatter } from 'sass-formatter';

const check = process.argv.includes('--check');

function* sassFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* sassFiles(path);
    else if (entry.name.endsWith('.sass')) yield path;
  }
}

const unformatted = [];
for (const file of sassFiles('src')) {
  const source = readFileSync(file, 'utf8');
  const formatted = SassFormatter.Format(source);
  if (formatted === source) continue;
  if (check) unformatted.push(file);
  else {
    writeFileSync(file, formatted);
    console.log(`Formateado ${file}`);
  }
}

if (unformatted.length > 0) {
  console.error(`Sin formato: ${unformatted.join(', ')}. Ejecuta npm run format.`);
  process.exit(1);
}
