# 百度浏览器 · 云端部署手把手（GitHub Pages + Cloudflare Pages 中继）

这个文件夹里的东西丢进 GitHub 仓库就能得到一个手机、电脑都能打开的公网网址；
再花 3 分钟接一次 Cloudflare Pages，**中继也跟着上云，手机零配置直接能上网**。

| 文件 | 作用 |
| --- | --- |
| `index.html` | 浏览器本体（单文件、无依赖）。**必须叫这个名字**，才会被当成首页 |
| `_worker.js` | 云端中继（Cloudflare Pages 高级模式）。和 `index.html` 同域名，**页面会自动识别，不用手动配通道** |
| `baidu-browser-relay.mjs` | 可选：本机中继（安卓 Termux / 电脑 Node 用） |
| `.nojekyll` | 让 GitHub Pages 跳过 Jekyll，原样发布 |
| `sync-index.ps1` | 改完代码后把 `../baidu-browser.html` 同步成 `index.html` |

---

## 一、先上线页面（GitHub Pages，3 分钟，纯网页点击）

1. 打开 <https://github.com/new>
2. **Repository name** 随便取一个没被你自己用过的名字，例如 `baidu-browser`、`my-browser`、`net-browser`
   （想网址更短就填 `你的用户名.github.io`）
   - 注意：**仓库名只在你自己账号内唯一**，别人叫 `baidu-browser` 不影响你新建同名的
   - 本部署包**不依赖仓库名**，叫什么都行，下面的网址只是把名字换掉而已
3. 选 **Public**（免费账号只有公开仓库能开 Pages）→ **Create repository**
4. 在新仓库页找 **uploading an existing file**（或右上 **Add file → Upload files**）
5. 把本文件夹里的 `index.html`、`_worker.js`、`baidu-browser-relay.mjs`、`README.md`、`.nojekyll` 全部拖进去
6. 拉到下面 **Commit changes** → 再点一次绿色按钮
7. 顶部 **Settings** → 左侧 **Pages**
   - **Source** → `Deploy from a branch`
   - **Branch** → `main`，目录 → `/ (root)` → **Save**
8. 等 1～2 分钟刷新，出现 `Your site is live at https://你的用户名.github.io/<仓库名>/`

这时页面能打开了，但**还上不了网** —— 因为 GitHub Pages 只是静态托管，没有转发能力。下一步补上。

---

## 二、接上云端中继（Cloudflare Pages，3 分钟，手机零配置）

>`_worker.js` 就在仓库里了，Cloudflare 会把它当 Pages Function 跑。
> 为什么用 Pages 而不是 Workers：**实测 `*.workers.dev` 在国内容易被 DNS 污染**
>（解析到 Twitter/Facebook 的 IP，连接直接超时），而 `*.pages.dev` 实测正常可达；
> 而且 Pages 能让「浏览器本体 + 中继」共用一个域名，于是连跨域都省了。

1. 打开 <https://dash.cloudflare.com> 注册/登录（免费账号足够）
2. 左侧菜单 **Workers 和 Pages** → **创建**（Create）
3. 选 **Pages** 标签 → **连接到 Git**（Connect to Git）
4. 按提示授权 GitHub，选中刚才那个仓库 → **开始设置**
5. 构建配置这样填：
   - **框架预设（Framework preset）**：`None`
   - **构建命令（Build command）**：**留空**
   - **构建输出目录（Build output directory）**：`/`
6. 点 **保存并部署**，等 1 分钟左右
7. 拿到地址：`https://<项目名>.pages.dev`
   （Cloudflare 的**项目名是全网唯一**的，`baidu-browser` 被占了就加个后缀，比如 `baidu-browser-9x2k`，
   控制台会直接提示你改，接受它给的建议即可）
8. **手机或电脑直接打开这个地址** —— 页面启动时会自动探测：
   右上角 **API** → 第 ④ 节，通道列表最上面会多出一行
   `本站中继|https://你的项目.pages.dev/?url={url}`，
   并弹出提示「检测到本站自带中继，已自动接入」。之后输入关键词就能直接搜索。

