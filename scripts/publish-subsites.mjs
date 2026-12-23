import fs from 'node:fs';
import path from 'node:path';

// Publish the two standalone static sub-sites into the final dist/:
//   /coway/      → coway/index.html, style.css, app.js
//   /insurance/  → insurance/ static frontend (boheomplay)
//
// They intentionally live outside `public/`: build.mjs copies public/ into
// dist/ before the LIFE-only HTML pipeline, and several LIFE passes rewrite
// every HTML file in dist/ (navigation, Coupang placements, editorial CSS,
// article search, etc.). Publishing here, after all LIFE passes and guards
// have finished, keeps the sub-site markup untouched while still placing the
// files at their final public routes.
const ROOT = process.cwd();
const DIST = path.resolve(ROOT, 'dist');
const COWAY_SOURCE = path.resolve(ROOT, 'coway');
const INSURANCE_SOURCE = path.resolve(ROOT, 'insurance');

const COWAY_FILES = ['index.html', 'guide/index.html', 'style.css', 'app.js'];
const INSURANCE_FILES = [
  'index.html',
  'about/index.html',
  'contact/index.html',
  'privacy/index.html',
  'terms/index.html',
  'insurance-notice/index.html',
  'admin/index.html',
];

// Coway partner compliance: these terms must never appear in rendered Coway or
// Insurance content. Insurance and Coway must also stay completely separate.
const BANNED = ['지원금', '렌탈지원금', '현금지급', '사은품', '페이백', '캐시백'];

const fail = (message) => {
  throw new Error('[subsites] ' + message);
};
const copyFile = (relative, sourceRoot, targetRoot) => {
  const source = path.join(sourceRoot, relative);
  const target = path.join(targetRoot, relative);
  if (!fs.existsSync(source)) fail('missing source file ' + path.relative(ROOT, source));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
};
const copyDir = (relative, sourceRoot, targetRoot) => {
  const source = path.join(sourceRoot, relative);
  const target = path.join(targetRoot, relative);
  if (!fs.existsSync(source)) fail('missing source directory ' + path.relative(ROOT, source));
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const child = path.join(relative, entry.name);
    if (entry.isDirectory()) copyDir(child, sourceRoot, targetRoot);
    else copyFile(child, sourceRoot, targetRoot);
  }
};
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(full) : [full];
});
const readText = (file) => fs.readFileSync(file, 'utf8');

const cowayDist = path.join(DIST, 'coway');
const insuranceDist = path.join(DIST, 'insurance');
fs.rmSync(cowayDist, { recursive: true, force: true });
fs.rmSync(insuranceDist, { recursive: true, force: true });

for (const file of COWAY_FILES) copyFile(file, COWAY_SOURCE, cowayDist);
copyDir('assets', COWAY_SOURCE, cowayDist);
for (const file of INSURANCE_FILES) copyFile(file, INSURANCE_SOURCE, insuranceDist);
copyDir('assets', INSURANCE_SOURCE, insuranceDist);

// Validate the published Coway/Insurance bundle before finishing the build.
for (const required of ['index.html', 'style.css', 'app.js']) {
  if (!fs.existsSync(path.join(cowayDist, required))) fail('Coway output missing ' + required);
}
const COWAY_ICONS = ['water', 'ice-water', 'air', 'bidet', 'mattress', 'massage', 'induction'];
for (const icon of COWAY_ICONS) {
  if (!fs.existsSync(path.join(cowayDist, 'assets/icons', icon + '.png'))) {
    fail('Coway output missing assets/icons/' + icon + '.png');
  }
}
for (const required of INSURANCE_FILES) {
  if (!fs.existsSync(path.join(insuranceDist, required))) fail('Insurance output missing ' + required);
}
if (!fs.existsSync(path.join(insuranceDist, 'assets/css/styles.css')) ||
    !fs.existsSync(path.join(insuranceDist, 'assets/js/main.js'))) {
  fail('Insurance static assets missing');
}

// Coway canonical/robots and untouched partner_url policy.
const cowayHtml = readText(path.join(cowayDist, 'index.html'));
if (!cowayHtml.includes('<link rel="canonical" href="https://pagero.kr/life/coway/">')) {
  fail('Coway canonical URL missing');
}
const products = JSON.parse(readText(path.join(COWAY_SOURCE, 'data/products.json')));
const isPartnerUrl = (product) => {
  const url = product.partner_url;
  if (url === null) return true;
  if (typeof url !== 'string') return false;
  if (/^https:\/\/cowayshare\.onelink\.me\/0RpM\/[\w-]+/.test(url)) return true;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const prdno = parsed.searchParams.get('prdno');
  return parsed.protocol === 'https:' && parsed.hostname === 'm.coway.com' &&
    parsed.pathname === '/product/detail' && /^\d+$/.test(prdno || '') &&
    (!product.prdno || Number(prdno) === Number(product.prdno)) &&
    parsed.searchParams.get('userId') === '20505870' &&
    parsed.searchParams.get('cw_namecard_id') === 'mnwwgmwe';
};
for (const product of products) {
  if (!isPartnerUrl(product)) {
    fail('Unexpected Coway partner_url for ' + product.id + ': ' + product.partner_url);
  }
}

