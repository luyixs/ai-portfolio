# luyixs · 项目作品集

**在线地址：<https://luyixs.github.io/ai-portfolio/>**

在制造业做 AI 应用的项目记录：12 个项目的功能、链路、模型介入点与验收方式。纯静态、零依赖、零构建，可直接用 GitHub Pages 部署。

全站已脱敏：不含企业名称、客户信息、联系方式、内网地址、真实业务编号与凭据。

---

## 1. 快速预览

```bash
# 方式一：Python
cd ai-portfolio
python -m http.server 8080
# 打开 http://localhost:8080

# 方式二：Node
npx serve .
```

也可以直接双击 `index.html` 用浏览器打开（相对路径资源 + hash 路由，`file://` 下可用；`file://` 下浏览器可能禁用 localStorage，主题记忆会降级为不记忆）。

---

## 2. 部署到 GitHub Pages

### 2.0 一键部署（推荐）

GitHub 从 2021 年起**不再接受账号密码**做 Git / API 认证（密码登录会直接返回 401），必须用 Personal Access Token。

1. 打开 <https://github.com/settings/tokens/new?scopes=repo,workflow&description=luyixs-portfolio> 生成令牌，勾上 `repo` 与 `workflow`；
2. 在仓库目录执行（令牌不会写入任何文件）：

```bash
python deploy.py --token ghp_xxxxxxxx
```

脚本会依次完成：校验令牌 → 建仓库（默认 `ai-portfolio`）→ 推送 `main` → 开启 Pages → 触发构建 → 等待并打印访问地址。

想用根域名 `https://<用户名>.github.io/`，把仓库名换成 `<用户名>.github.io`：

```bash
python deploy.py --token ghp_xxxxxxxx --repo <用户名>.github.io
```

### 2.1 手动推送（不想用脚本时）

```bash
cd ai-portfolio
git init
git add .
git commit -m "feat: portfolio site"
git branch -M main
git remote add origin https://github.com/<用户名>/<仓库名>.git
git push -u origin main
```

> 仓库名两种都可以：
> - `<用户名>.github.io` → 访问 `https://<用户名>.github.io/`
> - 其他名字（如 `ai-portfolio`）→ 访问 `https://<用户名>.github.io/ai-portfolio/`
>
> 站内全部用**相对路径**引用 `assets/`，路由是 hash 路由（`#/projects`），所以子路径部署不用改任何配置，也不需要 404 回退页。

> ⚠️ **提交身份也会泄露个人信息。** 本机全局 Git 身份可能带真实姓名和邮箱，公开仓库的 commit 记录会把它一起发布。本仓库已设置仓库级脱敏身份：
>
> ```bash
> git config user.name "luyixs"
> git config user.email "luyixs@users.noreply.github.com"
> ```

### 2.2 开启 Pages（二选一）

**方式 A：GitHub Actions（仓库已自带工作流）**

仓库 → `Settings` → `Pages` → `Build and deployment` → `Source` 选 **GitHub Actions**。之后每次 push 到 `main` 自动发布，也可以在 `Actions` 页手动 `Run workflow`。

**方式 B：分支部署**

仓库 → `Settings` → `Pages` → `Source` 选 **Deploy from a branch** → Branch `main` / `root` → Save。根目录的 `.nojekyll` 会阻止 Jekyll 处理。

---

## 3. 目录结构

```
ai-portfolio/
├─ index.html                     # 页面骨架：6 个视图 + 项目详情 + 搜索面板
├─ PROJECTS.md                    # 项目清单底稿（脱敏版，便于核对与二次编辑）
├─ README.md
├─ .nojekyll
├─ .gitignore
├─ .github/workflows/deploy.yml   # GitHub Pages 自动发布
└─ assets/
   ├─ css/styles.css              # 设计系统：卡片版式 / 双主题 / 动效 / 响应式 / 打印
   └─ js/
      ├─ data.js                  # 站点配置、三条线、能力地图、做法、关于
      ├─ data-projects.js         # 12 个核心项目（完整拆解）+ 14 项工程实践
      ├─ data-demos.js            # 12 个项目的演示脚本与预置语料
      ├─ demo.js                  # 演示引擎：问答 / 问数 / 协作 / 参数 / 链路
      └─ app.js                   # 路由、渲染、筛选、搜索、主题、滚动动效
```

