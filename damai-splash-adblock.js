// 大麦去开屏（http_response 改写响应体）
// 作用：拦截大麦开屏接口 https://acs.m.taobao.com/gw/mtop.damai.wireless.home.welcome/1.3/
// 的真实响应，把 data.adList 清空为 []，其余字段原样返回。
// 为什么用 http_response 而不是 http_request 伪造响应：该接口走淘宝 MTOP 协议，
// 响应带 x-retcode / x-aserver-sret / s_tid 等校验头；直接伪造响应缺少这些头，
// 可能被 MTOP 客户端忽略，导致本地缓存的开屏 adList 没有被刷掉。
// http_response 保留服务器原始响应头与状态码，只改 JSON body。
// 只针对开屏接口，不动大麦其他界面和功能。
export default async function (ctx) {
  let raw;
  try {
    raw = await ctx.response.text();
  } catch (e) {
    return {};
  }

  let obj;
  try {
    obj = JSON.parse(raw);
  } catch (e) {
    return {};
  }

  if (!obj || !obj.data || !Array.isArray(obj.data.adList)) {
    return {};
  }

  obj.data.adList = [];
  return { body: JSON.stringify(obj) };
}
