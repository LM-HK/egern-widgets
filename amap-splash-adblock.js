// 高德地图去开屏
// 作用：把高德的开屏初始化 / 预加载 / 下发接口（startup/init、valueadded/splash_screen、
// aos/alimama/splash_screen[_rt]）直接返回 200 空 JSON，让 App 认为没有开屏广告可播。
// 为什么不用 REJECT：直接断连会让高德回落到本地缓存的兜底开屏，
// 于是「无后台冷启动第一次进」仍会弹一次开屏（大退后再进才没有）。
// 返回 {} 是一次合法响应，App 不会重试也不会走兜底。
export default async function (ctx) {
  return ctx.respond({
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
}
