// AgentRouter 自动签到（Egern 原生版）
// 原脚本：ddgksf2013/Scripts agentrouter_checkin.js（QX / Loon / Surge / Node）
// 移植说明：原脚本是 Surge/QX 风格（$httpClient / $persistentStore / $done），
// Egern 不直接支持，改写为 Egern 原生格式（export default + ctx.http / ctx.notify）。
// 行为与原脚本一致：POST /api/user/login 登录即触发每日签到，
// 再查 /api/log/self/ 确认当天签到日志，最后推送通知并显示剩余额度。
// 账号填在模块设置里（AGENTROUTER_ACCOUNT，格式：邮箱#密码），只存在本机。

const BASE_URL = "https://agentrouter.org";
const LOGIN_PATH = "/api/user/login";
const USER_INFO_PATH = "/api/user/self";
const SELF_LOG_PATH = "/api/log/self/";
const SELF_LOG_HEADER = "New-API-User";
const CHECKIN_LOG_TYPE = 4;
const QUOTA_PER_DOLLAR = 500000;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36";
const TIMEOUT_MS = 20000;

function money(v) {
  if (v === null || v === undefined || v === "") return "未知";
  const n = Number(v);
  return Number.isFinite(n) ? "$" + n.toFixed(2) : "未知";
}

function quotaToDollars(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round((n / QUOTA_PER_DOLLAR) * 100) / 100 : null;
}

function parseAccount(raw) {
  const s = String(raw || "").trim();
  const i = s.indexOf("#");
  if (i < 0) return { email: s, password: "" };
  return { email: s.slice(0, i).trim(), password: s.slice(i + 1).trim() };
}

function collectAccounts(env) {
  const list = [];
  const multi = String(env.AGENTROUTER_ACCOUNTS || "").trim();
  if (multi) {
    try {
      const arr = JSON.parse(multi);
      if (Array.isArray(arr)) {
        arr.forEach((item, idx) => {
          if (!item || typeof item !== "object") return;
          const a = item.account
            ? parseAccount(item.account)
            : { email: String(item.email || "").trim(), password: String(item.password || "").trim() };
          if (a.email && a.password) {
            list.push({ name: String(item.name || "账号" + (idx + 1)), email: a.email, password: a.password });
          }
        });
      }
    } catch (e) {
      // 多账号 JSON 解析失败时回落到单账号
    }
  }
  if (!list.length) {
    const a = parseAccount(env.AGENTROUTER_ACCOUNT);
    if (a.email && a.password) list.push({ name: "默认账号", email: a.email, password: a.password });
  }
  return list;
}

function cookieHeader(resp) {
  let values = [];
  try {
    const all = resp.headers.getAll ? resp.headers.getAll("set-cookie") : [];
    values = Array.isArray(all) ? all : all ? [all] : [];
  } catch (e) {
    const single = resp.headers.get ? resp.headers.get("set-cookie") : "";
    if (single) values = [single];
  }
  const pairs = [];
  values.forEach((raw) => {
    String(raw)
      .split(/,(?=\s*[^;,\s]+=)/)
      .forEach((c) => {
        const pair = c.split(";")[0].trim();
        if (/^[^=;\s]+=/.test(pair) && pairs.indexOf(pair) < 0) pairs.push(pair);
      });
  });
  return pairs.join("; ");
}

async function fetchJSON(ctx, url, options, policy) {
  const opts = { headers: options.headers || {}, timeout: TIMEOUT_MS };
  if (options.body !== undefined) opts.body = options.body;
  if (policy) opts.policy = policy;
  const resp =
    options.method === "POST" ? await ctx.http.post(url, opts) : await ctx.http.get(url, opts);
  const ct = String((resp.headers.get && resp.headers.get("content-type")) || "");
  if (ct.toLowerCase().indexOf("text/html") >= 0) {
    throw new Error("返回 HTML（HTTP " + resp.status + "），可能被 WAF 拦截或接口已变化");
  }
  let payload;
  try {
    payload = await resp.json();
  } catch (e) {
    throw new Error("返回非 JSON（HTTP " + resp.status + "）");
  }
  return { resp, payload };
}

function quotaDetails(data) {
  const remaining = quotaToDollars(data && data.quota);
  const used = quotaToDollars(data && data.used_quota);
  const total = quotaToDollars(data && data.total_quota);
  return {
    remaining,
    used,
    total:
      total !== null
        ? total
        : remaining !== null && used !== null
          ? Math.round((remaining + used) * 100) / 100
          : remaining,
  };
}

function agoText(sec) {
  const ago = Math.max(0, Math.floor(sec));
  if (ago < 60) return ago + " 秒前";
  if (ago < 3600) return Math.floor(ago / 60) + " 分钟前";
  if (ago < 86400) return Math.floor(ago / 3600) + " 小时前";
  return Math.floor(ago / 86400) + " 天前";
}

