import * as vscode from 'vscode';
import { getStagedDiff, getWorkspaceRoot } from './git';
import { summarizeDiff, SummarizerOptions } from './summarizer';

export class CommitMessageCompletionProvider implements vscode.InlineCompletionItemProvider {
  private lastDiff: string = '';
  private lastSuggestion: string = '';
  private cache: Map<string, { suggestion: string; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 5000;

  async provideInlineCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
    context: vscode.InlineCompletionContext,
    token: vscode.CancellationToken
  ): Promise<vscode.InlineCompletionItem[] | vscode.InlineCompletionList | null | undefined> {
    const workspaceRoot = getWorkspaceRoot();
    if (!workspaceRoot) {
      return null;
    }

    const currentLine = document.lineAt(position.line).text;
    const textBeforeCursor = currentLine.substring(0, position.character);

    if (textBeforeCursor.trim().length > 0 && textBeforeCursor.trim().length < 5) {
      return null;
    }

    try {
      const config = vscode.workspace.getConfiguration('commitCopilot');
      const style = config.get<'conventional' | 'plain'>('commitStyle', 'conventional');
      const maxLength = config.get<number>('maxLength', 50);

      const options: SummarizerOptions = {
        style,
        maxLength,
      };

      const diffResult = await getStagedDiff(workspaceRoot);

      if (!diffResult.hasChanges) {
        return null;
      }

      const cacheKey = this.getCacheKey(diffResult.diff, options);
      const cached = this.cache.get(cacheKey);

      if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
        return this.createCompletionItem(cached.suggestion, textBeforeCursor, position);
      }

      if (token.isCancellationRequested) {
        return null;
      }

      const suggestion = summarizeDiff(diffResult.diff, options);

      if (!suggestion || suggestion.trim().length === 0) {
        return null;
      }

      this.cache.set(cacheKey, { suggestion, timestamp: Date.now() });
      this.lastDiff = diffResult.diff;
      this.lastSuggestion = suggestion;

      return this.createCompletionItem(suggestion, textBeforeCursor, position);
    } catch (error) {
      console.error('Error providing inline completion:', error);
      return null;
    }
  }

  private createCompletionItem(
    suggestion: string,
    textBeforeCursor: string,
    position: vscode.Position
  ): vscode.InlineCompletionItem[] {
    if (textBeforeCursor.trim().length === 0) {
      return [
        new vscode.InlineCompletionItem(
          suggestion,
          new vscode.Range(position, position)
        ),
      ];
    }

    if (suggestion.toLowerCase().startsWith(textBeforeCursor.toLowerCase().trim())) {
      const remainingText = suggestion.substring(textBeforeCursor.trim().length);
      return [
        new vscode.InlineCompletionItem(
          remainingText,
          new vscode.Range(position, position)
        ),
      ];
    }

    const words = suggestion.split(/\s+/);
    const typedWords = textBeforeCursor.trim().split(/\s+/);

    if (typedWords.length > 0) {
      const lastTypedWord = typedWords[typedWords.length - 1].toLowerCase();
      const matchingIndex = words.findIndex(word =>
        word.toLowerCase().startsWith(lastTypedWord)
      );

      if (matchingIndex !== -1) {
        const remainingWords = words.slice(matchingIndex);
        const firstWord = remainingWords[0];
        const completion = firstWord.substring(lastTypedWord.length) +
          (remainingWords.length > 1 ? ' ' + remainingWords.slice(1).join(' ') : '');

        return [
          new vscode.InlineCompletionItem(
            completion,
            new vscode.Range(position, position)
          ),
        ];
      }
    }

    return [
      new vscode.InlineCompletionItem(
        ' ' + suggestion,
        new vscode.Range(position, position)
      ),
    ];
  }

  private getCacheKey(diff: string, options: SummarizerOptions): string {
    const diffHash = this.simpleHash(diff);
    return `${diffHash}-${options.style}-${options.maxLength}`;
  }

  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }

  public clearCache(): void {
    this.cache.clear();
  }
}
