/**
 * Local Git Repository Analyzer
 * Analyzes commits in the current git repository
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const colors = require('../utils/colors');

/**
 * Execute git command and return output
 * @param {string} cmd - Git command to execute
 * @returns {string} - Command output
 */
function gitCommand(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf-8', stdio: 'pipe' }).trim();
  } catch (error) {
    return '';
  }
}

/**
 * Get git repository root
 * @returns {string} - Repository root path
 */
function getGitRoot() {
  try {
    return gitCommand('git rev-parse --show-toplevel');
  } catch (error) {
    throw new Error('Not a git repository or git not found');
  }
}

/**
 * Get all commits for the specified time period
 * @param {string} startDate - Start date (ISO format)
 * @param {string} endDate - End date (ISO format)
 * @returns {Array} - Array of commit objects
 */
function getCommitsForPeriod(startDate, endDate) {
  const start = startDate.split('T')[0];
  const end = endDate.split('T')[0];
  const cmd = `git log --since="${start}" --until="${end}" --pretty=format:"%H|%an|%ae|%ad|%s" --date=iso`;
  const output = gitCommand(cmd);
  
  if (!output) return [];
  
  return output.split('\n').map(line => {
    const [hash, author, email, date, ...messageParts] = line.split('|');
    return {
      hash,
      author,
      email,
      date: new Date(date),
      message: messageParts.join('|'),
    };
  });
}

/**
 * Get commit statistics (lines added/removed)
 * @param {string} hash - Commit hash
 * @returns {{filesChanged: number, insertions: number, deletions: number}} - Commit stats
 */
function getCommitStats(hash) {
  const cmd = `git show --stat --format="" ${hash}`;
  const output = gitCommand(cmd);
  
  if (!output) return { filesChanged: 0, insertions: 0, deletions: 0 };
  
  const lines = output.split('\n').filter(line => line.trim());
  let filesChanged = 0;
  let insertions = 0;
  let deletions = 0;
  
  lines.forEach(line => {
    if (line.includes('file') && line.includes('changed')) {
      const match = line.match(/(\d+)\s+file/);
      if (match) filesChanged = parseInt(match[1]);
      
      const insMatch = line.match(/(\d+)\s+insertion/);
      if (insMatch) insertions = parseInt(insMatch[1]);
      
      const delMatch = line.match(/(\d+)\s+deletion/);
      if (delMatch) deletions = parseInt(delMatch[1]);
    }
  });
  
  return { filesChanged, insertions, deletions };
}

/**
 * Get commit activity by month
 * @param {Array} commits - Array of commit objects
 * @returns {Object} - Monthly activity stats
 */
function getMonthlyActivity(commits) {
  const monthly = {};
  
  commits.forEach(commit => {
    const month = commit.date.toLocaleString('default', { month: 'long' });
    if (!monthly[month]) {
      monthly[month] = { commits: 0, insertions: 0, deletions: 0 };
    }
    monthly[month].commits++;
  });
  
  return monthly;
}

/**
 * Get commit activity by day of week
 * @param {Array} commits - Array of commit objects
 * @returns {Object} - Day of week activity stats
 */
function getDayOfWeekActivity(commits) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayActivity = {};
  
  days.forEach(day => dayActivity[day] = 0);
  
  commits.forEach(commit => {
    const day = days[commit.date.getDay()];
    dayActivity[day]++;
  });
  
  return dayActivity;
}

/**
 * Get most active days
 * @param {Array} commits - Array of commit objects
 * @param {number} topN - Number of top days to return
 * @returns {Array} - Array of {date, count} objects
 */
function getMostActiveDays(commits, topN = 10) {
  const dayCounts = {};
  
  commits.forEach(commit => {
    const dateStr = commit.date.toISOString().split('T')[0];
    dayCounts[dateStr] = (dayCounts[dateStr] || 0) + 1;
  });
  
  return Object.entries(dayCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([date, count]) => ({ date, count }));
}

/**
 * Get author statistics
 * @param {Array} commits - Array of commit objects
 * @returns {Object} - Author stats
 */
function getAuthorStats(commits) {
  const authors = {};
  
  commits.forEach(commit => {
    if (!authors[commit.author]) {
      authors[commit.author] = {
        email: commit.email,
        commits: 0,
        insertions: 0,
        deletions: 0,
      };
    }
    authors[commit.author].commits++;
  });
  
  return authors;
}

