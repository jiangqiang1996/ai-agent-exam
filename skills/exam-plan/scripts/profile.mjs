#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const SCHEMA_VERSION = 3;
const PLAN_LIMIT = 5000;

const REGIONS = [
  "北京", "天津", "上海", "重庆", "河北", "山西", "辽宁", "吉林", "黑龙江",
  "江苏", "浙江", "安徽", "福建", "江西", "山东", "河南", "湖北", "湖南",
  "广东", "海南", "四川", "贵州", "云南", "陕西", "甘肃", "青海", "台湾",
  "内蒙古", "广西", "西藏", "宁夏", "新疆", "香港", "澳门", "全国",
];

const EXAM_MAP = {
  "国考": "guokao",
  guokao: "guokao",
  "省考": "shengkao",
  shengkao: "shengkao",
  "选调": "xuanzhao",
  "选调生": "xuanzhao",
  xuanzhao: "xuanzhao",
  "事业单位": "shiyedanwei",
  shiyedanwei: "shiyedanwei",
  "国企": "guoqi",
  "国企招聘": "guoqi",
  guoqi: "guoqi",
  "军队文职": "junduiwenzhi",
  junduiwenzhi: "junduiwenzhi",
  "银行招聘": "yinhangzhaopin",
  yinhangzhaopin: "yinhangzhaopin",
  "软考": "ruankao",
  ruankao: "ruankao",
  "计算机等级": "ncre",
  ncre: "ncre",
  "通信工程师": "tongxin",
  tongxin: "tongxin",
  "法考": "fakao",
  "法律职业资格": "fakao",
  fakao: "fakao",
  cpa: "cpa",
  "注册会计师": "cpa",
  "税务师": "cta",
  cta: "cta",
  "会计职称": "kuaiji",
  "初级会计": "kuaiji",
  "中级会计": "kuaiji",
  "高级会计": "kuaiji",
  kuaiji: "kuaiji",
  "经济师": "jingji",
  jingji: "jingji",
  "审计师": "shenji",
  shenji: "shenji",
  "统计师": "tongji",
  tongji: "tongji",
  "资产评估师": "zichan",
  zichan: "zichan",
  "证券从业": "zhengquan",
  zhengquan: "zhengquan",
  "基金从业": "jijin",
  jijin: "jijin",
  "银行从业": "yinhang",
  yinhang: "yinhang",
  "期货从业": "qihuo",
  qihuo: "qihuo",
  "教资": "jiaoshi",
  "教师资格": "jiaoshi",
  jiaoshi: "jiaoshi",
  "教师招聘": "jiaozhao",
  jiaozhao: "jiaozhao",
  "普通话": "putonghua",
  putonghua: "putonghua",
  "执业医师": "yishi",
  "医师资格": "yishi",
  yishi: "yishi",
  "执业药师": "yaoshi",
  yaoshi: "yaoshi",
  "护士执业": "hushi",
  "护士资格": "hushi",
  hushi: "hushi",
  "卫生资格": "weisheng",
  weisheng: "weisheng",
  "健康管理师": "jiankang",
  jiankang: "jiankang",
  "建造师": "jianzaoshi",
  "一建": "jianzaoshi",
  "二建": "jianzaoshi",
  jianzaoshi: "jianzaoshi",
  "造价工程师": "zaojia",
  zaojia: "zaojia",
  "监理工程师": "jianli",
  jianli: "jianli",
  "消防工程师": "xiaofang",
  xiaofang: "xiaofang",
  "安全工程师": "anquan",
  anquan: "anquan",
  "建筑师": "jianzhu",
  jianzhu: "jianzhu",
  "房地产估价师": "fangdichan",
  fangdichan: "fangdichan",
  "环境影响评价工程师": "huanping",
  huanping: "huanping",
  "咨询工程师": "zixun",
  zixun: "zixun",
  "注册测绘师": "cehui",
  cehui: "cehui",
  "社工": "shegong",
  "社会工作者": "shegong",
  shegong: "shegong",
  "人力资源管理师": "renli",
  renli: "renli",
  "导游": "daoyou",
  "导游资格": "daoyou",
  daoyou: "daoyou",
  "专利代理师": "zhuanli",
  zhuanli: "zhuanli",
  "出版专业": "chuban",
  chuban: "chuban",
  "心理咨询师": "xinli",
  xinli: "xinli",
  catti: "catti",
  "翻译资格": "catti",
  "其他": "other",
  other: "other",
};

