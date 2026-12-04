# pstack-forked

从 Cursor pstack 按需导入 Agent Skills。`npx skills add` 会从仓库根目录的 `skills/<名称>/SKILL.md` 发现它们。 [上游目录](https://github.com/cursor/plugins/tree/main/pstack/skills) · [Skills CLI 文档](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md#skill-discovery)

首批 9 个 Skill 来自 Cursor pstack 的 `aa9d1df` 提交。 [上游快照](https://github.com/cursor/plugins/tree/aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb/pstack/skills)

## 导入

导入脚本使用 Git 和 Node.js。在仓库根目录列出上游的 Skill，再按名称导入。下面以 `reframe` 和 `sharpen` 为例。

```bash
node scripts/import-skills.mjs --list
node scripts/import-skills.mjs reframe sharpen
```

脚本默认读取上游 `main`。用 `--ref` 指定分支、标签或完整提交 SHA，成功导入后会显示实际使用的提交。脚本复制所选 Skill 的完整目录，并附上该提交的 pstack MIT 许可。目标路径已存在时，导入会报错。

部分 Skill 会调用其他 Skill 或 Cursor 插件功能。使用这些 Skill 时，在目标环境中一并配置相应依赖。

## 安装

Skills CLI 要求 Node.js 22.20 或更新版本。可以先在本地查看已导入的 Skill。 [CLI 安装说明](https://github.com/vercel-labs/skills#install-a-skill)

```bash
npx skills add . --list
```

将导入的目录提交并推送到 GitHub 后，把下面的 `OWNER` 替换成仓库所有者。从要使用 Skill 的项目目录运行。

```bash
npx skills add OWNER/pstack-forked --list
npx skills add OWNER/pstack-forked --skill reframe
```
