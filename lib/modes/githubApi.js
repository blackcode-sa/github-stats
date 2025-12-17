/**
 * GitHub API Analyzer
 * Analyzes all repositories using GitHub API
 */

const https = require('https');
const fs = require('fs');
const colors = require('../utils/colors');

/**
 * Make GitHub API request
 * @param {string} path - API path
 * @param {string} token - GitHub token
 * @param {boolean} followRedirects - Whether to follow redirects
 * @returns {Promise<any>} - API response
 */
function githubRequest(path, token, followRedirects = true) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.github.com',
      path: path,
      method: 'GET',
      headers: {
        'Authorization': `token ${token}`,
        'User-Agent': 'GitHub-Stats-Generator',
        'Accept': 'application/vnd.github.v3+json',
      },
    };

    https.get(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            resolve(data);
          }
        } else if (res.statusCode === 202 && followRedirects) {
          // Stats are being calculated, wait and retry
          setTimeout(() => {
            githubRequest(path, token, false).then(resolve).catch(reject);
          }, 2000);
        } else if (res.statusCode === 404) {
          resolve(null);
        } else {
          reject(new Error(`GitHub API error: ${res.statusCode} - ${data.substring(0, 200)}`));
        }
      });
    }).on('error', reject);
  });
}

/**
 * Get all repositories for user
 * @param {string} token - GitHub token
 * @returns {Promise<Array>} - Array of repositories
 */
async function getAllRepositories(token) {
  const repos = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    try {
      const data = await githubRequest(`/user/repos?per_page=100&page=${page}&sort=updated`, token);
      if (Array.isArray(data) && data.length > 0) {
        repos.push(...data);
        page++;
      } else {
        hasMore = false;
      }
    } catch (error) {
      console.error(`Error fetching repos page ${page}:`, error.message);
      hasMore = false;
    }
  }

  return repos;
}

/**
 * Get all commits for a repository with pagination
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @param {string} token - GitHub token
 * @param {string} username - GitHub username
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @returns {Promise<Array>} - Array of commits
 */
async function getAllCommits(owner, repo, token, username, startDate, endDate) {
  const commits = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    try {
      const data = await githubRequest(
        `/repos/${owner}/${repo}/commits?since=${startDate}&until=${endDate}&author=${username}&per_page=100&page=${page}`,
        token
      );
      if (Array.isArray(data) && data.length > 0) {
        commits.push(...data);
        page++;
        if (data.length < 100) hasMore = false;
      } else {
        hasMore = false;
      }
    } catch (error) {
      hasMore = false;
    }
  }

  return commits;
}

/**
 * Get commit stats from individual commits
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @param {string} commitSha - Commit SHA
 * @param {string} token - GitHub token
 * @returns {Promise<Object>} - Commit stats
 */
async function getCommitStats(owner, repo, commitSha, token) {
  try {
    const commit = await githubRequest(`/repos/${owner}/${repo}/commits/${commitSha}`, token);
    if (!commit || !commit.stats) return { additions: 0, deletions: 0 };
    return {
      additions: commit.stats.additions || 0,
      deletions: commit.stats.deletions || 0,
    };
  } catch (error) {
    return { additions: 0, deletions: 0 };
  }
}

/**
 * Get repository statistics using commits API
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @param {string} token - GitHub token
 * @param {string} username - GitHub username
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @returns {Promise<Object|null>} - Repository stats
 */
async function getRepositoryStats(owner, repo, token, username, startDate, endDate) {
  try {
    const commits = await getAllCommits(owner, repo, token, username, startDate, endDate);
    
    if (commits.length === 0) return null;

    // Get stats from commits (sample first 50 for performance)
    let totalAdditions = 0;
    let totalDeletions = 0;
    const sampleSize = Math.min(commits.length, 50);
    
    for (let i = 0; i < sampleSize; i++) {
      const stats = await getCommitStats(owner, repo, commits[i].sha, token);
      totalAdditions += stats.additions;
      totalDeletions += stats.deletions;
    }

    // Extrapolate if we sampled
    if (commits.length > sampleSize) {
      const avgAdditions = totalAdditions / sampleSize;
      const avgDeletions = totalDeletions / sampleSize;
      totalAdditions = Math.round(avgAdditions * commits.length);
      totalDeletions = Math.round(avgDeletions * commits.length);
    }

    return {
      repo: `${owner}/${repo}`,
      commits: commits.length,
      additions: totalAdditions,
      deletions: totalDeletions,
      netLines: totalAdditions - totalDeletions,
    };
  } catch (error) {
    // Fallback: just count commits
    try {
      const commits = await getAllCommits(owner, repo, token, username, startDate, endDate);
      if (commits.length === 0) return null;
      return {
        repo: `${owner}/${repo}`,
        commits: commits.length,
        additions: 0,
        deletions: 0,
        netLines: 0,
      };
    } catch (e) {
      return null;
    }
  }
}

