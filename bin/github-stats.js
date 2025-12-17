#!/usr/bin/env node

/**
 * GitHub Stats CLI
 * Generate beautiful GitHub statistics for your repositories
 */

const { Command } = require('commander');
const { parseTimePeriod, getPeriodDescription } = require('../lib/utils/dateParser');
const { generateLocalGitStats } = require('../lib/modes/localGit');
const { generateGitHubApiStats } = require('../lib/modes/githubApi');
const path = require('path');
const colors = require('../lib/utils/colors');

const program = new Command();

program
  .name('github-stats')
  .description('Generate beautiful GitHub statistics for your repositories')
  .version('1.0.0');

// Local mode command
program
  .command('local')
  .description('Analyze commits in the current git repository')
  .option('-p, --period <period>', 'Time period (YYYY, YYYY-MM, or YYYY-MM-DD:YYYY-MM-DD). Default: current year')
  .option('-o, --output <path>', 'Output file path (JSON). Default: github-stats-{period}.json')
  .action(async (options) => {
    try {
      const { start, end } = parseTimePeriod(options.period);
      const periodDesc = getPeriodDescription(options.period);
      
      // Generate output filename if not provided
      let outputPath = options.output;
      if (!outputPath) {
        const period = options.period || new Date().getFullYear().toString();
        const safePeriod = period.replace(/:/g, '-to-').replace(/-/g, '');
        outputPath = path.join(process.cwd(), `github-stats-${safePeriod}.json`);
      }

      await generateLocalGitStats(start, end, periodDesc, outputPath);
    } catch (error) {
      console.error(`${colors.red}Error:${colors.reset}`, error.message);
      process.exit(1);
    }
  });

// API mode command
program
  .command('api')
  .description('Analyze all repositories using GitHub API')
  .option('-t, --token <token>', 'GitHub Personal Access Token (or set GITHUB_TOKEN env var)')
  .option('-u, --username <username>', 'GitHub username (or set GITHUB_USERNAME env var)')
  .option('-p, --period <period>', 'Time period (YYYY, YYYY-MM, or YYYY-MM-DD:YYYY-MM-DD). Default: current year')
  .option('-o, --output <path>', 'Output file path (JSON). Default: github-api-stats-{period}.json')
  .action(async (options) => {
    try {
      const token = options.token || process.env.GITHUB_TOKEN;
      const username = options.username || process.env.GITHUB_USERNAME;

      if (!token) {
        console.error(`${colors.red}Error:${colors.reset} GitHub token is required`);
        console.error('Set GITHUB_TOKEN environment variable or use --token option');
        console.error('Create a token at: https://github.com/settings/tokens');
        process.exit(1);
      }

      if (!username) {
        console.error(`${colors.red}Error:${colors.reset} GitHub username is required`);
        console.error('Set GITHUB_USERNAME environment variable or use --username option');
        process.exit(1);
      }

      const { start, end } = parseTimePeriod(options.period);
      const periodDesc = getPeriodDescription(options.period);
      
      // Generate output filename if not provided
      let outputPath = options.output;
      if (!outputPath) {
        const period = options.period || new Date().getFullYear().toString();
        const safePeriod = period.replace(/:/g, '-to-').replace(/-/g, '');
        outputPath = path.join(process.cwd(), `github-api-stats-${safePeriod}.json`);
      }

      await generateGitHubApiStats(token, username, start, end, periodDesc, outputPath);
    } catch (error) {
      console.error(`${colors.red}Error:${colors.reset}`, error.message);
      process.exit(1);
    }
  });

// Default command (show help)
if (process.argv.length === 2) {
  program.help();
}

program.parse(process.argv);

