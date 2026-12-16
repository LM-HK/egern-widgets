// 中国电信去开屏
// 覆盖两处开屏接口：
//   1) 掌厅欢迎页整个路径 https://zt-app.go189.cn/zt-app/welcome/...
//      其中 .*Animation 等是开屏动画/图片/视频素材；
//   2) 天翼云盘开屏横幅 https://api.cloud.189.cn/guns/getOpenscreenBanners[.action]。
// 为什么不用 REJECT：直接断连（404/无响应）会让 App 判定网络失败，
// 回落到本地缓存或本地兜底开屏，于是「无后台冷启动第一次进」仍弹一次开屏，
// 也就是「时好时坏」的来源。返回一次合法响应，App 不会重试，也不会再走兜底。
// 素材类回 1x1 透明 GIF（等价社区模块的 reject-img），配置类回空 JSON（等价 reject-dict）。

// 43 字节 1x1 透明 GIF89a
const GIF_1PX_TRANSPARENT = new Uint8Array([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00,
  0x00, 0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0x21, 0xf9, 0x04, 0x01, 0x00,
  0x00, 0x00, 0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00,
  0x00, 0x02, 0x02, 0x44, 0x01, 0x00, 0x3b,
]);

export default async function (ctx) {
  const url = (ctx.request && ctx.request.url) || "";

  // 开屏素材：动画、图片、视频、压缩包等，回 1x1 透明图（有响应但没内容可播）
  const isMedia =
    /[Aa]nimation/.test(url) ||
    /\.(gif|png|jpe?g|webp|bmp|svg|mp4|webm|m3u8|zip)(?:[?#]|$)/i.test(url);

  if (isMedia) {
    return ctx.respond({
      status: 200,
      headers: {
        "Content-Type": "image/gif",
        "Cache-Control": "no-store",
      },
      body: GIF_1PX_TRANSPARENT,
    });
  }

  // 开屏配置 / 横幅下发：回空 JSON，App 认为「没有开屏广告」
  return ctx.respond({
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
    body: "{}",
  });
}
