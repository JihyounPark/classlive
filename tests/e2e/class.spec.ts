import { expect, test, type Page } from '@playwright/test';

const PHONE = { width: 360, height: 740 };
const SCREEN = { width: 1280, height: 720 };

async function expectNoSideScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
}

test('입장부터 다음 문제까지 두 화면이 함께 움직인다', async ({ context }) => {
  const host = await context.newPage();
  await host.setViewportSize(SCREEN);
  await host.goto('#/host');

  const phone = await context.newPage();
  await phone.setViewportSize(PHONE);
  await phone.goto('');
  await phone.getByLabel('방 번호를 입력하세요').fill('1234');
  await phone.getByRole('button', { name: '들어가기' }).click();
  await expect(phone.getByText('곧 문제가 시작됩니다')).toBeVisible();

  await host.getByRole('button', { name: '첫 문제 시작' }).click();
  await phone.getByRole('radio', { name: '조금 헷갈려요' }).click();
  await phone.getByRole('button', { name: '제출하기' }).click();
  await expect(phone.getByRole('button', { name: '제출됨' })).toBeVisible();
  await expectNoSideScroll(phone);

  // 결과는 켜기 전까지 보이지 않는다.
  await expect(host.getByText('%')).toHaveCount(0);
  await host.getByRole('button', { name: '결과 보이기' }).click();
  await expect(host.getByText('%')).toHaveCount(4);

  // 새로고침해도 낸 답과 진행 중이던 문제가 남는다.
  await phone.reload();
  await expect(phone.getByRole('radio', { name: '조금 헷갈려요' })).toBeChecked();
  await host.reload();
  await expect(host.getByRole('heading', { name: /얼마나 이해했나요/ })).toBeVisible();

  // 고르기만 하고 내지 않은 답은 마감 뒤에 낸 답으로 보이지 않는다.
  await phone.getByRole('radio', { name: '거의 모르겠어요' }).click();
  await host.getByRole('button', { name: '답변 마감' }).click();
  await expect(phone.getByText('답변이 마감되었습니다')).toBeVisible();
  await expect(phone.getByRole('radio', { name: '조금 헷갈려요' })).toBeChecked();

  await host.getByRole('button', { name: '다음 문제 시작' }).click();
  await expect(phone.getByRole('heading', { name: /글자 색/ })).toBeVisible();
  await expect(phone.getByRole('radio', { checked: true })).toHaveCount(0);
});

test('없는 방 번호는 다시 입력하게 안내한다', async ({ page }) => {
  await page.goto('#/r/9999');
  await expect(page.getByText('9999번 방을 찾을 수 없습니다')).toBeVisible();
  await page.getByRole('link', { name: '번호 다시 입력' }).click();
  await expect(page.getByLabel('방 번호를 입력하세요')).toBeVisible();
});

test('공유 화면은 1280×720에서 스크롤 없이 크게 보인다', async ({ page }) => {
  await page.setViewportSize(SCREEN);
  await page.goto('#/host');
  await page.getByRole('button', { name: '첫 문제 시작' }).click();
  await page.getByRole('button', { name: '결과 보이기' }).click();
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(height).toBeLessThanOrEqual(SCREEN.height);
  const size = await page
    .getByRole('heading', { level: 1 })
    .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  expect(size).toBeGreaterThanOrEqual(40);
});

test('선생님 화면도 휴대폰에서 옆으로 밀리지 않는다', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('#/host');
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: '첫 문제 시작' }).click();
  await page.getByRole('button', { name: '결과 보이기' }).click();
  await expectNoSideScroll(page);
  // 보기 글자가 한 글자씩 세로로 꺾이지 않아야 한다.
  const box = await page.getByText('완전히 이해했어요').boundingBox();
  expect(box!.height).toBeLessThan(60);
});
