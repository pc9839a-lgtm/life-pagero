import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const DIST=path.resolve('dist');
const SITE='https://pagero.kr/life';
const model=JSON.parse(fs.readFileSync('content/food-guides.json','utf8'));
const read=file=>fs.readFileSync(path.join(DIST,file),'utf8');
const check=(ok,message)=>{if(!ok)throw Error('[food-guides-qa] '+message)};
check(model.guides.length>=8,'published food guide catalog must include eight original articles');
const newlyPublished=[
  'salted-cabbage-storage','tangerine-box-storage','kimjang-discounts-2026',
  'kimjang-kimchi-fridge-storage','kimjang-seasoning-ratio-10kg',
  'green-onion-refrigerate-freeze'
];
check(model.guides.length>=14,'six additional researched seasonal food guides missing');
for(const slug of newlyPublished){
  const guide=model.guides.find(item=>item.slug===slug);
  check(Boolean(guide),'planned seasonal guide missing '+slug);
  check(guide.publishedAt==='2026-11-11','incorrect newly published guide date '+slug);
  check(guide.sections.length>=6&&guide.faq.length>=4&&guide.sources.length>=3,
    'insufficient SEO depth or sources '+slug);
  check(guide.summaryPoints.length===3&&guide.visuals.length===2,
    'new SEO guide needs useful summary and two licensed photos '+slug);
  check(!model.guides.some(item=>item.slug!==slug&&item.seoTitle===guide.seoTitle),
    'duplicate SEO title '+slug);
}

for(const slug of ['cooked-rice-cool-reheat-storage','chicken-thaw-safe-cook-storage'])
  check(model.guides.some(g=>g.slug===slug),'new source-backed food guide missing '+slug);
// Winter 2026 additions must be full, licensed-photo articles rather than
// swapping labels on the existing seasonal 14.
for(const slug of ['winter-strawberry-wash-refrigerate-freeze',
  'spinach-clean-blanch-refrigerate-freeze']){
  const guide=model.guides.find(item=>item.slug===slug);
  check(Boolean(guide),'winter food article missing '+slug);
  check(guide.publishedAt==='2026-11-20'&&guide.updatedAt==='2026-11-20',
    'winter publication/modification date incorrect '+slug);
  check(guide.sections.length>=7&&guide.faq.length>=4&&guide.sources.length>=3,
    'winter food guide lacks practical depth or government evidence '+slug);
  check(guide.summaryPoints.length===3&&guide.visuals.length===2,
    'winter article summary or licensed photo pair missing '+slug);
  check(guide.sources.some(([,u])=>u.includes('www.rda.go.kr'))&&
    guide.sources.some(([,u])=>u.includes('www.foodsafetykorea.go.kr')),
    'winter article must cite both food agency and rural development sources '+slug);
  check(!model.guides.some(item=>item.slug!==slug&&item.seoTitle===guide.seoTitle),
    'winter SEO title duplicates another article '+slug);
}
check(model.guides.length>=16,'winter food expansion reduced article count');
// 24th editorial batch: two additional winter vegetables, verified photos,
// a current November fishery reference, and a sweet-potato storage source.
for(const slug of ['ginger-clean-store-freeze-tea','broccoli-wash-blanch-refrigerate-freeze']){
  const guide=model.guides.find(g=>g.slug===slug);
  check(Boolean(guide),'24th winter guide missing '+slug);
  check(guide.publishedAt==='2026-11-20'&&guide.updatedAt==='2026-11-20',
    'unexpected 24th winter guide publication date '+slug);
  check(guide.sections.length>=7&&guide.faq.length>=4&&guide.sources.length>=3,
    '24th winter guide lacks useful depth '+slug);
  check(guide.summaryPoints.length===3&&guide.visuals.length===2,
    '24th winter guide lacks summary or photo pair '+slug);
  check(guide.sources.some(([,u])=>u.includes('rda.go.kr'))&&
    guide.sources.some(([,u])=>u.includes('mfds.go.kr')),
    '24th guide missing original agricultural and food-safety sources '+slug);
  check(guide.visuals.every(p=>p.source.startsWith('https://www.pexels.com/photo/')
      &&p.downloadUrl.startsWith('https://images.pexels.com/photos/')
      &&p.attribution.includes('Pexels License')),
    '24th guide lacks verifiable Pexels photo origin '+slug);
}
check(model.guides.length>=18,'24th winter food expansion reduced article count');
const refreshedFish=model.guides.find(g=>g.slug==='samchi-grill-clean-freeze');
check(refreshedFish?.updatedAt==='2026-11-20'&&
  refreshedFish.sources.some(([,u])=>u.includes('docSeq=69193')),
  'samchi article still cites obsolete 2025 seasonal seafood list');
