# EnglishPro Testing Workspace

## 目录说明
- `../frontend/tests/unit/`：前端单元测试
- `../frontend/tests/e2e/`：前端关键路径回归
- `../backend/tests/api/`：后端 API 自动化测试
- `./performance/`：性能测试脚本

## 推荐执行顺序
1. 前端单元测试：`cd frontend && npm run test:unit`
2. 后端 API 测试：`cd backend && npm run test:run`
3. 前端 E2E：`cd frontend && npm run test:e2e`
4. 性能冒烟：`npm run test:performance:smoke`
5. 性能压测：`npm run test:performance`

## 环境变量建议
- `TARGET_URL`：性能脚本目标地址，默认 `http://localhost:3001`
- `PERF_EMAIL`：性能账号邮箱
- `PERF_PASSWORD`：性能账号密码

## 质量门禁
- 单测/接口自动化失败禁止合并
- 覆盖率低于 `TEST-STRATEGY.md` 设定阈值禁止合并
- E2E smoke 失败禁止发布
- 性能指标超阈值需人工评估后再发布
