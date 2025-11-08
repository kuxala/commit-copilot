export interface SummarizerOptions {
  style: 'conventional' | 'plain';
  maxLength: number;
}

interface FileChange {
  path: string;
  additions: number;
  deletions: number;
  isNew: boolean;
  isDeleted: boolean;
  isRenamed: boolean;
}

interface DiffAnalysis {
  files: FileChange[];
  totalAdditions: number;
  totalDeletions: number;
  changedFunctions: string[];
  commitType: string;
}

/**
 * Analyzes a git diff and generates a concise commit message
 * @param diff - The git diff output
 * @param options - Summarization options
 * @returns A concise commit message
 */
export function summarizeDiff(diff: string, options: SummarizerOptions): string {
  if (!diff || diff.trim().length === 0) {
    return '';
  }

  const analysis = analyzeDiff(diff);
  const commitType = determineCommitType(analysis);
  const message = generateMessage(analysis, commitType, options);

  return message;
}

/**
 * Analyzes the diff to extract meaningful information
 */
function analyzeDiff(diff: string): DiffAnalysis {
  const files: FileChange[] = [];
  const changedFunctions: string[] = [];
  let totalAdditions = 0;
  let totalDeletions = 0;

  const fileBlocks = diff.split(/^diff --git /m).filter(block => block.trim());

  for (const block of fileBlocks) {
    const lines = block.split('\n');

    const filePathMatch = block.match(/^a\/(.+?) b\/(.+?)$/m);
    if (!filePathMatch) {
      continue;
    }

    const oldPath = filePathMatch[1];
    const newPath = filePathMatch[2];
    const isNew = block.includes('new file mode');
    const isDeleted = block.includes('deleted file mode');
    const isRenamed = oldPath !== newPath;

    let additions = 0;
    let deletions = 0;

    for (const line of lines) {
      if (line.startsWith('+') && !line.startsWith('+++')) {
        additions++;
        totalAdditions++;

        const funcMatch = line.match(/^\+\s*(?:function|const|let|var|class|export|async)\s+(\w+)/);
        if (funcMatch && !changedFunctions.includes(funcMatch[1])) {
          changedFunctions.push(funcMatch[1]);
        }
      } else if (line.startsWith('-') && !line.startsWith('---')) {
        deletions++;
        totalDeletions++;
      }
    }

    files.push({
      path: isDeleted ? oldPath : newPath,
      additions,
      deletions,
      isNew,
      isDeleted,
      isRenamed,
    });
  }

  return {
    files,
    totalAdditions,
    totalDeletions,
    changedFunctions,
    commitType: '',
  };
}

/**
 * Determines the commit type based on the analysis
 */
function determineCommitType(analysis: DiffAnalysis): string {
  const { files, totalAdditions, totalDeletions } = analysis;

  const hasNewFiles = files.some(f => f.isNew);
  const hasDeletedFiles = files.some(f => f.isDeleted);
  const hasTestFiles = files.some(f => f.path.includes('test') || f.path.includes('spec'));
  const hasConfigFiles = files.some(f =>
    f.path.includes('config') ||
    f.path.endsWith('.json') ||
    f.path.endsWith('.yml') ||
    f.path.endsWith('.yaml')
  );
  const hasDocFiles = files.some(f =>
    f.path.endsWith('.md') ||
    f.path.includes('README') ||
    f.path.includes('docs/')
  );

  if (hasDocFiles && files.length === 1) {
    return 'docs';
  }

  if (hasTestFiles && files.every(f => f.path.includes('test') || f.path.includes('spec'))) {
    return 'test';
  }

  if (hasConfigFiles && !hasNewFiles && files.length <= 2) {
    return 'chore';
  }

  if (hasDeletedFiles && !hasNewFiles) {
    return 'refactor';
  }

  if (hasNewFiles && totalAdditions > totalDeletions * 3) {
    return 'feat';
  }

  if (totalDeletions > totalAdditions) {
    return 'refactor';
  }

  if (files.some(f => f.path.includes('fix') || f.path.includes('bug'))) {
    return 'fix';
  }

  const ratio = totalAdditions / (totalDeletions + 1);
  if (ratio > 2) {
    return 'feat';
  } else if (ratio < 0.5) {
    return 'refactor';
  } else {
    return 'fix';
  }
}

