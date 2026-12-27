import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED_TOOLS = [
  'tc_add_contact',
  'tc_add_diary_entries',
  'tc_add_diary_entry',
  'tc_add_expense_comment',
  'tc_add_feedback',
  'tc_changes',
  'tc_check_trip',
  'tc_delete',
  'tc_delete_diary_entry',
  'tc_delete_expense_comment',
  'tc_export',
  'tc_get',
  'tc_get_trip',
  'tc_health',
  'tc_list',
  'tc_list_checks',
  'tc_list_diary',
  'tc_list_expense_groups',
  'tc_list_expenses',
  'tc_list_feedback',
  'tc_list_items',
  'tc_list_trash',
  'tc_list_trips',
  'tc_restore',
  'tc_settle_up',
  'tc_update_diary_entry',
  'tc_update_expense_comment',
  'tc_update_feedback',
  'tc_upsert_checks',
  'tc_upsert_expense_group',
  'tc_upsert_expenses',
  'tc_upsert_items',
  'tc_upsert_trip',
];

function readText(rel) {
  const full = path.join(root, rel);
  assert.ok(fs.existsSync(full), `Missing file: ${rel}`);
  const content = fs.readFileSync(full, 'utf8');
  assert.ok(content.trim().length > 0, `Empty file: ${rel}`);
  return content;
}

function readJson(rel) {
  try {
    return JSON.parse(readText(rel));
  } catch (err) {
    throw new Error(`Invalid JSON in ${rel}: ${err.message}`);
  }
}

function parseFrontmatter(content, rel) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(content);
  assert.ok(match, `Missing YAML frontmatter in ${rel}`);
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = /^([A-Za-z0-9_-]+):\s*(.+)$/.exec(line);
    if (m) fields[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return fields;
}

const marketplace = readJson('.claude-plugin/marketplace.json');
const plugin = readJson('plugins/travel-companion/.claude-plugin/plugin.json');
const mcp = readJson('plugins/travel-companion/.mcp.json');

assert.ok(Array.isArray(marketplace.plugins) && marketplace.plugins.length >= 1, 'marketplace.plugins must be non-empty');
const entry = marketplace.plugins[0];
assert.equal(entry.name, plugin.name, 'marketplace plugin name must match plugin.json name');
assert.ok(typeof entry.source === 'string' && entry.source.length > 0, 'marketplace plugins[0].source is required');
const sourceDir = path.resolve(root, entry.source);
assert.ok(fs.existsSync(sourceDir) && fs.statSync(sourceDir).isDirectory(), `Source directory missing: ${entry.source}`);
assert.match(plugin.version, /^\d+\.\d+\.\d+$/, `Invalid semver in plugin.json: ${plugin.version}`);

assert.ok(mcp.mcpServers && typeof mcp.mcpServers === 'object', '.mcp.json must define mcpServers');
const serverEntries = Object.entries(mcp.mcpServers);
assert.ok(serverEntries.length >= 1, '.mcp.json must define at least one MCP server');
for (const [serverName, cfg] of serverEntries) {
  assert.ok(typeof cfg.url === 'string' && cfg.url.startsWith('https://'), `Server "${serverName}" must use https:// URL`);
}

const skillRel = 'plugins/travel-companion/skills/travel-companion/SKILL.md';
const skillContent = readText(skillRel);
const skillFm = parseFrontmatter(skillContent, skillRel);
assert.equal(skillFm.name, plugin.name, 'SKILL.md frontmatter name must match plugin.json name');
assert.ok(skillFm.description && skillFm.description.length > 0, 'SKILL.md frontmatter description must be non-empty');

const nextRel = 'plugins/travel-companion/commands/next.md';
const nextContent = readText(nextRel);
const nextFm = parseFrontmatter(nextContent, nextRel);
assert.ok(nextFm.description && nextFm.description.length > 0, 'commands/next.md frontmatter description must be non-empty');

const skillDir = path.dirname(path.join(root, skillRel));
const refMatches = [...new Set([...skillContent.matchAll(/references\/[A-Za-z0-9._-]+\.md/g)].map((m) => m[0]))];
assert.ok(refMatches.length > 0, 'SKILL.md should reference at least one file under references/');
for (const ref of refMatches) {
  const full = path.join(skillDir, ref);
  assert.ok(fs.existsSync(full), `Referenced file missing: ${ref}`);
  assert.ok(fs.readFileSync(full, 'utf8').trim().length > 0, `Referenced file empty: ${ref}`);
}

assert.equal(EXPECTED_TOOLS.length, 33, 'Expected tool count mismatch');
const missingTools = EXPECTED_TOOLS.filter((tool) => !skillContent.includes(tool));
assert.deepEqual(missingTools, [], `SKILL.md is missing tc_* tools: ${missingTools.join(', ')}`);

console.log(
  `Validation passed: plugin ${plugin.name} v${plugin.version}, ${refMatches.length} reference file(s), ${EXPECTED_TOOLS.length} tc_* tools verified.`
);
