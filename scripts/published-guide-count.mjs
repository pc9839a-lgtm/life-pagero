import fs from 'node:fs';
import path from 'node:path';

// Derive published-guide QA expectations from the hydrated source tree.
// Curated cases are supplementary, not a word-count target. Retire cases
// when a reviewed article already answers the same question with a concrete
// table, calculation, official link or checklist.
const root=path.resolve('content/posts');
const files=fs.readdirSync(root,{recursive:true}).filter(file=>file.endsWith('.json'));
const items=files.map(file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8')));
const slugs=items.filter(item=>item.noindex!==true).map(item=>item.slug);
if(new Set(slugs).size!==slugs.length)throw Error('[guides] Duplicate published slug');
export const publishedGuideCount=slugs.length;
// Review of the four November 3 inspection guides: their original bodies
// already contain the same steps, worked examples and decision tables.
// Retain late-penalty case 3 (sale/scrapping) for its distinct circumstances.
const retiredReviewedCases = Object.freeze({
  'car-inspection-period': [0,1,2],
  'car-inspection-reservation': [0,1,2],
  'car-inspection-late-penalty': [0,1],
  'car-inspection-fall-check-2026': [0,1,2],
  // Reviewed source series already address the same eligibility, payment,
  // application and change-reporting questions with more specific evidence.
  'basic-pension-2026': [0,1,2],
  'disability-allowance-2026': [0,1,2],
  'child-allowance-2026': [0,1,2],
  'parental-benefit-2026': [0,1,2],
  'housing-benefit-2026': [0,2],
  'livelihood-benefit-2026': [0,2],
  'first-meeting-voucher-2026': [0,1],
  'disabled-child-allowance-2026': [0,1,2],
  'car-joint-ownership-change': [0],
  'car-registration-certificate-reissue': [0,1],
  'early-scrappage-guide': [0,1],
  'used-car-transfer-cost': [0],
});
export const includeScenario=(slug,index)=>!(retiredReviewedCases[slug]||[]).includes(index);
export const requiredScenarioCount=slugs.reduce((n,slug)=>n+[0,1,2].filter(i=>includeScenario(slug,i)).length,0);
