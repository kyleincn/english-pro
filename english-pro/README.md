# 英进阶 (EnglishPro) - 在线英文学习系统

## 项目概述

「英进阶」是一款面向职场人士的在线英文单词学习系统，采用科学的艾宾浩斯遗忘曲线理论，帮助用户高效记忆英语词汇。

## 技术栈

- **前端**: React + TypeScript + Vite + Zustand
- **后端**: Node.js + Express + TypeScript
- **数据库**: MySQL 8.0
- **缓存**: Redis
- **ORM**: 原生 SQL (mysql2)

## 项目结构

```
english-pro/
├── frontend/          # React 前端项目
│   ├── src/
│   │   ├── pages/     # 页面组件
│   │   ├── components/# 公共组件
│   │   ├── stores/    # Zustand 状态管理
│   │   ├── services/  # API 服务
│   │   ├── utils/     # 工具函数
│   │   └── types/     # TypeScript 类型定义
│   └── ...
├── backend/           # Node.js 后端项目
│   ├── src/
│   │   ├── routes/    # 路由定义
│   │   ├── controllers/# 控制器
│   │   ├── models/    # 数据模型
│   │   ├── middleware/# 中间件
│   │   ├── utils/     # 工具函数
│   │   └── ...
│   └── ...
└── database/          # 数据库脚本
    └── schema.sql     # 数据库结构
```

## 核心功能

### P0 核心功能
- ✅ 用户系统（注册/登录/JWT认证）
- ✅ 词库管理
- ✅ 闪卡学习（单词展示、词根词缀、例句）
- ✅ 学习进度追踪（统计面板、学习日历）
- ✅ 艾宾浩斯复习系统（智能复习队列）

### P1 功能
- 📝 测验功能
- 📝 学习提醒
- 📝 生词本
- 📝 成就系统

## 快速开始

### 环境要求
- Node.js 18+
- MySQL 8.0+
- Redis 6.0+

### 1. 数据库初始化

```bash
# 登录 MySQL
mysql -u root -p

# 执行数据库脚本
source /path/to/english-pro/database/schema.sql
```

### 2. 后端启动

```bash
cd english-pro/backend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，配置数据库和 Redis 连接信息

# 启动开发服务器
npm run dev
```

后端服务将在 http://localhost:3001 启动

### 3. 前端启动

```bash
cd english-pro/frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端服务将在 http://localhost:5173 启动

## API 文档

### 认证相关
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户信息
- `POST /api/auth/change-password` - 修改密码

### 用户相关
- `GET /api/users/stats` - 获取学习统计
- `GET /api/users/calendar` - 获取学习日历
- `PUT /api/users/profile` - 更新用户资料

### 单词相关
- `GET /api/words/wordsets` - 获取所有词库
- `GET /api/words/wordsets/:id` - 获取词库详情
- `GET /api/words/wordsets/:wordsetId/words` - 获取词库单词列表
- `GET /api/words/search?q=keyword` - 搜索单词
- `GET /api/learning/today` - 获取今日学习单词
- `POST /api/learning/submit` - 提交学习结果

### 复习相关
- `GET /api/review/overview` - 获取复习概览
- `GET /api/review/due` - 获取待复习单词
- `POST /api/review/submit` - 提交复习结果
- `POST /api/review/batch-submit` - 批量提交复习结果

## 艾宾浩斯遗忘曲线复习间隔

系统基于艾宾浩斯遗忘曲线自动安排复习时间：

| 复习次数 | 间隔时间 |
|---------|---------|
| 第1次 | 20分钟后 |
| 第2次 | 1天后 |
| 第3次 | 3天后 |
| 第4次 | 7天后 |
| 第5次 | 14天后 |
| 第6次 | 30天后 |

系统会根据用户的掌握程度动态调整复习间隔。

## 开发团队

- 产品经理: PM
- 高级开发工程师: Will
- UI设计师: Sam
- 用户体验研究员: Zeo

## 许可证

ISC
