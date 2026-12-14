// 残灯 WICKBONE — 将脚本、样式全部内联成一个可双击运行的离线 HTML。
import { build, transform } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const t0 = Date.now();

const jsResult = await build({
  entryPoints: [path.join(SRC, 'main.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  platform: 'browser',
  write: false,
  minify: !process.env.WICK_DEV,
  legalComments: 'none',
  logLevel: 'warning',
});
let js = jsResult.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const cssRaw = await readFile(path.join(SRC, 'styles.css'), 'utf8');
const cssResult = await transform(cssRaw, { loader: 'css', minify: true, legalComments: 'none' });
const css = cssResult.code;

const template = await readFile(path.join(SRC, 'index.template.html'), 'utf8');
if (!template.includes('/*__STYLE__*/') || !template.includes('/*__SCRIPT__*/')) {
  throw new Error('index.template.html 缺少 __STYLE__ / __SCRIPT__ 占位符');
}
const html = template.replace('/*__STYLE__*/', () => css).replace('/*__SCRIPT__*/', () => js);
await mkdir(DIST, { recursive: true });
await writeFile(path.join(DIST, 'index.html'), html, 'utf8');
await writeFile(path.join(ROOT, '残灯.html'), html, 'utf8');

const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(0);
console.log(`BUILD OK · ${kb} KB 单文件 · ${((Date.now() - t0) / 1000).toFixed(1)}s`);
console.log('  dist/index.html');
console.log('  残灯.html');
