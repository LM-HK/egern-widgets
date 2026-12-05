// 51吃瓜去广告：去掉 51cg1.com 网页里的首页弹窗、浮标广告、列表广告和底部 banner。
// 广告全部嵌在 51cg1.com 返回的 HTML 里（弹窗数据是内联 JSON，横幅/列表是静态 HTML），
// 本脚本在响应返回前把这几块去掉，不动正文、图片和 18+ 年龄确认。
// 只处理 text/html 响应，其余原样放过。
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

  // 4. 底部 banner：整个 section 里只有 21 个底部广告
  html = html.replace(/<section class="horizontal-block"[^>]*>[\s\S]*?<\/section>/g, '');

  if (html.length === before) return { body: html };
  return { body: html };
}
