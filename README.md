# 书巢 BookNest · 图书管理系统

基于 **Vue 3（Composition API）+ Vite + Element Plus + Vue Router + Pinia + Axios** 的图书馆后台管理系统，对应《WEB 前端高级应用》课程期末项目（教材 P283 · 开发图书管理系统）。

系统内置一套完整的模拟数据层（Axios 自定义 Adapter + localStorage 持久化），无需后端即可完整体验登录、馆藏管理、分类管理、读者管理、借书 / 还书 / 续借、逾期罚金核算与数据看板。

## 在线演示

- GitHub Pages：<https://beiyingzhanmo06.github.io/-/>
- GitHub 仓库：<https://github.com/beiyingzhanmo06/->
- 演示账号：`admin` / `123456`（登录页支持「一键填入」）

## 快速开始

### 方式一：双击运行（Windows，无需联网安装依赖）

1. 确认电脑已安装 **Node.js ≥ 18.18**（推荐 20 LTS / 22），命令行执行 `node -v` 可查看版本。
2. 解压后进入项目文件夹，双击 **`启动系统.bat`**。
3. 脚本会自动启动开发服务器并打开浏览器（`http://localhost:5173`），关闭黑色命令行窗口即停止服务。

> 分发包中已内置 `node_modules` 依赖目录，无需执行 `npm install`；若在 macOS / Linux 上运行，请在终端执行 `npm run dev` 即可。

### 方式二：命令行启动（通用）

```bash
# 1. 安装依赖（Node.js ≥ 18.18，推荐 20 LTS / 22）
npm install

# 2. 启动开发服务器
npm run dev
# 打开 http://localhost:5173

# 3. 生产构建与本地预览
npm run build
npm run preview
```

**演示账号：`admin` / `123456`**（登录页支持「一键填入」）

> 所有业务数据保存在浏览器 `localStorage` 中。登录后点击右上角头像 → 「重置演示数据」，可恢复为初始状态。

## 功能模块

| 模块 | 主要功能 |
| --- | --- |
| 登录认证 | 账号密码登录、记住账号、路由守卫、登录态持久化、退出登录 |
| 数据概览 | 馆藏 / 读者 / 借出 / 逾期指标卡、近 7 日借阅归还趋势图（SVG 交互）、分类馆藏环形图、最近借阅动态、热门图书 Top5、逾期提醒 |
| 图书管理 | 多条件检索（书名 / 作者 / ISBN / 出版社 / 分类 / 状态）、分页、按热度排序、新增、编辑、删除、详情抽屉（库存统计 + 最近借阅）、CSV 导出 |
| 分类管理 | 分类卡片总览、新增 / 编辑 / 删除（有图书的分类禁止删除）、主题色与编码维护、可借率统计 |
| 读者管理 | 档案检索与筛选、新增（自动生成读者证号）、编辑、删除、启停用、详情抽屉（在借图书一键归还 + 借阅历史） |
| 借阅管理 | 状态页签（全部 / 借阅中 / 已逾期 / 已归还）、搜索、办理借阅、归还、续借、逾期天数与罚金自动核算 |

## 业务规则

- 每位读者最多同时借阅 **5 册**，借期可选 15 / 30 / 60 天（默认 30 天）。
- 借阅证停用、存在逾期未还图书、在借已满或已借同一本书未还时，不允许再借。
- 每本图书仅可续借 **1 次**，每次延长 **15 天**；已逾期图书不可续借。
- 逾期归还按 **0.5 元 / 天** 核算罚金，归还后库存自动加一。
- 删除保护：仍有在借记录的图书 / 读者、仍有图书的分类均不可删除。

## 技术选型

