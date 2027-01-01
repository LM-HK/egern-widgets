// 票根去开屏 温和版v3（2027-01-01 v2闪退修复）
// v2 嫌疑：1) ads=[] 清空数组，App 若直接取 ads[0] 会越界闪退；
//          2) 非广告响应也 return {body:text} 重写，丢 status/headers，
//             二进制/加密响应经 text() 往返可能损坏。
// v3：非广告响应直接 return 不碰；广告响应保留 ads 数组长度与每个广告对象
//     全部字段，只把图片/跳转字段置空、展示时长置 0，结构不变。
export default async function (ctx) {
  let text;
  try {
    text = await ctx.response.text();
  } catch (_) {
    return;
  }
  if (!text || !text.includes("adArea")) {
    return; // 原样放行，不重写 body/status/headers
  }
  try {
    const obj = JSON.parse(text);
    const PIC_KEYS = ["picUrl", "imageUrl", "imgUrl", "pic", "image", "materialUrl"];
    const LINK_KEYS = ["directUrl", "linkUrl", "jumpUrl", "url", "clickUrl"];
    const TIME_KEYS = ["duration", "showTime", "displayTime", "showDuration", "countdown"];
    const soften = (node) => {
      if (Array.isArray(node)) {
        node.forEach(soften);
      } else if (node && typeof node === "object") {
        if ("adArea" in node && Array.isArray(node.ads)) {
          node.ads.forEach((ad) => {
            if (!ad || typeof ad !== "object") return;
            PIC_KEYS.forEach((k) => { if (k in ad) ad[k] = ""; });
            LINK_KEYS.forEach((k) => { if (k in ad) ad[k] = ""; });
            TIME_KEYS.forEach((k) => { if (k in ad) ad[k] = 0; });
          });
        }
        Object.values(node).forEach(soften);
      }
    };
    soften(obj);
    const headers = {};
    try {
      const orig = ctx.response.headers || {};
      Object.keys(orig).forEach((k) => {
        const lk = k.toLowerCase();
        if (lk !== "content-length" && lk !== "content-encoding") headers[k] = orig[k];
      });
    } catch (_) {}
    if (!Object.keys(headers).length) headers["Content-Type"] = "application/json";
    return {
      status: ctx.response.status || 200,
      headers,
      body: JSON.stringify(obj),
    };
  } catch (_) {
    return; // 解析失败原样放行，宁可有广告也别闪退
  }
}
