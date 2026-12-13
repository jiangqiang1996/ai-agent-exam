# AI Agent Exam Skills

**全考试学习辅导 Agent Skills 合集（v3 功能重构版）** —— 面向公务员国考/省考/选调、事业单位、国企招聘，以及软考、法考、CPA、税务师、教师资格、建造师、执业医师/药师/护士、经济师、社工、CATTI 等职业资格、职称与行业招聘考试。

v3 不再按“学习阶段”堆技能，而是按**用户真正要做的一件事**划分能力：规划、学讲、练复盘、判分、素材、面试、导出。每个技能只解决一类问题，数据只落一个目录，避免同一道题被两套复习系统重复调度。

遵循 [Agent Skills 规范](https://agentskills.io/specification)，可安装到 **Claude Code、Codex、Cursor、OpenCode、GitHub Copilot、Gemini CLI、Cline、Windsurf、Amp、Roo Code、Kiro、OpenClaw** 等 40+ 宿主。

- 纯 **SKILL.md + Node.js 脚本**，无插件运行时代码、无宿主 SDK、无运行时服务
- 每个技能**自包含**：只装一个也能独立使用，技能之间零交叉引用
- **用户只需要 `skills/` 目录**；仓库里的 `tools/`、`.github/` 只用于开发、校验和发版
- 规划档案、题库、刷题进度、错题本只保存在本地 `data/`，不上传、不联网
- 内置 HTML 渲染器与运行时库，无需 `npm install` 即可导出离线网页

---

## 覆盖的考试

| 大类 | 典型考试 |
|---|---|
| 公职招录 | 国考、省考、选调生、事业单位联考/单招、军队文职 |
| 国企招聘 | 国家电网、南方电网、烟草、铁路、石油石化、运营商、金融、建筑、军工等 |
| 计算机与软件 | 软考（初级/中级/高级）、计算机等级、通信工程师、厂商认证 |
| 法律 | 法考（客观题/主观题）、企业合规 |
| 财会金融 | CPA、税务师、初级/中级/高级会计、经济师、审计师、统计师、资产评估师、证券/基金/银行/期货从业 |
| 教师教育 | 教师资格（笔试/面试）、教师招聘、普通话 |
| 建筑工程 | 一级/二级建造师、造价工程师、监理工程师、消防工程师、安全工程师、建筑师、房地产估价师、环境影响评价工程师、咨询工程师、注册测绘师 |
| 医药卫生 | 执业医师、执业药师、护士执业、卫生资格、健康管理师 |
| 管理社科 | 社会工作者、人力资源管理师、导游资格、专利代理师、出版专业、心理咨询师 |
| 语言翻译 | CATTI 笔译/口译、翻译资格 |
| 行业招聘 | 银行、国企、医院、教师招聘、军队文职等笔试与面试 |

同一套技能不绑定具体考试：规划、讲题、判分、复盘根据你提供的考试名称、岗位、科目、大纲和题型自适应；遇到冷门考试，会按“通用考试框架 + 该考试大纲”处理。

---

## 功能架构

```mermaid
flowchart LR
    P[exam-plan<br/>规划与档案] --> L[exam-learn<br/>学与讲]
    P --> PR[exam-practice<br/>练习与复盘]
    L --> PR
    PR --> G[exam-grade<br/>判分]
    G --> PR
    L --> M[exam-material<br/>素材]
    M --> I[exam-interview<br/>面试与实操]
    PR --> E[exam-export<br/>资料导出]
    L --> E
    G --> E
    I --> E
```

| 功能 | 技能 | 解决什么问题 |
|---|---|---|
| 规划与档案 | `exam-plan` | 考什么、能不能考、先考哪个、怎么排计划、计划完不成怎么调；把稳定信息保存到本地档案 |
| 学与讲 | `exam-learn` | 一个科目/章节/题型怎么学；用户给出的具体题为什么这样做、错项错在哪 |
| 练习与复盘 | `exam-practice` | 题目文件怎么变题库、每天刷什么、模考怎么组卷、错题怎么回刷、数据说明什么 |
| 判分 | `exam-grade` | 客观题对错、批量正确率；主观题能得多少分、差在哪、怎么改 |
| 素材 | `exam-material` | 申论/综应/论文/面试没内容，怎么积累可核验的素材并用进答案 |
| 面试与实操 | `exam-interview` | 结构化、无领导、试讲、口译、技能操作怎么练、怎么被点评 |
| 资料导出 | `exam-export` | 总结、讲解、计划、复盘怎么保存成 Markdown、离线 HTML 或单文件 |

### 为什么是这 7 个技能

职业备考的问题不是按输出格式出现的，而是按用户动作出现的。v3 把 v2 的 10 个技能按功能合并为 7 个：

1. **学与讲合并**：知识框架和单题讲解共享同一套考试语境、科目手册和输出规范。用户说“讲讲图形推理”和“这道图形推理为什么选 B”是同一类教学需求的两个粒度，不该由两个技能各自维护一份科目表。
2. **练与复盘合并**：题库作答和错题本原来各有一套间隔复习，同一道题可能被两个进度同时调度。现在统一为 `data/practice/` 一套数据、一套 1/3/7/14/30/60 天时间线、一个 `today` 队列。
3. **规划与档案合并**：档案不是独立业务，它只是规划所需的稳定输入和输出。合并后“先读档案 → 诊断 → 计划 → 保存计划”是一条连续流程。
4. **判分、素材、面试、导出保持独立**：它们的能力结构不同，输入输出也不同，合并只会让触发词互相污染。

拆分原则：

- **一个技能解决一类问题**，触发词不重叠。
- **数据只落一个目录**，同类进度不维护两套。
- **技能之间零引用**，组合方式由用户按流程选择。
- **脚本只依赖 Node 标准库或技能内 vendor**，用户不需要 `npm install`。

### v2 能力到 v3 技能的归属

| v2 能力 | v3 归属 | 变化 |
|---|---|---|
| 考点精讲、题目精讲 | `exam-learn` | 两种模式共享科目手册、题面契约和输出规范 |
| 题库构建、每日刷题、错题本、模考复盘 | `exam-practice` | 统一数据目录、统一回刷时间线、新增模考组卷 |
| 学情诊断、计划、档案 | `exam-plan` | 档案简化为单份 `data/profile.json`，规划直接读写 |
| 客观题/主观题判分 | `exam-grade` | 新增批量判分 |
| 素材、面试、导出 | `exam-material`、`exam-interview`、`exam-export` | 职责不变，统一章节骨架和触发描述 |

---

## 技能一览

| 技能 | 解决的问题 | 典型触发 | 产物 / 依赖 |
|---|---|---|---|
| `exam-plan` | 不知道考什么、国考还是省考、怎么选岗、怎么安排时间、计划完不成；每次都要重复说考试信息 | “帮我制定国考/省考/事业单位/国企/软考计划”“每天只有一小时”“还剩三个月来得及吗”“怎么选岗”“查看/更新我的档案”“保存这份计划” | 学情诊断、阶段计划、每周任务、每日动作、本地档案；Node.js 20+ |
| `exam-learn` | 某个科目/章节/题型不懂；拿到一道具体题不知道为什么选这个、错项错在哪 | “讲讲图形推理”“申论大作文怎么立意”“综应案例怎么答”“这道题为什么选 B”“分析这张题图”“这个分录怎么做” | 知识框架、方法清单、易错辨析、题面确认、解题步骤；纯 Markdown，图片题需多模态 |
| `exam-practice` | 题目文件散乱、重复；不知道每天刷什么；想组模考卷；错题反复错、正确率不涨 | “用这些文件建题库”“按这份讲义出题”“今天刷什么”“排一周刷题计划”“组一套模考卷”“整理错题本”“分析这次模考” | 本地题库、自编题、每日计划、模考卷、错题本、间隔复习、正确率统计；Node.js 20+ |
| `exam-grade` | 做完题想知道对错；申论/综应/案例/论文/计算能得多少分、差在哪 | “这答案能得多少分”“给我申论打个分”“批改一下这篇软考论文”“这道分录对不对”“帮我把这组选择题判了” | 客观题单题/批量判分、主观题四维评分、得分点/失分点/改写示例；Node.js 20+ |
| `exam-material` | 申论/综应没素材、法考案例/软考论文/教资作文/建工/医卫案例没内容、面试只会说套话 | “积累申论素材”“整理时政热点”“软考论文没项目可写”“教资作文没素材”“这个主题有哪些案例” | 素材卡、主题矩阵、配题/论证/涵摄/口述练习；纯 Markdown |
| `exam-interview` | 公考/事业单位/国企面试、教资面试、教招试讲、导游现场考试、CATTI 口译、医师技能没经验 | “公务员面试怎么准备”“无领导怎么练”“帮我模拟试讲”“导游面试怎么讲”“口译怎么练”“医师技能怎么答” | 审题框架、示范作答、模拟追问、多维点评、训练计划；纯 Markdown |
| `exam-export` | 想把总结、讲解、计划、论文保存成可复习、可分享的文件 | “导出成 markdown”“做成网页”“要带公式和图表”“变成单文件”“生成离线版” | Markdown → HTML → 单文件；Node.js 20+ + 内置渲染器 |

---

## 技能详解

### 1. `exam-plan`：规划与档案

**作用**：先判断用户要考什么、处在什么阶段、目标是什么、约束有哪些，再把目标拆成阶段计划、每周任务、每日动作和复盘节点；需要跨会话延续时，把考试信息、时间约束、目标和计划保存到本地档案。

**适合**：

- 刚开始备考，不知道第一步做什么。
- 要制定、重排或调整国考、省考、选调、事业单位、国企招聘、软考、法考、CPA、教资、建造师、医考、药师、经济师、社工、CATTI 等计划。
- 给出剩余时间、每天可用时长，判断“来不来得及”。
- 比较不同考试、岗位、级别、科目组合或专业方向。
- 计划执行不下去，需要诊断卡点和调整。
- 上次未通过，需要分析原因并决定是否重考。
- 想查看、更新或重置本地学习档案。

**不适合**：系统讲知识点、讲一道具体题、判分、分析长期错题、建题库排每日刷题。

**输出**：五段式诊断（现状、目标差距、主要矛盾、优先级、风险）+ 四层计划（阶段、每周、每日、复盘）+ 取舍建议；档案操作返回简洁结果。

**关键文件**：`references/diagnosis.md`、`references/exam-catalog.md`、`references/public-sector.md`、`references/study-plan.md`、`references/plan-adjustment.md`、`references/exam-calendar.md`、`references/resources.md`、`references/profile-schema.md`、`references/roles/`（在职/在校/全职/转行 4 张经验卡）。

**脚本**：`scripts/profile.mjs`，数据只写 `data/profile.json`。

```bash
node skills/exam-plan/scripts/profile.mjs show
node skills/exam-plan/scripts/profile.mjs set --name "张三" --exam "ruankao,fakao" --region 广东 --identity working --target-date 2027-05-23 --daily-minutes 120 --goal "软考高级一次通过"
node skills/exam-plan/scripts/profile.mjs plan --file plan.md
node skills/exam-plan/scripts/profile.mjs reset --yes
```

---

### 2. `exam-learn`：学与讲

**作用**：一个技能、两种模式。**体系模式**讲清一个科目/章节/题型“考什么、怎么识别、用什么方法、容易错在哪”；**题目模式**精讲用户给出的一道题，先确认题面，再讲知识点、解题步骤和选项/评分点。

**适合**：

- 总结行测、申论、公基、综应、职测，以及软考、法考、CPA、教资、建工、医卫、管理、语言等科目的知识框架。
- 梳理章节、比较题型、理解方法适用条件。
- 问“这个模块怎么学”“这类题怎么识别”“公式怎么用”“法条怎么套”“案例怎么分析”“论文怎么写”“申论怎么立意”。
- 贴出一道题、一张题图或一个题目文件，要求讲解。
- 问“这道题为什么选 B”“这个选项错在哪”“这个申论题怎么答”“这个综应案例怎么分析”。

**不适合**：制定计划、判分、长期错题复盘、批量建题库、导出文件。

**输出**：体系模式给知识框架 + 方法 + 易错 + 1 道例题；题目模式给题面确认 + 知识点定位 + 解题步骤 + 选项/评分点辨析。

**关键文件**：`references/routing.md`、`references/knowledge-map.md`、`references/exam-context.md`、`references/subject-playbook.md`、`references/question-artifact.md`、`references/output-format.md`、`references/roles/`（11 张专业角色卡）。

**依赖**：纯 Markdown。网络图、进度图、结构图、病例流程、财务关系等使用 SVG/Canvas/Mermaid/Chart.js/Markmap 代码块绘制。

---

### 3. `exam-practice`：练习与复盘

**作用**：把题目文件整理成可去重题库；按每天可用时间排刷题计划；按模块蓝图组限时模考卷；记录作答并按统一间隔回刷；管理错题本；把正确率、错因和模考数据转成改进行动。

**适合**：

- 提供 TXT、Markdown、CSV、JSON、Word、PDF、图片或扫描件，要求整理成题库。
- 只有教材、讲义、法条、规范、笔记，要求据此生成标注“自编”的练习题。
- 说“用这些文件建题库”“按这份讲义出题”“题目太多，帮我分类去重”。
- 要根据题库安排每天刷多少题、刷哪些科目、先刷新题还是先复习。
- 说“今天刷什么”“每天只有 30 分钟怎么安排”“帮我排一周刷题计划”。
- 要按模块蓝图组一套限时模考卷。
- 要记录当天做题结果、查看正确率、让错题按间隔回刷。
- 要整理错题本、查看待复习错题、标记掌握或归档。
- 刚做完一套卷或一次模考，要分析分数结构、时间分配和取舍。
- 说“正确率上不去”“刷了很多题没效果”“案例分析总是漏点”。

**不适合**：只讲一道题、系统讲知识点、批改主观题、制定长期备考计划、选岗选考试。

**输出**：题库、导入汇报、每日计划、7 天预览、模考卷、错题记录、复盘结论。

**关键文件**：`references/import-format.md`、`references/planning.md`、`references/data-schema.md`、`references/error-book.md`、`references/mock-review.md`、`references/review-cycle.md`。

**脚本**：`scripts/practice.mjs`，数据只写 `data/practice/`。

```bash
# 建题库
node skills/exam-practice/scripts/practice.mjs import --file "data/practice/imports/2026-软考中级.md" --subject "软考中级"

# 排每日计划
node skills/exam-practice/scripts/practice.mjs plan --days 30 --daily-minutes 45 --weak "会计,税法"

# 今天刷什么
node skills/exam-practice/scripts/practice.mjs today

# 记录一道客观题
node skills/exam-practice/scripts/practice.mjs record --id "q_..." --answer "B"

# 组一套模考卷
node skills/exam-practice/scripts/practice.mjs paper --subject 行测 --modules "资料分析:20,判断推理:35" --minutes 120

# 错题本
node skills/exam-practice/scripts/practice.mjs error-add --topic "CPA 会计" --question "长期股权投资权益法" --reason "依据记错"
node skills/exam-practice/scripts/practice.mjs error-done --id "<错题 id>"

# 统计
node skills/exam-practice/scripts/practice.mjs stats
```

---

### 4. `exam-grade`：判分与批改

**作用**：客观题做确定性的选项对比，支持单题和批量；主观题按内容、结构、专业规范、表达四个维度给出分档、得分点、失分点和改写示例。

**适合**：

- 给出自己的选项和正确答案，想知道对错。
- 给出一组选择题答案，要求批量判分或算正确率。
- 上传或粘贴申论、综应、公基简答、法考案例、软考论文、CPA 计算/分录、教资材料分析/教学设计、建工实务、医卫病例答案。
- 要求对比两版答案、找出差距。
- 要求按考试评分标准批改主观题。

**不适合**：讲题、制定计划、分析长期错题趋势、预测真实考试分数、代替官方阅卷。

**输出**：客观题对错/批量正确率；主观题分档区间、得分点、失分点、改进建议、改写示例。

**关键文件**：`references/objective.md`、`references/subjective.md`、`references/feedback.md`。

**脚本**：`scripts/grade.mjs`。

```bash
node skills/exam-grade/scripts/grade.mjs --type objective --correct "ABD" --user "A,B,D"
node skills/exam-grade/scripts/grade.mjs batch --file answers.json
```

---

### 5. `exam-material`：主观题、论文与面试素材

**作用**：按主题建立可核验、可调用、可复用的素材库，并训练用户把素材用到申论、综应、法考案例、软考论文、教资写作、建工/医卫案例和面试答题中。

**适合**：

- 积累申论大作文、综合分析、综应、公考/事业单位/国企面试素材。
- 积累法考案例、软考论文项目、教资写作、建工实务、医卫病例、财经分析或翻译表达素材。
- 整理某个主题的时政热点、政策表述、案例和数据。
- 说“论文没项目可写”“案例只会背结论”“申论没东西写”“面试只会说套话”。
- 做素材卡片、主题矩阵、每日积累计划。
- 给一段素材找适用题目，或给一道题找可用素材。

**不适合**：系统讲题型方法、批改整篇答案、制定长期计划、模拟面试、预测考题。

**输出**：素材卡、主题矩阵、素材配题、论证段落、案例涵摄、口述练习、素材库体检。

**关键文件**：`references/material-card.md`、`references/topic-bank.md`、`references/usage.md`、`references/sources.md`。

**依赖**：纯 Markdown；时政与行业内容需要联网核验或用户提供来源。

---

### 6. `exam-interview`：面试、口试与实操答辩

**作用**：判断面试/口试形式，拆解答题结构，做模拟训练、追问、点评和训练计划。

**适合**：

- 准备公务员、事业单位、国企招聘面试，不知道从哪开始。
- 练习结构化面试、半结构化、无领导小组讨论、结构化小组、专业面。
- 准备教师资格面试、教师招聘面试：结构化、试讲、说课、答辩。
- 准备导游现场考试、CATTI 口译/翻译复试、医师实践技能。
- 准备银行、国企、企业招聘的结构化面试或无领导小组讨论。
- 发来一道面试题/试讲题目/操作题，要求讲解、示范或点评。
- 要模拟面试，包括追问和压力测试。
- 表达卡壳、内容空泛、逻辑混乱、操作步骤遗漏、时间控制不好。
- 要制定面试/口试训练计划或素材积累计划。

**不适合**：讲笔试知识点、批改笔试主观题、整理笔试素材、预测面试题、代替面试或伪造经历。

**输出**：审题、答题框架、示范作答、模拟追问、多维点评、训练计划。

**关键文件**：`references/question-types.md`、`references/mock-interview.md`、`references/scoring.md`、`references/leaderless.md`。

**依赖**：纯 Markdown；涉及具体地区/机构考情时需要用户提供公告或真题。

---

### 7. `exam-export`：资料导出

**作用**：把已经整理好的学习内容落成可复习、可分享、可离线打开的文件：Markdown → HTML → 单文件 HTML。

**适合**：

- 说“导出”“保存为 md”“存成 Markdown”“导出到文件”。
- 把考点总结、题目讲解、案例分析、论文、学习计划、错题复盘保存下来复习。
- 说“导出成 HTML”“做成网页”“要带公式和图表”“要能折叠答案”。
- 已有 `.md` 源文件，希望生成只读的复习页面。
- 说“把这个 HTML 变成单文件”“生成离线版”“打包成一个文件”。

**不适合**：没有明确导出意图时自动写文件；PDF/Word/PPT/图片压缩/加密；把内容写进项目源码；没有 `.md` 却要求 HTML；直接编辑 HTML 内容。

**输出**：`output/<标题>-<时间戳>.md`、`output/<标题>-<时间戳>.html` + 资源目录、`output/<标题>-<时间戳>-inlined.html`。

**关键文件**：`references/markdown.md`、`references/html.md`、`references/inline.md`、`references/syntax.md`。

**脚本**：`scripts/export-markdown.mjs`、`scripts/convert-md-to-html.mjs`、`scripts/inline-html.mjs`，以及已提交的 `scripts/vendor/` 渲染器与运行时。

```bash
node skills/exam-export/scripts/export-markdown.mjs --title "软考-进度管理总结" --input output/.tmp/note.md
node skills/exam-export/scripts/convert-md-to-html.mjs --input output/软考-进度管理总结.md
node skills/exam-export/scripts/inline-html.mjs --input output/软考-进度管理总结.html
```

---

## 典型使用流程

### 最小可用组合

只装一个技能也能用：

- 只想知道怎么安排：`exam-plan`
- 只想学知识点/讲题：`exam-learn`
- 只想刷题和复盘：`exam-practice`
- 只想批改：`exam-grade`
- 只想积累素材：`exam-material`
- 只想练面试：`exam-interview`
- 只想导出资料：`exam-export`

### 完整学习闭环

```text
1. exam-plan       读档案/诊断 → 定考试与目标 → 四层计划 → 保存计划
2. exam-learn      按计划学知识框架/题型方法
3. exam-practice   建题库 → 每日刷题 → 模考组卷 → 记录进度
4. exam-learn      遇到不会的题，单题精讲
5. exam-grade      主观题/客观题判分
6. exam-practice   错题回刷 + 模考复盘 + 周调整
7. exam-material   主观题、论文、面试素材
8. exam-interview  面试/口试/实操模拟
9. exam-export     把总结、计划、复盘导出复习
```

### 不同场景的推荐组合

| 场景 | 推荐组合 |
|---|---|
| 从零开始 | `exam-plan` → `exam-learn` → `exam-practice` → `exam-export` |
| 公考/事业单位 | `exam-plan`（选岗+计划）→ `exam-learn`（行测/申论/综应）→ `exam-practice`（刷题+模考）→ `exam-grade`（申论批改）→ `exam-interview`（面试） |
| 国企招聘 | `exam-plan`（行业/岗位）→ `exam-learn`（综合/专业/英语）→ `exam-practice` → `exam-interview`（结构化/无领导） |
| 自带题库 | `exam-practice`（建库+每日计划+错题本）→ `exam-learn`（不会的题） |
| 日常刷题 | `exam-practice` → `exam-learn` → `exam-grade` → `exam-practice`（复盘） |
| 正确率平台期 | `exam-practice`（看数据）→ `exam-learn`（补方法）→ `exam-practice`（验证） |
| 法考主观题 | `exam-learn`（答题结构）→ `exam-material`（案例素材）→ `exam-grade`（批改）→ `exam-practice`（复盘） |
| 软考论文 | `exam-learn`（论文结构）→ `exam-material`（项目素材）→ `exam-grade`（批改）→ `exam-practice`（复盘） |
| 教资面试 | `exam-plan`（学段学科）→ `exam-interview`（试讲/结构化）→ `exam-material`（教育素材）→ `exam-practice`（复盘） |
| 考前冲刺 | `exam-practice`（错题/模考）→ `exam-plan`（调整节奏）→ `exam-export`（资料归档） |

---

## 安装

### 用 `npx skills`（推荐）

```bash
# 安装全部技能到当前项目（交互选择技能与宿主）
npx skills add https://github.com/jiangqiang1996/ai-agent-exam.git

# 只装一个技能，装到指定宿主
npx skills add https://github.com/jiangqiang1996/ai-agent-exam.git --skill exam-plan -a claude-code

# 装到多个宿主
npx skills add https://github.com/jiangqiang1996/ai-agent-exam.git -a claude-code -a cursor -a opencode

# 全局安装（所有项目可用）
npx skills add https://github.com/jiangqiang1996/ai-agent-exam.git --skill '*' -g -a '*'

# 等价简写：全部技能 + 全部宿主 + 跳过确认
npx skills add https://github.com/jiangqiang1996/ai-agent-exam.git --all

# 先看看有哪些技能（不安装）
npx skills add https://github.com/jiangqiang1996/ai-agent-exam.git --list
```

常用参数：

| 参数 | 说明 |
|---|---|
| `--skill <name>` / `-s` | 指定技能（`*` = 全部） |
| `--agent <agents>` / `-a` | 指定宿主（`*` = 全部） |
| `--global` / `-g` | 装到用户级目录，所有项目可用 |
| `--copy` | 用复制代替软链接（默认软链接，Windows 自动降级为复制） |
| `--list` / `-l` | 只列出仓库里的技能，不安装 |
| `--yes` / `-y` | 跳过交互确认 |

> 想把 CLI 装到本机长期使用：`npm install -g skills`，之后把上面的 `npx skills` 直接写成 `skills` 即可。

### 手动安装

把需要的技能目录复制到宿主约定的技能目录即可。**只复制 `skills/<技能名>/` 整个目录**，不要只复制 `SKILL.md`：

```text
skills/
  exam-plan/
  exam-learn/
  exam-practice/
  exam-grade/
  exam-material/
  exam-interview/
  exam-export/
```

每个技能目录内的 `references/`、`scripts/`、`tests/` 都是该技能的自包含资产。用户运行时**不需要**仓库根目录的 `tools/`、`package.json`、`.github/`。

### 环境要求

| 技能 | 要求 |
|---|---|
| `exam-learn`、`exam-material`、`exam-interview` | 纯 Markdown，无额外依赖 |
| `exam-plan` | Node.js 20+；档案只写 `data/profile.json` |
| `exam-practice` | Node.js 20+；数据只写 `data/practice/`；PDF/Word/图片需要当前环境具备读取或 OCR 能力 |
| `exam-grade` | Node.js 20+；客观题判分脚本只用标准库 |
| `exam-export` | Node.js 20+；渲染器与运行时库已随技能打包，无需 `npm install` |

### 从旧版迁移

v3 是**破坏性重构**：旧版 10 个技能已按功能合并为 7 个，旧数据目录不再读取。迁移步骤：

1. 卸载旧版全部技能，避免同类触发词同时存在。
2. 安装 v3 技能。
3. 重新建立 `data/profile.json`；题库可用原题文件重新导入。
4. 旧版错题记录不自动迁移，避免把两套复习进度混在一起。

---

## 卸载

```bash
# 卸载指定技能（交互确认）
npx skills remove -s exam-plan

# 指定技能 + 跳过确认
npx skills remove -s exam-plan -y

# 只从指定宿主移除
npx skills remove -s exam-plan -a claude-code

# 卸载全局安装的技能
npx skills remove -s exam-plan -g

# 卸载全部技能
npx skills remove --all -y
```

---

## 命令速查

### 规划与档案

```bash
node skills/exam-plan/scripts/profile.mjs show
node skills/exam-plan/scripts/profile.mjs set --name "张三" --exam "guokao" --region 广东 --identity working --target-date 2026-11-29 --daily-minutes 120
node skills/exam-plan/scripts/profile.mjs plan --file plan.md
node skills/exam-plan/scripts/profile.mjs reset --yes
```

### 题库与刷题

```bash
node skills/exam-practice/scripts/practice.mjs import --file questions.md --subject "行测"
node skills/exam-practice/scripts/practice.mjs list --module "资料分析" --status new --limit 20
node skills/exam-practice/scripts/practice.mjs plan --days 30 --daily-minutes 45 --weak "数量关系"
node skills/exam-practice/scripts/practice.mjs today
node skills/exam-practice/scripts/practice.mjs record --id "q_..." --answer "B"
node skills/exam-practice/scripts/practice.mjs paper --subject 行测 --modules "资料分析:20,判断推理:35" --minutes 120
node skills/exam-practice/scripts/practice.mjs stats
```

### 错题本

```bash
node skills/exam-practice/scripts/practice.mjs error-add --topic "法考 刑法" --question "因果关系判断" --reason "依据记错"
node skills/exam-practice/scripts/practice.mjs error-list --status active
node skills/exam-practice/scripts/practice.mjs error-due
node skills/exam-practice/scripts/practice.mjs error-done --id "<错题 id>"
node skills/exam-practice/scripts/practice.mjs error-mastered --id "<错题 id>"
node skills/exam-practice/scripts/practice.mjs error-archive --id "<错题 id>"
```

### 判分

```bash
node skills/exam-grade/scripts/grade.mjs --type objective --correct "B" --user "C"
node skills/exam-grade/scripts/grade.mjs batch --file answers.json
node skills/exam-grade/scripts/grade.mjs --type subjective
```

### 导出

```bash
node skills/exam-export/scripts/export-markdown.mjs --title "今日复盘" --content "## 今日复盘\n\n- ..."
node skills/exam-export/scripts/convert-md-to-html.mjs --input output/今日复盘.md
node skills/exam-export/scripts/inline-html.mjs --input output/今日复盘.html
```

---

## 数据与隐私

| 路径 | 内容 |
|---|---|
| `data/profile.json` | 学习档案：考试、地区、身份、日期、每日时长、目标、计划 |
| `data/practice/bank.json` | 题库 |
| `data/practice/progress.json` | 题库作答进度与回刷状态 |
| `data/practice/plan.json` | 每日刷题计划 |
| `data/practice/errors.json` | 独立错题本 |
| `data/practice/paper.json` | 最近一次模考卷 |
| `data/practice/imports/` | 从 PDF/Word/图片转写出的标准题面 |
| `data/practice/assets/` | 题目图片 |
| `output/` | 导出的 Markdown、HTML、单文件 |

- `data/` 和 `output/` 应加入 `.gitignore`。
- 所有脚本只读写本地文件，不访问网络、不上传数据。
- 不保存密码、身份证号、准考证号、手机号等敏感信息。
- 删除题库、错题、档案前必须由用户确认。

---

## 项目结构

```text
.
├─ skills/                     # 用户真正需要的全部内容
│  ├─ exam-plan/               # 规划与档案
│  │  ├─ SKILL.md
│  │  ├─ references/           # 诊断、考试目录、公考/国企专项、计划模板、调整、流程、资料、档案结构、4 张经验卡
│  │  ├─ scripts/profile.mjs
│  │  └─ tests/
│  ├─ exam-learn/              # 学与讲
│  │  ├─ SKILL.md
│  │  └─ references/           # 路由、知识地图、考试语境、科目手册、题面契约、输出规范、11 张角色卡
│  ├─ exam-practice/           # 练习与复盘
│  │  ├─ SKILL.md
│  │  ├─ references/           # 导入格式、排程、数据结构、错题本、模考复盘、复盘周期
│  │  ├─ scripts/practice.mjs
│  │  └─ tests/
│  ├─ exam-grade/              # 判分与批改
│  │  ├─ SKILL.md
│  │  ├─ references/
│  │  ├─ scripts/grade.mjs
│  │  └─ tests/
│  ├─ exam-material/           # 素材
│  │  ├─ SKILL.md
│  │  └─ references/
│  ├─ exam-interview/          # 面试与实操
│  │  ├─ SKILL.md
│  │  └─ references/
│  └─ exam-export/             # 资料导出
│     ├─ SKILL.md
│     ├─ references/
│     ├─ scripts/              # 三个入口脚本 + vendor 渲染器/运行时
│     └─ tests/
├─ tools/                      # 仓库内部开发工具，不随技能运行
│  ├─ build-vendor.mjs         # 重新打包渲染器与运行时库
│  ├─ validate.mjs             # 技能规范 / 自包含 / 功能结构校验
│  ├─ run-tests.mjs
│  ├─ src/                     # 渲染器可读源码
│  └─ tests/                   # 仓库级端到端测试
├─ docs/images/                # README 支持作者图片
├─ .claude-plugin/plugin.json  # Claude 插件清单（技能列表与版本）
├─ .github/workflows/          # 自动校验、打 tag、发 release
├─ AGENTS.md                   # 仓库开发规范
├─ LICENSE                     # AGPL-3.0-only
├─ package.json                # 仓库开发依赖与脚本
└─ README.md
```

> **再次强调**：用户安装/复制时只需要 `skills/` 下的技能目录。`tools/` 只用于维护者重新构建 vendor 产物；技能运行时不引用它。

---

## 开发与校验

```bash
npm install          # 安装仓库开发依赖（仅维护者需要）
npm run build:vendor # 重新打包 HTML 渲染器与运行时库
npm run validate     # 校验技能结构、frontmatter、功能章节、自包含与脚本语法
npm test             # 运行技能内测试
npm run check        # validate + test（提交前必跑）
```

校验会额外检查：

- 每个技能必须有 `## 角色`、`## 核心原则`、`## 何时使用`、`## 何时不使用`、`## 执行流程`、`## 输出格式`、`## 安全边界`、`## 完成标准`。
- `description` 不超过 800 字符，必须同时说明“做什么”和“什么时候用”。
- 不允许出现已合并/删除的旧技能名。
- README 必须列出全部技能，且不能残留旧技能名。
- `SKILL.md` 不超过 500 行。

`exam-export` 的 `scripts/vendor/` 是构建产物，已提交到仓库，普通用户不需要安装依赖。

---

## 分支与发布

本项目采用「主干 + 短生命周期分支」的开发模型，并遵循 **每次提交都打 tag、发 release** 的发布规则。

### 分支模型

| 分支 | 用途 | 生命周期 |
|---|---|---|
| `main` / `master` | 唯一长期分支，受保护；每次推送自动校验、打 tag、发预发布 | 永久 |
| `feat/<issue>-<slug>` | 新功能 | 合并后删除 |
| `fix/<issue>-<slug>` | 缺陷修复 | 合并后删除 |
| `docs/<slug>` | 文档 | 合并后删除 |
| `refactor/<slug>` | 重构 | 合并后删除 |
| `test/<slug>` | 测试补充 | 合并后删除 |
| `chore/<slug>` | 构建、依赖、工具链 | 合并后删除 |
| `hotfix/<slug>` | 线上严重问题，从主干拉出 | 合并后删除 |

命名规则：`类型/简短描述`，全小写，单词用连字符，例如 `fix/12-export-path`。

### 提交规范

遵循 [Conventional Commits](https://www.conventionalcommits.org/)：

```text
<type>(<scope>): <subject>
```

- type：`feat` `fix` `docs` `refactor` `test` `chore` `perf` `build` `ci`
- scope：模块名，如 `plan` `learn` `practice` `grade` `material` `interview` `export` `release`
- 一个提交只做一件事；禁止 `update`、`fix bug` 之类无意义信息
- 第三方贡献必须签名：`git commit -s`（DCO）

### 发布规则（每次提交都要 tag + release）

- **主干每次推送**：`.github/workflows/release-on-main.yml` 自动执行
  1. `npm ci`
  2. `npm run build:vendor`
  3. `npm run check`
  4. 打包 `skills/` 为 `ai-agent-exam-skills.zip`
  5. 创建 tag `v<版本>-build.<运行号>` 并发布 **prerelease**
- **正式版本**：维护者更新 `package.json` 版本号，打 `vX.Y.Z` tag 并推送；
  `.github/workflows/release-tag.yml` 会校验、打包并发布正式 release。
- 每个 release 都附带 `ai-agent-exam-skills.zip`，解压后把 `skills/` 下需要的目录复制到宿主即可。
- 重跑同一工作流时，release 会补传/覆盖产物，保持幂等。

> 本地提交后请确保推送主干或创建 tag，让工作流完成 tag 与 release。

---

## 开源协议

本项目以 [AGPL-3.0-only](LICENSE) 协议开源。

**开源不等于免费。** 作者没有任何义务提供免费的技术支持或安装指导；不会用的地方，请先问 AI。要提意见，请使用仓库的 Issue；不会用 Issue 也可以问 AI。

**允许商用，但必须完全开源。** 用本项目二次开发赚钱，或将其集成进已有项目赚钱，你必须完整开源相关的全部源码；哪怕只是把改造后的项目部署到云服务上提供给用户使用，也必须完全开源云服务端的源码。所有基于本软件的下游二开产品都允许商用，但必须无条件开源全部内容：禁止闭源提供 Web 服务，禁止闭源分发各端软件给他人使用。

---

## 过渡项目：AI Agent Gwy Skills

> 仓库地址：[github.com/jiangqiang1996/ai-agent-gwy](https://github.com/jiangqiang1996/ai-agent-gwy)

**AI Agent Gwy Skills** 是作者早期的公考/事业单位专项版本，围绕国考、省考、事业单位的“行测、申论、公基、综应、面试”构建学习闭环。它的功能已经并入本项目，当前仅作为**过渡期项目**保留，方便老用户继续使用和迁移。

新用户和后续维护请统一使用本项目 **AI Agent Exam Skills**，不要同时安装两套同类技能，以免代理误判触发词。

如果你需要查看旧版实现，可以访问：

```bash
npx skills add https://github.com/jiangqiang1996/ai-agent-gwy.git
```

---

## 作者的另一款开源软件：墨灵 InkMind

> 仓库地址：[github.com/jiangqiang1996/InkMind](https://github.com/jiangqiang1996/InkMind)

如果你除了备考，还对写小说感兴趣，可以看看作者的另一款开源软件 **墨灵（InkMind）**。它是一款面向小说作者的 AI 辅助创作桌面应用，把灵感、世界观、角色、大纲、正文、检查修复、封面与发版串成一条完整的创作流程；作品以文件形式保存在本地，随时可以编辑、迁移和备份。

### 现在开始写小说，正是好时候

- **门槛被 AI 拉低了**：过去卡在文笔、结构和知识储备上的问题，现在可以由 AI 补位，你只需要负责创意和判断。
- **一个人也能完成一部作品**：从设定到成稿，重复性工作可以交给工具，个人作者也能稳定更新。
- **好故事一直缺**：短剧、漫剧、有声、影视改编都在找内容，小说是成本最低的故事源头。
- **创作本身就是积累**：写作训练表达、结构和共情能力，这些能力在备考、工作和自媒体里同样用得上。
- **先写，才会有作品**：工具再好，故事也得有人写。第一部不必完美，写出来最重要。

想动手的话，直接去仓库看看：[jiangqiang1996/InkMind](https://github.com/jiangqiang1996/InkMind)。

---

## 相关链接

- 代码仓库：[github.com/jiangqiang1996/ai-agent-exam](https://github.com/jiangqiang1996/ai-agent-exam)
- 公职考试过渡项目：[github.com/jiangqiang1996/ai-agent-gwy](https://github.com/jiangqiang1996/ai-agent-gwy)
- 墨灵 InkMind（AI 辅助小说创作）：[github.com/jiangqiang1996/InkMind](https://github.com/jiangqiang1996/InkMind)
- Agent Skills 规范：[agentskills.io/specification](https://agentskills.io/specification)
- 技能安装 CLI：[skills](https://www.npmjs.com/package/skills)

## 支持作者

开源一个软件并不容易，哪怕用 AI 开发，同样需要时间和成本：AI 可以完成 80% 的工作，剩下的 20% 往往要付出更多。如果你经济上比较宽裕，可以请作者喝一杯咖啡：

![赞赏码](docs/images/%E8%B5%9E%E8%B5%8F%E7%A0%81.png)

没有大家的支持，任何开源项目都走不长远。

如果暂时不方便经济支持，关注作者的微信公众号和微信视频号，同样是对作者的助力：

![公众号](docs/images/%E5%85%AC%E4%BC%97%E5%8F%B7.png)
![微信视频号](docs/images/%E5%BE%AE%E4%BF%A1%E8%A7%86%E9%A2%91%E5%8F%B7.jpg)

也欢迎关注作者的抖音号，作者会不定时直播分享 ComfyUI、漫剧、小说与 AI 使用技巧：

![抖音号](docs/images/%E6%8A%96%E9%9F%B3%E5%8F%B7.png)