const EXAM_LABELS = {
  guokao: "国考",
  shengkao: "省考",
  xuanzhao: "选调生",
  shiyedanwei: "事业单位",
  guoqi: "国企招聘",
  junduiwenzhi: "军队文职",
  yinhangzhaopin: "银行招聘",
  ruankao: "软考",
  ncre: "计算机等级",
  tongxin: "通信工程师",
  fakao: "法考",
  cpa: "CPA",
  cta: "税务师",
  kuaiji: "会计职称",
  jingji: "经济师",
  shenji: "审计师",
  tongji: "统计师",
  zichan: "资产评估师",
  zhengquan: "证券从业",
  jijin: "基金从业",
  yinhang: "银行从业",
  qihuo: "期货从业",
  jiaoshi: "教资",
  jiaozhao: "教师招聘",
  putonghua: "普通话",
  yishi: "执业医师",
  yaoshi: "执业药师",
  hushi: "护士执业",
  weisheng: "卫生资格",
  jiankang: "健康管理师",
  jianzaoshi: "建造师",
  zaojia: "造价工程师",
  jianli: "监理工程师",
  xiaofang: "消防工程师",
  anquan: "安全工程师",
  jianzhu: "建筑师",
  fangdichan: "房地产估价师",
  huanping: "环境影响评价工程师",
  zixun: "咨询工程师",
  cehui: "注册测绘师",
  shegong: "社工",
  renli: "人力资源管理师",
  daoyou: "导游",
  zhuanli: "专利代理师",
  chuban: "出版专业",
  xinli: "心理咨询师",
  catti: "CATTI",
  other: "其他",
};

const VALID_IDENTITIES = new Set(["working", "campus", "fulltime", "other"]);

const IDENTITY_ALIASES = {
  "在职": "working",
  "应届": "campus",
  "在校": "campus",
  "全职": "fulltime",
  "全职备考": "fulltime",
  "其他": "other",
};

function out(payload, code = 0) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  process.exitCode = code;
}

function fail(action, message) {
  out({ ok: false, action, error: message }, 1);
}

function parseArgs(argv) {
  const options = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      options._.push(arg);
      continue;
    }
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      options[key] = true;
      continue;
    }
    options[key] = next;
    i += 1;
  }
  return options;
}

function rootOf(options) {
  return resolve(options.root || process.cwd());
}

function profilePath(root) {
  return join(root, "data", "profile.json");
}

function ensureDir(path) {
  mkdirSync(path, { recursive: true });
}

function atomicWrite(path, content) {
  ensureDir(dirname(path));
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, content, "utf8");
  try {
    if (existsSync(path)) unlinkSync(path);
    renameSync(tmp, path);
  } catch (error) {
    try {
      if (existsSync(path)) unlinkSync(path);
      renameSync(tmp, path);
    } catch {
      throw error;
    }
  }
}

function readProfile(root) {
  const path = profilePath(root);
  if (!existsSync(path)) return null;
  let raw;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw new Error("学习档案无法解析，请修复或删除 data/profile.json 后重试");
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || typeof raw.name !== "string") {
    throw new Error("学习档案格式错误：根节点必须是包含 name 的对象");
  }
  return raw;
}

function saveProfile(root, profile) {
  profile.updatedAt = new Date().toISOString();
  atomicWrite(profilePath(root), JSON.stringify(profile, null, 2));
}

function isUnset(raw) {
  return raw === undefined || raw === null || raw === "" || raw === "unset";
}

function normalizeName(raw) {
  if (isUnset(raw)) return null;
  if (raw === true) throw new Error("--name 需要提供名字；清空请写 --name unset");
  const value = String(raw).trim();
  if (!value) return null;
  if (value.length > 40) throw new Error("名字不能超过 40 字");
  if (/[\u0000-\u001f]/.test(value)) throw new Error("名字不能包含控制字符");
  return value;
}

function normalizeExamTypes(raw, { strict = true } = {}) {
  if (isUnset(raw)) return [];
  const values = Array.isArray(raw) ? raw : String(raw).split(/[,，、;；]/);
  const result = [];
  for (const value of values) {
    const key = String(value).trim();
    if (!key) continue;
    const normalized = EXAM_MAP[key] || EXAM_MAP[key.toLowerCase()];
    if (normalized) {
      if (!result.includes(normalized)) result.push(normalized);
      continue;
    }
    if (/[\u3400-\u9fff]/.test(key) && key.length <= 40) {
      if (!result.includes(key)) result.push(key);
      continue;
    }
    if (strict) {
      throw new Error(`无效考试类型 "${key}"。可写标准 key（如 ruankao、fakao、cpa、jiaoshi、jianzaoshi）或中文考试名称（如 软考高级、法考）`);
    }
  }
  return result;
}

