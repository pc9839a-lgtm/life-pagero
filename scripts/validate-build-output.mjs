import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const CONTENT_ROOT = path.resolve('content/posts');
const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://pagero.kr/life').replace(/\/$/, '');

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(full) : [full];
});
const pagePath = (post, pageNumber) => pageNumber === 1
  ? `/${post.category}/${post.slug}/`
  : `/${post.category}/${post.slug}/${pageNumber}/`;
const pageFile = (pathname) => path.join(DIST, pathname.replace(/^\//, ''), 'index.html');
const count = (html, pattern) => [...html.matchAll(pattern)].length;
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[char]));

function assertSingle(html, pattern, label, pathname) {
  const matches = count(html, pattern);
  if (matches !== 1) throw new Error(`${pathname}: expected one ${label}, found ${matches}`);
}

function internalTarget(href) {
  if (!href.startsWith('/') || href.startsWith('//')) return null;
  const pathname = href.split(/[?#]/, 1)[0];
  if (!pathname) return null;
  return pathname.endsWith('/')
    ? path.join(DIST, pathname.replace(/^\//, ''), 'index.html')
    : path.join(DIST, pathname.replace(/^\//, ''));
}

const requiredOutputs = [
  ['index.html', '<!doctype html>'],
  ['robots.txt', `Sitemap: ${SITE_URL}/sitemap.xml`],
  ['sitemap.xml', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'],
  ['sitemap-index.xml', '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'],
];

for (const [relativePath, expected] of requiredOutputs) {
  const file = path.join(DIST, relativePath);
  if (!fs.existsSync(file)) throw new Error(`Missing build output: ${relativePath}`);
  const content = fs.readFileSync(file, 'utf8');
  if (!content.includes(expected)) throw new Error(`Invalid build output: ${relativePath}`);
}

const originHeaderPath = path.join(DIST, '_headers');
if (!fs.existsSync(originHeaderPath)) throw new Error('Missing Cloudflare immutable-origin _headers');
const originHeaders = fs.readFileSync(originHeaderPath, 'utf8');
if (!/^\/\*\s*\n\s*X-Robots-Tag:\s*noindex,\s*follow,\s*noarchive/m.test(originHeaders)) {
  throw new Error('Cloudflare immutable Pages origin must remain noindex; public pagero.kr proxy strips X-Robots-Tag');
}

if (fs.existsSync(path.join(DIST, 'editorial-policy'))) {
  throw new Error('Removed editorial-policy directory must not be generated');
}

const sitemap = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
const lastmods = [...sitemap.matchAll(/<lastmod>(.*?)<\/lastmod>/g)].map((match) => match[1]);

if (urls.length < 10) throw new Error(`Sitemap contains too few URLs: ${urls.length}`);
if (urls.some((url) => !url.startsWith(`${SITE_URL}/`))) throw new Error(`Sitemap contains a URL outside ${SITE_URL}/`);
if (new Set(urls).size !== urls.length) throw new Error('Sitemap contains duplicate URLs');
// Last modification dates are optional for pages without a verified change date.
// An invented date is worse than omitting it; article dates are checked separately.
if (lastmods.length > urls.length) throw new Error('Sitemap has more dates than URLs');
if (lastmods.some(date => !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)))
  throw new Error('Invalid sitemap lastmod format');
if (urls.some((url) => /\/(2|3)\/$/.test(url))) throw new Error('Continuation pages must not appear in sitemap.xml');
if (sitemap.includes('/editorial-policy/')) throw new Error('Removed editorial-policy URL leaked into sitemap.xml');

const posts = walk(CONTENT_ROOT)
  .filter((file) => file.endsWith('.json'))
  .map((file) => JSON.parse(fs.readFileSync(file, 'utf8')))
  .filter((post) => !post.noindex);

// All article images must be unique across the published archive; generated
// editorial diagrams must exist in the deployed asset directory.
const imageOwners = new Map();
let generatedImageCount = 0;
for (const post of posts) {
  for (const [index, part] of (post.series?.parts || []).entries()) {
    const url = part.image;
    if (!url) continue;
    if (imageOwners.has(url)) {
      throw new Error('Duplicate published article image: ' + url + ' (' + imageOwners.get(url) + ', ' + post.slug + ')');
    }
    imageOwners.set(url, post.slug + ' part ' + (index + 1));
    const generatedPrefix = SITE_URL + '/images/editorial/';
    if (!url.startsWith(generatedPrefix)) continue;
    const filename = url.slice(generatedPrefix.length);
    if (!/^[a-z0-9-]+\.svg$/.test(filename)) {
      throw new Error('Unsafe generated editorial image path: ' + url);
    }
    const asset = path.join(DIST, 'images', 'editorial', filename);
    if (!fs.existsSync(asset)) throw new Error('Missing generated illustration: ' + asset);
    const svg = fs.readFileSync(asset, 'utf8');
    if (!svg.startsWith('<svg ') || !svg.includes('<text ') || !svg.includes('aria-label=')) {
      throw new Error('Generated illustration is missing its semantic content: ' + asset);
    }
    if (!part.imageAlt || !part.imageAlt.includes(post.title)) {
      throw new Error('Missing accessible image description: ' + url);
    }
    generatedImageCount += 1;
  }
}
console.log('[images] Verified ' + imageOwners.size + ' unique article image URLs, including ' + generatedImageCount + ' local editorial illustrations.');

for (const post of posts) {
  const basePath = pagePath(post, 1);
  const baseUrl = `${SITE_URL}${basePath}`;
  const baseFile = pageFile(basePath);
  if (!fs.existsSync(baseFile)) throw new Error(`Missing base article page: ${basePath}`);

  const baseHtml = fs.readFileSync(baseFile, 'utf8');
  const firstPart = post.series?.parts?.[0];
  const firstImage = firstPart?.image;
  const escapedFirstImage = firstImage ? escapeHtml(firstImage) : '';

  assertSingle(baseHtml, /<meta\s+name="robots"[^>]*>/gi, 'robots meta tag', basePath);
  assertSingle(baseHtml, /<link\s+rel="canonical"[^>]*>/gi, 'canonical tag', basePath);

  if (!baseHtml.includes('<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">')) {
    throw new Error(`Base article is not indexable: ${basePath}`);
  }
  if (!baseHtml.includes(`<link rel="canonical" href="${baseUrl}">`)) {
    throw new Error(`Invalid base canonical: ${basePath}`);
  }
  if (firstImage && !baseHtml.includes(`<meta property="og:image" content="${escapedFirstImage}">`)) {
    throw new Error(`Missing article og:image: ${basePath}`);
  }
  if (firstImage && !baseHtml.includes(`<meta name="twitter:image" content="${escapedFirstImage}">`)) {
    throw new Error(`Missing article twitter:image: ${basePath}`);
  }
  if (!baseHtml.includes('"@type":"Article"') || !baseHtml.includes('"image":[')) {
    throw new Error(`Article schema image missing: ${basePath}`);
  }
  if (!baseHtml.includes('"@type":"BreadcrumbList"')) {
    throw new Error(`Breadcrumb schema missing: ${basePath}`);
  }
  if (!baseHtml.includes('"@type":"FAQPage"')) {
    throw new Error(`FAQ schema missing from the indexable first page: ${basePath}`);
  }
  if (!firstPart) {
    throw new Error(`First series part missing: ${basePath}`);
  }
  if (!baseHtml.includes('<!-- life-body-part-1 -->')) {
    throw new Error(`Base page missing first article body section: ${basePath}`);
  }
  if (firstImage && !baseHtml.includes(`<img src="${escapedFirstImage}"`)) {
    throw new Error(`Base page missing first part image: ${basePath}`);
  }
  if (baseHtml.includes('class="series-full-guide"') || baseHtml.includes('data-full-guide="true"')) {
    throw new Error(`Base page still contains the former all-in-one guide wrapper: ${basePath}`);
  }

  // Every substantive section must be visible on the indexable first URL.
  for (const [index] of post.series.parts.entries()) {
    if (!baseHtml.includes(`<!-- life-body-part-${index + 1} -->`)) {
      throw new Error(`Base page missing article body section ${index + 1}: ${basePath}`);
    }
  }
  const articleSection = baseHtml.match(/<div class="article-content">([\s\S]*?)<div class="disclaimer">/)?.[1] || '';
  if (baseHtml.includes('class="series-part-title"')) {
    throw new Error(`Legacy article part-title wrapper remains: ${basePath}`);
  }
  // All authored Markdown section headings must survive article rendering.
  const expectedHeadingCount = post.series.parts.reduce((total, part) =>
    total + [...(part.body || '').matchAll(/^#{2,4}\s+.+$/gm)].length, 0);
  const renderedHeadingCount = count(articleSection, /<h[234](?:\s[^>]*)?>/g);
  if (renderedHeadingCount < expectedHeadingCount) {
    throw new Error(`Markdown section headings lost: ${basePath} (${renderedHeadingCount}/${expectedHeadingCount})`);
  }

  const total = Array.isArray(post.series?.parts) ? post.series.parts.length : 1;
  if (total > 1) {
    const nextPath = pagePath(post, 2);
    const actions = baseHtml.match(/<div class="series-actions">[\s\S]*?<\/div>/)?.[0] || '';
    if (!actions.includes('href="#compact-full-guide"') || actions.includes(`href="${nextPath}"`)) {
      throw new Error(`Complete guide still uses continuation-first navigation: ${basePath}`);
    }
    if (post.officialCta && !actions.includes(`href="${escapeHtml(post.officialCta.href)}"`)) {
      throw new Error(`Complete guide lost its official action: ${basePath}`);
    }
    if (/<link\s+rel="next"[^>]*>/i.test(baseHtml)) {
      throw new Error(`Complete guide must not declare a duplicate next page: ${basePath}`);
    }
  }

  for (const source of post.sources || []) {
    const sourceLink = `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.name)}</a>`;
    if (!baseHtml.includes(sourceLink)) {
      throw new Error(`Base page missing clickable official source "${source.name}": ${basePath}`);
    }
  }

  if (!urls.includes(baseUrl)) throw new Error(`Indexable article missing from sitemap: ${basePath}`);

  for (let pageNumber = 2; pageNumber <= total; pageNumber += 1) {
    const continuationPath = pagePath(post, pageNumber);
    const continuationUrl = `${SITE_URL}${continuationPath}`;
    const continuationFile = pageFile(continuationPath);
    if (!fs.existsSync(continuationFile)) throw new Error(`Missing continuation page: ${continuationPath}`);

    const html = fs.readFileSync(continuationFile, 'utf8');
    assertSingle(html, /<meta\s+name="robots"[^>]*>/gi, 'robots meta tag', continuationPath);
    assertSingle(html, /<link\s+rel="canonical"[^>]*>/gi, 'canonical tag', continuationPath);

    if (!html.includes('<meta name="robots" content="noindex,follow,max-image-preview:large,max-snippet:-1">')) {
      throw new Error(`Continuation page must be noindex,follow: ${continuationPath}`);
    }
    if (!html.includes(`<link rel="canonical" href="${continuationUrl}">`)) {
      throw new Error(`Continuation page must use a self-canonical URL: ${continuationPath}`);
    }
    if (html.includes('"@type":"Article"') || html.includes('"@type":"FAQPage"') || html.includes('"@type":"BreadcrumbList"')) {
      throw new Error(`Continuation page contains duplicate article-level structured data: ${continuationPath}`);
    }
    if (urls.includes(continuationUrl)) throw new Error(`Continuation page leaked into sitemap: ${continuationPath}`);
    if (html.includes('series-progress') || html.includes('series-kicker') || /[>\s][123]\s*단계(?:\s|<|·)/.test(html)) {
      throw new Error(`Visible progress-stage UI leaked into ${continuationPath}`);
    }

    const part = post.series?.parts?.[pageNumber - 1];
    if (part?.image && !html.includes(`<img src="${escapeHtml(part.image)}"`)) {
      throw new Error(`Continuation image missing: ${continuationPath}`);
    }
    if (part && !html.includes(`<!-- life-body-part-${pageNumber} -->`)) {
      throw new Error(`Continuation page missing body section ${pageNumber}: ${continuationPath}`);
    }
    for (const [index] of post.series.parts.entries()) {
      if (index === pageNumber - 1) continue;
      if (html.includes(`<!-- life-body-part-${index + 1} -->`)) {
        throw new Error(`Continuation page contains another body section: ${continuationPath}`);
      }
    }
  }
}

const htmlFiles = walk(DIST).filter((file) => file.endsWith('.html'));

// Review mode: all 192 government/auto information article pages carry no
// affiliate ad scripts. Validate original layout on remaining non-article pages.
const coupangCss = fs.readFileSync(path.join(DIST, 'coupang-banner.css'), 'utf8');
for (const token of ['1320px', 'max-width:300px', 'max-width:320px', '.life-coupang-placement--rail{display:none}']) {
  if (!coupangCss.includes(token)) throw new Error('Coupang layout rule missing: ' + token);
}
for (const file of htmlFiles) {
  const relative = path.relative(DIST, file).replaceAll(path.sep, '/');
  const html = fs.readFileSync(file, 'utf8');
  if (!html.includes('</main>')) continue;

  const editorialArticle = /^(?:car|support)\/[^/]+\/(?:[23]\/)?index\.html$/.test(relative);
  const expectedBody = editorialArticle ? 0 : relative === 'index.html' ? 2 : 1;
  const expectedRail = relative === 'index.html' && html.includes('<aside class="sidebar">') ? 1 : 0;
  const actualBody = count(html, /data-life-coupang-kind="(?:body|middle)"/g);
  const actualRail = count(html, /data-life-coupang-kind="rail"/g);
  if (actualBody !== expectedBody || actualRail !== expectedRail) {
    throw new Error('Coupang body/rail mismatch in ' + relative + ': ' + actualBody + '/' + actualRail
      + ' expected ' + expectedBody + '/' + expectedRail);
  }
  const total = expectedBody + expectedRail;
  // No ad renderer, script, tracking ID or placeholder should load on
  // informational articles during review. Official sources remain intact.
  if (editorialArticle) {
    if (/ads-partners\.coupang\.com|new PartnersCoupang\.G|coupang-banner\.css|life-coupang-placement|AF2358798/i.test(html)) {
      throw new Error('AdSense content-first mode: third-party banner still in '+relative);
    }
    continue;
  }
  if (count(html, /data-life-coupang-banner="sitewide-v4"/g) !== total) {
    throw new Error('Coupang placement marker count mismatch: ' + relative);
  }
  if (count(html, /<script src="https:\/\/ads-partners\.coupang\.com\/g\.js"><\/script>/g) !== 1
      || count(html, /new PartnersCoupang\.G\(options\)/g) !== total) {
    throw new Error('Coupang loader or initializer missing/duplicated in ' + relative);
  }
  if (!html.includes('"id":1046806') || !html.includes('"trackingCode":"AF2358798"')
      || !html.includes('"height":"300"') || !html.includes('options.width="100%"')
      || !html.includes('options.height="250"')
      || !html.includes('쿠팡 파트너스 활동의 일환')) {
    throw new Error('Coupang large banner, mobile fallback or disclosure missing in ' + relative);
  }
  if (expectedRail && (!html.includes('"height":"500"')
    || html.indexOf('data-life-coupang-kind="rail"') <= html.indexOf('<aside class="sidebar">'))) {
    throw new Error('Coupang rail unit missing from existing right sidebar in ' + relative);
  }
}

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const relative = `/${path.relative(DIST, file).replaceAll(path.sep, '/')}`;
  assertSingle(html, /<meta\s+name="robots"[^>]*>/gi, 'robots meta tag', relative);
  assertSingle(html, /<link\s+rel="canonical"[^>]*>/gi, 'canonical tag', relative);

  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1];
    if (href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) continue;
    if (href === '/editorial-policy/' || href.startsWith('/editorial-policy/?') || href.startsWith('/editorial-policy/#')) {
      throw new Error(`${relative}: removed editorial-policy link remains`);
    }
    const target = internalTarget(href);
    if (target && !fs.existsSync(target)) throw new Error(`${relative}: broken internal href ${href}`);
  }

  for (const match of html.matchAll(/src="([^"]+)"/g)) {
    const src = match[1];
    const target = internalTarget(src);
    if (target && !fs.existsSync(target)) throw new Error(`${relative}: broken internal src ${src}`);
  }
}

// AdSense phase 3: validate the generated public privacy notice and identity,
// not just that the policy URL exists. Never mistake this for Google approval.
const privacyFile = path.join(DIST, 'privacy-policy', 'index.html');
if (!fs.existsSync(privacyFile)) throw new Error('Privacy policy output is missing');
const privacyHtml = fs.readFileSync(privacyFile, 'utf8');
for (const required of [
  'Google AdSense', '제3자', '쿠키', '웹 비콘', 'IP 주소',
  'https://adssettings.google.com/',
  'https://policies.google.com/technologies/partner-sites',
]) {
  if (!privacyHtml.includes(required)) throw new Error(`AdSense privacy disclosure missing: ${required}`);
}
const client = process.env.PUBLIC_ADSENSE_CLIENT || 'ca-pub-1906196934401001';
const publisherId = client.match(/^ca-pub-(\d+)$/)?.[1];
if (!publisherId) throw new Error('AdSense publisher client format is invalid');
const adsTxtFile = path.join(DIST, 'ads.txt');
if (!fs.existsSync(adsTxtFile)) throw new Error('Publisher ads.txt output is missing');
const adsTxt = fs.readFileSync(adsTxtFile, 'utf8');
if (!adsTxt.includes(`google.com, pub-${publisherId}, DIRECT, f08c47fec0942fa0`)) {
  throw new Error('Publisher ads.txt and PUBLIC_ADSENSE_CLIENT are inconsistent');
}
if (process.env.PUBLIC_ADSENSE_ADS_ENABLED !== 'true') {
  for (const file of htmlFiles) {
    if (fs.readFileSync(file, 'utf8').includes('data-enabled="true"')) {
      throw new Error(`Unexpected live ad slot before ads are enabled: ${path.relative(DIST, file)}`);
    }
  }
}

// Editorial value gate: practical scenario tables must appear only on canonical
// first pages, keep the official-source review dates visible and preserve links.
const decisionPages = [
  'car/used-car-transfer-documents',
  'car/used-car-transfer-cost',
  'support/child-allowance-2026',
  'support/parental-benefit-2026',
  'support/livelihood-benefit-2026',
  'support/housing-benefit-2026',
];
for (const slug of decisionPages) {
  const html=fs.readFileSync(path.join(DIST,slug,'index.html'),'utf8');
  if (count(html,/class="reader-decision"/g)!==1) {
    throw new Error('Canonical guide needs exactly one editorial decision table: '+slug);
  }
  const section=html.match(/<section class="reader-decision"[\s\S]*?<\/section>/)?.[0] || '';
  if (count(section,/<tr>/g)<3 || section.includes('아래 표는 선택할 글')) {
    throw new Error('Decision table must offer source-dated real next steps: '+slug);
  }
  if (!html.includes('/life-editorial-20261022.css')) {
    throw new Error('Decision table styles missing: '+slug);
  }
  const source=path.join(CONTENT_ROOT,slug+'.json');
  const post=JSON.parse(fs.readFileSync(source,'utf8'));
  for (let page=2;page<= (post.series?.parts?.length || 1);page++) {
    const file=pageFile('/'+slug+'/'+page+'/');
    if(fs.existsSync(file) && fs.readFileSync(file,'utf8').includes('class="reader-decision"')) {
      throw new Error('Decision table must not duplicate on continuation: '+slug+'/'+page);
    }
  }
}
// Inspection guidance is authored in the article, so the generated decision
// table would repeat it. Confirm that the authored sections survive the build.
for (const [slug, heading] of [
  ['car/car-inspection-period', '조회 결과를 보고 다음 행동 고르기'],
  ['car/car-inspection-reservation', '예약 화면에서 다음 단계로 넘어가지 않는다면'],
]) {
  const html = fs.readFileSync(path.join(DIST, slug, 'index.html'), 'utf8');
  if (!html.includes(heading) || html.includes('class="reader-decision"')) {
    throw new Error('Expected authored inspection guidance without a duplicate table: ' + slug);
  }
}
const retiredInspectionPath = 'car/car-inspection-fall-check-2026';
if (sitemap.includes('/' + retiredInspectionPath + '/') || fs.existsSync(path.join(DIST, retiredInspectionPath, 'index.html'))) {
  throw new Error('Retired inspection guide must only be served through the redirect');
}
const policy=fs.readFileSync(path.join(DIST,'editorial-standards','index.html'),'utf8');
if (!policy.includes('작성·검수 기준 확인일: 2026-10-23')) {
  throw new Error('Editorial policy must expose a stable reviewed date, not build time');
}
if (!sitemap.includes('<loc>'+SITE_URL+'/editorial-standards/</loc><lastmod>2026-10-23</lastmod>')) {
  throw new Error('Editorial policy sitemap lastmod must reflect the genuine editorial date');
}

// Editorial freshness gate: preserve the distinct *real* review dates of
// the annual guide and the November update to the second-half car-tax guide.
// Avoid pinning both documents to an obsolete October modification date.
for (const [slug, reviewed, phrases] of [
  ['car-tax-annual-payment-2026', '2026-10-26',
    ['2026년 10월 26일 현재 연납 신청은', '2027년 공식']],
  ['car-tax-second-half-2026', '2026-11-11',
    ['11월 11일 현재', '12월 16~31일', '10만 원 이하', '증빙된 양도일', '연세액 납부승계']],
]) {
  const permalink = '/car/' + slug + '/';
  const html = fs.readFileSync(pageFile(permalink), 'utf8');
  for (const phrase of phrases) {
    if (!html.includes(phrase)) throw new Error(slug + ': verified guidance missing from indexable HTML: ' + phrase);
  }
  if (!html.includes('"dateModified":"' + reviewed + '"')) {
    throw new Error(slug + ': article schema must reflect its actual editorial review date '+reviewed);
  }
  const expected = SITE_URL + permalink;
  if (!sitemap.includes('<loc>' + expected + '</loc><lastmod>' + reviewed + '</lastmod>')) {
    throw new Error(slug + ': sitemap lastmod must show content modification '+reviewed);
  }
}


// Verify the newly published 2026 year-end preview article is present in the
// FINAL output (not merely the source JSON or an outdated compressed bundle).
const taxPreviewSlug='year-end-tax-precheck-2026';
const taxPreviewPath='/support/'+taxPreviewSlug+'/';
const taxPreviewHtml=fs.readFileSync(pageFile(taxPreviewPath),'utf8');
for(const phrase of [
  '2026년 10월 28일','12월 18일','1~9월','10~12월',
  '900만원 + 300만원 = 1,200만원','전년도 지급명세서',
  '2027년',
]) {
  if(!taxPreviewHtml.includes(phrase)) throw new Error('2026 year-end tax guide is missing content: '+phrase);
}
if(!taxPreviewHtml.includes('rel="canonical" href="https://pagero.kr/life'+taxPreviewPath+'"')){
  throw new Error('2026 year-end tax guide has incorrect canonical URL');
}
if(!taxPreviewHtml.includes('"dateModified":"2026-11-04"')){
  throw new Error('New tax guide article structured-data date is incorrect');
}
if(!sitemap.includes('<loc>https://pagero.kr/life'+taxPreviewPath+'</loc><lastmod>2026-11-04</lastmod>')){
  throw new Error('2026 year-end tax guide is missing from first-page sitemap');
}
for(const name of ['calendar','inputs','checklist']){
  const filename='year-end-tax-precheck-2026-'+name+'.svg';
  const asset=path.join(DIST,'images',filename);
  if(!fs.existsSync(asset)) throw new Error('Original tax guide infographic not copied: '+filename);
  if(!taxPreviewHtml.includes('/life/images/'+filename)){
    throw new Error('Original infographic absent from canonical article: '+filename);
  }
}

// Guard the actually built 2026 winter energy-voucher article against stale
// compressed bundles, outdated September copy and misleading balance pathways.
const energyVoucherPath = '/support/heating-energy-support-2026/';
const energyVoucher = JSON.parse(fs.readFileSync(
  path.join(CONTENT_ROOT, 'support', 'heating-energy-support-2026.json'), 'utf8'
));
const earliestEnergyVoucherReview = '2026-11-14';
const energyVoucherReview = energyVoucher.reviewedAt;
if (!/^\d{4}-\d{2}-\d{2}$/.test(energyVoucherReview) ||
    energyVoucherReview < earliestEnergyVoucherReview ||
    energyVoucher.updatedAt !== energyVoucherReview) {
  throw new Error('Energy voucher official-source review date reverted during content hydration');
}
// Production enrichment appends independently reviewed case studies to the
// canonical search body and to each series section; their final order can differ.
// Validate the reviewed core is retained, not exact string equality after enrichment.
for (const phrase of ['2인 세대 가상 사례', '257,500원', '한국에너지공단의']) {
  if (!energyVoucher.body.includes(phrase) || !energyVoucher.series.parts[0].body.includes(phrase)) {
    throw new Error('Energy voucher hydrated article lost the reviewed decision analysis: ' + phrase);
  }
}
for (const source of energyVoucher.sources) {
  if (source.checkedAt !== '2026-11-14') {
    throw new Error('Energy voucher reviewed official-source date was overwritten: ' + source.url);
  }
}
const energyVoucherHtml = fs.readFileSync(pageFile(energyVoucherPath), 'utf8');
const energyVoucherPart2 = fs.readFileSync(pageFile('/support/heating-energy-support-2026/2/'), 'utf8');
for (const phrase of [
  '한국에너지공단의', '내 상황', '407,500원',
  '257,500원', '2026년 12월 31일',
]) {
  // Verify table data and analysis visible in the published first page.
  if (!energyVoucherHtml.includes(phrase)) {
    throw new Error('Energy voucher decision support missing from published HTML: ' + phrase);
  }
}
if (!energyVoucherHtml.includes('<table') || !energyVoucherHtml.includes('href="https://www.energyv.or.kr/info/support_info.do?tab=1"')) {
  throw new Error('Energy voucher first page lost its official-source decision table');
}
if (!energyVoucherPart2.includes('2026년 11월 14일') ||
    !energyVoucherPart2.includes('잔액조회') ||
    !energyVoucherPart2.includes('하루 전 기준') ||
    !energyVoucherPart2.includes('https://www.energyv.or.kr/info/balance_inquiry.do')) {
  throw new Error('Energy voucher page 2 lost the current-period official balance-check guidance');
}
for (const html of [energyVoucherHtml, energyVoucherPart2]) {
  if (html.includes('9월 현재는') || html.includes('9월 9일 한국에너지공단')) {
    throw new Error('Energy voucher HTML still contains September-as-current guidance');
  }
}
if (!energyVoucherHtml.includes('"dateModified":"' + energyVoucherReview + '"') ||
    !sitemap.includes('<loc>' + SITE_URL + energyVoucherPath + '</loc><lastmod>' +
      energyVoucherReview + '</lastmod>')) {
  throw new Error('Energy voucher structured-data and sitemap lastmod must match its verified review');
}
if (!energyVoucherPart2.includes('content="noindex,follow')) {
  throw new Error('Energy voucher continuation must remain noindex');
}

// November 2026 editorial review: a single high-value parent benefit guide
// resolves the childcare cash-difference question instead of publishing
// another overlapping keyword page. Check effective HTML after bundle hydration.
const parentalPath='/support/parental-benefit-2026/';
const parental=JSON.parse(fs.readFileSync(
  path.join(CONTENT_ROOT,'support','parental-benefit-2026.json'),'utf8'
));
if(parental.slug!=='parental-benefit-2026'||parental.updatedAt<'2026-11-15'
    ||parental.reviewedAt<'2026-11-15' || parental.reviewedAt>parental.updatedAt) {
  throw new Error('Parental benefit fact-check date or article identity reverted');
}
for(const official of [
  'https://www.korea.kr/news/policyNewsView.do?newsId=148957936',
  'https://www.childcare.go.kr/?BVIEWGB=2&bgb=1&bid=1895876&flag=Sl&menuno=326&searchType=1',
  'https://www.easylaw.go.kr/CSP/CnpClsMain.laf?ccfNo=3&cciNo=1&cnpClsNo=1&csmSeq=2604&popMenu=ov',
]) {
  const ref=parental.sources.find(s=>s.url===official);
  if(!ref||ref.checkedAt<'2026-11-15'||ref.checkedAt>parental.reviewedAt) {
    throw new Error('Parental benefit verified official source lost after hydration: '+official);
  }
}
const parentalPage1=fs.readFileSync(pageFile(parentalPath),'utf8');
const parentalPage2=fs.readFileSync(pageFile('/support/parental-benefit-2026/2/'),'utf8');
const parentalPage3=fs.readFileSync(pageFile('/support/parental-benefit-2026/3/'),'utf8');
const childGuide='https://pagero.kr/life/support/child-allowance-2026/';
if(!parentalPage1.includes('아동수당을 받는다는 이유만으로')
  ||!parentalPage1.includes('href="'+childGuide+'"')
  ||!parentalPage1.includes('가정양육수당')) {
  throw new Error('Parental benefit first indexable page lacks distinct child-allowance decision pathway');
}
for(const entry of ['<table','58만 4천원','41만 6천원','51만 5천원','48만 5천원','기본 차액 없음','가상 계산 사례']) {
  if(!parentalPage2.includes(entry)) {
    throw new Error('Parent benefit 2026 nursery-class comparison missing in final HTML: '+entry);
  }
}
if(!parentalPage3.includes('다음 달 20일')||!parentalPage3.includes('매월 25일')) {
  throw new Error('Parental benefit payout timelines absent on final follow-up page');
}
if(!parentalPage1.includes('rel="canonical" href="'+SITE_URL+parentalPath+'"')
  ||!parentalPage1.includes('"dateModified":"'+parental.updatedAt+'"')
  ||!sitemap.includes('<loc>'+SITE_URL+parentalPath+'</loc><lastmod>'+parental.updatedAt+'</lastmod>')) {
  throw new Error('Parental benefit indexable canonical, schema or sitemap changed unexpectedly');
}
for(const page of [parentalPage2,parentalPage3]) {
  if(!page.includes('content="noindex,follow')) {
    throw new Error('Parental benefit follow-up page must not become indexable');
  }
}
if(sitemap.includes('<loc>'+SITE_URL+parentalPath+'2/</loc>')||
   sitemap.includes('<loc>'+SITE_URL+parentalPath+'3/</loc>')) {
  throw new Error('Parental benefit continuation leaked into sitemap');
}

// 2026 child allowance official-source revision: guard the live-effective
// primary article after old compressed-bundle hydration and editorial modules.
// The 2017 birth-year transition is a substantive legal exception, not a new
// duplicate SEO page. Verify actual rendered text (## headings are omitted).
const childAllowancePath='/support/child-allowance-2026/';
const childAllowance=JSON.parse(fs.readFileSync(
  path.join(CONTENT_ROOT,'support','child-allowance-2026.json'),'utf8'
));
if(childAllowance.slug!=='child-allowance-2026'
   ||childAllowance.updatedAt<'2026-11-15'
   ||childAllowance.reviewedAt<'2026-11-15'
   ||childAllowance.reviewedAt>childAllowance.updatedAt) {
  throw new Error('Child allowance legal-review date or article identity reverted');
}
for(const url of [
  'https://www.mohw.go.kr/menu.es?mid=a10711030100',
  'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=286729',
  'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=289533',
  'https://www.ep.go.kr/dong/selectBbsNttView.do?bbsNo=42&key=4141&nttNo=313956',
]) {
  const source=childAllowance.sources.find(s=>s.url===url);
  if(!source||source.checkedAt<'2026-11-15') {
    throw new Error('2026 child allowance verified direct official source not preserved: '+url);
  }
}
// In the 2026-11-23 review, the original central application
// records were checked again; require that evidence and their real dates.
for(const url of [
  'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001171&wlfareInfoReldBztpCd=01',
  'https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=14600000275&HighCtgCD=A05007&tp_seq=',
  'https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=13520000073',
]) {
  const source=childAllowance.sources.find(s=>s.url===url);
  if(!source||source.checkedAt!=='2026-11-23') {
    throw new Error('2026-11-23 reverified child allowance source missing or stale: '+url);
  }
}
for(const phrase of [
  '2017년생은 2026년에 아홉 번째 생일이 지나도',
  '2017년생, 이미 9세 생일 경과',
  '인구감소 특별지역·지역사랑상품권',
  '1,560,000원 상당',
]) {
  if(!childAllowance.series.parts.some(part=>part.body.includes(phrase))) {
    throw new Error('Child allowance 2017 transitional rule or regional comparison lost: '+phrase);
  }
}
const childAllowanceHtml=fs.readFileSync(pageFile(childAllowancePath),'utf8');
const childAllowancePart2=fs.readFileSync(pageFile('/support/child-allowance-2026/2/'),'utf8');
const childAllowancePart3=fs.readFileSync(pageFile('/support/child-allowance-2026/3/'),'utf8');
for(const text of [
  '2017년생 경과규정',
  '2017년생, 이미 9세 생일 경과',
  '100,000원',
  '105,000원',
  '130,000원 상당',
  '1,560,000원 상당',
  '직권신청·소급지급 반영 여부',
]) {
  if(!childAllowanceHtml.includes(text)) {
    throw new Error('2026 child allowance first-page decision guidance missing: '+text);
  }
}
if(!childAllowanceHtml.includes('<table')||
  !childAllowanceHtml.includes('href="https://pagero.kr/life/support/parental-benefit-2026/"')) {
  throw new Error('2026 child allowance article lacks visible comparison table or separate parental-benefit pathway');
}
if(!childAllowancePart2.includes('2026년 1월부터 소급')||
   !childAllowancePart3.includes('직권신청')||
   !childAllowancePart3.includes('129')) {
  throw new Error('Child allowance legacy-recipient process missing on continuation pages');
}
if(!childAllowanceHtml.includes('rel="canonical" href="'+SITE_URL+childAllowancePath+'"')
  ||!childAllowanceHtml.includes('"dateModified":"'+childAllowance.updatedAt+'"')
  ||!sitemap.includes('<loc>'+SITE_URL+childAllowancePath+'</loc><lastmod>'+childAllowance.updatedAt+'</lastmod>')) {
  throw new Error('Child allowance 2026 canonical, structured-data date or sitemap update lost');
}
for(const html of [childAllowancePart2,childAllowancePart3]) {
  if(!html.includes('content="noindex,follow')) {
    throw new Error('Child allowance follow-up section must remain noindex');
  }
}
if(sitemap.includes('<loc>'+SITE_URL+childAllowancePath+'2/</loc>')||
   sitemap.includes('<loc>'+SITE_URL+childAllowancePath+'3/</loc>')) {
  throw new Error('Child allowance second or third article segment leaked into sitemap');
}

// 2026 LIFE livelihood editorial correction. The production build hydrates
// historical content bundles before rendering; test the EFFECTIVE article and
// generated public pages rather than only its checked-in source JSON.
const livelihoodPath='/support/livelihood-benefit-2026/';
const livelihood=JSON.parse(fs.readFileSync(
  path.join(CONTENT_ROOT,'support','livelihood-benefit-2026.json'),'utf8'
));
if(livelihood.slug!=='livelihood-benefit-2026'
  ||livelihood.updatedAt<'2026-11-15'
  ||livelihood.reviewedAt<'2026-11-15'
  ||livelihood.reviewedAt>livelihood.updatedAt) {
  throw new Error('2026 livelihood reviewed article identity or date reverted');
}
for(const url of [
  'https://www.mohw.go.kr/menu.es?mid=a10708010300',
  'https://www.mohw.go.kr/menu.es?mid=a10708010500',
  'https://www.mohw.go.kr/menu.es?mid=a10708010200',
]) {
  const source=livelihood.sources.find(s=>s.url===url);
  if(!source||source.checkedAt<'2026-11-15'||source.checkedAt>livelihood.reviewedAt) {
    throw new Error('Verified 2026 livelihood primary source lost during content hydration: '+url);
  }
}
// The old 2026 press record was dropped because current ministry guidance
// supersedes it. The Government24 application CTA was separately checked,
 // so do not require its historic July metadata once it is actually reverified.
const historicMinistryRelease='https://www.mohw.go.kr/board.es?act=view&bid=0027&list_no=1487098&mid=a10503010100&nPage=1&tag=';
if(livelihood.sources.some(s=>s.url===historicMinistryRelease)){
  throw new Error('Outdated 2026 press source must not be silently presented as a new fact-check');
}
const government24=livelihood.sources.find(s=>
  s.url==='https://www.gov.kr/portal/service/serviceInfo/WII000001410');
if(!government24||government24.checkedAt<'2026-11-15'||government24.checkedAt>livelihood.reviewedAt){
  throw new Error('Current Government24 livelihood application guidance missing');
}
for(const phrase of ['520,556원','578,316원','2,015,660원','3,351,791원']) {
  if(!livelihood.series.parts[0].body.includes(phrase)) {
    throw new Error('2026 livelihood 1st-page income scenario not preserved: '+phrase);
  }
}
if(!livelihood.series.parts[1].body.includes('1억 3천만원')
  ||!livelihood.series.parts[1].body.includes('12억원')
  ||!livelihood.series.parts[2].body.includes('90일 이의신청')) {
  throw new Error('2026 livelihood household exclusion or 90-day appeal lost during hydration');
}
const livelihoodHtml=fs.readFileSync(pageFile(livelihoodPath),'utf8');
const livelihoodPart2=fs.readFileSync(pageFile('/support/livelihood-benefit-2026/2/'),'utf8');
const livelihoodPart3=fs.readFileSync(pageFile('/support/livelihood-benefit-2026/3/'),'utf8');
for(const phrase of ['<table','820,556원','520,556원','578,316원','3,351,791원']) {
  if(!livelihoodHtml.includes(phrase)) {
    throw new Error('2026 livelihood indexable income comparison not rendered: '+phrase);
  }
}
if(!livelihoodHtml.includes('href="https://pagero.kr/life/support/housing-benefit-2026/"')
  ||!livelihoodPart2.includes('1억 3천만원')
  ||!livelihoodPart2.includes('12억원')
  ||!livelihoodPart2.includes('<table')
  ||!livelihoodPart3.includes('90일 이의신청')
  ||!livelihoodPart3.includes('https://www.mohw.go.kr/menu.es?mid=a10708010200')
  ||!livelihoodPart3.includes('https://pagero.kr/life/support/emergency-welfare-livelihood-2026/')) {
  throw new Error('2026 livelihood legal exception or appeal links absent in final visible HTML');
}
if(!livelihoodHtml.includes('rel="canonical" href="'+SITE_URL+livelihoodPath+'"')
  ||!livelihoodHtml.includes('"dateModified":"'+livelihood.updatedAt+'"')
  ||!sitemap.includes('<loc>'+SITE_URL+livelihoodPath+'</loc><lastmod>'+livelihood.updatedAt+'</lastmod>')) {
  throw new Error('2026 livelihood published canonical, article date or sitemap lastmod out of sync');
}
for(const continuation of [livelihoodPart2,livelihoodPart3]) {
  if(!continuation.includes('content="noindex,follow')) {
    throw new Error('Livelihood continuation cannot become separately indexable');
  }
}
for(const continuation of ['2/','3/']) {
  if(sitemap.includes('<loc>'+SITE_URL+livelihoodPath+continuation+'</loc>')) {
    throw new Error('Livelihood noindex continuation incorrectly included in sitemap');
  }
}

// November 2026 housing benefit editorial verification. Old bundled articles
// are applied before final build; inspect effective data and generated HTML.
const housingPath='/support/housing-benefit-2026/';
const housing=JSON.parse(fs.readFileSync(
  path.join(CONTENT_ROOT,'support','housing-benefit-2026.json'),'utf8'
));
if(housing.slug!=='housing-benefit-2026'
  ||housing.updatedAt<'2026-11-15'
  ||housing.reviewedAt<'2026-11-15'
  ||housing.reviewedAt>housing.updatedAt) {
  throw new Error('Housing benefit 2026 latest reviewed source identity/date reverted');
}
for(const url of [
  'https://www.molit.go.kr/USR/I0204/m_45/dtl.jsp?gubun=4&idx=18653&lcmspage=1',
  'https://www.myhome.go.kr/hws/portal/cont/selectHousingBenefitView.do',
  'https://www.myhome.go.kr/hws/portal/cont/selectRentalHouseholdSupView.do',
  'https://lh.or.kr/menu.es?mid=a10401050100',
]) {
  const verified=housing.sources.find(s=>s.url===url);
  if(!verified||verified.checkedAt<'2026-11-15'||verified.checkedAt>housing.reviewedAt) {
    throw new Error('Current housing benefit primary sources were overwritten: '+url);
  }
}
for(const url of [
  'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00003201',
  'https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=16130000040',
]) {
  const historical=housing.sources.find(s=>s.url===url);
  if(!historical||historical.checkedAt<'2026-11-15'
      ||historical.checkedAt>housing.reviewedAt) {
    throw new Error('Housing benefit newly reviewed application citation missing: '+url);
  }
}
for(const phrase of ['서울(1급지)','335,000원','275,000원','238,000원','699,000원']) {
  if(!housing.series.parts[0].body.includes(phrase)) {
    throw new Error('2026 official regional ceiling not preserved in housing source: '+phrase);
  }
}
const housingFirst=fs.readFileSync(pageFile(housingPath),'utf8');
const housingSecond=fs.readFileSync(pageFile('/support/housing-benefit-2026/2/'),'utf8');
const housingThird=fs.readFileSync(pageFile('/support/housing-benefit-2026/3/'),'utf8');
for(const phrase of ['<table','서울(1급지)','414,000원','335,000원','699,000원']) {
  if(!housingFirst.includes(phrase)) {
    throw new Error('Housing 2026 first-page rent ceiling missing in rendered HTML: '+phrase);
  }
}
for(const phrase of [
  '<table','200,000원 × 30% = 60,000원','월 275,000원',
  '기준임대료의','5배','300,000원',
]) {
  if(!housingSecond.includes(phrase)) {
    throw new Error('Housing benefit official deductible or calculation case missing: '+phrase);
  }
}
for(const phrase of ['<table','590만원','1,095만원','1,601만원','90%','531만원']) {
  if(!housingThird.includes(phrase)) {
    throw new Error('Housing benefit actual homeowner repair support missing: '+phrase);
  }
}
if(!housingThird.includes('href="https://pagero.kr/life/support/livelihood-benefit-2026/"')) {
  throw new Error('Housing benefit must link to reviewed distinct livelihood-benefit source');
}
if(!housingFirst.includes('rel="canonical" href="'+SITE_URL+housingPath+'"')
  ||!housingFirst.includes('"dateModified":"'+housing.updatedAt+'"')
  ||!sitemap.includes('<loc>'+SITE_URL+housingPath+'</loc><lastmod>'+housing.updatedAt+'</lastmod>')) {
  throw new Error('Housing benefit 2026 canonical, schema or sitemap review date out of sync');
}
for(const html of [housingSecond,housingThird]) {
  if(!html.includes('content="noindex,follow')) {
    throw new Error('2026 housing benefit follow-up page must remain noindex');
  }
}
if(sitemap.includes('<loc>'+SITE_URL+housingPath+'2/</loc>')||
   sitemap.includes('<loc>'+SITE_URL+housingPath+'3/</loc>')) {
  throw new Error('2026 housing benefit continuation leaked into sitemap');
}

// The production external-link test exposed four previously published 404
// law.go.kr/LSW/lsSideInfoP.do?docCls=jo URLs. Guard both hydrated source
// records and the final public pages so later bundles cannot resurrect them.
const repairedLegalCitations=[
  {
    slug:'car/car-scrap-deregistration-tax-refund',
    old:'https://www.law.go.kr/LSW/lsSideInfoP.do?docCls=jo&joBrNo=00&joNo=0031&lsiSeq=286481&urlMode=lsScJoRltInfoR',
    url:'https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1033355687',
    // 2026-11-17 independently re-reviewed: not just the November 15 link fix.
    originalReview:'2026-11-17',
    reviewedUpdate:'2026-11-17',
    lawChecked:'2026-11-17',
  },
  {
    slug:'support/car-tax-relief-guide',
    old:'https://www.law.go.kr/LSW/lsSideInfoP.do?docCls=jo&joBrNo=02&joNo=0022&lsiSeq=286607&urlMode=lsScJoRltInfoR',
    url:'https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1032180475',
    originalReview:'2026-10-21',
  },
  {
    slug:'support/child-support-advance-payment-2026',
    old:'https://www.law.go.kr/LSW/lsSideInfoP.do?docCls=jo&joBrNo=07&joNo=0021&lsiSeq=285711&urlMode=lsScJoRltInfoR',
    url:'https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1033003359',
    originalReview:'2026-11-03',
  },
  {
    slug:'support/unemployment-benefit-eligibility-2026',
    old:'https://www.law.go.kr/LSW/lsSideInfoP.do?docCls=jo&joBrNo=00&joNo=0050&lsiSeq=279807&urlMode=lsScJoRltInfoR',
    url:'https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1034325293',
    originalReview:'2026-11-18',
    lawChecked:'2026-11-18',
  }
];
for(const entry of repairedLegalCitations) {
  const post=JSON.parse(fs.readFileSync(path.join(CONTENT_ROOT,entry.slug+'.json'),'utf8'));
  if(post.slug!==entry.slug.split('/')[1]
     ||post.updatedAt!==(entry.reviewedUpdate||'2026-11-15')
     ||post.reviewedAt!==entry.originalReview) {
    throw new Error('Legal-citation-only edit must preserve earlier factual review: '+entry.slug);
  }
  const refs=(post.sources||[]).filter(s=>s.url===entry.url &&
    s.checkedAt===(entry.lawChecked||'2026-11-15'));
  if(refs.length!==1||(post.sources||[]).some(s=>s.url===entry.old)){
    throw new Error('Broken official-law source citation reinstated after hydration: '+entry.slug);
  }
  for(const content of [post.body||'',...(post.series?.parts||[]).map(s=>s.body||'')]) {
    if(content.includes(entry.old)){
      throw new Error('Old 404 official-law hyperlink remains in article prose: '+entry.slug);
    }
  }
  const first=pageFile('/'+entry.slug+'/');
  if(!fs.existsSync(first))throw new Error('Legal citation article missing from built site: '+entry.slug);
  const html=fs.readFileSync(first,'utf8');
  if(html.includes(escapeHtml(entry.old))||html.includes(entry.old)
     ||!html.includes(escapeHtml(entry.url))) {
    throw new Error('Current official law hyperlink was not actually published: '+entry.slug);
  }
  for(const page of [2,3]) {
    const next=pageFile('/'+entry.slug+'/'+page+'/');
    if(fs.existsSync(next)){
      const nextHtml=fs.readFileSync(next,'utf8');
      if(nextHtml.includes(escapeHtml(entry.old))||nextHtml.includes(entry.old)) {
        throw new Error('Old legal 404 citation survived on continuation: '+entry.slug+'/'+page);
      }
    }
  }
}

// November 2026 police service review: avoid evergreen references whose
// source verification date has exceeded the editorial 120-day quality gate.
const policePath='/car/traffic-fine-check-payment/';
const police=JSON.parse(fs.readFileSync(path.join(CONTENT_ROOT,'car','traffic-fine-check-payment.json'),'utf8'));
if(police.slug!=='traffic-fine-check-payment'
  ||police.updatedAt!=='2026-11-15'||police.reviewedAt!=='2026-11-15') {
  throw new Error('Police service fact-review date or content identity reverted');
}
const policeOfficial='https://www.efine.go.kr/notification/help/helpPop.do?contentType=050103&contentUrl=civilAppealListConversion';
if(!police.sources.find(s=>s.url===policeOfficial&&s.checkedAt==='2026-11-15')
  ||police.sources.length<2||police.sources.some(s=>s.checkedAt!=='2026-11-15')) {
  throw new Error('Police service recent official source detail missing');
}
const policeHtml=fs.readFileSync(pageFile(policePath),'utf8');
if(!policeHtml.includes('2026년 11월 15일')
  ||!policeHtml.includes('기존 과태료 계좌로 중복 납부하지 않도록')
  ||!policeHtml.includes(escapeHtml(policeOfficial))
  ||policeHtml.includes('2026년 7월 17일 확인 기준')) {
  throw new Error('Police current payment/conversion guidance missing in published first page');
}
if(!policeHtml.includes('rel="canonical" href="'+SITE_URL+policePath+'"')
  ||!policeHtml.includes('"dateModified":"2026-11-15"')
  ||!sitemap.includes('<loc>'+SITE_URL+policePath+'</loc><lastmod>2026-11-15</lastmod>')) {
  throw new Error('Police updated document canonical/date/sitemap mismatch');
}
for(const n of [2,3]) {
  const html=fs.readFileSync(pageFile(policePath+n+'/'),'utf8');
  if(!html.includes('content="noindex,follow')) {
    throw new Error('Police guide continuation must stay nonindexable');
  }
}

console.log(`Build output validated: ${urls.length} sitemap URL(s), ${posts.length} indexable first pages, ${htmlFiles.length} HTML file(s), distinct series content per page, no duplicate SEO tags, progress UI, editorial-policy output, or broken internal links.`);
