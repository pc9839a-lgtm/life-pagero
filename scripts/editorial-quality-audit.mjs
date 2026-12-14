import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('content/posts');
const files = fs.readdirSync(ROOT, { recursive: true }).filter(x => x.endsWith('.json') && !x.startsWith('.')).sort();
const rows = [];
const paragraphIndex = new Map();
const publishedParagraphIndex = new Map();
const publishedRows = [];
const today = new Date();
const dateAge = date => {
  const val = Date.parse(date || '');
  return Number.isFinite(val) ? Math.floor((today.getTime() - val) / 86400000) : null;
};

for (const file of files) {
  const p = path.join(ROOT, file);
  const doc = JSON.parse(fs.readFileSync(p, 'utf8'));
  const body = String(doc.body || '').trim();
  const sources = Array.isArray(doc.sources) ? doc.sources : [];
  // The page builder renders series.parts, not the independent source body.
  // Report this separately from the existing source-quality gate.
  if (!doc.noindex) {
    const parts = Array.isArray(doc.series?.parts) ? doc.series.parts : [];
    const published = parts.length ? parts.map(part=>String(part.body||'')) : [body];
    const joined = published.join('\n\n');
    const normalized = joined.split(/\n\s*\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(x=>x.length>=90&&!x.startsWith('#'));
    for (const paragraph of new Set(normalized)) {
      if (!publishedParagraphIndex.has(paragraph)) publishedParagraphIndex.set(paragraph,new Set());
      publishedParagraphIndex.get(paragraph).add(file);
    }
    publishedRows.push({file,slug:doc.slug,title:doc.title,rendered_chars:joined.length,part_count:parts.length,
      part_lengths:published.map(x=>x.length),within_article_repeated_paragraphs:normalized.length-new Set(normalized).size,
      reviewed_at:doc.reviewedAt||null,missing_source_check_dates:sources.filter(s=>dateAge(s.checkedAt)===null).length,
      old_source_check_dates:sources.filter(s=>(dateAge(s.checkedAt)??-1)>120).length});
  }

  const allParagraphs = body.split(/\n\s*\n/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  for (const paragraph of allParagraphs) {
    if (paragraph.length < 90 || paragraph.startsWith('#')) continue;
    if (!paragraphIndex.has(paragraph)) paragraphIndex.set(paragraph, []);
    paragraphIndex.get(paragraph).push(file);
  }
  const homepageSources = sources.filter(s => {
    try {return ['/', ''].includes(new URL(s.url).pathname) && !new URL(s.url).search;} catch {return false;}
  });
  const commonSources = sources.filter(s => /^(?:https?:\/\/)?(?:www\.)?(?:gov\.kr|plus\.gov\.kr|www\.car365\.go\.kr)\/?$/i.test(s.url || ''));
  const staleDates = sources.filter(s => (dateAge(s.checkedAt) ?? -1) > 120);
  const hasMoneyClaim = /\d[\d,.]*(?:원|만원|%|개월|세|일)/.test(body);
  const scenarios = (body.match(/(?:사례|예시|상황\s?\d|비교표|체크리스트|계산|표\s?\d)/g) || []).length;
  const specificSiteLinks = (body.match(/https?:\/\/[^\s)\]]+/g) || []).length;
  const issues = [];
  if (body.length < 1600) issues.push('shorter_than_1600_chars');
  if (sources.length < 2) issues.push('fewer_than_two_sources');
  if (sources.length && homepageSources.length === sources.length) issues.push('all_sources_are_homepages');
  if (homepageSources.length) issues.push('homepage_source_instead_of_direct_record');
  if (staleDates.length) issues.push('source_check_over_120_days_old');
  if ((dateAge(doc.reviewedAt) ?? -1) > 120) issues.push('reviewed_over_120_days_ago');
  const hasComparisonTable = [body, ...(doc.series?.parts || []).map(part => part.body)]
    .some(text => /^\|[^\n]+\|\r?\n(?:\|[ \t]*:?-{3,}:?[ \t]*){2,}\|[ \t]*\r?\n\|[^\n]+\|/m.test(text));
  if (scenarios === 0 && !hasComparisonTable) issues.push('no_explicit_case_comparison_or_checklist');
  if (hasMoneyClaim && sources.length === 0) issues.push('uncited_numeric_claims');
  rows.push({file,title:doc.title,chars:body.length,source_count:sources.length,home_sources:homepageSources.map(s => s.url),source_names:sources.map(s => s.name),source_age_max:Math.max(...sources.map(s => dateAge(s.checkedAt) ?? 0), 0),reviewed_at:doc.reviewedAt || '',scenarios,official_links_in_body:specificSiteLinks,issues});
}
const duplicated = [...paragraphIndex.entries()]
 .filter(([paragraph, docs]) => new Set(docs).size > 1)
 .map(([paragraph, docs]) => ({excerpt:paragraph.slice(0,180),files:[...new Set(docs)]}))
 .sort((a,b) => b.files.length-a.files.length);
