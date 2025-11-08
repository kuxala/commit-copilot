import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Test Suite', () => {
  vscode.window.showInformationMessage('Start all tests.');

  test('Extension should be present', () => {
    assert.ok(vscode.extensions.getExtension('kuxala.commit-copilot'));
  });

  test('Extension should activate', async () => {
    const extension = vscode.extensions.getExtension('kuxala.commit-copilot');
    assert.ok(extension);
    await extension.activate();
    assert.strictEqual(extension.isActive, true);
  });

  test('Configuration should have default values', () => {
    const config = vscode.workspace.getConfiguration('commitCopilot');
    assert.strictEqual(config.get('enable'), true);
    assert.strictEqual(config.get('commitStyle'), 'conventional');
    assert.strictEqual(config.get('maxLength'), 50);
  });

  test('Clear cache command should be registered', async () => {
    const commands = await vscode.commands.getCommands();
    assert.ok(commands.includes('commitCopilot.clearCache'));
  });
});
