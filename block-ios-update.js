// 屏蔽iOS系统更新 路径级MITM版v5脚本（2027-01-02）
// gdmf/gdmf-ados 的 /v2/assets 同一路径既查系统更新、也查 Siri/AI/语言资产，
// 区别只在请求体 JSON 的 AssetType：
//   系统更新 = com.apple.MobileAsset.SoftwareUpdate / MacSoftwareUpdate 等
//   AI/Siri  = com.apple.MobileAsset.UAF.* / LinguisticData 等
// 本脚本读请求体，命中更新类 AssetType 才本地回 403 空响应，
// 其余（AI/Siri/听写/翻译）原请求体原样放行。读不到体也放行，绝不误伤。
const UPDATE_TYPES = [
  "MobileAsset.SoftwareUpdate",
  "MobileAsset.MacSoftwareUpdate",
  "MobileAsset.OTARescueAsset",
  "RapidSecurityResponse",
  "MobileAsset.RSR",
];
export default async function (ctx) {
  const url = (ctx.request && ctx.request.url) || "";
  // /v2/pmv 是更新清单接口（MDM/设备查可用更新），不承载 AI 资产，直接拦
  if (/^https:\/\/gdmf(-ados)?\.apple\.com\/v2\/pmv(\?|$)/.test(url)) {
    return ctx.respond({ status: 403, headers: { "Content-Type": "application/json" }, body: "{}" });
  }
  let bytes;
  try {
    bytes = new Uint8Array(await ctx.request.arrayBuffer());
  } catch (e) {
    return; // 读不到体就放行
  }
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    text += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  }
  if (UPDATE_TYPES.some((t) => text.includes(t))) {
    return ctx.respond({ status: 403, headers: { "Content-Type": "application/json" }, body: "{}" });
  }
  return { body: bytes }; // AI/Siri/语言资产：原样放行
}
