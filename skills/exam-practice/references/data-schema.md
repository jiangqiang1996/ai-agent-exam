# 练习数据结构与命令

## 一、数据目录

所有数据写入当前工作目录：

```text
data/
  practice/
    bank.json        # 题库
    progress.json    # 题库作答进度与回刷状态
    plan.json        # 每日刷题计划
    errors.json      # 独立错题本
    paper.json       # 最近一次模考卷
    imports/         # 从 PDF/Word/图片转写出的标准题面
    assets/          # 题目图片（可选）
```

`data/` 应加入 `.gitignore`。脚本不访问网络，不上传数据。

写入采用“临时文件 + 重命名”的原子写法；每次命令只改自己负责的文件：

- `import` 改 `bank.json`。
- `record` 改 `progress.json`。
- `plan` 改 `plan.json`。
- `error-add` / `error-done` / `error-mastered` / `error-archive` / `error-remove` 改 `errors.json`。
- `paper` 改 `paper.json`。
- `remove` 同时清理题库、进度和计划里的对应引用。
- `stats` 只读，不写文件。

## 二、bank.json

```json
{
  "version": 2,
  "createdAt": "2026-12-12T10:00:00.000Z",
  "updatedAt": "2026-12-12T10:00:00.000Z",
  "sources": [
    {
      "file": "2025-软考中级.md",
      "importedAt": "2026-12-12T10:00:00.000Z",
      "added": 120,
      "duplicated": 2,
      "invalid": 1
    }
  ],
  "questions": [
    {
      "id": "q_2ecef2b7a98b",
      "subject": "软考中级",
      "module": "进度管理",
      "type": "single",
      "stem": "项目进度压缩中，快速跟进的主要风险是？",
      "options": [
        { "label": "A", "text": "成本降低" },
        { "label": "B", "text": "返工增加" }
      ],
      "answer": "B",
      "explanation": "快速跟进并行开展任务，容易增加返工和协调风险。",
      "source": "2025 软考中级模拟",
      "difficulty": 3,
      "tags": ["进度管理"],
      "image": "data/practice/assets/example.png",
      "minutes": 2,
      "fingerprint": "2ecef2b7a98b26fa09ca8b116c38fb2ca14946e4ab21f3f9cce4c0bd6144cb7e",
      "createdAt": "2026-12-12T10:00:00.000Z"
    }
  ]
}
```

字段说明：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | `q_` + 指纹前 12 位，导入后稳定不变 |
| `subject` | string | `行测`、`申论`、`公基`、`综应`、`职测`、`国企`、`软考中级`、`法考客观题`、`CPA 会计`、`教资科目二` 等；推断不出时为空 |
| `module` | string | `资料分析`、`判断推理`、`进度管理`、`刑法`、`长期股权投资` 等；无法识别时为“未分类” |
| `type` | string | `single`、`multiple`、`subjective` |
| `stem` | string | 题干，不含选项 |
| `options` | array | `{ label, text }`，按 A–H 排序 |
| `answer` | string | 客观题为大写字母组合，主观题为参考答案 |
| `explanation` | string | 解析，可为空 |
| `source` | string | 来源文件、用户提供的出处，或 `自编（依据：…）` |
| `difficulty` | number/null | 1–5；未提供时为 null，不猜测 |
| `tags` | array | 最多 10 个；自编题建议包含 `自编` |
| `image` | string | 图片路径，可为空 |
| `minutes` | number/null | 单题预计用时；为空时按模块默认值 |
| `fingerprint` | string | 题干 + 选项 + 题型的 SHA-256 指纹 |
| `createdAt` | string | 首次导入时间 |

去重规则：指纹相同即视为同一题。指纹计算会去掉空白和常见标点，因此“1. 题干”和“1、题干”不会重复；题干或选项有实质差异时视为不同题。

## 三、progress.json

