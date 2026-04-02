# 英进阶（EnglishPro）- API接口文档

| 版本 | 日期 | 作者 |
|------|------|------|
| V1.0 | 2026-04-02 | 产品团队 |

---

## 基础信息

| 项目 | 内容 |
|------|------|
| 基础URL | `/api` |
| 认证方式 | JWT Bearer Token |
| 数据格式 | JSON |
| 字符编码 | UTF-8 |

---

## 认证接口

### 1. 用户注册

```
POST /auth/register
```

**请求体：**
```json
{
  "email": "user@example.com",
  "password": "Password123",
  "username": "JohnDoe"
}
```

**响应（200）：**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "username": "JohnDoe",
    "level": 1,
    "xp": 0,
    "createdAt": "2026-04-01T00:00:00Z"
  },
  "token": "jwt_token_here"
}
```

---

### 2. 用户登录

```
POST /auth/login
```

**请求体：**
```json
{
  "email": "user@example.com",
  "password": "Password123"
}
```

**响应（200）：**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "username": "JohnDoe",
    "level": 5,
    "xp": 1250,
    "createdAt": "2026-04-01T00:00:00Z"
  },
  "token": "jwt_token_here"
}
```

**错误响应（401）：**
```json
{
  "message": "邮箱或密码错误"
}
```

---

### 3. 获取当前用户

```
GET /auth/me
```

**请求头：**
```
Authorization: Bearer <token>
```