部署成功后，以后每次在 GitHub 网页上改文件，Cloudflare 都会自动重新部署。

### 想验证中继是否活着

浏览器打开 `https://你的项目.pages.dev/?ping=1`，页面显示 `pong` 就说明中继在跑。

### 手动加通道（极端情况用）

万一没自动识别，在 **API → ④ 上网通道** 里手动加一行，然后保存：

```
本站中继|https://你的项目.pages.dev/?url={url}
```

---

## 三、备选通道（不想用 Cloudflare 时）

| 方案 | 怎么做 | 适用 |
| --- | --- | --- |
| 手机 Termux | `pkg install nodejs`，`curl -O https://你的用户名.github.io/<仓库名>/baidu-browser-relay.mjs`，`node baidu-browser-relay.mjs` | 安卓，零成本 |
| 电脑 Node | 下载 `baidu-browser-relay.mjs` 后 `node baidu-browser-relay.mjs` | 电脑上有浏览器时 |
| 局域网共享 | 电脑跑 `node baidu-browser-relay.mjs --lan`，**手机打开终端打印的 http 地址**（不是 Pages 地址） | 电脑和手机同一 Wi-Fi |

从 GitHub Pages（HTTPS）访问各种通道的实测结论：

| 通道 | 能否直接用 |
| --- | --- |
| `https://xxx.pages.dev` 本站中继 | ✅ 同源，最稳 |
| `http://127.0.0.1:8787` 本机中继 | ✅ 回环地址不受混合内容限制 |
| `http://192.168.x.x:8787` 局域网中继 | ❌ HTTPS 页面取 HTTP 会被拦截 |
| 公共免费转发（allorigins 等） | ⚠️ 实测成功率约三分之一 |

---

## 四、两件要注意的事

1. **仓库里没有任何密钥**。百度翻译 APP ID / 密钥、语音合成 AK/SK 都是在页面里填、存在浏览器 localStorage 的，不会进仓库。
2. Cloudflare 免费额度：每天 10 万次函数请求，个人用远远够；静态资源无限。
   中继是公开的，别人知道你的 `pages.dev` 地址也能拿去当代理用 —— 个人小工具无所谓，介意的话可以删掉 Pages 项目。

---

## 五、后面怎么改代码

- 改根目录的 `baidu-browser.html`（源文件），在本文件夹运行 `sync-index.ps1` 生成新的 `index.html`，上传覆盖仓库里的同名文件。
- 上传后 GitHub Pages 和 Cloudflare Pages 都会自动重新部署（各 1～2 分钟）。

## 六、常见问题

| 现象 | 处理 |
| --- | --- |
| GitHub Pages 打开 404 | 文件名必须是 `index.html`；Branch 目录必须是 `/ (root)`；仓库必须 Public；刚改完等 1～2 分钟 |
| 仓库名提示已被占用 | 仓库名只在你自己账号内唯一，换个名字即可（本部署包不依赖仓库名）；Cloudflare 的 `pages.dev` 项目名才需要全网唯一，加个后缀就行 |
| `pages.dev` 打开 404 / 500 | Cloudflare 里检查三项：框架预设 `None`、构建命令留空、**构建输出目录 `/`** |
| `pages.dev` 打得开但没自动接入中继 | 打开 `/?ping=1` 看是不是 `pong`；不是就检查 `_worker.js` 是否在仓库根目录、和 `index.html` 同级 |
| 页面能开但搜索空白 | 右上角 API → ⑥ 连通性自检，看哪条通道红 |
| 百度返回「安全验证」 | 百度风控，换个词或稍后再试；页面会给出切「阅读模式」的按钮 |
| 翻译报 `52003 UNAUTHORIZED USER` | APP ID / 密钥不对，或该应用没开通「通用文本翻译」 |
| 想省流量 | API → ④ 可以把超时调大、把不用的通道删掉 |
