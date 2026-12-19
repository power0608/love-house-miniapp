# 恋爱小屋 · Love House

一款面向情侣的互动小程序：绑定另一半后，可以共享今日计划、互道早安晚安、发送悄悄话与表情包，并记录在一起的天数。

基于 **Taro 4 + React 18 + TypeScript** 开发，一套代码同时支持**微信小程序**与 **H5**，数据层直连 **腾讯 CloudBase（PostgreSQL）**。

## 功能

- **情侣绑定**：每位用户拥有 6 位邀请码，输入对方邀请码即可完成双向绑定（服务端原子操作）
- **今日计划**：以表格形式编辑当天计划（时间 / 事项 / 备注），保存后对方可见，双方可勾选完成状态
- **早安 · 晚安**：每日打卡，按最近 N 天汇总展示双方打卡记录
- **悄悄话**：文字与图片表情消息、未读标记、5 分钟内撤回、连续互聊「火花」统计
- **表情包**：收藏 / 删除常用表情图片
- **个人资料**：昵称、头像裁剪上传、在一起纪念日、给伴侣的备注

## 技术栈

| 分类 | 选型 |
| --- | --- |
| 框架 | Taro 4.1.9、React 18、TypeScript 5 |
| 状态管理 | Zustand |
| 样式 | Sass + CSS Modules（`[name]__[local]___[hash]`） |
| 日期处理 | dayjs |
| 构建 | Webpack 5 |
| 后端 | 腾讯 CloudBase（PostgreSQL + Auth + RLS 行级安全） |

## 目录结构

```
.
├── src/
│   ├── pages/            页面：首页 / 计划 / 悄悄话 / 我的 / 绑定 / 编辑计划
│   ├── components/       通用组件（头像裁剪、头像对、计划表、空状态等）
│   ├── services/         数据层
│   │   ├── api.ts        业务 API 统一封装
│   │   ├── cloudbase.ts  CloudBase PG 直连实现（核心）
│   │   ├── cloud.weapp.ts / cloud.h5.ts  各端入口薄壳
│   │   └── cloud.ts      非小程序 / 非 H5 平台的兜底实现
│   ├── data/             mock 数据（兜底实现使用）
│   ├── store/            Zustand 用户状态
│   ├── styles/           主题色与 Sass 变量
│   ├── types/            全局类型定义
│   ├── app.config.ts     页面路由与 tabBar 配置
│   └── app.tsx           应用入口
├── cloudbase/migrations/ PostgreSQL 建表、索引、情侣关系函数与 RLS 策略
├── cloudfunctions/       （旧版）微信云函数实现，当前数据层不再依赖
├── config/               Taro 构建配置（dev / prod）
├── copyright/            软件著作权申请材料与界面截图
├── project.config.json   微信开发者工具项目配置（miniprogramRoot 指向 dist/）
└── package.json
```

## 快速开始

环境要求：Node.js ≥ 18、npm，微信端需安装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。

```bash
# 安装依赖
npm install

# 微信小程序开发（监听构建到 dist/）
npm run dev:weapp

# H5 开发
npm run dev:h5

# 生产构建
npm run build:weapp
```

微信端调试：用微信开发者工具「导入项目」，选择本项目**根目录**（`project.config.json` 已将 `miniprogramRoot` 指向 `dist/`），构建产物变化后工具会自动刷新。

## 云开发配置

数据层位于 [src/services/cloudbase.ts](src/services/cloudbase.ts)，通过 `@cloudbase/js-sdk` 直连 CloudBase：

```ts
const ENV_ID = 'love-app-xxx'   // 你的 CloudBase 环境 ID
const ACCESS_KEY = 'eyJ...'     // Publishable Key（匿名可公开的客户端密钥）
```

1. 在 [CloudBase 控制台](https://tcb.cloud.tencent.com/) 创建环境，开启 **PostgreSQL** 与 **匿名登录 / 微信开放能力**
2. 将环境 ID 与 Publishable Key 替换为控制台中获取的值
3. 依次执行 `cloudbase/migrations/` 下的 SQL 迁移（建表、索引、`bind_partner` 等函数、RLS 策略）

> 代码当前还使用 `stickers` 表以及 `anniversary`、`partner_remark`、`read_at`、`recalled_at`、`image` 等字段，请确保数据库结构与 [cloudbase.ts](src/services/cloudbase.ts) 中的查询字段保持一致。

> Publishable Key 属于设计上可公开的匿名客户端密钥，但仍建议开启 RLS 并定期检查云环境的安全策略，避免匿名用户越权读写。

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev:weapp` | 微信小程序监听构建 |
| `npm run dev:h5` | H5 监听开发 |
| `npm run build:weapp` | 微信小程序生产构建 |
| `npm run build:h5` | H5 生产构建 |
| `npm run build:tt` / `build:alipay` / `build:swan` | 其他平台构建 |
