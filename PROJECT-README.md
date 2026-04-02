# 英进阶（EnglishPro）

> 面向职场人士的在线英文单词学习系统，采用科学的记忆曲线理论，帮助用户高效记忆英语词汇。

## 🎯 产品特点

- **碎片化学习**：适配职场人士的碎片时间，支持随时随地学习
- **科学记忆**：基于艾宾浩斯遗忘曲线，智能安排复习计划
- **词根词缀法**：通过构词法理解记忆，提高词汇量增长效率

## ✨ 功能模块

| 模块 | 功能 |
|------|------|
| 📚 单词学习 | 闪卡学习、词根词缀、例句展示 |
| 🔄 艾宾浩斯复习 | 智能复习、遗忘曲线、学习提醒 |
| 📝 测验中心 | 选择题、拼写题、听音辨意、测验报告 |
| 🏆 成就系统 | 等级徽章、XP系统、排行榜 |
| 📊 学习统计 | 学习日历、进度追踪、易错词库 |
| 📖 生词本 | 收藏管理、批量复习 |

## 🛠️ 技术栈

**前端**
- React 18 + TypeScript
- React Router v6
- Zustand（状态管理）
- Tailwind CSS
- Vite（构建工具）

**后端**
- Node.js + Express
- TypeScript
- MySQL + Redis
- JWT 认证
- bcrypt 加密

## 📁 项目结构

```
english-pro/
├── frontend/              # 前端应用
│   ├── src/
│   │   ├── pages/        # 页面组件
│   │   ├── components/   # 公共组件
│   │   ├── stores/       # 状态管理
│   │   ├── services/     # API服务
│   │   └── styles/       # 样式文件
│   └── index.html
│
├── backend/               # 后端应用
│   ├── src/
│   │   ├── controllers/  # 控制器
│   │   ├── routes/       # 路由
│   │   ├── models/       # 数据模型
│   │   ├── middleware/   # 中间件
│   │   └── utils/        # 工具函数
│   └── index.ts
│
├── design/               # 设计稿（HTML/CSS/JS）
├── database/             # 数据库脚本
└── mock-server/          # Mock服务器
```

## 🚀 快速开始

### 环境要求

- Node.js ≥ 18.0
- MySQL ≥ 8.0
- Redis ≥ 6.0

### 安装

```bash
# 克隆项目
git clone <repository-url>
cd english-pro

# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 配置

```bash
# 复制环境变量模板
cp backend/.env.example backend/.env
# 编辑 backend/.env 填写数据库和Redis配置
```

### 启动

```bash
# 启动后端（开发模式）
cd backend
npm run dev

# 启动前端（新终端）
cd frontend
npm run dev
```

访问 http://localhost:8080

### 构建生产版本

```bash
# 构建前端
cd frontend
npm run build

# 构建后端
cd backend
npm run build
```

## 📖 文档

| 文档 | 说明 |
|------|------|
| [PRD-EnglishLearningSystem.md](./PRD-EnglishLearningSystem.md) | 产品需求文档 |
| [API-DOCUMENTATION.md](./API-DOCUMENTATION.md) | API接口文档 |
| [DEPLOYMENT-GUIDE.md](./DEPLOYMENT-GUIDE.md) | 部署手册 |
| [USER-GUIDE.md](./USER-GUIDE.md) | 用户指南 |

## 📊 项目进度

| 阶段 | 状态 | 评审得分 |
|------|------|----------|
| PRD审核 | ✅ 通过 | 91分 |
| UI设计 | ✅ 通过 | 91.5分 |
| Phase 1 MVP | ✅ 通过 | 94.6分 |
| Phase 2 Sprint 1 | ✅ 通过 | 92分 |
| Phase 2 Sprint 2 | ✅ 通过 | 92分 |
| Phase 2 Sprint 3 | ✅ 通过 | 93分 |
| Phase 3 Sprint 1 | ✅ 通过 | 90分 |
| Phase 3 Sprint 2 | ✅ 通过 | 92.3分 |
| Phase 4 优化 | ✅ 通过 | 93.5分 |
| 找回密码 | ✅ 通过 | 95分 |

## 👥 团队

| 角色 | 职责 |
|------|------|
| 产品经理 | 需求分析、产品设计、项目协调 |
| 开发工程师 | 技术实现、功能开发 |
| UI设计师 | 界面设计、交互设计 |
| UX评审 | 用户体验评审、代码质量把控 |

## 📄 许可证

MIT License

---

**版本：** V1.0  
**更新日期：** 2026-04-02
