import { execFileSync } from 'node:child_process';
import {
  constants,
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const repository = fileURLToPath(new URL('../', import.meta.url));
const skillsDirectory = join(repository, 'skills');
const upstreamUrl = 'https://github.com/cursor/plugins.git';
const upstreamSkills = 'pstack/skills';
const upstreamLicense = 'pstack/LICENSE';

const usage = `用法
  node scripts/import-skills.mjs [--ref REF] --list
  node scripts/import-skills.mjs [--ref REF] <skill> [<skill> ...]

  --list     列出上游 Skill 的目录名
  --ref REF  上游分支、标签或完整提交 SHA，默认为 main
  --help     显示帮助`;

function git(checkout, ...args) {
  return execFileSync('git', args, {
    cwd: checkout,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

function listSkills(checkout, commit) {
  const prefix = `${upstreamSkills}/`;
  const paths = git(checkout, 'ls-tree', '-rz', '--name-only', commit, '--', prefix);
  return paths.split('\0').flatMap((path) => {
    const entry = /^([a-z0-9]+(?:-[a-z0-9]+)*)\/SKILL\.md$/.exec(path.slice(prefix.length));
    return entry ? [entry[1]] : [];
  });
}

function importSkills(checkout, commit, names) {
  const existing = names.filter((name) => {
    return lstatSync(join(skillsDirectory, name), { throwIfNoEntry: false });
  });
  if (existing.length) {
    throw new Error(`目标路径已存在：${existing.map((name) => `skills/${name}`).join(', ')}`);
  }

  const paths = names.map((name) => `${upstreamSkills}/${name}`);
  git(checkout, 'checkout', '--quiet', commit, '--', upstreamLicense, ...paths);

  for (const path of paths) {
    const source = join(checkout, path);
    if (!lstatSync(join(source, 'SKILL.md')).isFile()) {
      throw new Error(`${path}/SKILL.md 必须是普通文件`);
    }
    const license = lstatSync(join(source, 'LICENSE'), { throwIfNoEntry: false })
      ? 'LICENSE.pstack'
      : 'LICENSE';
    copyFileSync(join(checkout, upstreamLicense), join(source, license), constants.COPYFILE_EXCL);
  }

  mkdirSync(skillsDirectory, { recursive: true });
  for (const name of names) {
    renameSync(join(checkout, upstreamSkills, name), join(skillsDirectory, name));
    console.log(`已导入 skills/${name}`);
  }
  console.log(`上游提交 ${commit}`);
}

function main() {
  const { values, positionals } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' },
      list: { type: 'boolean' },
      ref: { type: 'string', default: 'main' },
    },
    allowPositionals: true,
  });

  if (values.help) {
    console.log(usage);
    return;
  }
  if (values.list && positionals.length) {
    throw new Error('请分别运行 --list 和按名称导入的命令。');
  }
  if (!values.list && !positionals.length) {
    throw new Error(usage);
  }

  // Stage imports beside skills/ so each directory can be published with a rename.
  const tempParent = values.list ? tmpdir() : repository;
  const checkout = mkdtempSync(join(tempParent, '.pstack-import-'));
  try {
    git(checkout, 'init', '--quiet');
    git(checkout, 'fetch', '--quiet', '--depth=1', '--no-tags', '--', upstreamUrl, values.ref);
    const commit = git(checkout, 'rev-parse', 'FETCH_HEAD').trim();
    const available = listSkills(checkout, commit);
    if (values.list) {
      console.log(available.join('\n'));
      return;
    }

    const names = [...new Set(positionals)];
    const missing = names.filter((name) => !available.includes(name));
    if (missing.length) {
      throw new Error(`上游找不到 ${missing.join(', ')}。可用 --list 查看可选名称。`);
    }
    importSkills(checkout, commit, names);
  } finally {
    rmSync(checkout, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
