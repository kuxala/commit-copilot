import { exec } from 'child_process';
import { promisify } from 'util';
import * as vscode from 'vscode';

const execAsync = promisify(exec);

export interface GitDiffResult {
  diff: string;
  hasChanges: boolean;
}

/**
 * Retrieves the staged diff from Git
 * @param workspaceRoot - The root directory of the workspace
 * @returns GitDiffResult containing the diff and whether there are changes
 */
export async function getStagedDiff(workspaceRoot: string): Promise<GitDiffResult> {
  try {
    const { stdout, stderr } = await execAsync('git diff --cached', {
      cwd: workspaceRoot,
      maxBuffer: 1024 * 1024 * 10,
    });

    if (stderr && !stderr.includes('warning')) {
      console.warn('Git diff warning:', stderr);
    }

    const diff = stdout.trim();
    return {
      diff,
      hasChanges: diff.length > 0,
    };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('not a git repository')) {
        return { diff: '', hasChanges: false };
      }
      console.error('Error executing git diff:', error.message);
    }
    return { diff: '', hasChanges: false };
  }
}

/**
 * Gets the workspace root directory
 * @returns The workspace root path or undefined if not available
 */
export function getWorkspaceRoot(): string | undefined {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return undefined;
  }
  return workspaceFolders[0].uri.fsPath;
}
