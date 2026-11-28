import { App, PluginSettingTab, Setting } from 'obsidian';
import type LaunchChecklistPlugin from './main';

export interface LaunchChecklistSettings {
	outputFolder: string;
	includeDirectorySection: boolean;
	defaultUrl: string;
}

export const DEFAULT_SETTINGS: LaunchChecklistSettings = {
	outputFolder: '',
	includeDirectorySection: true,
	defaultUrl: '',
};

export class LaunchChecklistSettingTab extends PluginSettingTab {
	plugin: LaunchChecklistPlugin;

	constructor(app: App, plugin: LaunchChecklistPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName('Output folder')
			.setDesc('Folder path where new checklist and audit notes are saved. Leave blank for vault root.')
			.addText((text) =>
				text
					.setPlaceholder('Example: Launches')
					.setValue(this.plugin.settings.outputFolder)
					.onChange(async (value) => {
						this.plugin.settings.outputFolder = value.trim();
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('Include directory submission section')
			.setDesc('Add a launch directory and backlink preparation section to generated checklists.')
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.includeDirectorySection)
					.onChange(async (value) => {
						this.plugin.settings.includeDirectorySection = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('Default product URL')
			.setDesc('Optional URL prefilled when creating a checklist or running a metadata audit.')
			.addText((text) =>
				text
					.setPlaceholder('https://example.com')
					.setValue(this.plugin.settings.defaultUrl)
					.onChange(async (value) => {
						this.plugin.settings.defaultUrl = value.trim();
						await this.plugin.saveSettings();
					}),
			);
	}
}