/**
 * Display GitHub API report
 * @param {Object} data - Report data
 * @param {string} periodDesc - Period description
 */
function displayReport(data, periodDesc) {
  const { username, summary, repositories } = data;

  console.log(`${colors.bright}${colors.cyan}
╔══════════════════════════════════════════════════════════════╗
║              GitHub Stats - API Mode                        ║
╚══════════════════════════════════════════════════════════════╝
${colors.reset}`);

  console.log(`${colors.yellow}Username:${colors.reset} ${username}`);
  console.log(`${colors.yellow}Period:${colors.reset} ${periodDesc}\n`);

  console.log(`${colors.bright}${colors.green}══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bright}${colors.green}                    SUMMARY STATISTICS${colors.reset}`);
  console.log(`${colors.bright}${colors.green}══════════════════════════════════════════════════════════════${colors.reset}\n`);

  console.log(`${colors.bright}Total Repositories:${colors.reset} ${colors.magenta}${repositories.length}${colors.reset}`);
  console.log(`${colors.bright}Total Commits:${colors.reset} ${colors.magenta}${summary.commits.toLocaleString()}${colors.reset}`);
  console.log(`${colors.bright}Total Lines Added:${colors.reset} ${colors.green}+${summary.additions.toLocaleString()}${colors.reset}`);
  console.log(`${colors.bright}Total Lines Removed:${colors.reset} ${colors.red}-${summary.deletions.toLocaleString()}${colors.reset}`);
  console.log(`${colors.bright}Net Lines Changed:${colors.reset} ${colors.cyan}${summary.netLines > 0 ? '+' : ''}${summary.netLines.toLocaleString()}${colors.reset}\n`);

  if (repositories.length > 0) {
    console.log(`${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}              TOP 20 REPOSITORIES BY COMMITS${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}\n`);

    repositories.slice(0, 20).forEach((stat, index) => {
      console.log(`${(index + 1).toString().padStart(2)}. ${stat.repo.padEnd(40)} ` +
        `${colors.magenta}${stat.commits.toString().padStart(5)}${colors.reset} commits ` +
        `${colors.green}+${stat.additions.toLocaleString()}${colors.reset} ` +
        `${colors.red}-${stat.deletions.toLocaleString()}${colors.reset}`);
    });
  }

  console.log(`\n${colors.bright}${colors.green}══════════════════════════════════════════════════════════════${colors.reset}\n`);
}

/**
 * Generate GitHub API statistics
 * @param {string} token - GitHub token
 * @param {string} username - GitHub username
 * @param {string} startDate - Start date (ISO format)
 * @param {string} endDate - End date (ISO format)
 * @param {string} periodDesc - Period description
 * @param {string} outputPath - Optional output file path
 * @returns {Promise<Object>} - Report data
 */
async function generateGitHubApiStats(token, username, startDate, endDate, periodDesc, outputPath) {
  console.log(`\n${colors.cyan}Fetching GitHub API data for ${username}...${colors.reset}\n`);

  const repos = await getAllRepositories(token);
  console.log(`Found ${repos.length} repositories\n`);

  const stats = [];
  let processed = 0;

  for (const repo of repos) {
    if (repo.fork) continue; // Skip forks

    process.stdout.write(`\rProcessing ${++processed}/${repos.length}: ${repo.full_name}...`);
    
    const repoStats = await getRepositoryStats(repo.owner.login, repo.name, token, username, startDate, endDate);
    if (repoStats && repoStats.commits > 0) {
      stats.push(repoStats);
    }

    // Rate limiting - GitHub allows 5000 requests/hour, but be nice
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log(`\rProcessed ${processed}/${repos.length} repositories\n`);

  // Sort by commits
  stats.sort((a, b) => b.commits - a.commits);

  // Calculate totals
  const totals = stats.reduce((acc, stat) => ({
    commits: acc.commits + stat.commits,
    additions: acc.additions + stat.additions,
    deletions: acc.deletions + stat.deletions,
    netLines: acc.netLines + stat.netLines,
  }), { commits: 0, additions: 0, deletions: 0, netLines: 0 });

  const reportData = {
    mode: 'api',
    period: { start: startDate, end: endDate },
    periodDescription: periodDesc,
    username,
    summary: totals,
    repositories: stats,
  };

  // Display report
  displayReport(reportData, periodDesc);

  // Save to file
  if (outputPath) {
    fs.writeFileSync(outputPath, JSON.stringify(reportData, null, 2));
    console.log(`${colors.green}✓${colors.reset} Report saved to: ${outputPath}`);
  }

  return reportData;
}

module.exports = {
  generateGitHubApiStats,
};

