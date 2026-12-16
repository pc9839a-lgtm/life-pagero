import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const CONTENT = path.join(ROOT, 'content', 'posts');
const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://pagero.kr/life').replace(/\/$/, '');
const ADSENSE_CLIENT = process.env.PUBLIC_ADSENSE_CLIENT || 'ca-pub-1906196934401001';
const ADSENSE_ADS_ENABLED = process.env.PUBLIC_ADSENSE_ADS_ENABLED === 'true';
const AD_SLOTS = {
  top: process.env.PUBLIC_AD_SLOT_TOP || '',
  mid: process.env.PUBLIC_AD_SLOT_MID || '',
};

const CATEGORY = {
  car: { label: '자동차 생활행정', short: '자동차' },
  support: { label: '정부지원·생활정책', short: '지원정책' },
};

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[char]));
const safeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const fmtDate = (date) => new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'Asia/Seoul',
}).format(new Date(`${date}T00:00:00+09:00`));
const canonical = (pathname) => `${SITE_URL}${pathname}`;
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(full) : [full];
});
const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true });

function inlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}

function markdownToHtml(markdown) {
  const lines = String(markdown || '').replace(/\r/g, '').split('\n');
  const output = [];
  let paragraph = [];
  let listType = null;
  const flushParagraph = () => {
    if (!paragraph.length) return;
    output.push('<p>' + inlineMarkdown(paragraph.join(' ')) + '</p>');
    paragraph = [];
  };
  const closeList = () => {
    if (!listType) return;
    output.push('</' + listType + '>');
    listType = null;
  };
  const tableCells = line => line.trim().replace(/^\|/,'').replace(/\|$/,'')
    .split(/(?<!\\)\|/).map(s => s.replace(/\\\|/g,'|').trim());

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    const heading = trimmed.match(/^(#{2,4})\s+(.+)$/);
    const unordered = trimmed.match(/^[-*]\s+(.+)$/);
    const ordered = trimmed.match(/^\d+\.\s+(.+)$/);

    if (!trimmed) {
      flushParagraph();
      closeList();
      continue;
    }
    if (trimmed.startsWith('|') && i + 1 < lines.length) {
      const headers = tableCells(trimmed);
      const separators = tableCells(lines[i+1]);
      if (headers.length >= 2 && headers.length === separators.length
        && separators.every(x => /^:?-{3,}:?$/.test(x))) {
        flushParagraph();closeList();
        output.push('<div class="article-table-scroll"><table class="article-data-table"><thead><tr>' +
          headers.map(x => '<th scope="col">' + inlineMarkdown(x) + '</th>').join('') + '</tr></thead><tbody>');
        i += 2;
        for (; i < lines.length && lines[i].trim().startsWith('|'); i += 1) {
          const cells = tableCells(lines[i]);
          if (cells.length !== headers.length) break;
          output.push('<tr>' + cells.map(x => '<td>' + inlineMarkdown(x) + '</td>').join('') + '</tr>');
        }
        i -= 1;
        output.push('</tbody></table></div>');
        continue;
      }
    }
    if (heading) {
      flushParagraph(); closeList();
      // Preserve the editor's semantic H2-H4 headings for readable long-form guides.
      // Markdown content is escaped by inlineMarkdown before insertion.
      const level = heading[1].length;
      output.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }
    if (unordered || ordered) {
      flushParagraph();
      const nextType = unordered ? 'ul' : 'ol';
      if (listType !== nextType) {
        closeList();listType=nextType;
        output.push('<' + listType + '>');
      }
      output.push('<li>' + inlineMarkdown((unordered||ordered)[1]) + '</li>');
      continue;
    }
    paragraph.push(trimmed);
  }
  flushParagraph();closeList();
  return output.join('\n');
}

function ad(slotName) {
  const slot = AD_SLOTS[slotName];
  if (!ADSENSE_ADS_ENABLED || !ADSENSE_CLIENT || !slot) return '';
  return `<div class="ad-slot" data-enabled="true"><span class="ad-label">ADVERTISEMENT</span><ins class="adsbygoogle" style="display:block" data-ad-client="${escapeHtml(ADSENSE_CLIENT)}" data-ad-slot="${escapeHtml(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;
}

function pagePath(post, pageNumber) {
  return pageNumber === 1
    ? `/${post.category}/${post.slug}/`
    : `/${post.category}/${post.slug}/${pageNumber}/`;
}

function breadcrumbs(post, pageNumber, part) {
  const current = pageNumber === 1 ? post.title : part.title;
  return `<nav class="breadcrumbs" aria-label="현재 위치"><ol><li><a href="/">홈</a></li><li><a href="/${post.category}/">${escapeHtml(CATEGORY[post.category].label)}</a></li>${pageNumber > 1 ? `<li><a href="/${post.category}/${post.slug}/">${escapeHtml(post.title)}</a></li>` : ''}<li>${escapeHtml(current)}</li></ol></nav>`;
}

function sources(post, clickable) {
  return `<section class="source-box"><h2>출처</h2><ul class="source-list">${post.sources.map((source) => `<li>${clickable ? `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.name)}</a>` : `<span>${escapeHtml(source.name)}</span>`} · 확인 ${fmtDate(source.checkedAt)}</li>`).join('')}</ul></section>`;
}

function faqs(post) {
  return `<section class="faq-box"><h2>질문</h2>${post.faqs.map((faq) => `<details class="faq-item"><summary>${escapeHtml(faq.question)}</summary><div><p>${escapeHtml(faq.answer)}</p></div></details>`).join('')}</section>`;
}

function photo(part, eager = false) {
  if (!part.image) return '';
  return `<figure class="series-photo"><img src="${escapeHtml(part.image)}" alt="${escapeHtml(part.imageAlt || part.title)}" width="1400" height="788" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`;
}

function summary(part) {
  return `<section class="key-summary"><ul>${part.keyPoints.map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul></section>`;
}

function actions(post, part, pageNumber, total) {
  const previousPath = pageNumber > 1 ? pagePath(post, pageNumber - 1) : '';
  const nextPath = pageNumber < total ? pagePath(post, pageNumber + 1) : '';
  const official = post.officialCta;

  // The first URL already contains all three authored sections. Do not send
  // readers to duplicate continuation pages after they finish the full guide.
  if (pageNumber === 1) {
    return `<div class="series-actions"><a class="wp-button-secondary" href="#compact-full-guide">본문 처음으로</a>${official ? `<a class="wp-button" href="${escapeHtml(official.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(official.label)}</a>` : ''}</div>`;
  }

  if (pageNumber < total) {
    return `<div class="series-actions">${previousPath ? `<a class="wp-button-secondary" href="${previousPath}">이전 내용</a>` : '<span aria-hidden="true"></span>'}<a class="wp-button series-next" href="${nextPath}">${escapeHtml(part.nextLabel || '다음 내용 확인하기')} <span aria-hidden="true">→</span></a></div>`;
  }

  return `<div class="series-actions"><a class="wp-button-secondary" href="${previousPath}">이전 내용</a>${official ? `<a class="wp-button series-next" href="${escapeHtml(official.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(official.label)}</a>` : ''}</div>`;
}

function articleShell(post, part, pageNumber, total) {
  const isBase = pageNumber === 1;
  const isLast = pageNumber === total;
  const headerDescription = isBase ? post.description : part.description;
  // The canonical first URL must contain the COMPLETE guide. Optional
  // continuation URLs remain available for focused reading, but are noindex.
  const partsToRender = isBase ? post.series.parts : [part];
  const partContent = partsToRender.map((section, sectionIndex) => {
    // Some older articles have no Markdown heading. Keep a useful H2 section
    // title in those guides rather than publishing a long unstructured wall.
    const fallbackHeading = /^#{2,4}\s+.+$/m.test(section.body || '')
      ? '' : `<h2>${escapeHtml(section.title)}</h2>`;
    return `${`<!-- life-body-part-${isBase ? sectionIndex + 1 : pageNumber} -->`}${photo(section, isBase && sectionIndex === 0)}${fallbackHeading}${sectionIndex === 0 ? ad('top') : ''}${markdownToHtml(section.body)}${((isBase && sectionIndex === 1) || pageNumber === 2) ? ad('mid') : ''}`;
  }).join('\n');
  const sourceBlock = sources(post, isBase || isLast);
  const faqBlock = isBase || isLast ? faqs(post) : '';

  return `<article class="article-shell">${breadcrumbs(post, pageNumber, part)}<header class="article-header"><span class="badge ${post.category}">${CATEGORY[post.category].short}</span><h1>${escapeHtml(post.title)}</h1><div class="article-meta"><span>작성 ${fmtDate(post.publishedAt)}</span><span>수정 ${fmtDate(post.updatedAt)}</span><time datetime="${escapeHtml(post.reviewedAt)}">내용 검토 ${fmtDate(post.reviewedAt)}</time></div></header><div class="article-content">${partContent}<div class="disclaimer">정부기관이 아니며 신청 결과를 보장하지 않습니다.</div>${actions(post, part, pageNumber, total)}${sourceBlock}${faqBlock}</div></article>`;
}

function replaceSingleTag(html, pattern, tag) {
  const without = html.replace(new RegExp(pattern.source, 'gi'), '');
  return without.replace('</head>', `${tag}</head>`);
}

function rewriteStructuredData(html, { post, pageNumber, url }) {
  return html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (full, raw) => {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return full;
    }

    const type = data?.['@type'];
    if (pageNumber > 1 && ['Article', 'FAQPage', 'BreadcrumbList'].includes(type)) return '';

    if (pageNumber === 1 && type === 'Article') {
      data.headline = post.title;
      data.description = post.description;
      data.mainEntityOfPage = url;
      data.image = [post.series.parts[0].image];
      return `<script type="application/ld+json">${safeJson(data)}</script>`;
    }

    return full;
  });
}

function replaceMeta(html, post, part, pageNumber, total) {
  const pathname = pagePath(post, pageNumber);
  const url = canonical(pathname);
  const indexable = pageNumber === 1;
  const title = indexable ? `${post.title} | 생활비서` : `${part.title} | ${post.title} | 생활비서`;
  const description = indexable ? post.description : part.description;
  const imagePart = indexable ? post.series.parts[0] : part;
  const previous = pageNumber > 1 ? `<link rel="prev" href="${canonical(pagePath(post, pageNumber - 1))}">` : '';
  const next = pageNumber > 1 && pageNumber < total ? `<link rel="next" href="${canonical(pagePath(post, pageNumber + 1))}">` : '';

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = replaceSingleTag(html, /<meta\s+name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(description)}">`);
  html = replaceSingleTag(html, /<meta\s+name="robots"[^>]*>/, `<meta name="robots" content="${indexable ? 'index,follow,max-image-preview:large,max-snippet:-1' : 'noindex,follow,max-image-preview:large,max-snippet:-1'}">`);
  html = html.replace(/<link\s+rel="canonical"[^>]*>/gi, '').replace(/<link\s+rel="(?:prev|next)"[^>]*>/gi, '');
  html = html.replace('</head>', `<link rel="canonical" href="${url}">${previous}${next}</head>`);
  html = replaceSingleTag(html, /<meta\s+property="og:title"[^>]*>/, `<meta property="og:title" content="${escapeHtml(title)}">`);
  html = replaceSingleTag(html, /<meta\s+property="og:description"[^>]*>/, `<meta property="og:description" content="${escapeHtml(description)}">`);
  html = replaceSingleTag(html, /<meta\s+property="og:url"[^>]*>/, `<meta property="og:url" content="${url}">`);
  html = replaceSingleTag(html, /<meta\s+property="og:image"[^>]*>/, `<meta property="og:image" content="${escapeHtml(imagePart.image)}">`);
  html = replaceSingleTag(html, /<meta\s+property="og:image:alt"[^>]*>/, `<meta property="og:image:alt" content="${escapeHtml(imagePart.imageAlt || imagePart.title)}">`);
  html = replaceSingleTag(html, /<meta\s+name="twitter:card"[^>]*>/, '<meta name="twitter:card" content="summary_large_image">');
  html = replaceSingleTag(html, /<meta\s+name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${escapeHtml(imagePart.image)}">`);
  html = replaceSingleTag(html, /<meta\s+name="twitter:image:alt"[^>]*>/, `<meta name="twitter:image:alt" content="${escapeHtml(imagePart.imageAlt || imagePart.title)}">`);
  html = rewriteStructuredData(html, { post, pageNumber, url });

  if (!html.includes('/series.css')) {
    html = html.replace('</head>', '<link rel="stylesheet" href="/series.css"></head>');
  }
  return html;
}

