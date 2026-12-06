#!/usr/bin/env node
/**
 * Syncs public repositories from GitHub into data/projects.json.
 *
 * Modes:
 * - Default (CI / PR mode): updates metadata on approved repos and stages
 *   newly discovered non-fork repos so a Pull Request can ask for approval.
 * - --interactive: prompts in the terminal before adding any new repo.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const DATA_PATH = path.resolve(process.cwd(), 'data/projects.json');
const INTERACTIVE = process.argv.includes('--interactive');

function formatTitle(repoName) {
  return repoName
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

async function fetchRepos(username) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'portfolio-github-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
    { headers }
  );

  if (!res.ok) {
    throw new Error(`GitHub API returned ${res.status} ${res.statusText}`);
  }

  return res.json();
}

async function main() {
  const raw = await fs.readFile(DATA_PATH, 'utf8');
  const data = JSON.parse(raw);
  const username = data.githubUsername || 'yogeshpd69';

  const remoteRepos = await fetchRepos(username);
  const remoteMap = new Map(remoteRepos.map((repo) => [repo.name, repo]));

  const approvedSet = new Set(data.projects.map((p) => p.repo));
  const ignoredSet = new Set(data.ignoredRepos || []);

  const updatedProjects = [];
  const newlyAdded = [];
  const metadataChanges = [];

  for (const project of data.projects) {
    const remote = remoteMap.get(project.repo);
    if (!remote) {
      updatedProjects.push(project);
      continue;
    }

    const nextLiveUrl = remote.homepage ? remote.homepage.trim() : project.liveUrl || null;
    const nextLanguage = remote.language || project.language || null;
    const nextStars = Number(remote.stargazers_count || 0);
    const nextPushedAt = remote.pushed_at || project.pushedAt;

    const changed =
      project.liveUrl !== nextLiveUrl ||
      project.language !== nextLanguage ||
      project.stars !== nextStars ||
      project.pushedAt !== nextPushedAt;

    if (changed) {
      metadataChanges.push(project.repo);
    }

    updatedProjects.push({
      ...project,
      url: remote.html_url || project.url,
      liveUrl: nextLiveUrl,
      language: nextLanguage,
      stars: nextStars,
      pushedAt: nextPushedAt,
    });
  }

  const candidates = remoteRepos.filter(
    (repo) => !repo.fork && !approvedSet.has(repo.name) && !ignoredSet.has(repo.name)
  );

  let rl = null;
  if (INTERACTIVE && candidates.length > 0) {
    rl = readline.createInterface({ input, output });
  }

  try {
    for (const repo of candidates) {
      let shouldAdd = true;

      if (INTERACTIVE && rl) {
        const answer = await rl.question(
          `New repo "${repo.name}" (${repo.language || 'Unknown'}) — ${repo.description || 'No description'}. Add to portfolio? [y/N]: `
        );
        shouldAdd = /^y(es)?$/i.test(answer.trim());
      }

      if (shouldAdd) {
        const tags = Array.from(
          new Set([repo.language, ...(Array.isArray(repo.topics) ? repo.topics : [])].filter(Boolean))
        ).slice(0, 4);

        const entry = {
          repo: repo.name,
          title: formatTitle(repo.name),
          description: repo.description || `Repository ${repo.name} on GitHub.`,
          url: repo.html_url,
          liveUrl: repo.homepage ? repo.homepage.trim() : null,
          language: repo.language || null,
          tags,
          stars: Number(repo.stargazers_count || 0),
          pushedAt: repo.pushed_at,
        };

        updatedProjects.unshift(entry);
        newlyAdded.push(entry);
      } else {
        ignoredSet.add(repo.name);
      }
    }
  } finally {
    if (rl) rl.close();
  }

  const hasChanges = newlyAdded.length > 0 || metadataChanges.length > 0 || ignoredSet.size !== (data.ignoredRepos || []).length;

  if (!hasChanges) {
    console.log('No new repositories or metadata updates detected.');
    return;
  }

  const nextData = {
    githubUsername: username,
    lastSynced: new Date().toISOString(),
    projects: updatedProjects,
    ignoredRepos: Array.from(ignoredSet),
  };

  await fs.writeFile(DATA_PATH, `${JSON.stringify(nextData, null, 2)}\n`, 'utf8');

  const summaryLines = [];
  if (newlyAdded.length > 0) {
    summaryLines.push('### New repositories detected');
    for (const item of newlyAdded) {
      summaryLines.push(`- **${item.repo}** (${item.language || 'Unknown'}): ${item.description}`);
    }
    summaryLines.push('');
    summaryLines.push(
      '> Merge this PR to add these repositories to your portfolio, or move unwanted repo names into `ignoredRepos` in `data/projects.json` (or close this PR to skip).'
    );
  }

  if (metadataChanges.length > 0) {
    summaryLines.push('');
    summaryLines.push('### Updated repository metadata');
    for (const repoName of metadataChanges) {
      summaryLines.push(`- \`${repoName}\``);
    }
  }

  const summary = summaryLines.join('\n').trim();
  console.log(summary);

  if (process.env.GITHUB_OUTPUT) {
    const out = `has_changes=true\nsummary<<EOF\n${summary}\nEOF\n`;
    await fs.appendFile(process.env.GITHUB_OUTPUT, out, 'utf8');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
