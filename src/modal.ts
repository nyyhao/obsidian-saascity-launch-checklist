import { App, Modal, Notice, Setting } from 'obsidian';

export interface ChecklistPromptValues {
	productName: string;
	productUrl: string;
}

export class ChecklistCreateModal extends Modal {
	private productName = '';
	private productUrl: string;
	private onSubmit: (values: ChecklistPromptValues) => Promise<void>;

	constructor(app: App, defaultUrl: string, onSubmit: (values: ChecklistPromptValues) => Promise<void>) {
		super(app);
		this.productUrl = defaultUrl;
		this.onSubmit = onSubmit;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();

		new Setting(contentEl).setName('Create launch readiness checklist').setHeading();

		contentEl.createEl('p', {
			cls: 'saascity-launch-modal-note',
			text: 'Creates a Markdown launch checklist note locally in your vault without network requests.',
		});

		new Setting(contentEl).setName('Product name').addText((text) => {
			text.setPlaceholder('Example: Acme app').onChange((value) => {
				this.productName = value;
			});
			text.inputEl.addEventListener('keydown', (event: KeyboardEvent) => {
				if (event.key === 'Enter') {
					event.preventDefault();
					void this.submit();
				}
			});
		});

		new Setting(contentEl).setName('Product URL').addText((text) => {
			text
				.setPlaceholder('https://example.com')
				.setValue(this.productUrl)
				.onChange((value) => {
					this.productUrl = value;
				});
			text.inputEl.addEventListener('keydown', (event: KeyboardEvent) => {
				if (event.key === 'Enter') {
					event.preventDefault();
					void this.submit();
				}
			});
		});

		new Setting(contentEl).addButton((btn) =>
			btn
				.setButtonText('Create checklist')
				.setCta()
				.onClick(() => {
					void this.submit();
				}),
		);
	}

	private async submit(): Promise<void> {
		this.close();
		await this.onSubmit({
			productName: this.productName.trim(),
			productUrl: this.productUrl.trim(),
		});
	}

	onClose(): void {
		this.contentEl.empty();
	}
}

export class UrlAuditModal extends Modal {
	private targetUrl: string;
	private isRunning = false;
	private statusEl: HTMLParagraphElement | null = null;
	private onAudit: (url: string) => Promise<void>;

	constructor(app: App, defaultUrl: string, onAudit: (url: string) => Promise<void>) {
		super(app);
		this.targetUrl = defaultUrl;
		this.onAudit = onAudit;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();

		new Setting(contentEl).setName('Audit URL launch metadata').setHeading();

		contentEl.createEl('p', {
			cls: 'saascity-launch-modal-note',
			text: 'Fetches the entered URL and its /robots.txt directly to inspect title, description, Open Graph tags, and crawl directives.',
		});

		new Setting(contentEl).setName('Public URL').addText((text) => {
			text
				.setPlaceholder('https://example.com')
				.setValue(this.targetUrl)
				.onChange((value) => {
					this.targetUrl = value;
				});
			text.inputEl.addEventListener('keydown', (event: KeyboardEvent) => {
				if (event.key === 'Enter') {
					event.preventDefault();
					void this.runAudit();
				}
			});
		});

		new Setting(contentEl).addButton((btn) =>
			btn
				.setButtonText('Run audit')
				.setCta()
				.onClick(() => {
					void this.runAudit();
				}),
		);

		this.statusEl = contentEl.createEl('p', {
			cls: 'saascity-launch-modal-status',
			text: '',
		});
	}

	private async runAudit(): Promise<void> {
		if (this.isRunning) {
			return;
		}
		const trimmed = this.targetUrl.trim();
		if (!trimmed) {
			new Notice('Enter a URL to audit.');
			return;
		}
		this.isRunning = true;
		if (this.statusEl) {
			this.statusEl.setText('Fetching page metadata and robots.txt...');
		}
		try {
			await this.onAudit(trimmed);
			this.close();
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Unable to audit URL.';
			new Notice(message);
			if (this.statusEl) {
				this.statusEl.setText(message);
			}
		} finally {
			this.isRunning = false;
		}
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
