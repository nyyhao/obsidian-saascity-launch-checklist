import { requestUrl } from 'obsidian';

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface AuditCheck {
	label: string;
	status: CheckStatus;
	weight: number;
	earned: number;
	value: string;
	recommendation: string;
}

export interface LaunchAuditResult {
	url: string;
	statusCode: number;
	score: number;
	checks: AuditCheck[];
	auditedAt: string;
}

export function normalizeAuditUrl(raw: string): string {
	const trimmed = raw.trim();
	if (!trimmed) {
		throw new Error('Enter a URL to audit.');
	}
	const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
	const parsed = new URL(withScheme);
	if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
		throw new Error('Only HTTP and HTTPS URLs are supported.');
	}
	return parsed.toString();
}

function getMetaContent(doc: Document, selector: string): string {
	const el = doc.querySelector(selector);
	return el?.getAttribute('content')?.trim() ?? '';
}

function evaluateCheck(
	label: string,
	status: CheckStatus,
	weight: number,
	value: string,
	recommendation: string,
): AuditCheck {
	const earned = status === 'pass' ? weight : status === 'warn' ? Math.round(weight * 0.5) : 0;
	return { label, status, weight, earned, value, recommendation };
}

export function parseLaunchMetadata(
	url: string,
	statusCode: number,
	html: string,
	robotsStatus: number | null,
	robotsBody: string,
): LaunchAuditResult {
	const parsedUrl = new URL(url);
	const parser = new DOMParser();
	const doc = parser.parseFromString(html, 'text/html');

	const title = doc.querySelector('title')?.textContent?.trim() ?? '';
	const description = getMetaContent(doc, 'meta[name="description"]');
	const ogTitle = getMetaContent(doc, 'meta[property="og:title"]');
	const ogDescription = getMetaContent(doc, 'meta[property="og:description"]');
	const ogImage = getMetaContent(doc, 'meta[property="og:image"]');
	const twitterCard =
		getMetaContent(doc, 'meta[name="twitter:card"]') ||
		getMetaContent(doc, 'meta[property="twitter:card"]');
	const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href')?.trim() ?? '';
	const robotsMeta = getMetaContent(doc, 'meta[name="robots"]').toLowerCase();
	const viewport = getMetaContent(doc, 'meta[name="viewport"]');
	const h1Text = doc.querySelector('h1')?.textContent?.trim() ?? '';
	const jsonLdCount = doc.querySelectorAll('script[type="application/ld+json"]').length;

	const checks: AuditCheck[] = [];

	// 1. HTTPS
	checks.push(
		evaluateCheck(
			'HTTPS',
			parsedUrl.protocol === 'https:' ? 'pass' : 'fail',
			10,
			parsedUrl.protocol,
			parsedUrl.protocol === 'https:' ? 'Served over HTTPS.' : 'Redirect all traffic to HTTPS.',
		),
	);

	// 2. HTTP status
	checks.push(
		evaluateCheck(
			'HTTP status',
			statusCode >= 200 && statusCode < 300 ? 'pass' : 'fail',
			10,
			String(statusCode),
			statusCode >= 200 && statusCode < 300
				? 'Homepage responded with 2xx.'
				: 'Ensure the landing page returns HTTP 200.',
		),
	);

	// 3. Title tag
	const titleStatus: CheckStatus =
		title.length >= 15 && title.length <= 70 ? 'pass' : title.length > 0 ? 'warn' : 'fail';
	checks.push(
		evaluateCheck(
			'Page title',
			titleStatus,
			12,
			title ? `${title} (${title.length} chars)` : 'Missing',
			titleStatus === 'pass'
				? 'Title length is well-sized for search and directory previews.'
				: 'Add a concise <title> between 30 and 60 characters.',
		),
	);

	// 4. Meta description
	const descStatus: CheckStatus =
		description.length >= 70 && description.length <= 170
			? 'pass'
			: description.length > 0
				? 'warn'
				: 'fail';
	checks.push(
		evaluateCheck(
			'Meta description',
			descStatus,
			12,
			description ? `${description.length} chars` : 'Missing',
			descStatus === 'pass'
				? 'Meta description is present and readable.'
				: 'Add a clear <meta name="description"> between 110 and 160 characters.',
		),
	);

	// 5. Open Graph tags
	const ogComplete = Boolean(ogTitle && ogDescription && ogImage);
	const ogPartial = Boolean(ogTitle || ogDescription || ogImage);
	const ogStatus: CheckStatus = ogComplete ? 'pass' : ogPartial ? 'warn' : 'fail';
	const missingOg = [
		!ogTitle ? 'og:title' : '',
		!ogDescription ? 'og:description' : '',
		!ogImage ? 'og:image' : '',
	].filter(Boolean);
	checks.push(
		evaluateCheck(
			'Open Graph tags',
			ogStatus,
			14,
			ogComplete ? 'og:title, og:description, og:image set' : `Missing: ${missingOg.join(', ')}`,
			ogComplete
				? 'Core Open Graph tags are configured.'
				: `Add ${missingOg.join(', ')} so social and directory link previews render properly.`,
		),
	);

	// 6. Twitter / X Card
	checks.push(
		evaluateCheck(
			'X / Twitter card',
			twitterCard ? 'pass' : 'warn',
			6,
			twitterCard || 'Missing',
			twitterCard ? 'Twitter card meta tag found.' : 'Add <meta name="twitter:card" content="summary_large_image">.',
		),
	);

	// 7. Canonical URL
	checks.push(
		evaluateCheck(
			'Canonical link',
			canonical ? 'pass' : 'warn',
			6,
			canonical || 'Missing',
			canonical ? 'Canonical link declared.' : 'Add <link rel="canonical" href="..."> to prevent duplicate URLs.',
		),
	);

	// 8. Robots meta noindex
	const hasNoindex = robotsMeta.includes('noindex');
	checks.push(
		evaluateCheck(
			'Robots meta',
			hasNoindex ? 'fail' : 'pass',
			10,
			robotsMeta || 'Indexable (no restrictive directive)',
			hasNoindex
				? 'Remove noindex from meta robots before launching publicly.'
				: 'Page is not blocked by meta robots.',
		),
	);

	// 9. H1 & viewport
	const h1Status: CheckStatus = h1Text && viewport ? 'pass' : h1Text || viewport ? 'warn' : 'fail';
	checks.push(
		evaluateCheck(
			'Primary H1 & viewport',
			h1Status,
			6,
			`H1: ${h1Text ? 'present' : 'missing'}, viewport: ${viewport ? 'present' : 'missing'}`,
			h1Status === 'pass'
				? 'Primary heading and mobile viewport tag found.'
				: 'Ensure a single descriptive <h1> and mobile <meta name="viewport"> exist.',
		),
	);

	// 10. JSON-LD structured data
	checks.push(
		evaluateCheck(
			'Structured data (JSON-LD)',
			jsonLdCount > 0 ? 'pass' : 'warn',
			6,
			jsonLdCount > 0 ? `${jsonLdCount} script block(s)` : 'None found',
			jsonLdCount > 0
				? 'JSON-LD structured data detected.'
				: 'Consider adding SoftwareApplication or Organization JSON-LD.',
		),
	);

	// 11. robots.txt
	const blocksAll = /user-agent:\s*\*[\s\S]*?disallow:\s*\/\s*($|\n)/i.test(robotsBody);
	let robotsCheckStatus: CheckStatus = 'warn';
	let robotsValue = 'Not reachable';
	let robotsRec = 'Publish a /robots.txt file referencing your sitemap.';
	if (robotsStatus !== null && robotsStatus >= 200 && robotsStatus < 300) {
		if (blocksAll) {
			robotsCheckStatus = 'fail';
			robotsValue = 'HTTP 200 (Disallow: / detected)';
			robotsRec = 'Remove Disallow: / for User-agent: * before launching.';
		} else {
			robotsCheckStatus = 'pass';
			robotsValue = 'HTTP 200 (crawlable)';
			robotsRec = 'robots.txt is reachable and permits crawling.';
		}
	}
	checks.push(evaluateCheck('robots.txt', robotsCheckStatus, 8, robotsValue, robotsRec));

	const totalWeight = checks.reduce((sum, item) => sum + item.weight, 0);
	const totalEarned = checks.reduce((sum, item) => sum + item.earned, 0);
	const score = totalWeight > 0 ? Math.round((totalEarned / totalWeight) * 100) : 0;

	return {
		url,
		statusCode,
		score,
		checks,
		auditedAt: new Date().toISOString().slice(0, 10),
	};
}

