export interface ChecklistOptions {
	productName: string;
	productUrl: string;
	includeDirectorySection: boolean;
	dateIso?: string;
}

export function buildLaunchChecklistMarkdown(options: ChecklistOptions): string {
	const name = options.productName.trim() || 'New SaaS Product';
	const url = options.productUrl.trim() || 'https://example.com';
	const date = options.dateIso ?? new Date().toISOString().slice(0, 10);

	const sections: string[] = [
		'---',
		`product: "${name.replace(/"/g, '\\"')}"`,
		`url: "${url.replace(/"/g, '\\"')}"`,
		`created: ${date}`,
		'tags:',
		'  - saas-launch',
		'  - checklist',
		'---',
		'',
		`# ${name} — Launch readiness checklist`,
		'',
		`- **Product URL:** ${url}`,
		`- **Created:** ${date}`,
		'',
		'## 1. Technical & crawlability fundamentals',
		'',
		'- [ ] Site serves over HTTPS with automatic HTTP-to-HTTPS redirect',
		'- [ ] Homepage returns HTTP `200` with meaningful static HTML (not an empty JS shell)',
		'- [ ] `<title>` tag is 30–60 characters and states what the product does',
		'- [ ] `<meta name="description">` is 110–160 characters and clearly explains the value proposition',
		'- [ ] `<link rel="canonical">` points to the preferred production URL',
		'- [ ] No accidental `noindex` meta tag or `X-Robots-Tag: noindex` header on public pages',
		'- [ ] `/robots.txt` is reachable and allows indexing of public marketing pages',
		'- [ ] `/sitemap.xml` is valid and lists public pages',
		'- [ ] Mobile `<meta name="viewport">` and favicon are present and load cleanly',
		'',
		'## 2. Open Graph & link previews',
		'',
		'- [ ] `og:title` and `og:description` are set for clean social and directory cards',
		'- [ ] `og:image` is an absolute HTTPS URL (1200×630) and returns HTTP `200`',
		'- [ ] `twitter:card` is set (`summary_large_image`) with matching title, description, and image',
		'- [ ] JSON-LD (`SoftwareApplication` or `Organization`) validates cleanly',
		'- [ ] Primary `<h1>` communicates the core outcome above the fold',
		'',
		'## 3. Product & conversion readiness',
		'',
		'- [ ] Signup, onboarding, and checkout flows tested end-to-end in an incognito window',
		'- [ ] Pricing page is clear, transparent, and linked from the main navigation',
		'- [ ] Transactional emails (welcome, password reset, receipts) pass SPF/DKIM/DMARC checks',
		'- [ ] Error monitoring, uptime checks, and basic analytics events are verified',
		'- [ ] Support email or contact channel is visible and monitored',
	];

	if (options.includeDirectorySection) {
		sections.push(
			'',
			'## 4. Directory & distribution assets',
			'',
			'- [ ] One-line tagline (under 60 characters) and short description (under 200 characters) ready',
			'- [ ] Square logo (512×512 PNG) and 3–5 crisp product screenshots (16:9) prepared',
			'- [ ] Shortlisted SaaS and AI launch directories (for example [SaaSCity](https://saascity.io))',
			'- [ ] Checked SaaS metrics and pricing assumptions (free calculators at [saascity.io/free-tools](https://saascity.io/free-tools))',
			'- [ ] Founder story and demo clip drafted for launch communities',
		);
	}

	sections.push(
		'',
		'## Post-launch review (Day +7)',
		'',
		'- [ ] Review signups, activation funnel, and top referral sources',
		'- [ ] Verify submitted directory listings are live and linking cleanly',
		'- [ ] Capture top user objections and ship the highest-impact onboarding fix',
		'',
		'---',
		'Generated with SaaSCity Launch Checklist — [saascity.io](https://saascity.io) · [MCP server](https://saascity.io/mcp)',
		'',
	);

	return sections.join('\n');
}