const refreshedPotato=model.guides.find(g=>g.slug==='sweet-potato-storage-guide');
check(refreshedPotato?.updatedAt==='2026-11-20'&&
  refreshedPotato.sources.some(([,u])=>u.includes('dataNo=100000801839'))&&
  refreshedPotato.sections.some(s=>s.title.includes('농가 실증 저장온도')),
  'sweet potato article lacks current source and farm-vs-home caveat');

check(model.guides.every(g=>g.visuals.length===2),'each guide must have 2 photos');
for(const slug of ['samchi-grill-clean-freeze','autumn-radish-storage-beef-soup','oyster-clean-cook-storage','sweet-persimmon-storage-salad'])
  check(model.guides.some(g=>g.slug===slug),'new seasonal food guide missing '+slug);
const sitemap=read('sitemap.xml');
const index=JSON.parse(read('search-index.json'));
const food=read('food/index.html');
const originalHub=['id="food-month"','id="food-list"','id="food-pick"',
  'id="food-shopping-list"','id="food-servings"','id="food-clear-all"',
  '제휴 상품 링크를 통해 구매하면'];
for(const key of originalHub)check(food.includes(key),'original /food/ functionality missing '+key);
const css=read('life-editorial-20261106.css');
const shopJs=read('food-guide-products.js');
const photoManifest=JSON.parse(read('food-images/manifest.json'));
const shopHash=createHash('sha256').update(shopJs).digest('hex').slice(0,12);
check(shopJs.includes('preciseSearch')&&shopJs.includes('searchQuery')&&
  shopJs.includes('9000'),'one-shot fast food affiliate search missing');
check(shopJs.includes('new IntersectionObserver(')&&
  shopJs.includes('observer.observe(host)')&&
  shopJs.includes('intersectionRatio>=0.15')&&
  shopJs.includes('if(inFlight)return;')&&
  !shopJs.endsWith('load();\n})();\n'),
  'offscreen Adpick requests must be deferred and duplicate loads coalesced');
check(shopJs.includes('prefix+"deals/api?"')&&shopJs.includes('src:"food"'),
  'food products must use server-side ADPICK search with food attribution');
check(shopJs.includes('sponsored noopener noreferrer')&&shopJs.includes('cache:"no-store"'),
  'affiliate link rel or no-store missing');
check(!shopJs.includes('ADPICK_BIZ_API_KEY'),'private ADPICK key leaked to browser');
for(const marker of ['food-shop-product-bottom','food-shop-price-label',
  'formatPrice(item.price)','상품 이미지 없음','구매하기',
  'img.addEventListener("error",fallback']){
  check(shopJs.includes(marker),'food card accessibility/price/image fallback missing '+marker);
}
const hash=createHash('sha256').update(css).digest('hex').slice(0,12);
for(const fontRule of [
  'font-size:var(--life-body-size);line-height:var(--life-body-line)',
  'font-size:var(--life-body-size);font-weight:750;background:#fafbfc',
  '.food-guide-table-wrap td{color:#33414d;font-size:var(--life-body-size)}',
  '.food-shop-retry[hidden]{display:none'
]){
  check(css.includes(fontRule),'food desktop readability/fallback CSS missing '+fontRule);
}
for(const cssMarker of ['.food-guide-header','.food-guide-facts','.food-guide-steps',
  '.food-guide-table-wrap','.food-guides-index-list','.food-guide-photo',
  '.food-guide-highlights','.food-guide-contents','@media(max-width:700px)'])
  check(css.includes(cssMarker),'guide mobile/readability rule missing '+cssMarker);
for(const marker of ['grid-template-columns:180px minmax(0,1fr)',
  '.food-shop-price{','.food-shop-buy{',
  '@media(max-width:600px)','grid-template-columns:142px minmax(0,1fr)',
  '.food-shop-image{height:158px']){
  check(css.includes(marker),'readable large shopping cards CSS missing '+marker);
}
const slugs=new Set(model.guides.map(g=>g.slug));
check(slugs.size===model.guides.length,'duplicate published food guide slug');
const images=model.guides.flatMap(g=>g.visuals.map(photo=>photo.filename));
check(new Set(images).size===images.length,'repeated editorial food photo');
for(const slug of ['cooked-rice-cool-reheat-storage','chicken-thaw-safe-cook-storage']) {
 const guide=model.guides.find(g=>g.slug===slug);
 check(guide.sources.length>=3 && guide.sections.length>=6 && guide.faq.length>=4,
  'new food guide must contain researched multi-section answers '+slug);
 check(guide.publishedAt==='2026-11-11','incorrect new guide date '+slug);
}