```json
{
  "version": 2,
  "updatedAt": "2026-12-13T09:00:00.000Z",
  "records": {
    "q_2ecef2b7a98b": {
      "attempts": 3,
      "correct": 2,
      "wrong": 1,
      "stage": 2,
      "status": "reviewing",
      "firstAttemptAt": "2026-12-12",
      "lastAttemptAt": "2026-12-15",
      "lastResult": "right",
      "lastAnswer": null,
      "nextReviewAt": "2026-12-22",
      "history": [
        { "date": "2026-12-12", "result": "wrong", "minutes": 3, "note": "单位看错" },
        { "date": "2026-12-13", "result": "right", "minutes": 2, "note": null }
      ]
    }
  }
}
```

字段说明：

| 字段 | 说明 |
|---|---|
| `attempts` | 总作答次数 |
| `correct` / `wrong` | 答对、答错次数 |
| `stage` | 连续答对次数，0–6 |
| `status` | `reviewing`、`mastered`；未作答的题不出现在这里 |
| `firstAttemptAt` | 第一次作答日期 |
| `lastAttemptAt` | 最近作答日期 |
| `lastResult` | `right` 或 `wrong` |
| `lastAnswer` | 客观题最近一次作答选项 |
| `nextReviewAt` | 下次回刷日期；已掌握为 null |
| `history` | 最近 20 次记录，含日期、结果、用时、备注 |

回刷间隔为 1、3、7、14、30、60 天；答错重置 `stage` 为 0 并次日回刷；连续答对 6 次后标记 `mastered`，不再出现。

## 四、plan.json

```json
{
  "version": 2,
  "createdAt": "2026-12-12T10:10:00.000Z",
  "startDate": "2026-12-13",
  "endDate": "2027-01-11",
  "dailyMinutes": 45,
  "reviewRatio": 0.25,
  "weakModules": ["进度管理"],
  "days": [
    {
      "date": "2026-12-13",
      "questionIds": ["q_2ecef2b7a98b", "q_d8d78efdc27b"],
      "estimatedMinutes": 4,
      "modules": { "进度管理": 2 }
    }
  ],
  "totalQuestions": 2,
  "unscheduled": 0
}
```

字段说明：

| 字段 | 说明 |
|---|---|
| `startDate` / `endDate` | 计划覆盖的日期范围 |
| `dailyMinutes` | 每日总时长 |
| `reviewRatio` | 预留给复习的比例 |
| `weakModules` | 加权的薄弱模块 |
| `days` | 每天的新题安排；不含动态复习 |
| `totalQuestions` | 本计划排入的新题数 |
| `unscheduled` | 因天数或容量限制未排入的题数 |

计划只排新题。到期复习由 `today` 根据 `progress.json` 和 `errors.json` 动态加入；因此不需要在计划里预留具体题号。

## 五、errors.json

```json
{
  "version": 2,
  "updatedAt": "2026-12-13T09:00:00.000Z",
  "records": [
    {
      "id": "4c959ff4-028c-4a32-8830-1a51c508fc97",
      "createdAt": "2026-12-13T08:00:00.000Z",
      "topic": "CPA 会计",
      "source": "2025 CPA 会计真题",
      "question": "长期股权投资权益法下被投资方其他综合收益变动",
      "correctAnswer": "借记长期股权投资——其他综合收益",
      "myAnswer": "借记其他综合收益",
      "reason": "依据记错",
      "note": "先判断是否属于其他综合收益，再区分借贷方向",
      "status": "active",
      "reviewCount": 1,
      "lastReviewedAt": "2026-12-14",
      "nextReviewAt": "2026-12-17",
      "history": [
        { "date": "2026-12-14", "note": "遮住答案重做，能写出依据" }
      ]
    }
  ]
}
```

| 字段 | 说明 |
|---|---|
| `id` | 错题记录 id，脚本生成 |
| `topic` | 科目/模块，最多 40 字 |
| `question` | 题干摘要，最多 500 字 |
| `correctAnswer` / `myAnswer` | 正确答案、用户答案；可为空 |
| `reason` | 九类错因之一；未填为“其他” |
| `note` | 关键提醒或复习记录，最多 1000 字 |
| `status` | `active`、`mastered`、`archived` |
| `reviewCount` | 已完成复习次数，0–6 |
| `lastReviewedAt` / `nextReviewAt` | 上次复习、下次复习日期 |
| `history` | 最近 20 次复习记录 |

