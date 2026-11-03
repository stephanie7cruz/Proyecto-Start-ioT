// Falla si una plantilla o componente nuevo usa colores literales (hex, rgb/rgba, hsl).
// Los colores viven solo en src/styles/tokens/. Las páginas originales de Start AI quedan fuera.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = 'src/app';
const LEGACY = ['features/home', 'features/products', 'features/billing', 'shared/components'].map((p) => join(ROOT, p));
const COLOR = /#[0-9a-fA-F]{3,8}\b(?![\w-])|\b(?:rgba?|hsla?)\(/;

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (LEGACY.some((l) => p === l || p.startsWith(l + sep))) continue;
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|html|scss|css)$/.test(name) && !name.endsWith('.spec.ts')) files.push(p);
  }
})(ROOT);

const hits = [];
for (const f of files) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (COLOR.test(line)) hits.push(`${relative('.', f)}:${i + 1}: ${line.trim()}`);
  });
}

if (hits.length) {
  console.error(`check:tokens — ${hits.length} color(es) literal(es). Usa tokens (bg-brand, text-fg…):\n` + hits.join('\n'));
  process.exit(1);
}
console.log(`check:tokens OK (${files.length} archivos)`);
