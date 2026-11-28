import { Editor, Notice, Plugin, TFile, normalizePath } from 'obsidian';
import { auditLaunchUrl, formatAuditMarkdown } from './audit';
import { buildLaunchChecklistMarkdown } from './checklist';
import { ChecklistCreateModal, UrlAuditModal } from './modal';
import {
	DEFAULT_SETTINGS,
	LaunchChecklistSettingTab,
	type LaunchChecklistSettings,
} from './settings';

function sanitizeFilename(input: string): string {
	return input
		.replace(/[\\/:*?"<>|]/g, '-')
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, 80);
}

export default class LaunchChecklistPlugin extends Plugin {
	settings: LaunchChecklistSettings = DEFAULT_SETTINGS;

	async onload(): Promise<void> {
		await this.loadSettings();

		this.addRibbonIcon('check-square', 'Create launch readiness checklist', () => {
			this.openChecklistModal();
		});

		this.addCommand({
			id: 'create-launch-readiness-checklist',
			name: 'Create launch readiness checklist',
			callback: () => {
				this.openChecklistModal();
			},
		});

		this.addCommand({
			id: 'insert-launch-readiness-checklist',
			name: 'Insert launch readiness checklist in current note',
			editorCallback: (editor: Editor) => {
				const activeFile = this.app.workspace.getActiveFile();
				const productName = activeFile?.basename ?? 'New SaaS Product';
				const markdown = buildLaunchChecklistMarkdown({
					productName,
					productUrl: this.settings.defaultUrl,
					includeDirectorySection: this.settings.includeDirectorySection,
				});
				editor.replaceSelection(markdown);
				new Notice('Inserted launch readiness checklist.');
			},
		});

		this.addCommand({
			id: 'audit-url-launch-metadata',
			name: 'Audit URL launch metadata',
			callback: () => {
				this.openAuditModal();
			},
		});

		this.addSettingTab(new LaunchChecklistSettingTab(this.app, this));
	}

	async loadSettings(): Promise<void> {
		const saved = (await this.loadData()) as Partial<LaunchChecklistSettings> | null;
		this.settings = Object.assign({}, DEFAULT_SETTINGS, saved ?? {});
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	private openChecklistModal(): void {
		new ChecklistCreateModal(this.app, this.settings.defaultUrl, async ({ productName, productUrl }) => {
			const resolvedName = productName || 'New SaaS Product';
			const content = buildLaunchChecklistMarkdown({
				productName: resolvedName,
				productUrl,
				includeDirectorySection: this.settings.includeDirectorySection,
			});
			const baseName = sanitizeFilename(`${resolvedName} - Launch Checklist`) || 'Launch Checklist';
			const file = await this.createNoteInOutputFolder(baseName, content);
			await this.app.workspace.getLeaf(false).openFile(file);
			new Notice(`Created ${file.path}`);
		}).open();
	}

	private openAuditModal(): void {
		new UrlAuditModal(this.app, this.settings.defaultUrl, async (rawUrl) => {
			const result = await auditLaunchUrl(rawUrl);
			const markdown = formatAuditMarkdown(result);
			const host = new URL(result.url).hostname;
			const baseName = sanitizeFilename(`${host} - Launch Audit ${result.auditedAt}`) || 'Launch Audit';
			const file = await this.createNoteInOutputFolder(baseName, markdown);
			await this.app.workspace.getLeaf(false).openFile(file);
			new Notice(`Audit complete (${result.score}/100): ${file.path}`);
		}).open();
	}

	private async ensureFolder(folderPath: string): Promise<void> {
		const normalized = normalizePath(folderPath);
		if (!normalized || normalized === '/') {
			return;
		}
		const parts = normalized.split('/').filter(Boolean);
		let current = '';
		for (const part of parts) {
			current = current ? `${current}/${part}` : part;
			if (!this.app.vault.getAbstractFileByPath(current)) {
				await this.app.vault.createFolder(current);
			}
		}
	}

	private async createNoteInOutputFolder(baseName: string, content: string): Promise<TFile> {
		const folder = this.settings.outputFolder.trim();
		if (folder) {
			await this.ensureFolder(folder);
		}
		const prefix = folder ? `${normalizePath(folder)}/` : '';
		let candidate = normalizePath(`${prefix}${baseName}.md`);
		let counter = 2;
		while (this.app.vault.getAbstractFileByPath(candidate)) {
			candidate = normalizePath(`${prefix}${baseName} ${counter}.md`);
			counter += 1;
		}
		return this.app.vault.create(candidate, content);
	}
}
