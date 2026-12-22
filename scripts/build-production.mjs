import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const canonicalSiteUrl = 'https://pagero.kr/life';
const configuredSiteUrl = (process.env.PUBLIC_SITE_URL || '').replace(/\/$/, '');
if (configuredSiteUrl && configuredSiteUrl !== canonicalSiteUrl) {
  console.warn(`[seo] Ignoring obsolete PUBLIC_SITE_URL=${configuredSiteUrl}; production canonical is ${canonicalSiteUrl}`);
}
const env = {
  ...process.env,
  PUBLIC_SITE_URL: canonicalSiteUrl,
};
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const steps = [
  ['node', ['scripts/apply-content-updates.mjs']],
  ['node', ['scripts/curate-redundant-homepage-citations.mjs']],
  ['node', ['scripts/curate-published-primary-sources.mjs']],
  ['node', ['scripts/retire-superseded-citations.mjs']],
  ['node', ['scripts/expand-editorial-depth.mjs']],
  ['node', ['scripts/apply-verified-rich-guides.mjs']],
  // Refresh four remaining stale official-source guides only after bundle hydration.
  ['node', ['scripts/refresh-four-official-guides.mjs']],
  ['node', ['scripts/replace-duplicate-editorial-images.mjs']],
  // Flag outdated citations and repeated paragraphs without pretending they were reverified.
  ['node', ['scripts/editorial-quality-audit.mjs']],
  ['node', ['--test', 'scripts/related-guides.test.mjs']],
  ['node', ['--check', 'scripts/sync-events.mjs']],
  ['node', ['--check', 'scripts/build-events.mjs']],
  ['node', ['--check', 'scripts/verify-events.mjs']],
  ['node', ['--check', 'functions/today/[[path]].js']],
  ['node', ['--check', 'public/today-dashboard.js']],
  ['node', ['--check', 'public/events-ui.js']],
  ['node', ['--test', 'scripts/events.test.mjs']],
  ['node', ['--test', 'scripts/disability-child-allowance-tool.test.mjs']],
  [npm, ['run', 'validate:content']],
  ['node', ['scripts/build.mjs']],
  ['node', ['scripts/build-editorial-css.mjs']],
  ['node', ['scripts/build-series.mjs']],
  ['node', ['scripts/polish-listings.mjs']],
  ['node', ['scripts/seo-finalize.mjs']],
  ['node', ['scripts/add-naver-verification.mjs']],
  ['node', ['scripts/adsense-readiness.mjs']],
  ['node', ['scripts/add-reader-decision-guides.mjs']],
  ['node', ['scripts/inject-coupang-ad.mjs']],
  ['node', ['scripts/verify-editorial-depth.mjs']],
  ['node', ['scripts/remove-editorial-fluff.mjs']],
  ['node', ['scripts/build-portal.mjs']],
  ['node', ['scripts/enhance-finance.mjs']],
  ['node', ['scripts/redesign-life-ui.mjs']],
  ['node', ['scripts/compact-life-ui.mjs']],
  ['node', ['scripts/add-today-dashboard.mjs']],
  ['node', ['scripts/build-life-topics.mjs']],
  ['node', ['scripts/add-savings-calculator.mjs']],
  ['node', ['scripts/add-car-mortgage-calculators.mjs']],
  ['node', ['scripts/validate-build-output.mjs']],
  ['node', ['scripts/verify-finance-experience.mjs']],
  ['node', ['scripts/validate-modern-ui.mjs']],
  ['node', ['scripts/validate-compact-ui.mjs']],
  ['node', ['scripts/verify-today-dashboard.mjs']],
  ['node', ['scripts/today-cache.test.mjs']],
  ['node', ['--test', 'scripts/api-cost.test.mjs']],
  ['node', ['scripts/verify-verified-rich-guides.mjs']],
  ['node', ['scripts/trim-life-ui-copy.mjs']],
  ['node', ['scripts/verify-trimmed-life-ui.mjs']],
  ['node', ['scripts/add-adpick-deals.mjs']],
  ['node', ['scripts/add-food-hub.mjs']],
  ['node', ['scripts/prepare-food-photos.mjs']],
  ['node', ['scripts/add-food-guides.mjs']],
  ['node', ['scripts/build-events.mjs']],
  ['node', ['scripts/build-real-estate.mjs']],
  ['node', ['scripts/unify-global-navigation.mjs']],
  ['node', ['scripts/verify-global-navigation.mjs']],
  // Static Coway/Insurance sub-sites join dist only after the LIFE-only HTML
  // pipeline has finished, so LIFE passes never rewrite their markup.
  ['node', ['scripts/publish-subsites.mjs']],
  ['node', ['scripts/verify-sitewide-clean-ui.mjs']],
  ['node', ['scripts/build-editorial-life.mjs']],
  // Visible original user utility inserted only after the content-first layout.
  ['node', ['scripts/add-disability-child-benefit-tool.mjs']],
  ['node', ['scripts/add-article-section-navigation.mjs']],
  ['node', ['scripts/add-inspection-date-tool.mjs']],
  ['node', ['scripts/add-housing-benefit-tool.mjs']],
  ['node', ['scripts/verify-editorial-life.mjs']],
  ['node', ['scripts/verify-life-visual-consistency.mjs']],
  ['node', ['scripts/verify-today-server-first.mjs']],
  ['node', ['scripts/verify-mobile-finance-rates.mjs']],
  ['node', ['scripts/verify-savings-calculator.mjs']],
  ['node', ['scripts/verify-car-mortgage-calculators.mjs']],
  ['node', ['scripts/verify-adpick-deals.mjs']],
  ['node', ['--test', 'scripts/adpick-deals-lazy.test.mjs']],
  ['node', ['scripts/verify-food-hub.mjs']],
  ['node', ['scripts/verify-food-guides.mjs']],
  ['node', ['scripts/verify-events.mjs']],
  ['node', ['scripts/write-function-routes.mjs']],
  ['node', ['scripts/verify-function-routes.mjs']],
  ['node', ['scripts/finish-css-assets.mjs']],
  ['node', ['scripts/build-complete-search-index.mjs']],
  ['node', ['scripts/verify-related-guides.mjs']],
  ['node', ['scripts/verify-article-search-pages.mjs']],
  ['node', ['scripts/verify-complete-search-index.mjs']],
  // Last: do not include the not-found page in published-article SEO checks.
  ['node', ['scripts/write-not-found.mjs']],
  // All page publishers have contributed URLs; assign only evidence-backed lastmod dates.
  ['node', ['scripts/finalize-sitemap-lastmod.mjs']],
  ['node', ['scripts/verify-sitemap-lastmod.mjs']],
  // Final article inventory exists only after food content and SEO finalization.
  ['node', ['scripts/build-published-rss.mjs']],
  ['node', ['scripts/verify-published-rss.mjs']],
  ['node', ['scripts/verify-seo-search-snippets.mjs']],
  ['node', ['scripts/verify-internal-link-graph.mjs']],
  ['node', ['scripts/verify-adsense-editorial-quality.mjs']],
  // Fail the release if a publisher HTML/JS/CSS asset still carries Tenping.
  ['node', ['scripts/verify-no-tenping.mjs']],
  ['node', ['scripts/verify-adsense-content-first.mjs']],
  ['node', ['scripts/verify-disability-child-benefit-tool.mjs']],
  // Must run last: guard every generated HTML ad loader against local and preview traffic.
  ['node', ['scripts/guard-production-ads.mjs']],
];

