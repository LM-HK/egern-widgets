// 51吃瓜去广告：去掉 51cg1.com 网页里的首页弹窗、浮标广告、列表广告、
// 底部 banner，以及文章页的顶部横幅、顶部文字按钮、底部广告、底部图标广告。
// 广告全部嵌在 51cg1.com 返回的 HTML 里（弹窗数据是内联 JSON，其余是静态 HTML），
// 本脚本在响应返回前把广告块去掉，不动正文、视频、图片和 18+ 年龄确认。
// 只处理 text/html 响应，其余原样放过。
// 落地域名经常轮换，所以用 data-page_name 标记（广告专属，正文链接没有）兜底，
// 不按域名删，避免新域名一换就失效。
export default async function (ctx) {
  const ct = (ctx.response.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('text/html')) return;
  let html;
  try {
    html = await ctx.response.text();
  } catch (e) {
    return;
  }
  const before = html.length;

  // 1. 首页弹窗：把弹窗广告数据清空，弹窗无数据可渲染
  html = html.replace(
    /<script type="application\/json" id="home-pop-ads-data">[\s\S]*?<\/script>/,
    '<script type="application/json" id="home-pop-ads-data">[]</script>'
  );

  // 2. 浮标广告：先删掉 3 张轮播图，再把悬浮容器整个藏起来
  html = html.replace(/<div class="swiper-slide">[\s\S]*?<\/div>/g, '');
  html = html.replace('id="adFloat"', 'id="adFloat" style="display:none!important"');

  // 3. 列表广告：首页的 <article> 全是广告，正文不是 article
  html = html.replace(/<article class="ad-item"[^>]*>[\s\S]*?<\/article>/g, '');

  // 4. 横幅 section：首页底部 banner、文章页顶部 banner、文章页底部广告
  html = html.replace(/<section class="horizontal-block"[^>]*>[\s\S]*?<\/section>/g, '');

  // 5. 文章页顶部文字按钮
  html = html.replace(/<div class="txt-apps"[^>]*>[\s\S]*?<\/div>/g, '');

  // 6. 文章页底部图标广告（含“热门应用”标题）
  html = html.replace(/<div class="ads-title"[^>]*>[\s\S]*?<\/div>\s*<div class="article-bottom-apps"[^>]*>[\s\S]*?<\/div>/g, '');

  // 7. 兜底：删掉所有带 data-page_name 的广告链接（标记最稳，不怕域名轮换）
  html = html.replace(/<a[^>]*data-page_name="[^"]*"[^>]*>[\s\S]*?<\/a>/g, '');

  // 8. 视频贴片广告：清空 DPlayer 配置里的 video_player_ads（播放器前贴片，带倒计时关闭）
  html = html.replace(/"video_player_ads":\[[\s\S]*?\]/g, '"video_player_ads":[]');
  html = html.replace(/"video_ads_url":"[^"]*"/g, '"video_ads_url":""');
  html = html.replace(/"ads_jump_url":"[^"]*"/g, '"ads_jump_url":""');

  if (html.length === before) return { body: html };
  return { body: html };
}
