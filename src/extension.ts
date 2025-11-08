import * as vscode from 'vscode';
import { CommitMessageCompletionProvider } from './completionProvider';

let completionProvider: CommitMessageCompletionProvider | null = null;
let disposable: vscode.Disposable | null = null;

export function activate(context: vscode.ExtensionContext) {
  console.log('Commit Copilot extension is now active');

  registerCompletionProvider(context);

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('commitCopilot.enable')) {
        const config = vscode.workspace.getConfiguration('commitCopilot');
        const enabled = config.get<boolean>('enable', true);

        if (enabled && !disposable) {
          registerCompletionProvider(context);
        } else if (!enabled && disposable) {
          unregisterCompletionProvider();
        }
      }
    })
  );

  const clearCacheCommand = vscode.commands.registerCommand(
    'commitCopilot.clearCache',
    () => {
      if (completionProvider) {
        completionProvider.clearCache();
        vscode.window.showInformationMessage('Commit Copilot cache cleared');
      }
    }
  );

  context.subscriptions.push(clearCacheCommand);
}

function registerCompletionProvider(context: vscode.ExtensionContext) {
  const config = vscode.workspace.getConfiguration('commitCopilot');
  const enabled = config.get<boolean>('enable', true);

  if (!enabled) {
    return;
  }

  if (disposable) {
    return;
  }

  completionProvider = new CommitMessageCompletionProvider();

  disposable = vscode.languages.registerInlineCompletionItemProvider(
    { language: 'git-commit' },
    completionProvider
  );

  context.subscriptions.push(disposable);

  console.log('Commit Copilot completion provider registered');
}

function unregisterCompletionProvider() {
  if (disposable) {
    disposable.dispose();
    disposable = null;
  }
  completionProvider = null;
  console.log('Commit Copilot completion provider unregistered');
}

export function deactivate() {
  unregisterCompletionProvider();
}
