// 腾讯视频最强版v4脚本（2027-01-02 抓包515后改）：
// 抓包实测 i.video.qq.com 路径只有 "/"，广告函数名只在二进制请求体里
// （GetPersonalCenterAdDataJ 等），旧版按URL路径匹配永远不触发。
// 本脚本对 i/pbaccess/tpbaccess.video.qq.com 读请求体（yaml需 body_required+binary_body），
// 命中广告专用函数名才本地回空 {}，核心函数把原请求体原样放行。
// 其他挂载（贴片/变现/vmind/rdelivery/vip_ad_promotion）直接回空 {}。
const AD_FUNCS = [
  "GetPersonalCenterAdData",
  "GetSlotAdData", "GetSearchAdData", "GetDownloadAdData",
  "GetUnifiedRefreshAds", "GetAds", "Independent/GetAds",
  "GetPushAdPoint", "GetPushAd", "GetSpeedPanelAd",
  "GetRewardPendant", "GetFollowHeartRewardAdInfo", "GetRewardEntranceInfo",
  "GetFloatActivity", "BatchQueryBizAdInfos", "BatchPullDynamicVideoAdInfos",
  "BatchPullBizAdInfosForWeb", "GetPromotionHub", "AccessPromotion",
  "GetPromotionGlobalConfig", "InPlayTouchpoints",
  "getUpgradeDialogData", "getHomeGrowPopupUrl", "GetSplashRealtimePoll",
  "video_ad_ssp_feeds", "reward_ad_ssp",
];
function empty(ctx) {
  return ctx.respond({
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
}
export default async function (ctx) {
  const url = (ctx.request && ctx.request.url) || "";
  if (/^https?:\/\/(i|pbaccess|tpbaccess)\.video\.qq\.com\//.test(url)) {
    let bytes;
    try {
      bytes = new Uint8Array(await ctx.request.arrayBuffer());
    } catch (e) {
      return; // 读不到体就放行，绝不误伤核心接口
    }
    // 函数名是明文ASCII，按latin1解码扫一遍即可
    let text = "";
    for (let i = 0; i < bytes.length; i += 8192) {
      text += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    }
    if (AD_FUNCS.some((f) => text.includes(f))) return empty(ctx);
    return { body: bytes }; // 核心函数：原请求体原样放行
  }
  return empty(ctx);
}
