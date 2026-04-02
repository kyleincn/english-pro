import { expect, test } from '@playwright/test';

const mockUser = {
  id: 1,
  email: 'tester@example.com',
  username: '测试用户',
  total_words: 20,
  streak_days: 5,
  created_at: '2026-04-02T00:00:00.000Z'
};

test.describe('认证关键路径', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.clear();
    });
  });

  test('找回密码流程应按步骤推进并展示成功状态', async ({ page }) => {
    await page.route('**/api/auth/send-code', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Verification code has been sent' })
      });
    });

    await page.route('**/api/auth/reset-password', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Password has been reset successfully' })
      });
    });

    await page.goto('/login');

    await page.locator('form.auth-form').getByRole('button', { name: '登录' }).click();
    await expect(page.getByText('请输入邮箱')).toBeVisible();
    await expect(page.getByText('请输入密码')).toBeVisible();

    await page.getByRole('button', { name: '忘记密码？' }).click();
    await page.getByRole('button', { name: '发送验证码' }).click();
    await expect(page.getByText('请输入邮箱')).toBeVisible();

    await page.getByLabel('邮箱').fill('test@example.com');
    await page.getByRole('button', { name: '发送验证码' }).click();
    await expect(page.getByText(/有效期5分钟/)).toBeVisible();

    await page.getByLabel('验证码').fill('123456');
    await page.getByRole('button', { name: '验证' }).click();

    await page.getByLabel('新密码').fill('Abc12345');
    await page.getByLabel('确认新密码').fill('Abc12345');
    await page.getByRole('button', { name: '重置密码' }).click();

    await expect(page.getByText('密码重置成功')).toBeVisible();
  });

  test('登录成功后应跳转到仪表盘', async ({ page }) => {
    await page.route('**/api/auth/login', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          message: 'Login successful',
          token: 'test-token',
          user: mockUser
        })
      });
    });

    await page.route('**/api/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockUser)
      });
    });

    await page.route('**/api/users/stats', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 1,
            username: '测试用户',
            streak_days: 5,
            total_words: 20
          },
          words: {
            totalWords: 50,
            newWords: 20,
            learningWords: 15,
            masteredWords: 15,
            dueWords: 8
          },
          today: {
            studied: 8,
            reviewed: 6
          }
        })
      });
    });

    await page.route('**/api/users/calendar*', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          year: 2026,
          month: 4,
          data: [{ date: '2026-04-02', count: 8 }]
        })
      });
    });

    await page.goto('/login');
    await page.getByLabel('邮箱').fill('tester@example.com');
    await page.getByLabel('密码').fill('Abc12345');
    await page.locator('form.auth-form').getByRole('button', { name: '登录' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/欢迎回来，测试用户/)).toBeVisible();
  });
});
