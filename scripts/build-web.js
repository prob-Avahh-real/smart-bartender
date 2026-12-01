const fs = require('fs');
const p = require('path');
const w = p.join(__dirname, '..', 'www');
const src = p.join(__dirname, '..');

const need = ['index.html', 'js/data.js', 'js/engine.js', 'js/i18n.js', 'js/ui.js', 'js/main.js'];
let fail = 0;
for (const rel of need) {
  const from = p.join(src, rel);
  const to = p.join(w, rel);
  if (!fs.existsSync(from)) { console.error(`❌ 源缺失: ${rel}`); fail++; continue; }
  fs.mkdirSync(p.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}
if (fail) { console.error(`❌ build-web 失败：${fail} 个文件缺失`); process.exit(1); }
console.log(`✅ www/ 就绪（${need.length} 个文件）`);