**响应（200）：**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "username": "JohnDoe",
  "level": 5,
  "xp": 1250,
  "totalWordsLearned": 150,
  "totalDaysStreak": 12,
  "createdAt": "2026-04-01T00:00:00Z"
}
```

---

### 4. 发送验证码（找回密码）

```
POST /auth/send-code
```

**请求体：**
```json
{
  "email": "user@example.com"
}
```

**响应（200）：**
```json
{
  "message": "验证码已发送"
}
```

**说明：** 验证码有效期5分钟，存储在Redis中。

---

### 5. 重置密码

```
POST /auth/reset-password
```

**请求体：**
```json
{
  "email": "user@example.com",
  "code": "123456",
  "newPassword": "NewPassword123"
}
```

**响应（200）：**
```json
{
  "message": "密码重置成功"
}
```

**错误响应（400）：**
```json
{
  "message": "验证码错误或已过期"
}
```

---

### 6. 修改密码

```
POST /auth/change-password
```

**请求头：**
```
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "currentPassword": "OldPassword123",
  "newPassword": "NewPassword123"
}
```

**响应（200）：**
```json
{
  "message": "密码修改成功"
}
```

---

## 单词接口

### 7. 获取单词列表

```
GET /words?bookId=xxx&page=1&limit=20
```

**参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| bookId | string | 词库ID（可选） |
| page | number | 页码（默认1） |
| limit | number | 每页数量（默认20） |

**响应（200）：**
```json
{
  "words": [
    {
      "id": "uuid",
      "word": "ambiguous",
      "phonetic": "/æmˈbɪɡjuəs/",
      "definition": "含糊不清的，模棱两可的",
      "partOfSpeech": "adj.",
      "root": "amb",
      "prefix": "amb-",
      "suffix": "-uous",
      "example": "His ambiguous response confused everyone.",
      "audioUrl": "/audio/ambiguous.mp3"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 500,
    "totalPages": 25
  }
}
```

---

### 8. 获取单词详情

```
GET /words/:id
```

**响应（200）：**
```json
{
  "id": "uuid",
  "word": "ambiguous",
  "phonetic": "/æmˈbɪɡjuəs/",
  "definition": "含糊不清的，模棱两可的",
  "partOfSpeech": "adj.",
  "root": "amb",
  "prefix": "amb-",
  "suffix": "-uous",
  "rootExplanation": "amb = 两边，走来走去",
  "prefixExplanation": "amb- = 两，双",
  "suffixExplanation": "-uous = 形容词后缀",
  "example": "His ambiguous response confused everyone.",
  "exampleTranslation": "他含糊不清的回答让所有人困惑。",
  "derivatives": [
    {
      "word": "ambiguously",
      "meaning": "adv. 含糊不清地"
    }
  ],
  "synonyms": ["vague", "unclear", "equivocal"],
  "antonyms": ["clear", "explicit", "unambiguous"],
  "audioUrl": "/audio/ambiguous.mp3"
}
```

---

## 学习记录接口

### 9. 记录学习

```
POST /learning/record
```

**请求头：**
```
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "wordId": "uuid",
  "status": "remembered" | "forgotten",
  "timeSpent": 3000
}
```

**响应（200）：**
```json
{
  "message": "学习记录已保存",
  "nextReviewTime": "2026-04-01T20:00:00Z",
  "easeFactor": 2.5
}
```

---

### 10. 获取今日学习进度

```
GET /learning/today
```

**请求头：**
```
Authorization: Bearer <token>
```

**响应（200）：**
```json
{
  "todayLearned": 15,
  "todayGoal": 20,
  "progress": 75,
  "pendingReview": 32,
  "streak": 12,
  "lastStudyDate": "2026-04-02"
}
```

---

### 11. 获取学习日历

```
GET /learning/calendar?year=2026&month=4
```

**响应（200）：**
```json
{
  "year": 2026,
  "month": 4,
  "days": [
    {
      "day": 1,
      "learned": 20,
      "reviewed": 15,
      "completed": true
    },
    {
      "day": 2,
      "learned": 12,
      "reviewed": 8,
      "completed": false
    }
  ]
}
```

---

## 复习接口

### 12. 获取待复习单词

```
GET /review/pending
```

**响应（200）：**
```json
{
  "count": 32,
  "words": [
    {
      "id": "uuid",
      "word": "ambiguous",
      "definition": "含糊不清的",
      "nextReviewTime": "2026-04-01T20:00:00Z",
      "reviewCount": 3
    }
  ]
}
```

---

### 13. 提交复习结果

```
POST /review/submit
```

**请求体：**
```json
{
  "wordId": "uuid",
  "result": "remembered" | "forgotten",
  "timeSpent": 2000
}
```

**响应（200）：**
```json
{
  "message": "复习结果已记录",
  "nextReviewTime": "2026-04-03T20:00:00Z"
}
```

---

## 测验接口

### 14. 获取测验

```
GET /quiz?type=choice&limit=10
```

**参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| type | string | 测验类型：choice/spelling/listening |
| limit | number | 题目数量 |

**响应（200）：**
```json
{
  "quizId": "uuid",
  "type": "choice",
  "questions": [
    {
      "id": "uuid",
      "word": "ambiguous",
      "options": [
        "含糊不清的",
        "明确的",
        "相似的",
        "不同的"
      ],
      "correctIndex": 0
    }
  ]
}
```

---

### 15. 提交测验答案

```
POST /quiz/submit
```

**请求体：**
```json
{
  "quizId": "uuid",
  "answers": [
    {
      "questionId": "uuid",
      "answer": "0",
      "correct": true,
      "timeSpent": 3000
    }
  ]
}
```

**响应（200）：**
```json
{
  "totalQuestions": 10,
  "correctCount": 8,
  "accuracy": 80,
  "wrongWords": [
    {
      "word": "ambiguous",
      "correctAnswer": "含糊不清的"
    }
  ],
  "xpEarned": 80
}
```

---

## 成就接口

### 16. 获取成就列表

```
GET /achievements
```

**响应（200）：**
```json
{
  "badges": [
    {
      "id": "first-word",
      "name": "初次见面",
      "description": "学习第一个单词",
      "icon": "🎯",
      "unlocked": true,
      "unlockedAt": "2026-04-01T10:00:00Z"
    },
    {
      "id": "week-streak",
      "name": "一周坚持",
      "description": "连续学习7天",
      "icon": "🔥",
      "unlocked": false
    }
  ],
  "totalBadges": 20,
  "unlockedCount": 5
}
```

---

### 17. 获取用户等级

```
GET /achievements/level
```

**响应（200）：**
```json
{
  "level": 5,
  "xp": 1250,
  "nextLevelXp": 1500,
  "progress": 83,
  "title": "英语学徒"
}
```

---

## 排行榜接口

### 18. 获取排行榜

```
GET /leaderboard?type=xp&page=1&limit=10
```

**参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| type | string | 排行维度：xp/words/days |
| page | number | 页码 |
| limit | number | 每页数量 |

**响应（200）：**
```json
{
  "type": "xp",
  "rankings": [
    {
      "rank": 1,
      "userId": "uuid",
      "username": "TopLearner",
      "level": 10,
      "xp": 5000,
      "avatar": "🧑‍💻"
    }
  ],
  "myRank": {
    "rank": 42,
    "xp": 1250,
    "level": 5
  }
}
```

---

## 生词本接口

### 19. 获取生词本

```
GET /vocabulary-book
```

**响应（200）：**
```json
{
  "words": [
    {
      "id": "uuid",
      "word": "ambiguous",
      "definition": "含糊不清的",
      "addedAt": "2026-04-01T10:00:00Z",
      "reviewCount": 3,
      "mastered": false
    }
  ],
  "totalCount": 25,
  "masteredCount": 5
}
```

---

### 20. 添加到生词本

```
POST /vocabulary-book/add
```

**请求体：**
```json
{
  "wordId": "uuid"
}
```

**响应（200）：**
```json
{
  "message": "已添加到生词本"
}
```

---

### 21. 从生词本移除

```
DELETE /vocabulary-book/:wordId
```

**响应（200）：**
```json
{
  "message": "已从生词本移除"
}
```

---

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 400 | 请求参数错误 |
| 401 | 未授权/Token无效 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## 公共响应格式

**成功：**
```json
{
  "success": true,
  "data": { ... }
}
```

**失败：**
```json
{
  "success": false,
  "message": "错误描述",
  "code": "ERROR_CODE"
}
```