for(const guide of model.guides){
  const pathname='/food/'+guide.slug+'/';
  const html=read('food/'+guide.slug+'/index.html');
  const body=guide.sections.map(s=>JSON.stringify(s)).join('');
  check(typeof guide.shoppingQuery==='string' && guide.shoppingQuery.length>=2
    && guide.shoppingQuery.length<=40,'missing relevant shopping query '+guide.slug);
  check(html.includes('data-food-guide-products="'+guide.shoppingQuery+'"'),
    'live ADPICK shopping panel missing '+guide.slug);
  check(html.includes('data-food-shop-results')&&html.includes('data-food-shop-status')
    &&html.includes('data-food-shop-retry'),
    'live affiliate product placeholders and manual reload missing '+guide.slug);
  check(html.includes('관련 상품 영역에 도착하면 상품을 불러옵니다.'),
    'food guide must not show a fake loading state before viewport exposure '+guide.slug);
  // Keep commerce outside the Article/articleBody and after all source
  // citations and related reading. The editorial TOC must contain only
  // editorial sections, not shopping.
  const shoppingPosition=html.indexOf('id="food-shopping"');
  const articleStart=html.indexOf('<article class="food-guide"');
  const articleEnd=html.indexOf('</article>',articleStart);
  const sourcesPosition=html.indexOf('class="food-guide-sources"',articleStart);
  const relatedPosition=html.indexOf('class="food-guide-related"',articleStart);
  const faqPosition=html.indexOf('class="food-guide-section food-guide-faq"',articleStart);
  check(articleStart>=0&&faqPosition>articleStart&&sourcesPosition>faqPosition&&relatedPosition>sourcesPosition&&articleEnd>relatedPosition&&shoppingPosition>articleEnd,
    'affiliate panel must follow full article, FAQ, sources and related guides '+guide.slug);
  check(!html.includes('href="#food-shopping"')&&!html.slice(articleStart,articleEnd).includes('data-food-guide-products'),
    'affiliate navigation/content mixed into editorial article '+guide.slug);
  check(html.indexOf('제휴 링크로 구매하면 수수료를 받을 수 있습니다.',shoppingPosition)>shoppingPosition&&
    html.indexOf('제휴 링크로 구매하면 수수료를 받을 수 있습니다.',shoppingPosition)<html.indexOf('data-food-shop-results',shoppingPosition),
    'affiliate disclosure must appear before product cards '+guide.slug);
  check(html.includes('id="food-guide-shop-heading">관련 상품 (제휴)</h2>'),
    'shopping must be clearly identified as affiliate '+guide.slug);
  check(html.includes('src="/food-guide-products.js?v='+shopHash+'"'),
    'live ADPICK script not cache-versioned '+guide.slug);
  check(html.includes('href="/deals/?q='+encodeURIComponent(guide.shoppingQuery)+'&amp;src=food"'),
    'verified shopping search fallback missing '+guide.slug);
  check(html.includes('제휴 링크로 구매하면 수수료를 받을 수 있습니다.'),
    'affiliate disclosure missing '+guide.slug);
  check(body.length>1000,'guide lacks substantive original instructions '+guide.slug);
  check(Array.isArray(guide.visuals)&&guide.visuals.length===2,
    'two source-licensed article images required '+guide.slug);
  check(guide.summaryPoints.length===3,
    'practical decision highlights missing '+guide.slug);
  check(html.includes('class="food-guide-photo food-guide-photo-hero"'),
    'visually prominent hero photo missing '+guide.slug);
  check(html.includes('class="food-guide-contents"')&&html.includes('class="food-guide-highlights"'),
    'scannable photo-led article structure missing '+guide.slug);
  check((html.match(/class="food-guide-photo(?: food-guide-photo-hero)?"/g)||[]).length===2,
    'exactly two visual placements required '+guide.slug);
  for(const image of guide.visuals){
    check(photoManifest[image.filename]?.startsWith('/food-images/'),
      'photo must be a locally bundled asset, not remote fallback '+guide.slug);
    const imageFile=path.join(DIST,photoManifest[image.filename].slice(1));
    check(fs.existsSync(imageFile)&&fs.statSync(imageFile).size>=8000,
      'locally bundled photo bytes missing '+guide.slug);
    check(photoManifest[image.filename]&&html.includes(photoManifest[image.filename]),
      'licensed or locally hosted photo URL not rendered '+guide.slug);
    check(html.includes(image.caption)&&html.includes(image.attribution.replaceAll("'",'&#39;')),
      'photo caption or licensing credit missing '+guide.slug);
    check(html.includes(image.alt),'image alt missing '+guide.slug);
  }
  check(html.includes('"image":['),'Article image JSON-LD omitted '+guide.slug);
  check(html.includes('property="og:image"'),'OG social photo missing '+guide.slug);
  check(html.includes('loading="eager"')&&html.includes('loading="lazy"'),
    'hero priority and lazy supplementary photo missing '+guide.slug);

  check(!/(무엇을 알아볼까요|이번 글에서는|알아보겠습니다|확인해 보겠습니다|지금부터|정리해 드리겠습니다|도움이 되었기를)/.test(html),
    'AI-style explanatory filler appeared in '+guide.slug);
  check(html.includes('name="robots" content="index,follow"'),'article noindex '+guide.slug);
  check(html.includes('<link rel="canonical" href="'+SITE+pathname+'">'),
    'article canonical wrong '+guide.slug);
  check((html.match(/<link rel="canonical"/g)||[]).length===1,
    'duplicate canonical '+guide.slug);
  check((html.match(/<h1(?:\s[^>]*)?>/g)||[]).length===1,
    'duplicate H1 '+guide.slug);
  check(html.includes('<h1 itemprop="headline">'+guide.title+'</h1>'),
    'search headline mismatch '+guide.slug);
  check(html.includes('<title>'+guide.seoTitle+'</title>'),
    'SEO title mismatch '+guide.slug);
  check(html.includes('<meta name="description" content="'+guide.description+'">'),
    'unique meta description lost '+guide.slug);
  check(html.includes('href="/life-editorial-20261106.css?v='+hash+'"'),
    'single content-hashed theme missing '+guide.slug);
  check(!html.includes('href="/life-food.css"')&&!html.includes('src="/life-food.js"'),
    'unused large food picker bundle on article '+guide.slug);
  check(html.includes('<nav class="main-nav" aria-label="전체 메뉴">')&&
    html.includes('<a href="/food/" aria-current="page">먹거리</a>'),
    'shared food active navigation missing '+guide.slug);
  check((html.match(/<script type="application\/ld\+json">/g)||[]).length===2,
    'Article and Breadcrumb JSON-LD expected '+guide.slug);
  const publication=guide.publishedAt||model.publishedAt;
  const modification=guide.updatedAt||publication;
  check(html.includes('"datePublished":"'+publication+'"')&&html.includes('"dateModified":"'+modification+'"'),
    'article publication metadata wrong '+guide.slug);
  check(html.includes('"@type":"Article"')&&html.includes('"@type":"BreadcrumbList"'),
    'structured article/breadcrumb data missing '+guide.slug);
  check(html.includes('<time datetime="'+publication+'">'),
    'publication date lost '+guide.slug);
  check(guide.sections.every(s=>html.includes('<h2>'+s.title+'</h2>')),
    'article sections lost '+guide.slug);
  check(html.includes('<h2>꿀팁</h2>')&&!html.includes('<h2>자주 묻는 질문</h2>'),
    'food guide tips section label not updated '+guide.slug);
  const escapedText=value=>String(value).replace(/[&<>\"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[char]));
  check(guide.faq.every(([q,a])=>html.includes(escapedText(q))&&html.includes(escapedText(a))),
    'practical FAQ answers missing '+guide.slug);
  check(guide.sources.length>=2&&guide.sources.every(([label,url])=>
    url.startsWith('https://')&&html.includes(label)&&
    html.includes(new URL(url).hostname)),
    'unverified official citations missing '+guide.slug);
  check(guide.sources.every(([,url])=>
    ['www.mof.go.kr','www.foodsafetykorea.go.kr','www.rda.go.kr','www.fda.gov',
    'www.mafra.go.kr','impfood.mfds.go.kr','nongsaro.go.kr','www.nongsaro.go.kr',
    'rda.go.kr','www.korea.kr','m.korea.kr','www.nihhs.go.kr','english.visitkorea.or.kr','mfds.go.kr','www.mfds.go.kr'].includes(new URL(url).hostname)),
    'unexpected source domain '+guide.slug);
  check(html.includes('href="/food/'+guide.related+'/"')&&slugs.has(guide.related),
    'related food guide internal link broken '+guide.slug);
  check(food.includes('class="food-guide-index-link" href="'+pathname+'"'),
    'food hub lacks visible article link '+guide.slug);
  check(sitemap.includes('<loc>'+SITE+pathname+'</loc>')&&
    sitemap.includes('<lastmod>'+(guide.updatedAt||publication)+'</lastmod>'),
    'article missing sitemap/lastmod '+guide.slug);
  check(index.some(x=>x.url===pathname&&x.title===guide.seoTitle),
    'article not searchable '+guide.slug);
}
check((food.match(/class="food-guide-index-link"/g)||[]).length===model.guides.length,
  'all current guides must appear on food index');
console.log('[food-guides-qa] PASS: '+model.guides.length+' sourced food articles with affiliate products strictly outside editorial content, pre-product disclosure, tracked fallback searches, SEO, and mobile styles.');