function normalizeRegion(raw) {
  if (isUnset(raw)) return null;
  if (raw === true) throw new Error("--region 需要提供省份名称；清空请写 --region unset");
  const value = String(raw).trim()
    .replace(/(?:省|市|壮族自治区|回族自治区|维吾尔自治区|自治区|特别行政区)$/u, "");
  if (!REGIONS.includes(value)) {
    throw new Error(`无效地区 "${raw}"。可选：${REGIONS.join("、")}`);
  }
  return value;
}

function normalizeIdentity(raw) {
  if (isUnset(raw)) return null;
  if (raw === true) throw new Error("--identity 需要提供 working、campus、fulltime、other 或 unset");
  const value = String(raw).trim();
  if (VALID_IDENTITIES.has(value)) return value;
  if (IDENTITY_ALIASES[value]) return IDENTITY_ALIASES[value];
  throw new Error(`无效身份 "${value}"。可选：working、campus、fulltime、other、unset`);
}

function normalizeTargetDate(raw) {
  if (isUnset(raw)) return null;
  if (raw === true) throw new Error("--target-date 需要提供 YYYY-MM-DD 日期；清空请写 --target-date unset");
  const value = String(raw).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`无效考试日期 "${value}"，请使用 YYYY-MM-DD`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`无效考试日期 "${value}"，请使用真实日期`);
  }
  return value;
}

function normalizeDailyMinutes(raw) {
  if (isUnset(raw)) return null;
  if (raw === true) throw new Error("--daily-minutes 需要提供 15–720 之间的整数；清空请写 --daily-minutes unset");
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 15 || value > 720) {
    throw new Error(`无效每日时长 "${raw}"，请提供 15–720 之间的整数分钟`);
  }
  return value;
}

function normalizeGoal(raw) {
  if (isUnset(raw)) return null;
  if (raw === true) throw new Error("--goal 需要提供目标内容；清空请写 --goal unset");
  const value = String(raw).trim();
  if (!value) return null;
  if (value.length > 200) throw new Error("目标描述不能超过 200 字");
  return value;
}

function formatExamTypes(types) {
  if (!Array.isArray(types) || types.length === 0) return "未设置";
  return types.map((type) => EXAM_LABELS[type] || type).join("、");
}

function formatIdentity(identity) {
  if (identity === "working") return "在职";
  if (identity === "campus") return "在校";
  if (identity === "fulltime") return "全职备考";
  if (identity === "other") return "其他";
  return "未设置";
}

function summarize(profile) {
  const plan = profile.studyPlan ? `已保存（${profile.studyPlan.createdAt.slice(0, 10)}）` : "未保存";
  return [
    `名字：${profile.name}`,
    `身份：${formatIdentity(profile.identity)}`,
    `考试类型：${formatExamTypes(profile.examTypes)}`,
    `地区：${profile.region || "未设置"}`,
    `考试日期：${profile.targetDate || "未设置"}`,
    `每日可投入：${profile.dailyMinutes ? `${profile.dailyMinutes} 分钟` : "未设置"}`,
    `目标：${profile.goal || "未设置"}`,
    `学习计划：${plan}`,
  ].join("\n");
}

function newProfile(name) {
  const now = new Date().toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    version: 0,
    name: name || "考生",
    createdAt: now,
    updatedAt: now,
    identity: null,
    examTypes: [],
    region: null,
    targetDate: null,
    dailyMinutes: null,
    goal: null,
    studyPlan: null,
  };
}

