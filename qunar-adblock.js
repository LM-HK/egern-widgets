// 去哪儿强力去开屏：广告接口本地回空 {}，不用 REJECT，避免回落缓存开屏
// 只挂公开规则确认的开屏接口：homefront splash、client pitcher-proxy p_splashAd、qde preload
export default async function (ctx) {
  return ctx.respond({
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
}