错题本与题库使用同一套 1、3、7、14、30、60 天间隔；`today` 会把 `active` 且到期的错题和题库到期题合并成一个队列。

## 六、paper.json

```json
{
  "version": 2,
  "createdAt": "2026-12-13T10:00:00.000Z",
  "date": "2026-12-20",
  "name": "行测全真模考",
  "subject": "行测",
  "minutes": 120,
  "totalQuestions": 130,
  "estimatedMinutes": 118,
  "sections": [
    {
      "module": "资料分析",
      "requested": 20,
      "questionIds": ["q_..."],
      "estimatedMinutes": 40,
      "questions": ["完整题目对象"]
    }
  ],
  "shortfall": { "数量关系": 2 }
}
```

| 字段 | 说明 |
|---|---|
| `date` | 模考日期 |
| `name` | 试卷名称 |
| `subject` | 科目；为空表示全题库 |
| `minutes` | 目标时长 |
| `totalQuestions` | 实际题量 |
| `estimatedMinutes` | 按题目预计用时汇总 |
| `sections` | 分模块题目、题号、预计用时 |
| `shortfall` | 指定题量但题库不足时的缺口 |

模考卷只保存最近一次；重新组卷会覆盖 `paper.json`，不影响 `progress.json`。

## 七、命令一览

脚本路径相对本技能目录；`--root` 指定数据根目录，默认当前工作目录。

```bash
node scripts/practice.mjs import --file <路径> [--file <路径>] [--subject 行测] [--module 资料分析] [--source 来源] [--type single] [--difficulty 3] [--tags 自编]
node scripts/practice.mjs list [--module 资料分析] [--subject 行测] [--type single] [--status new|reviewing|mastered] [--limit 20] [--offset 0]
node scripts/practice.mjs stats [--date YYYY-MM-DD]
node scripts/practice.mjs plan [--days 30] [--daily-minutes 60] [--review-ratio 0.25] [--start YYYY-MM-DD] [--weak 资料分析,数量关系]
node scripts/practice.mjs today [--date YYYY-MM-DD] [--minutes 30]
node scripts/practice.mjs record --id <题目 id> (--answer B | --result right|wrong|skip) [--date YYYY-MM-DD] [--minutes 2] [--note 备注]
node scripts/practice.mjs paper [--subject 行测] [--modules "资料分析:20,判断推理:35"] [--minutes 120] [--name 行测模考] [--date YYYY-MM-DD]
node scripts/practice.mjs remove --id <题目 id>
node scripts/practice.mjs error-add --topic "CPA 会计" --question "题干摘要" [--source 来源] [--correct 正确答案] [--mine 我的答案] [--reason 错因] [--note 提醒] [--date YYYY-MM-DD]
node scripts/practice.mjs error-list [--topic "CPA 会计"] [--status active|mastered|archived]
node scripts/practice.mjs error-due [--date YYYY-MM-DD]
node scripts/practice.mjs error-done --id <错题 id> [--date YYYY-MM-DD] [--note 复习记录]
node scripts/practice.mjs error-mastered --id <错题 id>
node scripts/practice.mjs error-archive --id <错题 id>
node scripts/practice.mjs error-remove --id <错题 id>
```

所有命令输出 JSON：

- 成功：`ok: true`，并带 `action`、`status`、`message` 和对应数据。
- 失败：`ok: false`，带 `error`，退出码为 1。
- `--root <目录>` 可以指定数据根目录，默认是当前工作目录。

## 八、备份与清理

- 备份：复制整个 `data/practice/` 目录。
- 换设备：复制目录后保持相对路径不变，图片路径才能继续使用。
- 清理单题：先用 `list` 找到 `id`，确认后运行 `remove --id`。
- 清空题库：先备份，再删除 `data/practice/`；不要在用户未确认时执行。
- 清理错题：已掌握且连续做对的题优先 `error-archive`，不要直接删除。
- 不要手工编辑 `fingerprint`；需要修题时先 `remove`，再重新导入修正后的题面。
