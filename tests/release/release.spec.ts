import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { firebaseConfig } from '../../src/firebase-config';

test('첫 화면과 선생님 로그인 화면이 열린다', async ({ page }) => {
  await page.goto('');
  await expect(page.getByLabel('방 번호를 입력하세요')).toBeVisible();
  await page.getByRole('link', { name: '선생님 화면 열기' }).click();
  await expect(page.getByRole('button', { name: '구글로 로그인' })).toBeVisible();
  // 잘못 들어온 학생은 바로 방 번호를 넣는 화면으로 돌아간다.
  await page.getByRole('link', { name: '학생 화면으로 가기' }).click();
  await expect(page.getByLabel('방 번호를 입력하세요')).toBeVisible();
  // 방 번호가 있는 선생님 주소로 들어왔으면 그 방으로 간다.
  await page.goto('#/host/1234');
  await expect(page.getByRole('link', { name: '학생 화면으로 가기' })).toHaveAttribute('href', '#/r/1234');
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

test('탭과 홈 화면 아이콘이 모두 열린다', async ({ page }) => {
  await page.goto('');
  await expect(page.getByLabel('방 번호를 입력하세요')).toBeVisible();
  const manifestUrl = await page
    .locator('link[rel="manifest"]')
    .evaluate((link: HTMLLinkElement) => link.href);
  const manifest = await (await page.request.get(manifestUrl)).json();
  const linked = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href));
  const inPage = await page
    .locator('img')
    .evaluateAll((images) => images.map((image) => (image as HTMLImageElement).src));
  const listed = manifest.icons.map((icon: { src: string }) => new URL(icon.src, manifestUrl).href);
  expect(inPage).toHaveLength(1);
  expect(linked).toHaveLength(3);
  expect(listed).toHaveLength(3);
  for (const url of [...inPage, ...linked, ...listed]) {
    // 없는 파일에도 첫 화면을 돌려주는 서버가 있어 그림이 맞는지까지 본다.
    const response = await page.request.get(url);
    expect(response.headers()['content-type'], url).toMatch(/^image\//);
  }
});
