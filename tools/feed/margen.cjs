const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ctx = {ss: {}, PRD_CFG: {SHEET: 'Productos'}, _prdAsegurarPublicado_() {}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8'), ctx);
const rows = [99, 100, 101, null, '', 99.8, '$100', 100].map((costo, i) => ({
  id: 'GPS' + i, origen: 'START IOT', nombre: 'GPS', activo: true, publicado: true,
  precio_venta: i === 5 ? 99.9 : i === 7 ? 100.4 : 100, costo, stock: 1
}));
ctx._prdRead_ = () => rows;
ctx._prdAsegurarPublicado_ = () => {};
const feed = ctx.productosPublicos_();
assert.deepEqual(Array.from(feed, p => p.id), ['GPS0', 'GPS3', 'GPS4', 'GPS5']);
assert.ok(feed.every(p => !('costo' in p)));
console.log('OK margen y privacidad');