/**
 * Get file statistics
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @returns {Array} - Array of {file, count} objects
 */
function getFileStats(startDate, endDate) {
  const start = startDate.split('T')[0];
  const end = endDate.split('T')[0];
  const cmd = `git log --since="${start}" --until="${end}" --pretty=format:"" --name-only --diff-filter=AM`;
  const output = gitCommand(cmd);
  
  if (!output) return [];
  
  const fileCounts = {};
  const lines = output.split('\n').filter(line => line.trim());
  
  lines.forEach(file => {
    if (file.trim()) {
      fileCounts[file] = (fileCounts[file] || 0) + 1;
    }
  });
  
  return Object.entries(fileCounts)
    .map(([file, count]) => ({ file, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);
}

/**
 * Generate detailed stats for all commits
 * @param {Array} commits - Array of commit objects
 * @returns {Promise<Object>} - Detailed statistics
 */
async function generateDetailedStats(commits) {
  console.log(`\n${colors.cyan}Analyzing ${commits.length} commits...${colors.reset}`);
  
  let totalInsertions = 0;
  let totalDeletions = 0;
  let totalFilesChanged = 0;
  let processed = 0;
  
  for (const commit of commits) {
    const stats = getCommitStats(commit.hash);
    totalInsertions += stats.insertions;
    totalDeletions += stats.deletions;
    totalFilesChanged += stats.filesChanged;
    
    processed++;
    if (processed % 10 === 0) {
      process.stdout.write(`\rProcessed ${processed}/${commits.length} commits...`);
    }
  }
  
  process.stdout.write(`\rProcessed ${commits.length}/${commits.length} commits...\n`);
  
  return {
    totalInsertions,
    totalDeletions,
    totalFilesChanged,
    netLines: totalInsertions - totalDeletions,
  };
}

/**
 * Display report in console
 * @param {Object} data - Report data
 * @param {string} periodDesc - Period description
 */
function displayReport(data, periodDesc) {
  const { commits, detailedStats, monthlyActivity, dayOfWeekActivity, mostActiveDays, authorStats, fileStats } = data;
  
  console.log(`${colors.bright}${colors.cyan}
╔══════════════════════════════════════════════════════════════╗
║              GitHub Stats - Local Repository                 ║
╚══════════════════════════════════════════════════════════════╝
${colors.reset}`);

  console.log(`${colors.yellow}Period:${colors.reset} ${periodDesc}\n`);

  console.log(`${colors.bright}${colors.green}══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bright}${colors.green}                    SUMMARY STATISTICS${colors.reset}`);
  console.log(`${colors.bright}${colors.green}══════════════════════════════════════════════════════════════${colors.reset}\n`);

  console.log(`${colors.bright}Total Commits:${colors.reset} ${colors.magenta}${commits.length}${colors.reset}`);
  console.log(`${colors.bright}Total Lines Added:${colors.reset} ${colors.green}+${detailedStats.totalInsertions.toLocaleString()}${colors.reset}`);
  console.log(`${colors.bright}Total Lines Removed:${colors.reset} ${colors.red}-${detailedStats.totalDeletions.toLocaleString()}${colors.reset}`);
  console.log(`${colors.bright}Net Lines Changed:${colors.reset} ${colors.cyan}${detailedStats.netLines > 0 ? '+' : ''}${detailedStats.netLines.toLocaleString()}${colors.reset}`);
  console.log(`${colors.bright}Total Files Changed:${colors.reset} ${colors.yellow}${detailedStats.totalFilesChanged}${colors.reset}`);

  // Monthly activity
  if (Object.keys(monthlyActivity).length > 0) {
    console.log(`\n${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}                  COMMITS BY MONTH${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}\n`);
    
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    const maxCommits = Math.max(...Object.values(monthlyActivity).map(m => m.commits || 1));
    months.forEach(month => {
      const count = monthlyActivity[month]?.commits || 0;
      if (maxCommits > 0) {
        const bar = '█'.repeat(Math.floor(count / maxCommits * 30));
        console.log(`${month.padEnd(12)} ${count.toString().padStart(4)} ${colors.green}${bar}${colors.reset}`);
      }
    });
  }

  // Day of week activity
  if (Object.keys(dayOfWeekActivity).length > 0) {
    console.log(`\n${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}                COMMITS BY DAY OF WEEK${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}\n`);
    
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const maxDayCommits = Math.max(...Object.values(dayOfWeekActivity));
    if (maxDayCommits > 0) {
      days.forEach(day => {
        const count = dayOfWeekActivity[day] || 0;
        const bar = '█'.repeat(Math.floor(count / maxDayCommits * 30));
        console.log(`${day.padEnd(12)} ${count.toString().padStart(4)} ${colors.cyan}${bar}${colors.reset}`);
      });
    }
  }

  // Most active days
  if (mostActiveDays.length > 0) {
    console.log(`\n${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}                    TOP 10 MOST ACTIVE DAYS${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}\n`);
    
    mostActiveDays.forEach((day, index) => {
      console.log(`${(index + 1).toString().padStart(2)}. ${day.date} - ${colors.magenta}${day.count}${colors.reset} commits`);
    });
  }

  // Author statistics
  if (Object.keys(authorStats).length > 0) {
    console.log(`\n${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}                    CONTRIBUTORS${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}\n`);
    
    const sortedAuthors = Object.entries(authorStats)
      .sort((a, b) => b[1].commits - a[1].commits);
    
    sortedAuthors.forEach(([author, stats], index) => {
      console.log(`${(index + 1).toString().padStart(2)}. ${author.padEnd(30)} ${colors.magenta}${stats.commits}${colors.reset} commits`);
    });
  }

  // Most changed files
  if (fileStats.length > 0) {
    console.log(`\n${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}                 TOP 10 MOST CHANGED FILES${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}══════════════════════════════════════════════════════════════${colors.reset}\n`);
    
    fileStats.slice(0, 10).forEach((file, index) => {
      console.log(`${(index + 1).toString().padStart(2)}. ${file.file.padEnd(50)} ${colors.yellow}${file.count}${colors.reset} changes`);
    });
  }

  console.log(`\n${colors.bright}${colors.green}══════════════════════════════════════════════════════════════${colors.reset}\n`);
}

/**
 * Generate local git repository statistics
 * @param {string} startDate - Start date (ISO format)
 * @param {string} endDate - End date (ISO format)
 * @param {string} periodDesc - Period description
 * @param {string} outputPath - Optional output file path
 * @returns {Promise<Object>} - Report data
 */
async function generateLocalGitStats(startDate, endDate, periodDesc, outputPath) {
  const repoRoot = getGitRoot();
  console.log(`${colors.yellow}Repository:${colors.reset} ${repoRoot}`);

  // Get basic commit info
  console.log(`${colors.cyan}Fetching commit data...${colors.reset}`);
  const commits = getCommitsForPeriod(startDate, endDate);
  
  if (commits.length === 0) {
    console.log(`${colors.yellow}No commits found for the specified period${colors.reset}`);
    return null;
  }

  // Get detailed stats
  const detailedStats = await generateDetailedStats(commits);
  
  // Get additional statistics
  const monthlyActivity = getMonthlyActivity(commits);
  const dayOfWeekActivity = getDayOfWeekActivity(commits);
  const mostActiveDays = getMostActiveDays(commits);
  const authorStats = getAuthorStats(commits);
  const fileStats = getFileStats(startDate, endDate);

  const reportData = {
    mode: 'local',
    period: { start: startDate, end: endDate },
    periodDescription: periodDesc,
    repository: repoRoot,
    summary: {
      totalCommits: commits.length,
      totalInsertions: detailedStats.totalInsertions,
      totalDeletions: detailedStats.totalDeletions,
      netLines: detailedStats.netLines,
      totalFilesChanged: detailedStats.totalFilesChanged,
    },
    monthlyActivity,
    dayOfWeekActivity,
    mostActiveDays,
    authors: authorStats,
    topFiles: fileStats.slice(0, 20),
  };

  // Display report
  displayReport({
    commits,
    detailedStats,
    monthlyActivity,
    dayOfWeekActivity,
    mostActiveDays,
    authorStats,
    fileStats,
  }, periodDesc);

  // Save to file
  if (outputPath) {
    fs.writeFileSync(outputPath, JSON.stringify(reportData, null, 2));
    console.log(`${colors.green}✓${colors.reset} Report saved to: ${outputPath}`);
  }

  return reportData;
}

module.exports = {
  generateLocalGitStats,
};