| 类别 | 选型 |
| --- | --- |
| 前端框架 | Vue 3.5（Composition API + `<script setup>`） |
| 构建工具 | Vite 6 |
| UI 组件库 | Element Plus 2.9（中文语言包，图标全局注册） |
| 状态管理 | Pinia 2（`user` 登录态、`app` 侧栏与提醒） |
| 路由管理 | Vue Router 4（`createWebHashHistory` Hash 模式 + 全局前置守卫，静态托管刷新不 404） |
| 网络请求 | Axios（请求 / 响应拦截器、统一错误提示、401 处理） |
| 模拟数据 | 自定义 Axios Adapter 拦截 `/api/*` 请求 + `localStorage` 持久化 |
| 图表 | 原生 SVG 手写折线图 / 环形图组件，无额外图表依赖 |

## 目录结构

```
vue2/
├─ index.html
├─ vite.config.js            # Vite 配置（@ 别名、分包、端口）
├─ package.json
├─ public/favicon.svg
└─ src/
   ├─ main.js                # 应用入口：Pinia / Router / Element Plus / 图标注册
   ├─ App.vue
   ├─ api/
   │  ├─ request.js          # Axios 实例 + 拦截器 + 挂载 Mock Adapter
   │  └─ library.js          # 业务接口（登录、概览、图书、分类、读者、借阅）
   ├─ mock/
   │  ├─ db.js               # 模拟数据库：种子数据生成与 localStorage 持久化
   │  └─ index.js            # 路由表、业务校验与接口处理逻辑
   ├─ router/index.js        # 路由配置与登录守卫
   ├─ stores/
   │  ├─ user.js             # 登录用户状态
   │  └─ app.js              # 侧栏折叠、逾期提醒
   ├─ layout/MainLayout.vue  # 侧边栏 + 顶栏 + 内容区布局
   ├─ components/
   │  ├─ BookCover.vue       # 自动生成的图书封面
   │  ├─ TrendChart.vue      # 近 7 日借阅趋势折线图
   │  └─ DonutChart.vue      # 分类分布环形图
   ├─ views/
   │  ├─ Login.vue           # 登录页
   │  ├─ Dashboard.vue       # 数据概览
   │  ├─ Books.vue           # 图书管理
   │  ├─ Categories.vue      # 分类管理
   │  ├─ Readers.vue         # 读者管理
   │  ├─ Borrows.vue         # 借阅管理
   │  └─ NotFound.vue        # 404
   ├─ utils/
   │  ├─ date.js             # 日期工具（YYYY-MM-DD 本地时区处理）
   │  └─ dictionary.js       # 状态字典、业务常量、图标与颜色映射
   └─ styles/index.css       # 全局样式与 Element Plus 主题变量覆盖
```

## Mock 数据说明

- 首次访问时，`src/mock/db.js` 以**当前日期**为基准动态生成 8 个分类、27 种图书（113 册）、12 位读者与约 60 条借阅记录（含 4 条逾期、2 条即将到期），因此无论何时演示，数据都是「新鲜」的。
- 请求经 `src/api/request.js` 的 Axios 实例发出，`setupMock(request)` 为其设置了自定义 Adapter，模拟 120~300ms 网络延迟并按 RESTful 风格匹配路由，返回 `{ code, message, data }`。
- 接入真实后端时：删除 `setupMock(request)`，将 `baseURL` 修改为后端地址，保持接口路径与返回结构不变即可。

## 部署说明

### GitHub Pages（当前线上版本）

项目使用 **Hash 路由** 且 `vite.config.js` 中 `base: './'`（相对路径），构建产物可部署在任意子路径。`dist/` 已发布到 `gh-pages` 分支，GitHub Pages 设置为「`gh-pages` 分支 / 根目录」即可访问 <https://beiyingzhanmo06.github.io/-/>。

更新线上版本的流程：

```bash
npm run build                      # 生成 dist/
# 将 dist/ 内容提交到 gh-pages 分支并推送（.nojekyll 已在 public/ 中，会随构建输出）
```

### 通用静态托管

执行 `npm run build` 后，将 `dist/` 目录部署到任意静态服务器（Nginx / 云托管平台等）均可，无需额外配置回退规则（Hash 路由）。若后续改回 History 模式，再补充 SPA 回退：

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```
