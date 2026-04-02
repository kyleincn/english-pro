# 英进阶（EnglishPro）- 部署手册

| 版本 | 日期 | 作者 |
|------|------|------|
| V1.0 | 2026-04-02 | 产品团队 |

---

## 环境要求

### 硬件要求

| 环境 | CPU | 内存 | 磁盘 |
|------|-----|------|------|
| 开发环境 | 2核 | 4GB | 20GB |
| 生产环境 | 4核 | 8GB | 50GB |

### 软件要求

| 软件 | 版本 | 说明 |
|------|------|------|
| Node.js | ≥18.0 | 后端运行环境 |
| MySQL | ≥8.0 | 主数据库 |
| Redis | ≥6.0 | 缓存/会话存储 |
| Nginx | ≥1.20 | 反向代理/静态服务 |
| PM2 | ≥5.0 | 进程管理 |

---

## 项目结构

```
english-pro/
├── frontend/              # 前端应用
│   ├── src/
│   │   ├── pages/        # 页面组件
│   │   ├── components/  # 公共组件
│   │   ├── stores/      # 状态管理
│   │   ├── services/    # API服务
│   │   └── styles/      # 样式文件
│   ├── public/           # 静态资源
│   └── dist/             # 构建输出
│
├── backend/               # 后端应用
│   ├── src/
│   │   ├── controllers/ # 控制器
│   │   ├── routes/      # 路由
│   │   ├── models/      # 数据模型
│   │   ├── middleware/  # 中间件
│   │   └── utils/       # 工具函数
│   └── dist/             # 构建输出
│
├── mock-server/          # Mock服务器
└── database/            # 数据库脚本
```

---

## 环境变量配置

### 后端 (.env)

```bash
# 服务配置
PORT=3000
NODE_ENV=production

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=english_pro
DB_USER=your_username
DB_PASSWORD=your_password

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT配置
JWT_SECRET=your-super-secret-key-min-32-chars
JWT_EXPIRES_IN=7d

# 邮件配置（可选）
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=noreply@example.com
SMTP_PASS=your-email-password

# 前端URL（用于CORS和邮件链接）
FRONTEND_URL=http://localhost:8080
```

### 前端 (.env)

```bash
# API地址
VITE_API_BASE_URL=/api

# WebSocket地址（如果启用）
VITE_WS_URL=ws://localhost:3000
```

---

## 数据库初始化

### 1. 创建数据库

```bash
mysql -u root -p

CREATE DATABASE english_pro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

### 2. 导入初始化脚本

```bash
mysql -u root -p english_pro < database/init.sql
```

### 3. 导入初始数据

```bash
mysql -u root -p english_pro < database/seed-data.sql
```

---

## 开发环境部署

### 1. 安装依赖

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

### 2. 启动Mock服务器（可选）

```bash
cd mock-server
npm install
npm start
# Mock服务器运行在 http://localhost:3001
```

### 3. 启动后端

```bash
cd backend
npm run dev
# 后端运行在 http://localhost:3000
```

### 4. 启动前端

```bash
cd frontend
npm run dev
# 前端运行在 http://localhost:8080
```

### 5. 访问应用

打开浏览器访问 http://localhost:8080

---

## 生产环境部署

### 方式一：使用PM2部署

#### 1. 构建应用

```bash
# 构建前端
cd frontend
npm run build
# 输出到 frontend/dist/

# 构建后端
cd ../backend
npm run build
# 输出到 backend/dist/
```

#### 2. 配置PM2

```bash
# 启动后端
cd backend
pm2 start dist/index.js --name english-api

# 保存PM2进程列表
pm2 save

# 设置开机自启
pm2 startup
```

#### 3. 配置Nginx

```nginx
# /etc/nginx/sites-available/english-pro

upstream backend {
    server 127.0.0.1:3000;
}

server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    root /path/to/english-pro/frontend/dist;
    index index.html;

    # Gzip压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript;

    # 静态资源缓存
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API代理
    location /api/ {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }

    # SPA路由支持
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

#### 4. 启用SSL（推荐）

```bash
# 安装Certbot
sudo apt install certbot python3-certbot-nginx

# 获取SSL证书
sudo certbot --nginx -d your-domain.com
```

#### 5. 启动服务

```bash
# 重载Nginx
sudo nginx -s reload

# 检查PM2状态
pm2 status
```

---

### 方式二：使用Docker部署

#### 1. 创建Docker配置文件

```bash
# docker-compose.yml
version: '3.8'

services:
  frontend:
    build: ./frontend
    ports:
      - "8080:80"
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DB_HOST=db
      - REDIS_HOST=redis
    depends_on:
      - db
      - redis

  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: root_password
      MYSQL_DATABASE: english_pro
    volumes:
      - db_data:/var/lib/mysql
      - ./database:/docker-entrypoint-initdb.d

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  db_data:
  redis_data:
```

#### 2. 启动服务

```bash
docker-compose up -d
```

---

## 运维命令

### PM2常用命令

```bash
# 查看进程状态
pm2 status

# 查看日志
pm2 logs english-api

# 重启服务
pm2 restart english-api

# 停止服务
pm2 stop english-api

# 删除进程
pm2 delete english-api

# 监控资源使用
pm2 monit
```

### 数据库备份

```bash
# 备份
mysqldump -u root -p english_pro > backup_$(date +%Y%m%d).sql

# 恢复
mysql -u root -p english_pro < backup_20260401.sql
```

### Redis备份

```bash
# 保存快照
redis-cli SAVE

# 备份文件
cp /var/lib/redis/dump.rdb backup_dump_$(date +%Y%m%d).rdb
```

---

## 监控配置

### PM2 Plus / Keymetrics（可选）

```bash
# 关联PM2 Plus
pm2 link <secret_key> <public_key>

# 查看在线监控面板
pm2 dash
```

### 日志管理

```bash
# 配置日志轮转
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

---

## 故障排查

### 常见问题

| 问题 | 解决方案 |
|------|----------|
| 端口被占用 | `lsof -i :3000` 查看占用进程 |
| 数据库连接失败 | 检查.env配置和MySQL服务状态 |
| 前端API请求失败 | 检查Nginx代理配置和后端服务状态 |
| Redis连接失败 | 检查Redis服务状态和网络配置 |

### 日志位置

| 组件 | 日志路径 |
|------|----------|
| PM2 | `~/.pm2/logs/` |
| Nginx | `/var/log/nginx/` |
| MySQL | `/var/log/mysql/` |

---

## 安全建议

1. **更换默认密钥**：生产环境务必修改JWT_SECRET
2. **启用HTTPS**：使用SSL证书加密传输
3. **限制数据库权限**：不要使用root运行应用
4. **定期备份**：设置自动备份策略
5. **防火墙**：只开放必要端口（80/443/22）
6. **依赖更新**：定期更新npm包和系统软件

---

## 性能优化建议

1. **开启Redis缓存**：减少数据库查询
2. **使用CDN**：静态资源使用CDN加速
3. **Gzip压缩**：减少传输大小
4. **HTTP/2**：启用HTTP/2提升并发
5. **负载均衡**：高流量时配置多实例+负载均衡
