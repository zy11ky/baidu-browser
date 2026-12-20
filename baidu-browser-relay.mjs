// baidu-browser-relay.mjs —— 百度浏览器本地中继（可选，零依赖）
// 用法：  node baidu-browser-relay.mjs
// 手机用：  node baidu-browser-relay.mjs --lan
//          然后手机打开 http://<电脑IP>:8787/baidu-browser.html （和本脚本放同一目录）
// 通道写法： http://127.0.0.1:8787/?url={url}
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile } from 'node:fs/promises';

const PORT = 8787;
const ROOT = process.cwd();
const LAN = process.argv.includes('--lan');
const HOST = LAN ? '0.0.0.0' : '127.0.0.1';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1:' + PORT);
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', '*');
  res.setHeader('access-control-allow-methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  const target = u.searchParams.get('url');
  if (!target) {
    // 没有 url 参数时：把同目录的 .html 文件发出去，手机就能直接用 http 打开本浏览器
    // （file:// 页面去 fetch http://局域网IP 会被浏览器按混合内容拦掉）
    try {
      const rel = decodeURIComponent(u.pathname === '/' ? '/baidu-browser.html' : u.pathname);
      const file = path.resolve(ROOT, '.' + rel);
      const ext = path.extname(file).toLowerCase();
      if ((ext === '.html' || ext === '.htm') && file.startsWith(ROOT)) {
        const buf = await readFile(file);
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(buf);
        return;
      }
    } catch (e) { /* 落到下面的用法说明 */ }
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('用法： http://127.0.0.1:' + PORT + '/?url=<编码后的目标地址>');
    return;
  }
  try {
    const chunks = [];
    if (req.method === 'POST') { for await (const c of req) chunks.push(c); }
    const r = await fetch(target, {
      method: req.method === 'POST' ? 'POST' : 'GET',
      headers: {
        'user-agent': UA,
        'accept': 'text/html,application/xhtml+xml,application/json,*/*;q=0.8',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'content-type': req.headers['content-type'] || 'application/x-www-form-urlencoded'
      },
      body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
      redirect: 'follow'
    });
    const buf = Buffer.from(await r.arrayBuffer());
    res.writeHead(200, {
      'content-type': r.headers.get('content-type') || 'text/html; charset=utf-8',
      'x-relay-status': String(r.status),
      'cache-control': 'no-store'
    });
    res.end(buf);
  } catch (e) {
    res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('中继失败： ' + (e && e.message ? e.message : String(e)));
  }
}).listen(PORT, HOST, () => {
  console.log('本地中继已启动： http://127.0.0.1:' + PORT + '/?url=<目标地址>');
  if (LAN) {
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const n of nets[name] || []) {
        if (n.family === 'IPv4' && !n.internal) {
          console.log('手机打开这个： http://' + n.address + ':' + PORT + '/baidu-browser.html');
          console.log('通道写法： http://' + n.address + ':' + PORT + '/?url={url}');
        }
      }
    }
    console.log('（若 Windows 弹防火墙提示，请允许"专用网络"）');
  }
});
