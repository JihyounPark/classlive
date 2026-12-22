import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { firebaseConfig } from '../../src/firebase-config';

test('첫 화면과 선생님 로그인 화면이 열린다', async ({ page }) => {
  await page.goto('');
  await expect(page.getByLabel('방 번호를 입력하세요')).toBeVisible();
  await page.getByRole('link', { name: '선생님 화면 열기' }).click();
  await expect(page.getByRole('button', { name: '구글로 로그인' })).toBeVisible();
});

test('실제 Firebase 설정이 들어 있고 시험용 연결은 없다', () => {
  for (const key of ['apiKey', 'authDomain', 'projectId', 'appId'] as const) {
    expect(firebaseConfig[key], key).toBeTruthy();
  }
  const code = readdirSync('dist/assets')
    .filter((name) => name.endsWith('.js'))
    .map((name) => readFileSync(`dist/assets/${name}`, 'utf8'))
    .join('\n');
  expect(code).toContain(firebaseConfig.projectId);
  expect(code).not.toContain('demo-classlive');
});

test('쓴 글꼴과 라이브러리의 저작권 표시가 함께 올라간다', async ({ page }) => {
  await page.goto('');
  await page.getByRole('link', { name: '오픈소스 라이선스' }).click();
  for (const name of ['react', '@firebase/firestore', 'SIL OPEN FONT LICENSE', 'Apache License', 'Project Nayuki']) {
    await expect(page.locator('body')).toContainText(name);
  }
});
