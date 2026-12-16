// 大麦去开屏
// 作用：把大麦开屏接口 https://acs.m.taobao.com/gw/mtop.damai.wireless.home.welcome/1.3/
// 直接返回 200 + 空 adList 的合法响应，让大麦把本地缓存的开屏刷空，不再播开屏。
// 为什么不用 REJECT：直接断连会让大麦拿不到合法响应，无法覆盖本地已缓存的 adList，
// 隔一段时间又会把缓存的开屏重新播出来。返回一次合法成功响应，App 不再走本地兜底。
// 只针对开屏接口，不动大麦其他界面和功能。
export default async function (ctx) {
  return ctx.respond({
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
    body: '{"api":"mtop.damai.wireless.home.welcome","data":{"adList":[]},"ret":["SUCCESS::调用成功"],"v":"1.3"}',
  });
}
