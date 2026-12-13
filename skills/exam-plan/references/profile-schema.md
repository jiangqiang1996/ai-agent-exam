# 学习档案数据结构

## 1. 数据位置

```text
data/
  profile.json    # 单份本地学习档案
```

- 默认写入当前工作目录的 `data/profile.json`，该目录应加入 `.gitignore`。
- 只有一份档案，不再有用户索引、UUID 目录或多档案列表。
- 写入采用“临时文件 + 重命名”的原子写法。
- 脚本只使用 Node 标准库，不联网、不上传。

## 2. 档案结构

```json
{
  "schemaVersion": 3,
  "version": 4,
  "name": "张三",
  "createdAt": "2026-12-13T08:00:00.000Z",
  "updatedAt": "2026-12-13T09:30:00.000Z",
  "identity": "working",
  "examTypes": ["ruankao", "fakao"],
  "region": "广东",
  "targetDate": "2027-05-23",
  "dailyMinutes": 120,
  "goal": "软考高级 信息系统项目管理师，一次通过",
  "studyPlan": {
    "content": "计划正文",
    "createdAt": "2026-12-13T09:30:00.000Z"
  }
}
```

| 字段 | 类型 | 说明 |
|---|---|---|
| `schemaVersion` | number | 固定为 3 |
| `version` | number | 每次有效修改加 1，用于判断档案是否变化 |
| `name` | string | 1–40 字，不含控制字符 |
| `createdAt` / `updatedAt` | string | ISO 时间 |
| `identity` | string/null | `working`、`campus`、`fulltime`、`other` |
| `examTypes` | array | 标准 key 或自定义中文考试名称，可多选 |
| `region` | string/null | 省级行政区名称或 `全国` |
| `targetDate` | string/null | `YYYY-MM-DD` |
| `dailyMinutes` | number/null | 15–720 的整数 |
| `goal` | string/null | 最多 200 字 |
| `studyPlan` | object/null | `{ content, createdAt }`，正文最多 5000 字 |

## 3. 身份取值

| 值 | 含义 |
|---|---|
| `working` | 在职 |
| `campus` | 在校 / 应届 |
| `fulltime` | 全职备考 |
| `other` | 其他 |

中文别名 `在职`、`应届`、`在校`、`全职`、`全职备考` 会被归一为上述值。

## 4. 常见考试 key

`guokao`（国考）、`shengkao`（省考）、`xuanzhao`（选调生）、`shiyedanwei`（事业单位）、`guoqi`（国企招聘）、`junduiwenzhi`（军队文职）、`yinhangzhaopin`（银行招聘）、`ruankao`（软考）、`ncre`（计算机等级）、`tongxin`（通信工程师）、`fakao`（法考）、`cpa`、`cta`（税务师）、`kuaiji`（会计职称）、`jingji`（经济师）、`shenji`（审计师）、`tongji`（统计师）、`zichan`（资产评估师）、`zhengquan`（证券从业）、`jijin`（基金从业）、`yinhang`（银行从业）、`qihuo`（期货从业）、`jiaoshi`（教资）、`jiaozhao`（教师招聘）、`putonghua`（普通话）、`yishi`（执业医师）、`yaoshi`（执业药师）、`hushi`（护士执业）、`weisheng`（卫生资格）、`jiankang`（健康管理师）、`jianzaoshi`（建造师）、`zaojia`（造价工程师）、`jianli`（监理工程师）、`xiaofang`（消防工程师）、`anquan`（安全工程师）、`jianzhu`（建筑师）、`fangdichan`（房地产估价师）、`huanping`（环境影响评价工程师）、`zixun`（咨询工程师）、`cehui`（注册测绘师）、`shegong`（社工）、`renli`（人力资源管理师）、`daoyou`（导游）、`zhuanli`（专利代理师）、`chuban`（出版专业）、`xinli`（心理咨询师）、`catti`（CATTI）、`other`（其他）。

也可以直接写中文考试名称，例如 `--exam "国考,事业单位,软考高级"`；无法映射的中文名称会原样保存。

## 5. 命令

```bash
node scripts/profile.mjs show
node scripts/profile.mjs set --name "张三" --exam "ruankao,fakao" --region 广东 --identity working --target-date 2027-05-23 --daily-minutes 120 --goal "软考高级一次通过"
node scripts/profile.mjs set --region 江苏 --daily-minutes 180
node scripts/profile.mjs plan --file plan.md
node scripts/profile.mjs plan --content "计划正文"
node scripts/profile.mjs reset --yes
```

`set` 只修改传入字段；清空字段写 `unset`。所有字段先校验，再一次性写入；任一字段非法时旧档案保持不变。

## 6. 隐私与安全

- 不保存密码、身份证号、准考证号、手机号。
- 不把档案上传到远程服务。
- 不在回答中完整回显内部时间戳和文件路径。
- 重置会删除档案，执行前必须让用户明确确认。
- 档案损坏时明确报错，不静默覆盖。