for (const row of rows) {
  const affected = duplicated.filter(d => d.files.includes(row.file));
  if (affected.length) row.issues.push('shared_paragraphs_across_articles:' + affected.length);
  row.issue_count = row.issues.length;
}
rows.sort((a,b) => b.issue_count-a.issue_count || a.chars-b.chars);
const publishedDuplicates = [...publishedParagraphIndex.entries()].filter(([,files])=>files.size>1)
  .map(([paragraph,files])=>({excerpt:paragraph.slice(0,180),files:[...files]}));
const foodPath=path.resolve('content/food-guides.json');
const food=JSON.parse(fs.readFileSync(foodPath,'utf8'));
const foodRows=(food.guides||[]).map(guide=>({slug:guide.slug,title:guide.title,sections:guide.sections?.length||0,
  source_count:guide.sources?.length||0,faq_count:guide.faq?.length||0,
  explicit_review_or_update:guide.reviewedAt||guide.updatedAt||null,
  // Missing explicit review date is a triage signal, never fabricate a date.
  missing_explicit_review_or_update:!(guide.reviewedAt||guide.updatedAt)}));
const publishedAudit={scope:'Rendered series source and food inventory; requires human source verification',series_count:publishedRows.length,
  cross_article_repeated_paragraphs:publishedDuplicates,series:publishedRows,food_count:foodRows.length,food:foodRows};
fs.writeFileSync('published-content-quality-report.json',JSON.stringify(publishedAudit,null,2),'utf8');
console.log('[published-content] '+publishedRows.length+' guides; '+publishedDuplicates.length+' cross-article repeated paragraphs; '+foodRows.length+' food guides; '+foodRows.filter(g=>g.missing_explicit_review_or_update).length+' food guides without explicit review/update date');
const summary = {
  scope:'Automated editorial triage, not an AdSense decision or plagiarism verification',
  article_count:rows.length,
  flagged:rows.filter(x => x.issues.length).length,
  reviewed_over_120_days:rows.filter(x => x.issues.includes('reviewed_over_120_days_ago')).length,
  any_homepage_source:rows.filter(x => x.home_sources.length).length,
  common_paragraph_count:duplicated.length,
  repeated_paragraph_examples:duplicated.slice(0,15),
  articles:rows,
};
fs.writeFileSync('editorial-quality-report.json', JSON.stringify(summary,null,2),'utf8');
console.log('LIFE ARTICLES: ' + summary.article_count +
  ' | flagged: ' + summary.flagged + 
  ' | shared paragraphs: ' + duplicated.length +
  ' | generic homepage sources: ' + summary.any_homepage_source);
for (const row of rows.slice(0,30)) {
  console.log([row.issue_count + ' signals', row.chars + ' chars', row.source_count + ' sources', row.file, row.issues.join(', ')].join(' | '));
}
if (process.env.GITHUB_STEP_SUMMARY) {
  const lines=['## Editorial content triage (not an AdSense score)','',
   'Articles: **'+summary.article_count+'** · Flagged for human review: **'+summary.flagged+'** · Shared long paragraphs: **'+duplicated.length+'**','',
   '| Post | Characters | Sources | Signals |',
   '|---|---:|---:|---|',
   ...rows.slice(0,35).map(r => '| ' + r.file + ' | ' + r.chars + ' | '+r.source_count+' | '+r.issues.join(', ')+' |'),
   '', 'Checks cannot prove original research, legal accuracy, source validity or approval likelihood. Human verification is required.'];
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
}