/**
 * Generates a commit message based on the analysis
 */
function generateMessage(
  analysis: DiffAnalysis,
  commitType: string,
  options: SummarizerOptions
): string {
  const { files, changedFunctions } = analysis;

  if (files.length === 0) {
    return '';
  }

  const scope = determineScope(files);
  const action = determineAction(analysis, commitType);
  const subject = determineSubject(files, changedFunctions);

  let message = '';

  if (options.style === 'conventional') {
    message = scope
      ? `${commitType}(${scope}): ${action} ${subject}`
      : `${commitType}: ${action} ${subject}`;
  } else {
    message = `${capitalizeFirst(action)} ${subject}`;
  }

  const words = message.split(/\s+/);
  if (words.length > options.maxLength) {
    message = words.slice(0, options.maxLength).join(' ') + '...';
  }

  return message;
}

/**
 * Determines the scope based on file paths
 */
function determineScope(files: FileChange[]): string {
  if (files.length === 1) {
    const path = files[0].path;
    const parts = path.split('/');

    if (parts.length > 1) {
      const dir = parts[parts.length - 2];
      if (dir !== 'src' && dir !== 'lib') {
        return dir;
      }
    }

    const fileName = parts[parts.length - 1];
    const baseName = fileName.split('.')[0];
    return baseName;
  }

  const commonDir = findCommonDirectory(files.map(f => f.path));
  if (commonDir && commonDir !== 'src' && commonDir !== 'lib') {
    return commonDir;
  }

  return '';
}

/**
 * Finds common directory among file paths
 */
function findCommonDirectory(paths: string[]): string {
  if (paths.length === 0) {
    return '';
  }

  const pathParts = paths.map(p => p.split('/'));
  const minLength = Math.min(...pathParts.map(p => p.length));

  for (let i = 0; i < minLength - 1; i++) {
    const dir = pathParts[0][i];
    if (!pathParts.every(parts => parts[i] === dir)) {
      return i > 0 ? pathParts[0][i - 1] : '';
    }
  }

  return pathParts[0][0];
}

/**
 * Determines the action verb
 */
function determineAction(analysis: DiffAnalysis, commitType: string): string {
  const { files } = analysis;
  const hasNewFiles = files.some(f => f.isNew);
  const hasDeletedFiles = files.some(f => f.isDeleted);
  const hasRenamedFiles = files.some(f => f.isRenamed);

  if (hasNewFiles && !hasDeletedFiles) {
    return 'add';
  }

  if (hasDeletedFiles && !hasNewFiles) {
    return 'remove';
  }

  if (hasRenamedFiles) {
    return 'rename';
  }

  switch (commitType) {
    case 'feat':
      return 'add';
    case 'fix':
      return 'fix';
    case 'refactor':
      return 'refactor';
    case 'docs':
      return 'update';
    case 'test':
      return 'add';
    case 'chore':
      return 'update';
    default:
      return 'update';
  }
}

/**
 * Determines the subject of the commit
 */
function determineSubject(files: FileChange[], changedFunctions: string[]): string {
  if (files.length === 1) {
    const file = files[0];
    const fileName = file.path.split('/').pop() || file.path;
    const baseName = fileName.split('.')[0];

    if (changedFunctions.length > 0) {
      return `${changedFunctions[0]} in ${baseName}`;
    }

    return baseName.replace(/[-_]/g, ' ');
  }

  if (files.length <= 3) {
    const fileNames = files
      .map(f => {
        const name = f.path.split('/').pop() || f.path;
        return name.split('.')[0];
      })
      .join(', ');
    return fileNames.replace(/[-_]/g, ' ');
  }

  const commonDir = findCommonDirectory(files.map(f => f.path));
  if (commonDir) {
    return `${files.length} files in ${commonDir}`;
  }

  return `${files.length} files`;
}

/**
 * Capitalizes the first letter of a string
 */
function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