console.log(`[build] PUBLIC_SITE_URL=${canonicalSiteUrl}`);

for (const [command, args] of steps) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env,
    stdio: 'inherit',
    shell: false,
  });

  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// Publish a non-sensitive provenance marker for Cloudflare Pages deployments.
// Cloudflare injects CF_PAGES_COMMIT_SHA; GitHub CI uses GITHUB_SHA. Both are
// the exact checked-out Git commit, NOT a build timestamp approximation.
const deployedCommit=(env.CF_PAGES_COMMIT_SHA||env.GITHUB_SHA||'').trim();
if(deployedCommit && !/^[0-9a-f]{40}$/i.test(deployedCommit)) {
  throw new Error('Unexpected deployment commit SHA format');
}
const deploymentManifest={
  repository:'pc9839a-lgtm/life-pagero',
  commit:deployedCommit||null,
  branch:(env.CF_PAGES_BRANCH||env.GITHUB_REF_NAME||'local').trim(),
  environment:env.CF_PAGES==='1'?'cloudflare-pages':env.GITHUB_ACTIONS==='true'?'github-actions':'local',
};
const manifestPath=path.resolve('dist/deployment.json');
fs.writeFileSync(manifestPath,JSON.stringify(deploymentManifest,null,2)+'\n','utf8');
console.log('[build] Deployment provenance written: dist/deployment.json commit='+ (deploymentManifest.commit||'local'));
