// 腾讯体育强力去广告：广告请求本地回空，避免播放器等广告超时（约8秒）
// 只挂广告接口：视频贴片 lives.l.qq.com 等 *.l.qq.com（fairplay 授权除外）、
// SSP 开屏 sports.ssp.qq.com/app、变现资源 playproxy.../monet/
export default async function (ctx) {
  return ctx.respond({
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
}