// Forbidden Coway keywords in every rendered Coway/Insurance text asset.
for (const [label, dir] of [['coway', cowayDist], ['insurance', insuranceDist]]) {
  for (const file of walk(dir).filter((name) => /\.(?:html|js|mjs|css|json|txt|xml)$/i.test(name))) {
    const content = readText(file);
    const hits = BANNED.filter((word) => content.includes(word));
    if (hits.length) {
      fail(`forbidden keyword in ${label} (${path.relative(DIST, file)}): ${hits.join(', ')}`);
    }
  }
}

// Keep the two services fully independent: no cross-benefit linkage.
// The shared LIFE global menu (rendered by scripts/unify-global-navigation.mjs)
// links to both static sub-sites (보험 /insurance/, 코웨이 /coway/). That single
// navigation block is shared site chrome, not cross-benefit copy, so verify it
// matches the LIFE homepage menu exactly and strip it before scanning Coway
// assets for any other Insurance wording.
const globalNavPattern = /<nav\b[^>]*\bclass="main-nav"[^>]*>[\s\S]*?<\/nav>/;
const lifeHomeHtml = readText(path.join(DIST, 'index.html'));
const lifeNavMatch = lifeHomeHtml.match(globalNavPattern);
if (!lifeNavMatch) fail('LIFE global navigation missing in dist/index.html');
const canonicalNav = lifeNavMatch[0];
const normalizedNav = nav => nav.replace(/ aria-current="page"/g, '').replace(/>\s+</g, '><').trim();
for (const file of walk(cowayDist)) {
  const relative = path.relative(DIST, file);
  if (!/\.(?:html|js|mjs|css|json|txt|xml|svg)$/i.test(file)) continue;
  let content = readText(file);
  if (file.endsWith('index.html')) {
    const navs = [...content.matchAll(new RegExp(globalNavPattern.source, 'g'))];
    if (navs.length !== 1) fail('Coway unified navigation missing in ' + relative);
    const nav = navs[0][0];
    if (normalizedNav(nav) !== normalizedNav(canonicalNav)) {
      fail('Coway navigation differs from LIFE global menu in ' + relative);
    }
    const currentCount = (nav.match(/ aria-current="page"/g) || []).length;
    if (currentCount !== 1 || !nav.includes('<a href="/coway/" aria-current="page">코웨이</a>')) {
      fail('Coway navigation must mark 코웨이 as the only active item in ' + relative);
    }
    content = content.replace(globalNavPattern, '');
  }
  if (/보험|insurance/i.test(content)) {
    fail('Insurance wording leaked into Coway asset ' + relative);
  }
}
for (const file of walk(insuranceDist)) {
  const content = readText(file);
  if (/코웨이|coway/i.test(content)) {
    fail('Coway wording leaked into Insurance asset ' + path.relative(DIST, file));
  }
}

// Insurance canonical URLs and static asset references under /insurance/.
const insuranceCanonicals = {
  'index.html': 'https://pagero.kr/life/insurance/',
  'about/index.html': 'https://pagero.kr/life/insurance/about/',
  'contact/index.html': 'https://pagero.kr/life/insurance/',
  'privacy/index.html': 'https://pagero.kr/life/insurance/privacy/',
  'terms/index.html': 'https://pagero.kr/life/insurance/terms/',
  'insurance-notice/index.html': 'https://pagero.kr/life/insurance/insurance-notice/',
};
for (const [relative, canonical] of Object.entries(insuranceCanonicals)) {
  const html = readText(path.join(insuranceDist, relative));
  if (!html.includes('<link rel="canonical" href="' + canonical + '"')) {
    fail('Insurance canonical mismatch in ' + relative);
  }
}
let checkedAssets = 0;
for (const file of walk(insuranceDist).filter((name) => name.endsWith('.html'))) {
  const html = readText(file);
  for (const match of html.matchAll(/(?:href|src)="(\/insurance\/assets\/[^"?#]+)(?:[?#][^"]*)?"/g)) {
    const target = path.join(DIST, match[1].replace(/^\//, ''));
    if (!fs.existsSync(target)) {
      fail(path.relative(DIST, file) + ' references missing asset ' + match[1]);
    }
    checkedAssets++;
  }
}
// Insurance is a static frontend copy: assets referenced from JS/CSS must be
// present, and no absolute path may still point at the old site root.
for (const file of walk(insuranceDist).filter((name) => /\.(?:js|css)$/i.test(name))) {
  const content = readText(file);
  if (/["'`]\/assets\//.test(content) || /boheomplay\.(?:pagero\.kr|pages\.dev)/.test(content)) {
    fail('Un-prefixed Insurance asset or legacy domain in ' + path.relative(DIST, file));
  }
}

const cowayCount = walk(cowayDist).length;
const insuranceCount = walk(insuranceDist).length;
console.log(`[subsites] Published Coway (${cowayCount} files → /coway/) and Insurance (${insuranceCount} files → /insurance/); ` +
  `checked ${checkedAssets} asset refs; 0 banned keywords; no Coway↔Insurance cross-links. ` +
  'Insurance backend Functions (board/API/Q&A/admin/KV) are not part of this static bundle.');