async function verifyCheckin(ctx, baseUrl, uid, cookie, policy) {
  if (!uid) return { level: "error", detail: "缺少 uid，跳过日志核验" };
  const headers = {
    Accept: "application/json, text/plain, */*",
    "User-Agent": USER_AGENT,
    [SELF_LOG_HEADER]: String(uid),
  };
  if (cookie) headers.Cookie = cookie;
  let payload;
  try {
    const r = await fetchJSON(
      ctx,
      baseUrl + SELF_LOG_PATH + "?p=1&page_size=20",
      { method: "GET", headers },
      policy
    );
    payload = r.payload;
  } catch (e) {
    return { level: "error", detail: "日志查询异常: " + e.message };
  }
  const items = payload && payload.data && Array.isArray(payload.data.items) ? payload.data.items : [];
  let newest = null;
  items.forEach((item) => {
    if (!item || typeof item !== "object") return;
    const content = String(item.content || "");
    const isCheckin = content.indexOf("签到成功") >= 0 || Number(item.type) === CHECKIN_LOG_TYPE;
    const ts = Number(item.created_at);
    if (isCheckin && Number.isFinite(ts) && (newest === null || ts > newest)) newest = ts;
  });
  if (newest === null) return { level: "none", detail: "日志中未找到任何签到记录" };
  const now = Math.floor(Date.now() / 1000);
  const ago = agoText(now - newest);
  if (newest >= now - 300) return { level: "new", detail: "本次运行已生成签到日志（" + ago + "）" };
  if (newest >= now - 86400) return { level: "today", detail: "近 1 天内有签到记录（" + ago + "），本次未新增" };
  return { level: "none", detail: "最近一条签到日志较旧（" + ago + "）" };
}

async function checkinAccount(ctx, account, baseUrl, policy) {
  const name = account.name || "默认账号";
  const scrub = (s) =>
    String(s || "").split(account.password).join("***");
  const fail = (message) => ({
    name,
    status: "fail",
    message,
    quota: null,
    usedQuota: null,
    totalQuota: null,
  });

  let login;
  try {
    login = await fetchJSON(
      ctx,
      baseUrl + LOGIN_PATH,
      {
        method: "POST",
        headers: {
          "User-Agent": USER_AGENT,
          "Content-Type": "application/json",
          Accept: "application/json, text/plain, */*",
          Referer: baseUrl + "/login",
          Origin: baseUrl,
        },
        body: JSON.stringify({ username: account.email, password: account.password }),
      },
      policy
    );
  } catch (e) {
    return fail("登录请求异常: " + scrub(e.message || e));
  }

  const payload = login.payload;
  if (!payload || !payload.success) {
    return fail("登录失败: " + scrub((payload && payload.message) || "未知错误"));
  }

  const data = payload.data && typeof payload.data === "object" ? payload.data : {};
  const checkedIn = Boolean(data.checked_in);
  const username = String(data.username || data.display_name || account.email);
  const cookie = cookieHeader(login.resp);
  const uid = data.id;

  let details = quotaDetails(data);
  let warning = "";
  if (uid) {
    try {
      const headers = {
        Accept: "application/json, text/plain, */*",
        "User-Agent": USER_AGENT,
        [SELF_LOG_HEADER]: String(uid),
      };
      if (cookie) headers.Cookie = cookie;
      const r = await fetchJSON(ctx, baseUrl + USER_INFO_PATH, { method: "GET", headers }, policy);
      if (r.resp.status === 200 && r.payload && r.payload.success && r.payload.data) {
        const d = quotaDetails(r.payload.data);
        if (d.remaining !== null || d.used !== null || d.total !== null) details = d;
        else warning = "账户资料中未找到 quota / used_quota / total_quota";
      } else {
        warning = "账户额度接口返回 HTTP " + r.resp.status;
      }
    } catch (e) {
      warning = "账户额度查询异常: " + e.message;
    }
  } else {
    warning = "缺少 uid，无法查询完整账户额度";
  }

  let message;
  if (checkedIn) {
    const v = await verifyCheckin(ctx, baseUrl, uid, cookie, policy);
    if (v.level === "new" || v.level === "today") {
      message = "签到成功，日志已确认（" + v.detail + "）";
    } else {
      message = "登录成功且服务端返回已签到，但日志未确认: " + v.detail;
      if (!cookie) message += "；登录响应中未读取到 Set-Cookie";
    }
  } else {
    message = "登录成功，但 checked_in=false（可能今日额度已发或接口变化）";
  }
  if (warning) message += "；" + warning;

  return {
    name,
    status: "success",
    message,
    username,
    quota: details.remaining,
    usedQuota: details.used,
    totalQuota: details.total,
  };
}

export default async function (ctx) {
  const env = ctx.env || {};
  const baseUrl = String(env.AGENTROUTER_BASE_URL || BASE_URL).replace(/\/+$/, "");
  const policy = String(env.AGENTROUTER_POLICY || "").trim() || undefined;
  const accounts = collectAccounts(env);

  if (!accounts.length) {
    ctx.notify({
      title: "[AgentRouter] 签到失败",
      body: "未检测到有效账号配置：请在模块设置里填写账号（邮箱#密码）",
    });
    return;
  }

  const results = [];
  for (const account of accounts) {
    results.push(await checkinAccount(ctx, account, baseUrl, policy));
  }

  const failures = results.filter((r) => r.status === "fail").length;
  const blocks = results
    .map((r) => {
      const icon = r.status === "fail" ? "❌" : "✅";
      return (
        icon +
        " " +
        r.name +
        "\n" +
        r.message +
        "\n剩余额度: " +
        money(r.quota) +
        "｜已用: " +
        money(r.usedQuota) +
        "｜总额度: " +
        money(r.totalQuota)
      );
    })
    .join("\n\n");
  const title = failures
    ? "[AgentRouter] 签到完成（失败 " + failures + "/" + results.length + "）"
    : "[AgentRouter] 签到成功（" + results.length + " 个账号）";
  ctx.notify({ title, body: blocks });
}
