import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

// Run after all HTML-producing steps, including food and editorial pages.
// Keep verification metadata and ads.txt untouched. Only execute paid ad
// scripts on the canonical, public editorial route in a non-WebDriver browser.
const origin = 'https://pagero.kr';
const runtimeCondition = 'location.origin==="https://pagero.kr"&&!navigator.webdriver&&/^\\/life\\/(car|support|food)\\/[a-z0-9-]+\\/?$/.test(location.pathname)';
const loaderPattern = /<script\b(?=[^>]*\bsrc\s*=\s*["']https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js(?:\?[^"']*)?["'])[^>]*>\s*<\/script>/gi;
const pushPattern = /<script\b[^>]*>\s*\(adsbygoogle\s*=\s*window\.adsbygoogle\s*\|\|\s*\[\]\)\.push\(\{\}\);\s*<\/script>/gi;
function guard(html, relative) {
  const canonical = origin + '/life/' + relative.replace(/index\.html$/, '');
  const editorial = /^(car|support|food)\/[a-z0-9-]+\/index\.html$/.test(relative)
    && html.includes('<link rel="canonical" href="' + canonical + '">')
    && !/<meta\b[^>]*\bname=["']robots["'][^>]*\bcontent=["'][^"']*\bnoindex\b/i.test(html)
    && /\bclass=["'](?:article-content|food-guide)(?:\s|["'])/i.test(html);
  let count = 0;
  html = html.replace(loaderPattern, tag => {
    count++;
    if (!editorial) return '';
    const src = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    return '<script data-pagero-adsense-loader>(function(){if(!('+runtimeCondition+'))return;var s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";s.src='+JSON.stringify(src)+';document.head.appendChild(s)})();</script>';
  });
  html = html.replace(pushPattern, () => editorial
    ? '<script data-pagero-adsense-slot>(function(){if(!('+runtimeCondition+')){var slot=document.currentScript.closest(".ad-slot");if(slot){slot.hidden=true;slot.style.display="none"}return}(window.adsbygoogle=window.adsbygoogle||[]).push({})})();</script>'
    : '<script data-pagero-adsense-slot>(function(){var slot=document.currentScript.closest(".ad-slot");if(slot){slot.hidden=true;slot.style.display="none"}})();</script>');
  // Fail closed on unexpected executable ad tags instead of publishing them.
  assert(!/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\/adsbygoogle\.js/i.test(html), 'Unguarded AdSense script: '+relative);
  for(const match of html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)) {
    if (/adsbygoogle\.js|adsbygoogle\s*=|adsbygoogle\s*\.\s*push/i.test(match[0])) {
      assert(/data-pagero-adsense-(?:loader|slot)/.test(match[0]), 'Unexpected ad execution: '+relative);
    }
  }
  return {html,count};
}
const fixture='<link rel="canonical" href="https://pagero.kr/life/car/test/"><div class="article-content"></div><meta name="google-adsense-account" content="ca-pub-1906196934401001"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1906196934401001" crossorigin="anonymous"></script>';
const checked=guard(fixture,'car/test/index.html').html;
assert(checked.includes('data-pagero-adsense-loader'));
assert(checked.includes('google-adsense-account'));
assert(!guard(fixture,'index.html').html.includes('adsbygoogle.js'));
assert(!guard(fixture,'car/test/2/index.html').html.includes('adsbygoogle.js'));
const runtimeTest = new Function('location','navigator','return '+runtimeCondition);
for(const [origin,pathname,webdriver,expected] of [
  ['https://pagero.kr','/life/car/test/',false,true],
  ['https://pagero.kr','/life/food/test/',false,true],
  ['http://127.0.0.1:8080','/life/car/test/',false,false],
  ['http://localhost:3000','/life/car/test/',false,false],
  ['https://life-pagero.pages.dev','/life/car/test/',false,false],
  ['https://test.inlet-8mr.pages.dev','/life/car/test/',false,false],
  ['https://pagero.kr','/life/car/test/',true,false],
  ['https://pagero.kr','/life/car/test/2/',false,false],
  ['https://pagero.kr','/life/finance/',false,false],
]) assert.equal(runtimeTest({origin,pathname},{webdriver}),expected);
const root=path.resolve('dist');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const file=path.join(dir,entry.name);
  return entry.isDirectory()?walk(file):[file];
});
let files=0,loaders=0;
for(const file of walk(root).filter(file=>file.endsWith('.html'))) {
  const relative=path.relative(root,file).split(path.sep).join('/');
  const original=fs.readFileSync(file,'utf8');
  const result=guard(original,relative);
  if(result.html!==original)fs.writeFileSync(file,result.html,'utf8');
  files++;loaders+=result.count;
}
assert(files>0&&loaders>0,'No generated HTML/ad loaders audited');
console.log('[adsense-production-guard] PASS '+files+' HTML pages, '+loaders+' loaders inspected; local/preview/WebDriver disabled');
