# SaaSCity Launch Checklist

An Obsidian plugin for indie founders and product teams to generate structured **SaaS Launch Readiness Checklist** notes and audit any public URL's launch metadata directly inside their vault.

Built by [SaaSCity](https://saascity.io), the launch directory for SaaS and AI tools. Explore more free launch calculators at [saascity.io/free-tools](https://saascity.io/free-tools) or connect AI agents via the [SaaSCity MCP server](https://saascity.io/mcp).

## Features

- **Create launch readiness checklist**: Generates a clean Markdown note with YAML frontmatter and actionable tasks across four phases (Pre-launch technical checks, Open Graph & link previews, Directory & distribution prep, Launch day & post-launch tracking).
- **Insert checklist in current note**: Inserts the checklist into the active Markdown note without creating a new file.
- **Audit URL launch metadata**: Fetches a user-specified URL using Obsidian's built-in `requestUrl` API and inspects:
  - HTTPS and HTTP status code
  - `<title>` tag presence and length
  - `<meta name="description">` presence and length
  - Open Graph tags (`og:title`, `og:description`, `og:image`)
  - X / Twitter Card (`twitter:card`)
  - Canonical link (`<link rel="canonical">`)
  - Robots meta directive (`noindex` detection)
  - Primary `<h1>` heading and `<meta name="viewport">`
  - JSON-LD structured data (`<script type="application/ld+json">`)
  - `/robots.txt` reachability and disallow checks
  Produces a 0–100 readiness score and writes a Markdown audit report note in your vault.
- **Desktop and mobile compatible**: Uses only the Obsidian API and standard DOM parsing with no Node.js or Electron dependencies.

## Commands

| Command | Description |
| --- | --- |
| **Create launch readiness checklist** | Prompt for a product name and URL, then create a new checklist note. |
| **Insert launch readiness checklist in current note** | Insert the checklist template into the currently active editor. |
| **Audit URL launch metadata** | Audit a public URL's HTML metadata and `/robots.txt`, then create a Markdown audit report. |

Clicking the ribbon checklist icon opens the **Create launch readiness checklist** modal.

## Network & Privacy Disclosure

- **Zero telemetry or background requests**: Generating or inserting checklists works 100% offline inside your vault.
- **Explicit user-triggered requests only**: The **Audit URL launch metadata** command sends direct `GET` requests solely to the URL you enter (and its `/robots.txt`) using Obsidian's `requestUrl`. No data is sent to SaaSCity or any third-party service.

## Installation

### From Obsidian Community Plugins

1. Open **Settings → Community plugins** in Obsidian.
2. Select **Browse** and search for **SaaSCity Launch Checklist**.
3. Select **Install**, then **Enable**.

### Manual Installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/nyyhao/obsidian-saascity-launch-checklist/releases/latest).
2. Copy those files into `<your-vault>/.obsidian/plugins/saascity-launch-checklist/`.
3. Reload Obsidian and enable **SaaSCity Launch Checklist** under **Settings → Community plugins**.

## Development

```bash
npm install
npm run lint
npm run build
```

## License

MIT — see [LICENSE](LICENSE).
