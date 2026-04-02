# EnglishPro - 在线英文学习系统

<div align="center">

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Quality](https://img.shields.io/badge/quality-90%2B-brightgreen)

**AI驱动的在线英文学习平台，基于艾宾浩斯遗忘曲线设计**

[功能介绍](#功能介绍) • [技术栈](#技术栈) • [快速开始](#快速开始) • [文档](#文档) • [路线图](#路线图)

</div>

---

## 🎯 功能介绍

### 核心学习功能
- 📇 **闪卡学习** - 间隔重复记忆系统
- 🔤 **词根词缀** - 科学的词根词缀记忆法
- 📊 **进度追踪** - 实时学习数据可视化
- 🧠 **艾宾浩斯复习** - 智能复习队列
- 📝 **测验中心** - 多种题型自动评分

### 高级功能
- 🏆 **成就系统** - 等级、徽章、XP激励
- 📅 **学习日历** - 打卡记录与统计
- 📚 **生词本** - 个人词汇管理
- ❗ **易错词库** - 薄弱点专项训练
- 🎧 **听音辨意** - 听力技能训练
- ✍️ **听写练习** - 拼写能力训练
- 🔔 **学习提醒** - 定制化提醒设置

### V1.1 社交版（开发中）
- 👥 **好友系统** - 双向好友关系
- ⚔️ **学习挑战** - 好友/班级对战
- 👥 **学习小组** - 小组学习社区
- 📰 **动态流** - 社区活动订阅
- 🔒 **隐私设置** - 四级可见性控制

---

## 🛠 技术栈

### 前端
- **框架**: React 18 + TypeScript
- **路由**: React Router v6
- **状态管理**: Zustand
- **HTTP**: Axios
- **UI**: 原生CSS + CSS Variables
- **构建**: Vite

### 后端
- **框架**: Express.js
- **语言**: Node.js + TypeScript
- **数据库**: MySQL 8.0
- **缓存**: Redis
- **认证**: JWT
- **安全**: bcrypt + SQL注入防护

---

## 🚀 快速开始

### 环境要求
- Node.js >= 18
- MySQL >= 8.0
- Redis >= 6.0

### 安装

```bash
# 克隆项目
git clone https://github.com/your-username/english-pro.git
cd english-pro

# 安装前端依赖
cd frontend && npm install

# 安装后端依赖
cd ../backend && npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 配置数据库和Redis
```

### 启动

```bash
# 启动后端 (端口 3001)
cd backend && npm run dev

# 启动前端 (端口 5173)
cd frontend && npm run dev
```

### 构建生产版本

```bash
# 前端构建
cd frontend && npm run build

# 后端构建
cd backend && npm run build
```

---

## 📚 文档

| 文档 | 说明 |
|------|------|
| [PRD文档](PRD-EnglishLearningSystem.md) | 产品需求规格 |
| [API文档](API-DOCUMENTATION.md) | 完整API接口文档 |
| [部署指南](DEPLOYMENT-GUIDE.md) | 开发/生产部署手册 |
| [用户指南](USER-GUIDE.md) | 用户使用手册 |
| [测试策略](TEST-STRATEGY.md) | 测试计划与策略 |
| [测试用例](TEST-CASE-LIBRARY.md) | 测试用例库 |

---

## 🗺️ 路线图

| 版本 | 状态 | 功能 |
|------|------|------|
| V1.0 | ✅ 已发布 | 核心学习功能MVP |
| V1.1 社交版 | 🔄 开发中 | 好友、挑战、小组、动态流 |
| V1.2 AI版 | 📋 规划中 | AI智能推荐、语音评测 |
| V1.3 生态版 | 📋 规划中 | 开放API、第三方集成 |

---

## 👥 团队

- **开发团队**: EnglishPro Dev Team
- **产品经理**: PM
- **开发工程师**: Will, Paul
- **UI设计**: Sam
- **UX研究**: Zeo
- **测试**: Jasper

---

## 📄 许可证

本项目基于 MIT 许可证开源 - 详见 [LICENSE](LICENSE) 文件

---

<div align="center">

**如果你觉得这个项目有帮助，请给我们一个 ⭐**

</div>
