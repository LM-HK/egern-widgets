// 腾讯视频强力去广告：广告请求本地回空，避免播放器等广告超时（约8秒）
// 参照腾讯体育强力版同款 ctx.respond。只挂广告接口：
// 视频贴片 lives.l.qq.com 等 *.l.qq.com（fairplay 授权除外）、
// 变现资源 playproxy.../monet/、广告 vmind vv.video.qq.com/(diff|get)vmind
// 不挂 getvinfo 正片信息、不挂 i.video.qq.com / config.ab.qq.com（核心与广告混走，拦了会崩/断连）
export default async function (ctx) {
  return ctx.respond({
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
}
