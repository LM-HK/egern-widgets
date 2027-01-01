// 票根去开屏（自有广告配置清理）
// 2027-01-01 抓包 507 实测：开屏不是亦帆/穿山甲现拉的（本次无 get_ads/adsc），
// 是票根自有接口 pss.txffp.com/pss/app/common/appapi/ 下发的广告位配置
// （响应含 adArea/ads/picUrl，素材在 pss.txffp.com/piaogen/images/advert/），
// 启动时预拉、缓存后下次冷启动展示。所以只拦第三方 SDK 治不了。
// 本脚本挂在该接口的响应上：只当响应里出现广告位结构（adArea）时，
// 把每个广告位的 ads 清空；其他业务响应（用户信息、票夹、订单等）原样放行。
export default async function (ctx) {
  let text;
  try {
    text = await ctx.response.text();
  } catch (_) {
    return;
  }
  if (!text || !text.includes("adArea")) {
    return { body: text };
  }
  try {
    const obj = JSON.parse(text);
    const clear = (node) => {
      if (Array.isArray(node)) {
        node.forEach(clear);
      } else if (node && typeof node === "object") {
        if ("adArea" in node && Array.isArray(node.ads)) node.ads = [];
        Object.values(node).forEach(clear);
      }
    };
    clear(obj);
    return {
      status: ctx.response.status || 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(obj),
    };
  } catch (_) {
    return { body: text };
  }
}