function sameList(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function handleSet(options, root) {
  const current = readProfile(root);
  const next = current ? { ...current } : newProfile();
  const changes = [];
  const fields = ["name", "exam", "region", "identity", "target-date", "daily-minutes", "goal"];
  const hasField = fields.some((key) => options[key] !== undefined);
  if (!hasField) {
    throw new Error("至少提供一个字段，例如 --exam 软考,法考 --target-date 2027-05-23 --daily-minutes 120");
  }

  if (options.name !== undefined) {
    const name = normalizeName(options.name);
    if (!name) throw new Error("--name 不能为空；清空名字请直接重置档案");
    if (name !== next.name) {
      next.name = name;
      changes.push(`名字→${name}`);
    }
  }
  if (options.exam !== undefined) {
    const examTypes = normalizeExamTypes(options.exam);
    if (!sameList(examTypes, next.examTypes || [])) {
      next.examTypes = examTypes;
      changes.push(`考试类型→${formatExamTypes(examTypes)}`);
    }
  }
  if (options.region !== undefined) {
    const region = normalizeRegion(options.region);
    if (region !== next.region) {
      next.region = region;
      changes.push(`地区→${region || "未设置"}`);
    }
  }
  if (options.identity !== undefined) {
    const identity = normalizeIdentity(options.identity);
    if (identity !== next.identity) {
      next.identity = identity;
      changes.push(`身份→${formatIdentity(identity)}`);
    }
  }
  if (options["target-date"] !== undefined) {
    const targetDate = normalizeTargetDate(options["target-date"]);
    if (targetDate !== next.targetDate) {
      next.targetDate = targetDate;
      changes.push(`考试日期→${targetDate || "未设置"}`);
    }
  }
  if (options["daily-minutes"] !== undefined) {
    const dailyMinutes = normalizeDailyMinutes(options["daily-minutes"]);
    if (dailyMinutes !== next.dailyMinutes) {
      next.dailyMinutes = dailyMinutes;
      changes.push(`每日可投入→${dailyMinutes ? `${dailyMinutes} 分钟` : "未设置"}`);
    }
  }
  if (options.goal !== undefined) {
    const goal = normalizeGoal(options.goal);
    if (goal !== next.goal) {
      next.goal = goal;
      changes.push(`目标→${goal || "未设置"}`);
    }
  }

  if (changes.length === 0) {
    out({ ok: true, action: "set", status: "unchanged", message: "没有需要更新的字段", profile: next });
    return;
  }

  next.schemaVersion = SCHEMA_VERSION;
  next.version = (next.version || 0) + 1;
  saveProfile(root, next);
  out({
    ok: true,
    action: "set",
    status: current ? "updated" : "created",
    message: `${current ? "资料已更新" : "已创建学习档案"}：${changes.join("，")}\n${summarize(next)}`,
    changes,
    profile: next,
  });
}

function handlePlan(options, root) {
  const profile = readProfile(root);
  if (!profile) throw new Error("还没有学习档案，请先运行 set 保存考试信息和时间约束");
  let content = "";
  if (typeof options.file === "string") {
    const path = resolve(root, options.file);
    if (!existsSync(path)) throw new Error(`找不到计划文件：${options.file}`);
    content = readFileSync(path, "utf8");
  } else if (typeof options.content === "string") {
    content = options.content;
  }
  if (!content.trim()) throw new Error("必须提供 --file 或 --content");

  const full = content.trim();
  profile.studyPlan = {
    content: full.slice(0, PLAN_LIMIT),
    createdAt: new Date().toISOString(),
  };
  profile.version = (profile.version || 0) + 1;
  saveProfile(root, profile);
  const truncated = full.length > PLAN_LIMIT;
  out({
    ok: true,
    action: "plan",
    status: "saved",
    message: truncated ? "学习计划已保存，但超过 5000 字的部分未保存" : "学习计划已保存",
    truncated,
    profile,
  });
}

function handleReset(options, root) {
  if (options.yes !== true) {
    throw new Error("重置会删除 data/profile.json，确认后请加 --yes");
  }
  const path = profilePath(root);
  if (!existsSync(path)) {
    out({ ok: true, action: "reset", status: "empty", message: "没有学习档案，无需重置" });
    return;
  }
  unlinkSync(path);
  out({ ok: true, action: "reset", status: "removed", message: "学习档案已删除" });
}

function usage() {
  return [
    "用法：node scripts/profile.mjs <show|set|plan|reset> [options]",
    "",
    "show    查看当前档案",
    "set     --name 张三 --exam 软考,法考 --region 广东 --identity working --target-date 2027-05-23 --daily-minutes 120 --goal \"软考高级一次通过\"",
    "plan    --file plan.md | --content \"计划正文\"",
    "reset   --yes",
    "",
    "set 只更新传入的字段；清空字段写 unset，例如 --region unset。",
  ].join("\n");
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const action = options._[0];
  const root = rootOf(options);

  if (!action || action === "help") {
    out({ ok: true, action: "help", message: usage() });
    return;
  }

  try {
    switch (action) {
      case "show": {
        const profile = readProfile(root);
        if (!profile) {
          out({
            ok: true,
            action,
            status: "empty",
            message: "还没有学习档案；先收集考试名称、级别、地区、身份、考试日期、每日时长和目标，再用 set 保存。",
            profile: null,
          });
          return;
        }
        out({ ok: true, action, status: "loaded", message: summarize(profile), profile });
        return;
      }
      case "set":
        handleSet(options, root);
        return;
      case "plan":
        handlePlan(options, root);
        return;
      case "reset":
        handleReset(options, root);
        return;
      default:
        fail(action, `未知操作 "${action}"\n${usage()}`);
    }
  } catch (error) {
    fail(action, error instanceof Error ? error.message : String(error));
  }
}

main();
