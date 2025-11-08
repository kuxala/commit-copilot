# Git Whisperer (Commit Copilot)

Intelligent autocomplete suggestions for Git commit messages directly inside VS Code's Source Control panel.

## Features

Git Whisperer provides seamless, Copilot-like inline autocomplete for commit messages by analyzing your staged changes in real-time.

- **Automatic Suggestions**: Get contextual commit message suggestions as you type
- **Smart Analysis**: Analyzes staged diffs to understand what changed
- **Conventional Commits**: Supports both Conventional Commits format and plain English
- **Low Latency**: Suggestions appear within ~1 second
- **Non-intrusive**: Ghost text appears inline, accept with Tab or Enter
- **Configurable**: Customize commit style, length, and enable/disable the feature

## How It Works

1. Stage your changes in Git
2. Focus the commit message input in VS Code's Source Control panel
3. Git Whisperer automatically analyzes your staged changes
4. Inline suggestions appear as ghost text
5. Press Tab or Enter to accept, or keep typing to ignore

## Configuration

Configure Git Whisperer through VS Code settings:

- `commitCopilot.enable`: Enable/disable the extension (default: `true`)
- `commitCopilot.commitStyle`: Choose between `conventional` or `plain` style (default: `conventional`)
- `commitCopilot.maxLength`: Maximum length of suggestions in words (default: `50`)

## Commands

- `Commit Copilot: Clear Cache` - Clear the suggestion cache

## Requirements

- VS Code 1.75.0 or higher
- Git installed and available in PATH

## Installation

### From Source

1. Clone this repository
2. Run `npm install`
3. Run `npm run compile`
4. Press F5 to open a new VS Code window with the extension loaded

## Development

```bash
# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Watch mode for development
npm run watch

# Run tests
npm test

# Lint code
npm run lint
```

## Architecture

The extension is built with a modular architecture:

- **`extension.ts`**: Main entry point, registers the completion provider
- **`completionProvider.ts`**: Implements VS Code's InlineCompletionItemProvider
- **`git.ts`**: Handles Git operations (executing `git diff --cached`)
- **`summarizer.ts`**: Analyzes diffs and generates commit messages

## How It Generates Suggestions

1. Executes `git diff --cached` to get staged changes
2. Parses the diff to identify:
   - Files changed (added, modified, deleted)
   - Number of additions/deletions
   - Changed functions and code patterns
3. Determines commit type (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`)
4. Generates a concise message in imperative tone
5. Formats according to selected style (Conventional Commits or plain)

## Examples

**Conventional Commits Style:**
- `feat(auth): add user login validation`
- `fix(api): resolve null pointer in user service`
- `docs: update installation instructions`

**Plain Style:**
- `Add user login validation`
- `Fix null pointer in user service`
- `Update installation instructions`

## Privacy & Security

- All processing is done locally
- No code or data is sent to external servers
- Git diffs are analyzed only when you focus the commit input
- Cache is stored in memory only (cleared on extension reload)

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## Acknowledgments

Inspired by GitHub Copilot's inline suggestion UX, focused specifically on making commit messages better.