export async function auditLaunchUrl(rawUrl: string): Promise<LaunchAuditResult> {
	const url = normalizeAuditUrl(rawUrl);
	const pageResponse = await requestUrl({
		url,
		method: 'GET',
		throw: false,
	});

	let robotsStatus: number | null = null;
	let robotsBody = '';
	try {
		const robotsUrl = new URL('/robots.txt', url).toString();
		const robotsResponse = await requestUrl({
			url: robotsUrl,
			method: 'GET',
			throw: false,
		});
		robotsStatus = robotsResponse.status;
		robotsBody = robotsResponse.text;
	} catch {
		robotsStatus = null;
		robotsBody = '';
	}

	return parseLaunchMetadata(url, pageResponse.status, pageResponse.text, robotsStatus, robotsBody);
}

function statusBadge(status: CheckStatus): string {
	switch (status) {
		case 'pass':
			return 'Pass';
		case 'warn':
			return 'Warn';
		case 'fail':
			return 'Fail';
	}
}

function escapeCell(text: string): string {
	return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

export function formatAuditMarkdown(result: LaunchAuditResult): string {
	const verdict =
		result.score >= 85
			? 'Ready to launch'
			: result.score >= 65
				? 'Nearly ready — fix warnings before launch day'
				: 'Needs attention before submitting to directories';

	const rows = result.checks.map(
		(c) =>
			`| ${escapeCell(c.label)} | ${statusBadge(c.status)} | ${escapeCell(c.value)} | ${escapeCell(c.recommendation)} |`,
	);

	const actionItems = result.checks
		.filter((c) => c.status !== 'pass')
		.map((c) => `- [ ] **${c.label}**: ${c.recommendation}`);

	return [
		'---',
		`url: "${result.url.replace(/"/g, '\\"')}"`,
		`score: ${result.score}`,
		`audited: ${result.auditedAt}`,
		'tags:',
		'  - saas-launch',
		'  - metadata-audit',
		'---',
		'',
		`# Launch metadata audit — ${new URL(result.url).hostname}`,
		'',
		`- **URL:** ${result.url}`,
		`- **HTTP status:** ${result.statusCode}`,
		`- **Readiness score:** ${result.score}/100 (${verdict})`,
		`- **Audited:** ${result.auditedAt}`,
		'',
		'## Checks',
		'',
		'| Check | Status | Observed | Guidance |',
		'| --- | --- | --- | --- |',
		...rows,
		'',
		'## Action items',
		'',
		...(actionItems.length > 0 ? actionItems : ['- [x] All checked metadata items passed.']),
		'',
		'---',
		'Audited locally via Obsidian `requestUrl` · More launch tools at [saascity.io/free-tools](https://saascity.io/free-tools) · [SaaSCity](https://saascity.io)',
		'',
	].join('\n');
}
