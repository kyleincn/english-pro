# EnglishPro 本地环境搭建指南

## 📋 前置要求

运行本项目需要安装以下软件：

1. **Node.js** 18.x 或更高版本 + npm
2. **MySQL** 8.0 或更高版本
3. **Redis** 6.0 或更高版本（可选，用于复习队列）

---

## 1️⃣ 安装 Node.js 和 npm

### macOS (使用 Homebrew)
```bash
# 安装 Homebrew（如未安装）
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 安装 Node.js
brew install node

# 验证安装
node --version  # 应显示 v18.x.x 或更高
npm --version   # 应显示 9.x.x 或更高
```

### Windows
1. 访问 https://nodejs.org/
2. 下载 LTS 版本安装包
3. 运行安装程序，按提示完成安装
4. 打开命令提示符验证：
```cmd
node --version
npm --version
```

### Linux (Ubuntu/Debian)
```bash
# 使用 NodeSource 安装最新版
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证
node --version
npm --version
```

---

## 2️⃣ 安装 MySQL

### macOS
```bash
brew install mysql
brew services start mysql

# 设置 root 密码
mysql_secure_installation
```

### Windows
1. 下载 MySQL Installer：https://dev.mysql.com/downloads/installer/
2. 选择 "Server only" 或 "Full" 安装
3. 记住设置的 root 密码

### Linux
```bash
sudo apt update
sudo apt install mysql-server
sudo mysql_secure_installation
```

---

## 3️⃣ 安装 Redis（可选）

### macOS
```bash
brew install redis
brew services start redis
```

### Windows
下载：https://github.com/microsoftarchive/redis/releases
或安装 WSL2 后使用 Linux 方式安装

### Linux
```bash
sudo apt update
sudo apt install redis-server
sudo systemctl start redis
```

---

## 4️⃣ 数据库初始化

### 步骤 1：登录 MySQL
```bash
mysql -u root -p
# 输入你的 root 密码
```

### 步骤 2：创建数据库
```sql
-- 创建数据库
CREATE DATABASE english_pro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 查看是否创建成功
SHOW DATABASES;

-- 退出
EXIT;
```

### 步骤 3：导入表结构
```bash
# 方式1：命令行导入
cd /Users/kyle/WorkBuddy/20260401185348/english-pro
cat database/schema.sql | mysql -u root -p english_pro

# 方式2：登录 MySQL 后执行
mysql -u root -p english_pro < database/schema.sql
```

---

## 5️⃣ 项目配置

### 步骤 1：安装依赖

**前端：**
```bash
cd /Users/kyle/WorkBuddy/20260401185348/english-pro/frontend
npm install
```

**后端：**
```bash
cd /Users/kyle/WorkBuddy/20260401185348/english-pro/backend
npm install
```

### 步骤 2：配置后端环境变量

编辑 `/Users/kyle/WorkBuddy/20260401185348/english-pro/backend/.env`：

```env
# 服务器配置
PORT=3001
NODE_ENV=development

# 前端地址（CORS）
FRONTEND_URL=http://localhost:5173

# 数据库配置 - 根据你的 MySQL 配置修改
DB_HOST=localhost
DB_PORT=3306
DB_NAME=english_pro
DB_USER=root
DB_PASSWORD=你的MySQL密码

# Redis配置（如未安装可留空，程序会跳过）
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT配置
JWT_SECRET=english-pro-secret-key-2024
JWT_EXPIRES_IN=7d
```

---

## 6️⃣ 启动项目

### 终端 1：启动后端服务
```bash
cd /Users/kyle/WorkBuddy/20260401185348/english-pro/backend
npm run dev
```

看到以下输出表示成功：
```
✅ Database connected successfully
🚀 Server running on port 3001
📚 EnglishPro API Server
🔗 Health check: http://localhost:3001/api/health
```

### 终端 2：启动前端服务
```bash
cd /Users/kyle/WorkBuddy/20260401185348/english-pro/frontend
npm run dev
```

看到以下输出表示成功：
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

---

## 7️⃣ 验证安装

1. 打开浏览器访问 http://localhost:5173/
2. 应该看到登录页面
3. 点击 "注册账号" 创建测试账号
4. 注册成功后自动跳转到仪表盘

### API 健康检查
```bash
curl http://localhost:3001/api/health
```
应返回：
```json
{"status":"ok","timestamp":"2024-xx-xxTxx:xx:xx.xxxZ"}
```

---

## 🔧 常见问题

### Q1: npm install 报错权限不足
```bash
# macOS/Linux
sudo chown -R $(whoami) ~/.npm

# 或使用 npx（推荐）
npx npm install
```

### Q2: 数据库连接失败
- 检查 MySQL 是否运行：`brew services list` 或 `sudo systemctl status mysql`
- 检查 `.env` 中的密码是否正确
- 检查数据库 `english_pro` 是否已创建

### Q3: 端口被占用
```bash
# 查看端口占用
lsof -i :3001  # macOS/Linux
netstat -ano | findstr :3001  # Windows

# 终止进程
kill -9 <PID>  # macOS/Linux
```

### Q4: Redis 连接失败
- Redis 是可选的，未安装时复习功能会降级为内存存储
- 或安装 Redis 后重启后端服务

---

## 📁 项目结构

```
english-pro/
├── frontend/          # React 前端
│   ├── src/
│   │   ├── pages/     # 页面组件
│   │   ├── stores/    # 状态管理
│   │   └── services/  # API 服务
│   └── package.json
├── backend/           # Express 后端
│   ├── src/
│   │   ├── routes/    # API 路由
│   │   ├── controllers/  # 业务逻辑
│   │   └── models/    # 数据模型
│   └── package.json
└── database/
    └── schema.sql     # 数据库表结构
```

---

## 🆘 获取帮助

如遇到问题，请检查：
1. Node.js 版本：`node --version`（需 ≥ 18）
2. MySQL 状态：`mysql -u root -p` 能否登录
3. 后端日志：终端中的错误信息
4. 浏览器控制台：F12 打开开发者工具查看网络请求
