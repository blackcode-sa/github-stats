# GitHub Stats 🚀

Generate beautiful GitHub statistics for your repositories - analyze commits locally or via GitHub API. Perfect for creating your end-of-year developer review!

## Features

- 📊 **Two Analysis Modes**:
  - **Local Mode**: Analyze commits in your current git repository
  - **API Mode**: Analyze all your GitHub repositories using the GitHub API

- 📅 **Flexible Time Periods**:
  - Year: `2025`
  - Month: `2025-01`
  - Date Range: `2025-01-01:2025-12-31`

- 📈 **Comprehensive Statistics**:
  - Total commits, lines added/removed
  - Monthly and daily activity patterns
  - Most active days and contributors
  - Top changed files
  - Beautiful console output with colors

- 💾 **JSON Export**: Save detailed statistics to JSON files

## Installation

### Option 1: Clone and Install

```bash
git clone <your-repo-url>
cd github-stats
npm install
```

### Option 2: Use as CLI Tool (after cloning)

```bash
npm install -g .
```

Then run `github-stats` from anywhere!

## Quick Start

### Local Mode - Analyze Current Repository

```bash
# Analyze current year (default)
npm start local

# Analyze specific year
npm start local -- --period 2024

# Analyze specific month
npm start local -- --period 2024-12

# Analyze date range
npm start local -- --period 2024-01-01:2024-06-30

# Custom output file
npm start local -- --output my-stats.json
```

Or if installed globally:

```bash
github-stats local --period 2024
```

### API Mode - Analyze All GitHub Repositories

First, create a GitHub Personal Access Token:

1. Go to https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Select scopes: `repo` (full control of private repositories) and `read:user`
4. Copy the token

**You can use the token in two ways:**

#### Option 1: Command Line (Recommended for one-time use)

```bash
# Pass token and username directly
npm start api -- --token YOUR_TOKEN --username your-username

# With custom period
npm start api -- --token YOUR_TOKEN --username your-username --period 2024

# With custom output
npm start api -- --token YOUR_TOKEN --username your-username --output my-api-stats.json
```

#### Option 2: Environment Variables (Recommended for repeated use)

**Using .env file:**

1. Copy `.env.example` to `.env`:
   ```bash
   # Windows PowerShell
   Copy-Item .env.example .env
   
   # Linux/Mac
   cp .env.example .env
   ```

2. Edit `.env` and add your actual token and username:
   ```
   GITHUB_TOKEN=your_actual_token_here
   GITHUB_USERNAME=your_username_here
   ```

3. **Note:** This tool reads environment variables from your shell. To use a `.env` file, you'll need to manually load it or use a tool like `dotenv-cli`.

**Or set environment variables directly in your shell:**

```bash
# Windows PowerShell
$env:GITHUB_TOKEN="your_token"
$env:GITHUB_USERNAME="your_username"

# Windows CMD
set GITHUB_TOKEN=your_token
set GITHUB_USERNAME=your_username

# Linux/Mac
export GITHUB_TOKEN=your_token
export GITHUB_USERNAME=your_username

# Then run without flags
npm start api

# Or with custom period
npm start api -- --period 2024
```

**Note:** The tool reads environment variables directly from your shell. If you want to use a `.env` file, you'll need to load it manually or use a tool like `dotenv-cli`.

**Note:** If you set environment variables, you don't need to pass `--token` and `--username` flags. The tool will automatically use the environment variables if flags are not provided.

#### If installed globally:

```bash
# With flags
github-stats api --token YOUR_TOKEN --username your-username --period 2024

# With env vars set
github-stats api --period 2024
```

## Usage Examples

### Example 1: Yearly Review for 2024

```bash
# Local repository stats
github-stats local --period 2024

# All GitHub repositories stats
github-stats api --token YOUR_TOKEN --username your-username --period 2024
```

### Example 2: Monthly Stats

```bash
# December 2024 stats
github-stats local --period 2024-12
```

### Example 3: Custom Date Range

```bash
# Q1 2024 stats
github-stats local --period 2024-01-01:2024-03-31
```

## Output

### Console Output

Both modes display beautiful, colorized statistics in your terminal:

- Summary statistics (commits, lines added/removed, files changed)
- Monthly activity charts
- Day of week patterns
- Most active days
- Contributors
- Top changed files

### JSON Files

Detailed statistics are saved to JSON files:

- **Local mode**: `github-stats-{period}.json`
- **API mode**: `github-api-stats-{period}.json`

Example JSON structure:

```json
{
  "mode": "local",
  "period": {
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-12-31T23:59:59Z"
  },
  "summary": {
    "totalCommits": 245,
    "totalInsertions": 45230,
    "totalDeletions": 12450,
    "netLines": 32780,
    "totalFilesChanged": 1234
  },
  "monthlyActivity": { ... },
  "dayOfWeekActivity": { ... },
  "mostActiveDays": [ ... ],
  "authors": { ... },
  "topFiles": [ ... ]
}
```

## Command Reference

### Local Mode

```bash
github-stats local [options]

Options:
  -p, --period <period>    Time period (YYYY, YYYY-MM, or YYYY-MM-DD:YYYY-MM-DD)
  -o, --output <path>      Output file path (JSON)
  -h, --help               Display help
```

### API Mode

```bash
github-stats api [options]

Options:
  -t, --token <token>      GitHub Personal Access Token (or set GITHUB_TOKEN)
  -u, --username <username> GitHub username (or set GITHUB_USERNAME)
  -p, --period <period>    Time period (YYYY, YYYY-MM, or YYYY-MM-DD:YYYY-MM-DD)
  -o, --output <path>      Output file path (JSON)
  -h, --help               Display help
```

## Requirements

- **Node.js** >= 14.0.0
- **Git** (for local mode)
- **GitHub Personal Access Token** (for API mode)

## Time Period Formats

The `--period` option accepts three formats:

1. **Year**: `2024` → January 1 - December 31, 2024
2. **Month**: `2024-12` → December 1 - December 31, 2024
3. **Date Range**: `2024-01-01:2024-06-30` → January 1 - June 30, 2024

If no period is specified, the current year is used.

## Troubleshooting

### "Not a git repository" error

- Make sure you're running the script from a git repository root
- Check that `.git` directory exists

### GitHub API errors

- Verify your token has correct scopes (`repo`, `read:user`)
- Check that your token hasn't expired
- Ensure you have internet connection
- Rate limits: GitHub allows 5000 requests/hour for authenticated users

### No commits found

- Check that you have commits in the specified period
- Verify the date range is correct
- For API mode, ensure you're using the correct username

### Permission errors

- Make sure you have read access to the repository (local mode)
- Verify your GitHub token has `repo` scope (API mode)

## Contributing

Contributions are welcome! Feel free to:

- Report bugs
- Suggest new features
- Submit pull requests

## License

MIT

## Acknowledgments

Created as an end-of-year gift for developers who want to reflect on their coding journey! 🎉

---

**Made with ❤️ for the developer community**

