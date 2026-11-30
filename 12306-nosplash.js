// 12306 去开屏实验版：开屏（placementNo 0007）直接返回“无广告”，
// 让 App 跳过开屏直接进主界面。其余广告位与原版 kokoryh 脚本一致。
// 若开屏反而变长或 App 异常，换回 fmz200 原版模块即可。
export default async function (ctx) {
  const requestBody = ctx.request?.body == null ? undefined : await ctx.request.text();
  let a = {};
  try { a = JSON.parse(requestBody); } catch (e) { a = {}; }
  let e;
  if (a.placementNo === "0007") {
    // 开屏：直接返回无广告，尝试让 App 跳过开屏
    e = '{"code":"00","message":"无广告返回"}';
  } else if (a.placementNo === "G0054") {
    e = '{"code":"00","materialsList":[{}]}';
  } else {
    e = '{"code":"00","message":"无广告返回"}';
  }
  return ctx.respond({ status: 200, body: e });
}