function writePage(post, part, pageNumber, total, baseHtml) {
  let html = replaceMeta(baseHtml, post, part, pageNumber, total);
  html = html.replace(/<article class="article-shell">[\s\S]*?<\/article>/, articleShell(post, part, pageNumber, total));
  const pathname = pagePath(post, pageNumber);
  const target = path.join(DIST, pathname.replace(/^\//, ''), 'index.html');
  ensureDir(path.dirname(target));
  fs.writeFileSync(target, html);
}

const seriesPosts = walk(CONTENT)
  .filter((file) => file.endsWith('.json'))
  .map((file) => JSON.parse(fs.readFileSync(file, 'utf8')))
  .filter((post) => !post.noindex && Array.isArray(post.series?.parts) && post.series.parts.length >= 2);

for (const post of seriesPosts) {
  const baseFile = path.join(DIST, post.category, post.slug, 'index.html');
  if (!fs.existsSync(baseFile)) throw new Error(`Base article not found: ${baseFile}`);
  const baseHtml = fs.readFileSync(baseFile, 'utf8');
  const total = post.series.parts.length;
  post.series.parts.forEach((part, index) => writePage(post, part, index + 1, total, baseHtml));
}

console.log(`Built ${seriesPosts.length} article series with complete canonical articles, direct official-source actions, and preserved noindex legacy continuations.`);