内容全部由 `assets/js/data*.js` 驱动，改文案不用动 HTML / CSS / 逻辑。

---

## 4. 页面与功能

| 视图 | 内容 |
|---|---|
| 首页 | 第一人称自述、四项实情数据（数字滚动）、6 个代表项目、三条业务线、4 条做事规矩 |
| 项目 | 12 个核心项目（搜索 / 分类筛选 / 卡片·紧凑切换）+ 14 项工程实践 |
| 项目详情 | 每个项目 6 节：**试一下（可点演示）** / 做了哪些功能 / 数据怎么走 / 模型在哪一步 / 怎么验收回滚 / 隐去了什么 |
| 能力 | 12 项 Agent 运行时能力 × 机制落点、上线后会遇到的八类麻烦、评测与进化、能力—项目矩阵 |
| 三条线 | 问答 / 问数 / 协作的链路、每个环节谁在做、承载项目 |
| 做法 | 6 条开发约束、G0–G8 版本门禁、从现场到指标的六步、上线后的 8 个数字 |
| 关于 | 经历、5 组常被问到的问题、技术栈、打印成 PDF |

交互：全局搜索（`Ctrl/Cmd + K`，↑↓ / ↵ / ESC）、深浅色切换（本地记忆）、移动端菜单、项目详情分节切换、FAQ 折叠、滚动进度条、回顶部、打印成 PDF。

**演示**：12 个项目各带一个可点的离线演示，分五种形态——问答（输入或点例子，答案带出处和判定路径）、问数（自然语言 → SQL → 结果表 → 口径）、协作（目标拆解、角色执行、被打回、人工验收）、参数（拖滑块看阈值怎么算）、链路（扫码到渲染的逐步耗时）。全部是本地预置数据，不请求任何接口，也不假装调用了模型。

**动效**：首页名字上浮、滚动到视口时区块淡入上移、卡片依次入场（40ms 间隔）、卡片 hover 抬起并出现硬阴影、链接下划线展开、导航当前项划线、数字从 0 滚到目标值。全部走 `transform` / `opacity`，`prefers-reduced-motion` 下自动关闭。

**视觉**：纸白 + 墨黑 + 单一朱红，方角、1px 硬线、hover 硬阴影。不用渐变、模糊、发光、圆角胶囊、彩色阴影和外部字体。深色主题为深墨底，不是蓝黑。三条线用朱红 / 墨绿 / 靛蓝三种印刷专色区分。

---

## 5. 想改个人信息？

`assets/js/data.js` 顶部：

```js
config: {
  displayName: 'luyixs',                    // 页面展示名
  role: 'AI 应用开发 · 产品与工程都做',
  intro: '……'                               // 「复制一段自我介绍」按钮用的文本
},
heroFacts: [ … ]                            // 首页右侧四项数据
```

联系方式出于脱敏默认不展示。要放邮箱或 GitHub，在 `index.html` 的「关于」页右侧「联系」卡片里加即可。

---

## 6. 脱敏自查清单

- [x] 企业 / 品牌名 → 泛化为「某定制家居制造企业」「某家具制造企业」
- [x] 真实姓名 → 展示名 `luyixs`
- [x] 电话 / 邮箱 / 招聘账号 → 不展示
- [x] 内网 IP / 服务器地址 / 端口 / 库名 / 连接串 → 全部移除
- [x] API Key / token / 密码 → 不出现（含 Git 提交身份）
- [x] 客户名 / 订单号 / 条码 / 合同号 / 设计源文件 → 不出现，示例编号为虚构
- [x] 物料系列清单、合同条款细节 → 抽象为「类别 / 条款 / 分组策略」
- [x] 指标 → 只保留聚合后的比率、量级与耗时
- [x] 开源项目 → 仅作技术栈说明，不声称原创
- [x] 原始简历 PDF、合同、台账、截图 → **未放入仓库**

---

## 7. 技术说明

- 3 个 JS 文件，无框架无构建，无外部字体与图片依赖。
- 主题用 CSS 变量 + `data-theme` 切换，偏好键 `luyixs-theme`；`prefers-reduced-motion` 与打印样式已适配。
- hash 路由，静态托管无需服务端 rewrite。
- 所有内容为静态常量；搜索输入只用于本地过滤，不进入 `innerHTML`，无注入面。
- 推荐浏览器：Chrome / Edge / Safari 近两年版本。
