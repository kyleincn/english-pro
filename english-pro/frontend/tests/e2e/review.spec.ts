import { expect, test } from '@playwright/test';

const seededUser = {
  id: 1,
  email: 'tester@example.com',
  username: '测试用户',
  total_words: 20,
  streak_days: 5,
  created_at: '2026-04-02T00:00:00.000Z'
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(user => {
    localStorage.setItem('token', 'seed-token');
    localStorage.setItem('user', JSON.stringify(user));
  }, seededUser);

  await page.route('**/api/auth/me', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(seededUser)
    });
  });
});

test('复习流程应完成概览加载、答题推进与完成态展示', async ({ page }) => {
  await page.route('**/api/review/overview', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        dueCount: 2,
        plan: {
          immediate: 1,
          today: 1,
          tomorrow: 0,
          thisWeek: 0
        },
        todayStats: {
          reviewed: 0,
          correct: 0,
          wrong: 0,
          accuracy: 0
        }
      })
    });
  });

  await page.route('**/api/review/due**', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          recordId: 1,
          wordId: 101,
          word: 'analyze',
          phonetic: '/ˈænəlaɪz/',
          definition: '分析',
          partOfSpeech: 'v.',
          status: 'learning',
          masteryLevel: 2,
          reviewCount: 1,
          lastReview: null
        },
        {
          recordId: 2,
          wordId: 102,
          word: 'vivid',
          phonetic: '/ˈvɪvɪd/',
          definition: '生动的',
          partOfSpeech: 'adj.',
          status: 'new',
          masteryLevel: 1,
          reviewCount: 0,
          lastReview: null
        }
      ])
    });
  });

  await page.route('**/api/review/submit', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        message: 'Review submitted successfully',
        result: {
          wordId: 101,
          isCorrect: true,
          status: 'learning',
          masteryLevel: 3,
          nextReview: '2026-04-05T00:00:00.000Z',
          reviewCount: 2
        }
      })
    });
  });

  await page.goto('/review');

  await expect(page.getByRole('heading', { name: '🔄 复习中心' })).toBeVisible();
  await expect(page.getByText('待复习')).toBeVisible();

  await page.getByRole('button', { name: '开始复习' }).click();
  await expect(page.getByText('analyze')).toBeVisible();

  await page.getByRole('button', { name: /记住了/ }).click();
  await expect(page.getByText('vivid')).toBeVisible();

  await page.getByRole('button', { name: /没记住/ }).click();
  await expect(page.getByText('复习完成！')).toBeVisible();
  await expect(page.getByText('正确率')).toBeVisible();
});
