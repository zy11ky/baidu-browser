// _worker.js —— Cloudflare Pages 高级模式：同域名同时提供「浏览器本体」和「中继」
// 部署（不需要终端）：把本文件和 index.html 放在同一个 GitHub 仓库根目录，
//   打开 dash.cloudflare.com → Workers 和 Pages → 创建 → Pages → 连接到 Git → 选这个仓库
//   框架预设 None，构建命令留空，构建输出目录填 / ，保存并部署。
//   得到 https://你的项目.pages.dev —— 打开它就行，中继就在同一个域名上，页面会自动识别。
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS'
};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export default {
  async fetch(request, env) {
    const u = new URL(request.url);

    // 1) 健康检查： /?ping=1 → pong   （页面启动时会用它自动识别本站中继）
    if (u.searchParams.has('ping')) {
      return new Response('pong', { headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8' } });
    }

    // 2) 中继： /?url=<编码后的目标地址>
    const target = u.searchParams.get('url');
    if (target) {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
      if (!/^https?:\/\//i.test(target)) {
        return new Response('url 参数必须是 http(s) 地址', { status: 400, headers: CORS });
      }
      try {
        const r = await fetch(target, {
          method: request.method === 'POST' ? 'POST' : 'GET',
          headers: {
            'user-agent': UA,
            'accept': 'text/html,application/xhtml+xml,application/json,*/*;q=0.8',
            'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
            'content-type': request.headers.get('content-type') || 'application/x-www-form-urlencoded'
          },
          body: request.method === 'POST' ? await request.arrayBuffer() : undefined,
          redirect: 'follow'
        });
        const body = await r.arrayBuffer();
        return new Response(body, {
          headers: {
            ...CORS,
            'content-type': r.headers.get('content-type') || 'text/html; charset=utf-8',
            'x-relay-status': String(r.status),
            'cache-control': 'no-store'
          }
        });
      } catch (e) {
        return new Response('中继失败： ' + (e && e.message ? e.message : String(e)), {
          status: 502,
          headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8' }
        });
      }
    }

    // 3) 其它请求 → 交给静态资源（index.html 等）。缺了这一步整个站点都会 404。
    if (env && env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('用法： /?url=<编码后的目标地址>', {
      status: 404,
      headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8' }
    });
  }
};
