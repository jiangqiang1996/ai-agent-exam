# 学习档案数据结构

## 1. 文件布局

```text
data/
  users/
    <uuid>.json
  system/
    identity-index.json
```

- 一个用户一份档案，文件名使用 UUID。
- `identity-index.json` 记录名字占用状态，避免重名。
- 写入采用临时文件 + 重命名，避免半写入。
- `data/` 必须加入 `.gitignore`。

## 2. 档案结构

```json
{
  "schemaVersion": 2,
  "profileVersion": 0,
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "张三",
  "createdAt": "2026-01-01T00:00:00.000Z",
  "identity": "working",
  "examTypes": ["ruankao", "fakao"],
  "region": "广东",
  "targetDate": "2027-05-23",
  "dailyMinutes": 120,
  "goal": "软考高级 信息系统项目管理师，一次通过",
  "studyPlan": {
    "content": "计划正文",
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

## 3. 字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `schemaVersion` | number | 当前为 2 |
| `profileVersion` | number | 档案修订号，每次更新递增 |
| `id` | string | UUID 或旧档案文件名 |
| `name` | string | 显示名，不能为空 |
| `createdAt` | string | ISO 时间 |
| `identity` | string/null | `working`、`campus`、`fulltime`、`other` |
| `examTypes` | array | 标准 key 或自定义中文考试名 |
| `region` | string/null | 省级名称或 `全国` |
| `targetDate` | string/null | `YYYY-MM-DD` |
| `dailyMinutes` | number/null | 15–720 |
| `goal` | string/null | 最多 200 字 |
| `studyPlan` | object/null | `content` 最多 5000 字，`createdAt` 为 ISO 时间 |

## 4. 考试类型 key

### 公职与国企

`guokao`（国考）、`shengkao`（省考）、`xuanzhao`（选调生）、`shiyedanwei`（事业单位）、`guoqi`（国企招聘）、`junduiwenzhi`（军队文职）、`yinhangzhaopin`（银行招聘）

### 计算机

`ruankao`（软考）、`ncre`（计算机等级）、`tongxin`（通信工程师）、`vendor-cert`（厂商认证）

### 法律

`fakao`（法考）、`compliance`（合规/企业法务）

### 财会金融

`cpa`、`cta`（税务师）、`kuaiji`（会计职称）、`jingji`（经济师）、`shenji`（审计师）、`tongji`（统计师）、`zichan`（资产评估师）、`zhengquan`（证券从业）、`jijin`（基金从业）、`yinhang`（银行从业）、`qihuo`（期货从业）

### 教育

`jiaoshi`（教资）、`jiaozhao`（教师招聘）、`putonghua`（普通话）

### 建工

`jianzaoshi`（建造师）、`zaojia`（造价工程师）、`jianli`（监理工程师）、`xiaofang`（消防工程师）、`anquan`（安全工程师）、`jianzhu`（建筑师）、`fangdichan`（房地产估价师）、`huanping`（环境影响评价工程师）、`zixun`（咨询工程师）、`cehui`（注册测绘师）

### 医卫

`yishi`（执业医师）、`yaoshi`（执业药师）、`hushi`（护士执业）、`weisheng`（卫生资格）、`jiankang`（健康管理师）

### 管理社科

`shegong`（社工）、`renli`（人力资源管理师）、`daoyou`（导游）、`zhuanli`（专利代理师）、`chuban`（出版专业）、`xinli`（心理咨询师）

### 语言

`catti`（CATTI）、`fanyi`（翻译资格）

### 其他

`other`（其他职业考试）

> 也可以直接写中文考试名称，例如 `--exam "软考高级,法考"`。脚本会保留中文名称，方便记录级别和方向。

## 5. 地区

支持：

```text
北京、天津、上海、重庆、河北、山西、辽宁、吉林、黑龙江、江苏、浙江、安徽、福建、江西、山东、河南、湖北、湖南、广东、海南、四川、贵州、云南、陕西、甘肃、青海、台湾、内蒙古、广西、西藏、宁夏、新疆、香港、澳门、全国
```

带后缀写法自动归一：

- `广东省` → `广东`
- `北京市` → `北京`
- `广西壮族自治区` → `广西`
- `新疆维吾尔自治区` → `新疆`

## 6. 身份

| 值 | 含义 |
|---|---|
| `working` | 在职 |
| `campus` | 在校 |
| `fulltime` | 全职备考 |
| `other` | 其他 |
| `null` | 未设置 |

中文别名：`在职`、`应届`/`在校`、`全职`/`全职备考`、`其他`。

## 7. 索引文件

```json
{
  "张三": {
    "displayName": "张三",
    "state": "claimed",
    "profileId": "550e8400-e29b-41d4-a716-446655440000",
    "reason": null,
    "updatedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

`state`：

- `claimed`：正常占用。
- `blocked`：档案损坏或冲突，需要修复。

## 8. 迁移

- 旧档案缺少 `id` 时，用文件名作为 id。
- 缺少 `targetDate`、`dailyMinutes`、`goal` 时补 `null`。
- 中文身份自动转成标准值。
- 未知考试类型保留为自定义名称，不丢弃。
- 不自动删除旧字段；读取时忽略未知字段。

## 9. 隐私

- 不保存密码、身份证号、准考证号、手机号。
- 不上传、不联网、不同步。
- 导出时去掉 UUID 和索引。
- 覆盖前二次确认。
