import { expect, test, type Browser, type Page } from '@playwright/test';

const PHONE = { width: 360, height: 740 };
const SCREEN = { width: 1280, height: 720 };
const OPTIONS = ['완전히 이해했어요', '대체로 이해했어요', '조금 헷갈려요', '거의 모르겠어요'];

/** 서로 다른 기기처럼 저장 공간을 나눠 연다. */
async function device(browser: Browser, viewport: { width: number; height: number }) {
  return (await browser.newContext({ viewport })).newPage();
}

async function expectNoSideScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
}

async function signIn(host: Page) {
  await host.goto('#/host');
  await host.getByRole('button', { name: '구글로 로그인' }).click();
  await expect(host.getByRole('navigation', { name: '홈' })).toBeVisible();
}

/** 로그인하고 방을 만든 뒤 방 번호를 돌려준다. */
async function openRoom(host: Page, title = '시험 수업'): Promise<string> {
  await signIn(host);
  await host.getByRole('link', { name: /^문제 내기/ }).click();
  await host.getByLabel('방 이름').fill(title);
  await host.getByRole('button', { name: '방 만들기' }).click();
  await expect(host.getByRole('link', { name: '문제 넣기' })).toBeVisible();
  return host.url().slice(-6);
}

/** 입장 화면에서 문제 목록으로 간다. */
async function openEditor(host: Page) {
  await host.getByRole('link', { name: /^문제 (넣기|목록)/ }).click();
  await expect(host.getByRole('heading', { name: '문제 목록' })).toBeVisible();
}

async function write(host: Page, text: string, options: string[]) {
  await host.getByLabel('문제', { exact: true }).fill(text);
  for (const [index, option] of options.entries()) {
    await host.getByLabel(`보기 ${index + 1}`).fill(option);
  }
}

async function save(host: Page, text: string, options: string[]) {
  await write(host, text, options);
  await host.getByRole('button', { name: '목록에 저장' }).click();
  await expect(host.getByRole('listitem').filter({ hasText: text })).toBeVisible();
}

async function ask(host: Page, text: string, options: string[]) {
  await openEditor(host);
  await write(host, text, options);
  await host.getByRole('button', { name: '저장하고 바로 시작' }).click();
  await expect(host.getByRole('heading', { name: text })).toBeVisible();
}

async function answer(phone: Page, option: string) {
  await phone.getByRole('radio', { name: option }).click();
  await phone.getByRole('button', { name: /제출하기|이 답으로 바꾸기/ }).click();
  await expect(phone.getByRole('button', { name: '제출됨' })).toBeVisible();
}

test('다른 기기의 답이 선생님 화면에 바로 모인다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  const phones = [await device(browser, PHONE), await device(browser, PHONE), await device(browser, PHONE)];
  const [phone, second, third] = phones as [Page, Page, Page];

  await phone.goto('');
  await phone.getByLabel('방 번호를 입력하세요').fill(code);
  await phone.getByRole('button', { name: '들어가기' }).click();
  await second.goto(`#/r/${code}`);
  await third.goto(`#/r/${code}`);
  for (const page of phones) await expect(page.getByText('곧 문제가 시작됩니다')).toBeVisible();

  await ask(host, '얼마나 이해했나요?', OPTIONS);
  const count = host.getByTestId('answer-count');
  await answer(phone, '조금 헷갈려요');
  await expect(count).toHaveText('1');
  await Promise.all([answer(second, '조금 헷갈려요'), answer(third, '완전히 이해했어요')]);
  await expect(count).toHaveText('3');
  await expectNoSideScroll(phone);

  // 답을 고쳐도 응답 수는 늘지 않는다.
  await answer(third, '대체로 이해했어요');
  await expect(count).toHaveText('3');

  // 교수 화면에는 답을 받는 동안에도 통계가 보인다.
  await expect(host.getByRole('listitem').filter({ hasText: '조금 헷갈려요' })).toContainText('2명');
  await expect(host.getByRole('listitem').filter({ hasText: '완전히' })).toContainText('0명');

  // 원그래프로 바꿔도 같은 결과가 보이고, 새로고침해도 고른 모양이 남는다.
  await host.getByRole('button', { name: '원', exact: true }).click();
  await expect(host.getByRole('img', { name: '원그래프' })).toBeVisible();
  await expect(host.getByRole('listitem').filter({ hasText: '조금 헷갈려요' })).toContainText('2명');
  await host.reload();
  await expect(host.getByRole('img', { name: '원그래프' })).toBeVisible();
  await host.getByRole('button', { name: '막대', exact: true }).click();

  // 새로고침해도 낸 답과 진행 중이던 문제가 남는다.
  await phone.reload();
  await expect(phone.getByRole('radio', { name: '조금 헷갈려요' })).toBeChecked();
  await host.reload();
  await expect(count).toHaveText('3');

  // 고르기만 하고 내지 않은 답은 마감 뒤에 낸 답으로 보이지 않는다.
  await phone.getByRole('radio', { name: '거의 모르겠어요' }).click();
  await host.getByRole('button', { name: '지금 마감' }).click();
  await expect(phone.getByText('답변이 마감되었습니다')).toBeVisible();
  await expect(phone.getByRole('radio', { name: '조금 헷갈려요' })).toBeChecked();

  // 새 문제에서는 처음부터 다시 답한다.
  await host.getByRole('button', { name: '문제 끝내기' }).click();
  await expect(phone.getByText('곧 문제가 시작됩니다')).toBeVisible();
  await ask(host, 'CSS는 글자 색을 바꾼다.', ['O', 'X']);
  await expect(phone.getByRole('radio')).toHaveCount(2);
  await expect(phone.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(count).toHaveText('0');
});

/** 강의실 화면을 새 창으로 연다. */
async function openScreen(host: Page): Promise<Page> {
  const opening = host.waitForEvent('popup');
  await host.getByRole('button', { name: /^강의실 화면/ }).click();
  const screen = await opening;
  await screen.setViewportSize(SCREEN);
  return screen;
}
const height = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);

test('강의실 화면은 시작 전에 고른 대로 통계를 숨기거나 보인다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  await openEditor(host);
  await write(host, '첫 문제', OPTIONS);
  await host.getByRole('button', { name: '1번을 정답으로' }).click();
  await host.getByRole('button', { name: '목록에 저장' }).click();
  await expect(host.getByRole('listitem')).toHaveCount(1);
  await save(host, '둘째 문제', OPTIONS);
  await host.getByRole('link', { name: '입장 화면' }).click();
  await expect(host.getByRole('button', { name: '퀴즈 시작' })).toBeVisible();
  expect(await height(host)).toBeLessThanOrEqual(SCREEN.height);

  const screen = await openScreen(host);
  await expect(screen.getByRole('img', { name: `방 번호 ${code}` })).toBeVisible();
  await expect(screen.getByRole('button', { name: /문제 시작/ })).toHaveCount(0);
  const [phone, idle] = [await device(browser, PHONE), await device(browser, PHONE)];
  for (const page of [phone, idle]) {
    await page.goto(`#/r/${code}`);
    await expect(page.getByText('곧 문제가 시작됩니다')).toBeVisible();
  }

  // 기본은 문제와 인원만. 답하지 않은 학생도 전체 인원에 든다.
  await host.getByRole('button', { name: '퀴즈 시작' }).click();
  await answer(phone, '조금 헷갈려요');
  for (const page of [host, screen]) {
    await expect(page.getByTestId('answer-count')).toHaveText('1');
    await expect(page.getByTestId('present-count')).toHaveText('2');
    await expect(page.getByText('조금 헷갈려요')).toBeVisible();
    expect(await height(page)).toBeLessThanOrEqual(SCREEN.height);
  }
  await expect(host.getByText('%')).toHaveCount(4);
  await expect(screen.getByText('%')).toHaveCount(0);
  await expect(screen.getByRole('button', { name: '지금 마감' })).toHaveCount(0);

  // 진행하면서도 바꿀 수 있고, 정답은 공개해야 보인다.
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '강의실에 결과 보이기' }).click();
  await expect(screen.getByText('%')).toHaveCount(4);
  await expect(screen.getByText(/정답/)).toHaveCount(0);
  await host.getByRole('button', { name: '정답 보이기' }).click();
  await expect(screen.getByText('✓ 정답')).toBeVisible();
  // 진행 중에 바꾼 것은 다음 문제의 시작 방식까지 바꾸지 않는다.
  await host.getByRole('button', { name: '다음 문제 (2번)' }).click();
  await expect(screen.getByRole('heading', { name: '둘째 문제' })).toBeVisible();
  await expect(screen.getByText('%')).toHaveCount(0);
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '그룹 완료' }).click();
  await host.getByRole('button', { name: '입장 화면' }).click();

  // 보기만 한 학생은 받은 답으로 세지 않는다.
  await openEditor(host);
  await host.getByRole('button', { name: '답 전체 삭제' }).click();
  await expect(host.getByRole('dialog')).toContainText('답 1개');
  await host.getByRole('button', { name: '답 지우기' }).click();
  await expect(host.getByText('답을 모두 지웠습니다.')).toBeVisible();

  // 시작 전에 통계를 고르면 처음부터 보이고, 고른 것은 새로고침해도 남는다.
  await host.getByRole('link', { name: '입장 화면' }).click();
  await host.getByRole('button', { name: '실시간 통계도' }).click();
  await host.reload();
  await expect(host.getByRole('button', { name: '실시간 통계도' })).toHaveAttribute('aria-pressed', 'true');
  await host.getByRole('button', { name: '퀴즈 시작' }).click();
  await expect(screen.getByText('%')).toHaveCount(4);
});

test('같은 브라우저에서 학생 화면을 열어도 선생님 로그인이 유지된다', async ({ context }) => {
  const host = await context.newPage();
  const code = await openRoom(host);
  await ask(host, '얼마나 이해했나요?', OPTIONS);
  const phone = await context.newPage();
  await phone.goto(`#/r/${code}`);
  await answer(phone, '완전히 이해했어요');
  await expect(host.getByTestId('answer-count')).toHaveText('1');
  await host.reload();
  await host.getByRole('button', { name: '지금 마감' }).click();
  await expect(phone.getByText('답변이 마감되었습니다')).toBeVisible();
});

test('쓰던 방을 다시 열 수 있고, 없는 방은 알려 준다', async ({ page }) => {
  const code = await openRoom(page, '다시 열 수업');
  await page.getByRole('link', { name: '다른 방' }).click();
  await page.getByRole('link', { name: `다시 열 수업(${code})` }).click();
  await expect(page.getByRole('link', { name: '문제 넣기' })).toBeVisible();
  await page.goto('#/host/0000');
  await expect(page.getByText('0000번 방을 열 수 없습니다')).toBeVisible();
});

test('없는 방 번호는 다시 입력하게 안내한다', async ({ page }) => {
  await page.goto('#/r/0000');
  await expect(page.getByText('0000번 방을 찾을 수 없습니다')).toBeVisible();
  await page.getByRole('link', { name: '번호 다시 입력' }).click();
  await expect(page.getByLabel('방 번호를 입력하세요')).toBeVisible();
});

test('인터넷이 없으면 알리고, 연결되면 저절로 들어간다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  const phone = await device(browser, PHONE);
  await phone.goto('');
  await phone.getByLabel('방 번호를 입력하세요').fill(code);
  await phone.context().setOffline(true);
  await phone.getByRole('button', { name: '들어가기' }).click();
  await expect(phone.getByText('인터넷에 연결하는 중')).toBeVisible({ timeout: 20_000 });
  await phone.context().setOffline(false);
  await expect(phone.getByText('곧 문제가 시작됩니다')).toBeVisible({ timeout: 20_000 });
});

test('공유 화면은 1280×720에서 스크롤 없이 크게 보인다', async ({ browser }) => {
  const page = await device(browser, SCREEN);
  const room = await openRoom(page);
  expect(await height(page)).toBeLessThanOrEqual(SCREEN.height);
  // 강의실 화면의 QR과 방 번호가 겹치거나 잘리지 않고, 스크롤 없이 보여야 한다.
  const screen = await openScreen(page);
  const qr = (await screen.getByRole('img', { name: `${room}번 방 입장 QR 코드` }).boundingBox())!;
  const number = (await screen.getByRole('img', { name: `방 번호 ${room}` }).boundingBox())!;
  expect(qr.width).toBeGreaterThanOrEqual(400);
  expect(qr.x + qr.width).toBeLessThan(number.x);
  expect(number.x + number.width).toBeLessThanOrEqual(SCREEN.width);
  expect(await height(screen)).toBeLessThanOrEqual(SCREEN.height);
  await ask(page, '오늘 수업, 지금까지 얼마나 이해했나요?', OPTIONS);
  await page.getByRole('button', { name: '강의실에 결과 보이기' }).click();
  await expect(page.getByText('%')).toHaveCount(4);
  expect(await height(page)).toBeLessThanOrEqual(SCREEN.height);
  const size = await page
    .getByRole('heading', { level: 1 })
    .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  expect(size).toBeGreaterThanOrEqual(40);
  // 원그래프도 한 화면에 들어간다.
  await page.getByRole('button', { name: '원', exact: true }).click();
  await expect(page.getByRole('img', { name: '원그래프' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(SCREEN.height);
});

test('선생님 화면도 휴대폰에서 옆으로 밀리지 않는다', async ({ browser }) => {
  const page = await device(browser, PHONE);
  await page.goto('#/host');
  await expectNoSideScroll(page);
  await openRoom(page);
  await expectNoSideScroll(page);
  await openEditor(page);
  await expectNoSideScroll(page);
  // 좁은 화면에서 버튼 글자가 세로로 꺾이지 않는다.
  expect((await page.getByRole('button', { name: '목록에 저장' }).boundingBox())!.height).toBeLessThan(70);
  await save(page, '먼저 넣은 문제', ['O', 'X']);
  await page.getByRole('link', { name: '입장 화면' }).click();
  // QR과 방 번호가 겹치지 않는다.
  const qr = (await page.getByRole('img', { name: /입장 QR 코드/ }).boundingBox())!;
  const number = (await page.getByRole('img', { name: /^방 번호/ }).boundingBox())!;
  expect(number.x).toBeGreaterThanOrEqual(qr.x + qr.width);
  // QR을 지나 내려가지 않아도 시작할 수 있다.
  await expect(page.getByRole('button', { name: '퀴즈 시작' })).toBeInViewport({ ratio: 1 });
  await ask(page, '얼마나 이해했나요?', OPTIONS);
  await page.getByRole('button', { name: '결과 보이기' }).click();
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: '원', exact: true }).click();
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: '막대', exact: true }).click();
  // 통계를 보는 동안에도 진행 버튼이 손에 닿는다.
  await page.getByRole('button', { name: '지금 마감' }).click();
  for (const name of ['마감 취소', '문제 끝내기']) {
    await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  }
  await expectNoSideScroll(page);
  // 보기 글자가 한 글자씩 세로로 꺾이지 않아야 한다.
  const box = await page.getByText('완전히 이해했어요').boundingBox();
  expect(box!.height).toBeLessThan(60);
});

test('척도 문제는 점수 분포와 평균을 보여 준다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  await openEditor(host);
  await host.getByRole('button', { name: '척도 1~5' }).click();
  await host.getByLabel('문제', { exact: true }).fill('오늘 수업이 도움이 됐나요?');
  await host.getByRole('button', { name: '저장하고 바로 시작' }).click();
  const phones = [await device(browser, PHONE), await device(browser, PHONE)];
  for (const [index, phone] of phones.entries()) {
    await phone.goto(`#/r/${code}`);
    await expect(phone.getByText('5 매우 그렇다')).toBeVisible();
    await answer(phone, index === 0 ? '4' : '5');
    await expectNoSideScroll(phone);
  }
  await expect(host.getByTestId('answer-count')).toHaveText('2');
  await expect(host.getByTestId('average')).toHaveText('4.5');
  expect(await host.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(SCREEN.height);
});

test('주관식 답은 워드클라우드로 모이고, 선생님이 숨길 수 있다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  await openEditor(host);
  await host.getByRole('button', { name: '주관식' }).click();
  await host.getByLabel('문제', { exact: true }).fill('오늘 수업을 한 단어로?');
  await host.getByRole('button', { name: '저장하고 바로 시작' }).click();

  const texts = ['웹 앱', '웹앱 ', '어려워요'];
  const phones: Page[] = [];
  for (const text of texts) {
    const phone = await device(browser, PHONE);
    phones.push(phone);
    await phone.goto(`#/r/${code}`);
    await phone.getByLabel('내 답').fill(text);
    await phone.getByLabel('내 답').press('Enter');
    await expect(phone.getByRole('button', { name: '제출됨' })).toBeVisible();
    await expectNoSideScroll(phone);
  }
  await expect(host.getByTestId('answer-count')).toHaveText('3');
  // 띄어쓰기만 다른 답은 하나로 센다.
  await expect(host.getByRole('button', { name: /^웹 ?앱 2명/ })).toBeVisible();
  await host.getByRole('button', { name: /^어려워요 1명/ }).click();
  await expect(host.getByText('어려워요')).toHaveCount(0);

  // 숨긴 답은 새로고침해도 숨겨 둔다.
  await host.reload();
  await expect(host.getByRole('button', { name: /^웹 ?앱 2명/ })).toBeVisible();
  await expect(host.getByText('어려워요')).toHaveCount(0);
  await host.getByRole('button', { name: '목록' }).click();
  await expect(host.getByRole('listitem')).toHaveCount(1);
  await host.getByRole('button', { name: '숨긴 답 1개 다시 보이기' }).click();
  await expect(host.getByRole('listitem')).toHaveCount(2);

  // 새로고침한 휴대폰에는 낸 답이 그대로 남는다.
  await phones[2]!.reload();
  await expect(phones[2]!.getByLabel('내 답')).toHaveValue('어려워요');
});

/** 화면에 그려진 QR 코드를 사진으로 찍어 읽는다. */
async function readQr(page: Page, name: string): Promise<string | undefined> {
  const shot = (await page.getByRole('img', { name }).screenshot()).toString('base64');
  await page.addScriptTag({ path: 'node_modules/jsqr/dist/jsQR.js' });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [image.width, image.height];
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height);
    const read = (window as unknown as { jsQR: (...args: unknown[]) => { data: string } | null }).jsQR;
    return read(pixels.data, image.width, image.height)?.data;
  }, shot);
}

test('QR 코드를 찍으면 그 방으로 들어온다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  const name = `${code}번 방 입장 QR 코드`;
  const address = await readQr(host, name);
  expect(address).toBe(`http://localhost:4174/#/r/${code}`);
  const phone = await device(browser, PHONE);
  await phone.goto(address!);
  await expect(phone.getByText('곧 문제가 시작됩니다')).toBeVisible();

  // 문제를 진행하는 중에도 늦게 온 학생에게 QR을 띄울 수 있다.
  await ask(host, '늦게 왔나요?', ['O', 'X']);
  await host.getByRole('button', { name: 'QR 보기' }).click();
  expect(await readQr(host, name)).toBe(address);
  await host.getByRole('button', { name: '닫기' }).click();
  await expect(host.getByRole('dialog')).toHaveCount(0);
});

test('문제를 미리 써 두고 고치고 지우고 순서를 바꿔 차례로 낸다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  await openEditor(host);
  await save(host, '첫째 문제', ['O', 'X']);
  await save(host, '둘째 문제', ['O', 'X']);
  await save(host, '지울 문제', ['O', 'X']);
  const items = host.getByRole('listitem');
  await host.getByRole('button', { name: '2번 문제 위로' }).click();
  await expect(items.nth(0)).toContainText('둘째 문제');
  await host.getByRole('button', { name: '3번 문제 삭제' }).click();
  await expect(host.getByRole('dialog')).toContainText('받은 답 0개');
  await host.getByRole('button', { name: '문제 지우기' }).click();
  await expect(items).toHaveCount(2);
  await items.nth(1).getByRole('button', { name: '고치기' }).click();
  await host.getByLabel('문제', { exact: true }).fill('첫째 문제 (고침)');
  await host.getByRole('button', { name: '고친 내용 저장' }).click();
  await expect(items.nth(1)).toContainText('첫째 문제 (고침)');

  // 입장 화면은 아직 내지 않은 문제를 보여 주지 않는다.
  await host.getByRole('link', { name: '입장 화면' }).click();
  await expect(host.getByRole('link', { name: '문제 목록 (2개)' })).toBeVisible();
  await expect(host.getByText('둘째 문제')).toHaveCount(0);
  const phone = await device(browser, PHONE);
  await phone.goto(`#/r/${code}`);
  await host.getByRole('button', { name: '퀴즈 시작' }).click();
  await answer(phone, 'O');
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '다음 문제 (2번)' }).click();
  await expect(host.getByRole('heading', { name: '첫째 문제 (고침)' })).toBeVisible();
  await answer(phone, 'X');
  await host.getByRole('button', { name: '지금 마감' }).click();
  await expect(host.getByRole('button', { name: /^다음 문제/ })).toHaveCount(0);
  await host.getByRole('button', { name: '그룹 완료' }).click();
  await host.getByRole('button', { name: '입장 화면' }).click();

  // 보기를 바꾸면 받은 답이 지워진다고 먼저 묻는다.
  await openEditor(host);
  await items.nth(0).getByRole('button', { name: '고치기' }).click();
  await host.getByLabel('보기 2').fill('아니오');
  await host.getByRole('button', { name: '고친 내용 저장' }).click();
  await expect(host.getByRole('dialog')).toContainText('받은 답 1개');
  await host.getByRole('button', { name: '취소' }).last().click();
  await expect(items.nth(0)).toContainText('O / X');
  await host.getByRole('button', { name: '고친 내용 저장' }).click();
  await host.getByRole('button', { name: '지우고 고치기' }).click();
  await expect(items.nth(0)).toContainText('O / 아니오');
  await expect(items.nth(0)).not.toContainText('낸 문제');

  // 답 전체 삭제: 문제는 남고 처음부터 다시 낼 수 있다.
  await host.getByRole('button', { name: '답 전체 삭제' }).click();
  await expect(host.getByRole('dialog')).toContainText('답 1개');
  await host.getByRole('button', { name: '답 지우기' }).click();
  await expect(host.getByText('답을 모두 지웠습니다.')).toBeVisible();
  await expect(host.getByText('낸 문제')).toHaveCount(0);
  await expect(items).toHaveCount(2);
  await items.nth(1).getByRole('button', { name: '시작' }).click();
  await expect(host.getByTestId('answer-count')).toHaveText('0');
  await answer(phone, 'O');
  await expect(host.getByTestId('answer-count')).toHaveText('1');
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '문제 끝내기' }).click();

  // 방 삭제
  await openEditor(host);
  await host.getByRole('button', { name: '방 삭제' }).click();
  await expect(host.getByRole('dialog')).toContainText('문제 2개, 받은 답 1개');
  await host.getByRole('button', { name: '방 지우기' }).click();
  await expect(host.getByRole('heading', { name: '3. 퀴즈 설정' })).toBeVisible();
  await expect(host.getByRole('heading', { name: '쓰던 방 다시 열기' })).toBeVisible();
  await expect(host.getByRole('link', { name: `(${code})` })).toHaveCount(0);
  await expect(phone.getByText(`${code}번 방을 찾을 수 없습니다`)).toBeVisible();
});

test('미리 만든 문제와 그룹을 골라 방을 만든다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  // 시험끼리 선생님 계정을 함께 쓰므로 이 시험의 문제를 이름으로 구분한다.
  const tag = `준비${Date.now()}`;
  const [one, two, three] = [`${tag} 하나`, `${tag} 둘`, `${tag} 셋`] as [string, string, string];
  const group = `${tag} 퀴즈`;
  const saved = host.getByRole('list', { name: /^만들어 둔/ });
  await signIn(host);
  await host.getByRole('link', { name: /^문제 만들기/ }).click();
  for (const text of [one, two, three]) await save(host, text, ['O', 'X']);

  // 그룹: 고른 순서를 바꿔 저장한다.
  await host.getByRole('button', { name: '문제 그룹' }).click();
  await host.getByRole('button', { name: '그룹 만들기' }).click();
  await host.getByLabel('그룹 이름').fill(group);
  for (const text of [one, two]) await host.getByRole('checkbox', { name: text }).check();
  await host.getByRole('button', { name: '2번 문제 위로' }).click();
  await expect(host.getByRole('list', { name: '그룹에 넣은 문제' }).getByRole('listitem').first()).toContainText(two);
  await host.getByRole('button', { name: '그룹 저장' }).click();
  await expect(saved.getByRole('button', { name: group })).toBeVisible();

  // 제목을 누르면 홈으로 간다.
  await host.getByRole('link', { name: '클래스라이브' }).click();
  await host.getByRole('link', { name: /^문제 내기/ }).click();
  await host.getByRole('checkbox', { name: group }).check();
  const rows = host.getByRole('list', { name: '낼 문제' });
  await expect(rows.getByRole('listitem')).toHaveCount(2);
  await expect(host.getByText(three)).toBeHidden();
  // 그룹에 이미 든 문제는 하나씩 넣는 목록에 없어 겹치지 않는다.
  await host.getByText(/^그룹에 없는 문제도 넣기/).click();
  const loose = host.getByRole('group', { name: '그룹에 없는 문제' });
  await expect(loose.getByRole('checkbox', { name: one })).toHaveCount(0);
  await loose.getByRole('checkbox', { name: three }).check();
  await expect(rows.getByRole('listitem')).toHaveCount(3);
  // 화면을 공유 중이면 내용을 가릴 수 있다.
  await host.getByRole('button', { name: '내용 가리기' }).click();
  await expect(host.getByText(tag, { exact: false }).filter({ hasText: /하나|둘|셋/ })).toHaveCount(0);
  await host.getByRole('button', { name: '내용 보이기' }).click();
  await host.getByRole('button', { name: '문제 3개로 방 만들기' }).click();
  await expect(host.getByRole('link', { name: '문제 목록 (3개)' })).toBeVisible();
  const code = host.url().slice(-6);
  const phone = await device(browser, PHONE);
  await phone.goto(`#/r/${code}`);
  await expect(phone.getByText(`${group}에 들어왔습니다`)).toBeVisible();
  await host.getByRole('button', { name: '퀴즈 시작' }).click();
  await expect(host.getByRole('heading', { name: two })).toBeVisible();
  await answer(phone, 'O');

  // 만들어 둔 문제를 고치거나 지워도 이미 만든 방은 그대로다.
  await host.getByRole('link', { name: '클래스라이브' }).click();
  await host.getByRole('link', { name: /^문제 만들기/ }).click();
  await saved.getByRole('button', { name: two }).click();
  await host.getByRole('button', { name: '이 문제 삭제' }).click();
  await host.getByRole('button', { name: '문제 지우기' }).click();
  await expect(saved.getByRole('button', { name: two })).toHaveCount(0);
  await saved.getByRole('button', { name: one }).click();
  await host.getByLabel('문제', { exact: true }).fill(`${one} 고침`);
  await host.getByRole('button', { name: '고친 내용 저장' }).click();
  await expect(saved.getByRole('button', { name: `${one} 고침` })).toBeVisible();
  await host.getByRole('button', { name: '문제 그룹' }).click();
  await saved.getByRole('button', { name: group }).click();
  const order = host.getByRole('list', { name: '그룹에 넣은 문제' }).getByRole('listitem');
  await expect(order).toHaveCount(1);
  await expect(order).toContainText(`${one} 고침`);

  await host.getByRole('link', { name: '문제 내기', exact: true }).click();
  await host.getByRole('link', { name: `${group}(${code})` }).click();
  await expect(host.getByRole('heading', { name: two })).toBeVisible();
  await expect(host.getByTestId('answer-count')).toHaveText('1');
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '문제 끝내기' }).click();
  await openEditor(host);
  await expect(host.getByRole('listitem').nth(1)).toContainText(one);
  await expect(host.getByRole('listitem').nth(1)).not.toContainText('고침');

  // 이 방에만 남은 문제를 되돌려 저장한다. 똑같은 문제는 겹치지 않는다.
  await host.getByRole('button', { name: '이 방 문제를 문제 만들기에 저장' }).click();
  await expect(host.getByText('문제 2개를 문제 만들기에 저장했습니다')).toBeVisible();
  await host.getByRole('button', { name: '이 방 문제를 문제 만들기에 저장' }).click();
  await expect(host.getByText('이미 문제 만들기에 모두 있습니다')).toBeVisible();

  // 이미 만든 방에도 가져올 수 있다.
  await host.getByRole('button', { name: '만들어 둔 문제 가져오기' }).click();
  await host.getByRole('checkbox', { name: group }).check();
  await host.getByRole('button', { name: '문제 1개 가져오기' }).click();
  await expect(host.getByRole('listitem')).toHaveCount(4);
  await expect(host.getByRole('listitem').nth(3)).toContainText(`${one} 고침`);

  // 그룹을 지워도 문제는 남는다.
  await host.goto('#/host/questions');
  await host.getByRole('button', { name: '문제 그룹' }).click();
  await saved.getByRole('button', { name: group }).click();
  await host.getByRole('button', { name: '이 그룹 삭제' }).click();
  await host.getByRole('button', { name: '그룹 지우기' }).click();
  await expect(host.getByText(group)).toHaveCount(0);
  await host.getByRole('button', { name: '문제', exact: true }).click();
  await expect(saved.getByRole('button', { name: three })).toBeVisible();
});

test('예전에 쓰던 방도 목록에 이름으로 나타난다', async ({ browser }) => {
  // 5단계까지의 방은 목록에 없고, 마지막 번호만 브라우저에 남아 있다.
  const maker = await device(browser, SCREEN);
  const code = await openRoom(maker, '예전 수업');
  // 가상 서버의 관리자 권한으로 목록에서만 뺀다.
  const base = 'http://127.0.0.1:8080/v1/projects/demo-classlive/databases/(default)/documents';
  const headers = { Authorization: 'Bearer owner' };
  const room = await (await maker.request.get(`${base}/rooms/${code}`, { headers })).json();
  const entry = `${base}/rooms/library-${room.fields.ownerUid.stringValue}/questions/room-${code}`;
  await maker.goto('#/host/rooms');
  await expect(maker.getByRole('link', { name: `예전 수업(${code})` })).toBeVisible();
  expect((await maker.request.delete(entry, { headers })).ok()).toBe(true);
  await expect(maker.getByRole('link', { name: `예전 수업(${code})` })).toHaveCount(0);

  await maker.evaluate((last) => localStorage.setItem('classlive:last-room', last), code);
  await maker.goto('#/host');
  await maker.goto('#/host/rooms');
  await expect(maker.getByRole('link', { name: `예전 수업(${code})` })).toBeVisible();
  await expect.poll(() => maker.evaluate(() => localStorage.getItem('classlive:last-room'))).toBeNull();
});

test('홈과 문제 만들기, 문제 내기도 휴대폰에서 옆으로 밀리지 않는다', async ({ browser }) => {
  const page = await device(browser, PHONE);
  await signIn(page);
  await expectNoSideScroll(page);
  await page.goto('#/host/questions');
  await page.getByRole('button', { name: '문제 출제' }).click();
  await save(page, `아주 긴 문제 ${'가나다라마바사 '.repeat(12)}`, ['O', 'X']);
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: '문제 그룹' }).click();
  await page.getByRole('button', { name: '그룹 만들기' }).click();
  await page.getByRole('checkbox', { name: /^아주 긴 문제/ }).first().check();
  await expectNoSideScroll(page);
  await page.goto('#/host/rooms');
  // 만들어 둔 그룹이 하나도 없으면 처음부터 펼쳐져 있다.
  const loose = page.getByText(/^그룹에 없는 문제도 넣기/);
  await loose.waitFor();
  if (!(await page.getByRole('group', { name: '그룹에 없는 문제' }).isVisible())) await loose.click();
  await page.getByRole('checkbox', { name: /^아주 긴 문제/ }).first().check();
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: '시간과 순서 바꾸기' }).click();
  await expect(page.getByLabel('1번째 문제 풀이 시간')).toBeVisible();
  await expectNoSideScroll(page);
});

test('정답은 마감하고 공개한 뒤에만 학생에게 보인다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  await openEditor(host);
  // 비워 둔 보기가 앞에 있어도 고른 보기가 정답으로 남는다.
  await write(host, '가장 큰 제목 태그는?', ['h6', '', 'h1']);
  await host.getByRole('button', { name: '3번을 정답으로' }).click();
  await host.getByRole('button', { name: '목록에 저장' }).click();
  await expect(host.getByRole('listitem').first()).toContainText('h6 / h1 · 정답: h1');
  await host.getByRole('button', { name: '시작', exact: true }).click();
  const phone = await device(browser, PHONE);
  await phone.goto(`#/r/${code}`);
  await answer(phone, 'h1');
  await expect(host.getByRole('button', { name: '정답 보이기' })).toHaveCount(0);
  // 학생이 읽는 방 문서에 정답이 없어야 한다.
  const read = async () => {
    const url = `http://127.0.0.1:8080/v1/projects/demo-classlive/databases/(default)/documents/rooms/${code}`;
    return (await (await phone.request.get(url)).json()).fields.live.mapValue.fields.answer;
  };
  expect(await read()).toEqual({ nullValue: null });
  await host.getByRole('button', { name: '지금 마감' }).click();
  await expect(phone.getByText('답변이 마감되었습니다')).toBeVisible();
  await expect(phone.getByText(/정답/)).toHaveCount(0);
  await host.getByRole('button', { name: '결과 보이기' }).click();
  await host.getByRole('button', { name: '정답 보이기' }).click();
  await expect(host.getByRole('listitem').nth(1)).toContainText('✓ 정답');
  await expect(phone.getByText('정답입니다.')).toBeVisible();
  await expectNoSideScroll(phone);
  expect(await host.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(SCREEN.height);
  // 마감을 취소하면 정답도 다시 숨는다.
  await host.getByRole('button', { name: '마감 취소' }).click();
  await expect(phone.getByText(/정답/)).toHaveCount(0);
  expect(await read()).toEqual({ nullValue: null });
});

test('그룹에서 일부를 빼고 순서를 바꿔 방을 만든다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const tag = `조정${Date.now()}`;
  const [one, two, three] = [`${tag} 하나`, `${tag} 둘`, `${tag} 셋`] as [string, string, string];
  await signIn(host);
  await host.goto('#/host/questions');
  for (const text of [one, two, three]) await save(host, text, ['O', 'X']);
  await host.getByRole('button', { name: '문제 그룹' }).click();
  await host.getByRole('button', { name: '그룹 만들기' }).click();
  await host.getByLabel('그룹 이름').fill(tag);
  for (const text of [one, two, three]) await host.getByRole('checkbox', { name: text }).check();
  await host.getByRole('button', { name: '그룹 저장' }).click();
  await expect(host.getByRole('list', { name: '만들어 둔 그룹' }).getByRole('button', { name: tag })).toBeVisible();

  await host.goto('#/host/rooms');
  await host.getByRole('checkbox', { name: tag }).first().check();
  // 체크를 풀어도 자리에 남아 있고, 다시 체크하면 그 자리로 들어간다.
  const rows = host.getByRole('list', { name: '낼 문제' }).getByRole('listitem');
  await rows.nth(1).getByRole('checkbox').uncheck();
  await expect(rows.nth(1)).toContainText('이번에는 내지 않음');
  await rows.nth(1).getByRole('checkbox').check();
  await expect(host.getByRole('button', { name: '문제 3개로 방 만들기' })).toBeVisible();
  await rows.nth(1).getByRole('checkbox').uncheck();
  await host.getByRole('button', { name: '3번째 문제 위로' }).click();
  await host.getByRole('button', { name: '2번째 문제 위로' }).click();
  // 풀이 시간도 이 방에서만 바뀐다.
  await host.getByLabel('1번째 문제 풀이 시간').selectOption('1분');
  await host.getByRole('button', { name: '문제 2개로 방 만들기' }).click();
  await openEditor(host);
  await expect(host.getByRole('listitem')).toHaveCount(2);
  await expect(host.getByRole('listitem').nth(0)).toContainText(three);
  await expect(host.getByRole('listitem').nth(0)).toContainText('1분');
  await expect(host.getByRole('listitem').nth(1)).toContainText(one);
  await host.goto('#/host/questions');
  await host.getByRole('button', { name: '문제 그룹' }).click();
  await host.getByRole('list', { name: '만들어 둔 그룹' }).getByRole('button', { name: tag }).click();
  const order = host.getByRole('list', { name: '그룹에 넣은 문제' }).getByRole('listitem');
  for (const [index, text] of [one, two, three].entries()) await expect(order.nth(index)).toContainText(text);
});

test('가상 학생 50명으로 연습해도 실제 방에는 남지 않는다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  await openEditor(host);
  await save(host, '연습 문제', OPTIONS);
  await host.getByRole('button', { name: '주관식' }).click();
  await host.getByLabel('문제', { exact: true }).fill('대한민국의 수도는?');
  await host.getByLabel('연습용 예상 답 (선택)').fill('서울, 부산');
  await host.getByRole('button', { name: '목록에 저장' }).click();
  await expect(host.getByRole('listitem')).toHaveCount(2);
  await host.getByRole('link', { name: '입장 화면' }).click();
  const phone = await device(browser, PHONE);
  await phone.goto(`#/r/${code}`);
  await host.getByRole('link', { name: '가상 학생 50명으로 연습하기' }).click();
  await expect(host.getByTestId('joined')).toHaveText('50');
  // 강의실 화면도 연습을 따라간다.
  const screen = await openScreen(host);
  await host.getByRole('button', { name: '1번 문제 시작' }).click();
  await expect(screen.getByText('연습 중')).toBeVisible();
  await expect(host.getByTestId('answer-count')).toHaveText('50', { timeout: 15_000 });
  await expect(screen.getByTestId('answer-count')).toHaveText('50');
  await expect(screen.getByTestId('present-count')).toHaveText('50');
  await expect(screen.getByText('%')).toHaveCount(0);
  await host.getByRole('button', { name: '결과 보이기' }).click();
  await expect(screen.getByText('%')).toHaveCount(4);
  await expect(host.getByText('%')).toHaveCount(4);
  expect(await host.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(SCREEN.height);
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '다음 문제 (2번)' }).click();
  await expect(host.getByTestId('answer-count')).toHaveText('50', { timeout: 15_000 });
  await host.getByRole('button', { name: '결과 보이기' }).click();
  await expect(host.getByRole('button', { name: /^서울 \d+명/ })).toBeVisible();
  await expect(host.getByRole('button', { name: /^부산 \d+명/ })).toBeVisible();

  // 실제 학생은 그대로 기다리고, 방에는 답도 낸 표시도 없다.
  await expect(phone.getByText('곧 문제가 시작됩니다')).toBeVisible();
  await expect(screen.getByRole('heading', { name: '대한민국의 수도는?' })).toBeVisible();
  await host.getByRole('link', { name: '연습 끝내기' }).click();
  await expect(screen.getByRole('img', { name: `방 번호 ${code}` })).toBeVisible();
  await expect(screen.getByText('연습 중')).toHaveCount(0);
  await expect(host.getByRole('button', { name: '퀴즈 시작' })).toBeVisible();
  await openEditor(host);
  await expect(host.getByText('낸 문제')).toHaveCount(0);
  await host.getByRole('button', { name: '답 전체 삭제' }).click();
  await expect(host.getByRole('dialog')).toContainText('답 0개');
});

test('휴대폰에서도 투표가 시작되면 통계가 바로 보인다', async ({ browser }) => {
  // 펼친 폴드처럼 폭에 비해 높이가 낮은 화면. 손가락으로 쓰는 기기는 창을 나눌 수 없다.
  const context = await browser.newContext({
    viewport: { width: 480, height: 554 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await openRoom(page);
  await openEditor(page);
  // 시간이 있으면 버튼이 늘어나도 통계를 가리지 않아야 한다.
  await page.getByLabel('풀이 시간').selectOption('30초');
  await save(page, '얼마나 이해했나요?', OPTIONS);
  await page.getByRole('link', { name: '입장 화면' }).click();
  await page.getByRole('link', { name: '가상 학생 50명으로 연습하기' }).click();
  await expect(page.getByText('아직 투표 전입니다')).toBeVisible();
  await expect(page.getByRole('button', { name: '처음부터 다시' })).toHaveCount(0);
  await page.getByRole('button', { name: '1번 문제 시작' }).click();
  await expect(page.getByTestId('answer-count')).not.toHaveText('0');
  await expect(page.getByText('%')).toHaveCount(4);
  // 밀어 내리지 않아도 네 보기의 통계가 모두 보인다.
  for (let i = 0; i < 4; i++) await expect(page.getByText('%').nth(i)).toBeInViewport({ ratio: 1 });
  // 아래에 붙은 버튼 자리에도 가려지지 않는다.
  const last = (await page.getByText('%').nth(3).boundingBox())!;
  const footer = (await page.locator('main > footer').boundingBox())!;
  expect(last.y + last.height).toBeLessThanOrEqual(footer.y);
  await expectNoSideScroll(page);

  // 강의실 화면은 새 탭이 아니라 이 자리에서 미리 보고 돌아온다.
  await page.getByRole('button', { name: '강의실 화면' }).click();
  const preview = page.getByRole('dialog', { name: '강의실 화면 미리 보기' });
  await expect(preview.getByRole('heading', { name: '얼마나 이해했나요?' })).toBeVisible();
  await expect(preview.getByText('%')).toHaveCount(0);
  expect(context.pages()).toHaveLength(1);
  await preview.getByRole('button', { name: '교수 화면으로' }).click();
  await expect(preview).toHaveCount(0);
  await expect(page.getByTestId('answer-count')).toHaveText('50', { timeout: 15_000 });
});

test('그룹을 완료하면 결과를 모아 보고, 누른 것만 강의실 화면에 뜬다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  await openEditor(host);
  await write(host, '첫 문제', OPTIONS);
  await host.getByRole('button', { name: '1번을 정답으로' }).click();
  await host.getByRole('button', { name: '목록에 저장' }).click();
  await expect(host.getByRole('listitem')).toHaveCount(1);
  await host.getByRole('button', { name: '주관식' }).click();
  await host.getByLabel('문제', { exact: true }).fill('한 단어로?');
  await host.getByRole('button', { name: '목록에 저장' }).click();
  await expect(host.getByRole('listitem')).toHaveCount(2);
  await host.getByRole('link', { name: '입장 화면' }).click();
  const screen = await openScreen(host);
  const joining = screen.getByRole('img', { name: `방 번호 ${code}` });
  const phones = [await device(browser, PHONE), await device(browser, PHONE)] as [Page, Page];
  for (const phone of phones) await phone.goto(`#/r/${code}`);

  await host.getByRole('button', { name: '퀴즈 시작' }).click();
  await Promise.all(phones.map((phone) => answer(phone, '조금 헷갈려요')));
  await host.getByRole('button', { name: '지금 마감' }).click();
  await expect(host.getByRole('button', { name: '그룹 완료' })).toHaveCount(0);
  await host.getByRole('button', { name: '다음 문제 (2번)' }).click();
  for (const [index, phone] of phones.entries()) {
    await phone.getByLabel('내 답').fill(['재미있어요', '숨길 말'][index]!);
    await phone.getByLabel('내 답').press('Enter');
    await expect(phone.getByRole('button', { name: '제출됨' })).toBeVisible();
  }
  await host.getByRole('button', { name: /^숨길 말 1명/ }).click();
  await expect(host.getByText('숨길 말')).toHaveCount(0);
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '그룹 완료' }).click();

  // 바둑판은 교수 화면에만 있고, 숨긴 답은 나오지 않는다.
  const cards = host.getByRole('list', { name: '문제별 결과' });
  const first = cards.getByRole('button', { name: '1. 첫 문제' });
  const second = cards.getByRole('button', { name: '2. 한 단어로?' });
  await expect(cards.getByText('100%')).toBeVisible();
  await expect(cards.getByText('재미있어요')).toBeVisible();
  await expect(host.getByText('숨길 말')).toHaveCount(0);
  await expect(host.getByText(/정답/)).toHaveCount(0);
  await expect(joining).toBeVisible();
  await expect(phones[0].getByText('곧 문제가 시작됩니다')).toBeVisible();

  await first.click();
  await expect(screen.getByRole('heading', { name: '첫 문제' })).toBeVisible();
  await expect(screen.getByText('%')).toHaveCount(4);
  await expect(screen.getByText(/정답/)).toHaveCount(0);
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(phones[0].getByText('답변이 마감되었습니다')).toBeVisible();
  await expect(phones[0].getByRole('radio', { name: '조금 헷갈려요' })).toBeChecked();
  await host.getByRole('button', { name: '정답 보이기' }).click();
  await expect(screen.getByText('✓ 정답')).toBeVisible();

  // 바둑판에서 바로 다른 문제로 바꾸고, 새로고침해도 이어진다.
  await second.click();
  await expect(screen.getByRole('heading', { name: '한 단어로?' })).toBeVisible();
  await expect(screen.getByText('재미있어요')).toBeVisible();
  await expect(screen.getByText('숨길 말')).toHaveCount(0);
  await host.reload();
  await expect(second).toHaveAttribute('aria-pressed', 'true');

  // 크게 보면서도 답을 숨길 수 있다.
  await host.getByRole('button', { name: '크게 보기' }).click();
  await host.getByRole('button', { name: /^재미있어요 1명/ }).click();
  await expect(screen.getByText('재미있어요')).toHaveCount(0);
  await host.getByRole('button', { name: '모든 결과 보기' }).click();
  await expect(cards.getByText('보여 줄 답이 없습니다.')).toBeVisible();

  await host.getByRole('button', { name: '강의실에서 내리기' }).click();
  await expect(joining).toBeVisible();
  await first.click();
  await expect(screen.getByRole('heading', { name: '첫 문제' })).toBeVisible();
  await host.getByRole('button', { name: '입장 화면' }).click();
  await expect(joining).toBeVisible();
  await host.getByRole('link', { name: '낸 문제 결과 모아 보기' }).click();
  await expect(cards.getByRole('listitem').filter({ hasText: '첫 문제' })).toContainText('응답 2명');
});

test('연습에서도 휴대폰으로 결과를 모아 보고 강의실 화면을 미리 본다', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 480, height: 554 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await openRoom(page);
  await openEditor(page);
  await save(page, '얼마나 이해했나요?', OPTIONS);
  await save(page, '속도는 어땠나요?', ['빨라요', '알맞아요', '느려요']);
  await page.getByRole('link', { name: '입장 화면' }).click();
  await page.getByRole('link', { name: '가상 학생 50명으로 연습하기' }).click();
  await page.getByRole('button', { name: '1번 문제 시작' }).click();
  await expect(page.getByTestId('answer-count')).toHaveText('50', { timeout: 15_000 });
  await page.getByRole('button', { name: '지금 마감' }).click();
  await page.getByRole('button', { name: '다음 문제 (2번)' }).click();
  await expect(page.getByTestId('answer-count')).toHaveText('50', { timeout: 15_000 });
  await page.getByRole('button', { name: '지금 마감' }).click();
  await page.getByRole('button', { name: '그룹 완료' }).click();
  const cards = page.getByRole('list', { name: '문제별 결과' }).getByRole('listitem');
  // 앞서 낸 문제의 결과도 남아 있고, 두 칸이 나란히 놓인다.
  await expect(page.getByText('응답 50명')).toHaveCount(2);
  const [left, right] = [
    (await page.getByRole('button', { name: '1. 얼마나' }).boundingBox())!,
    (await page.getByRole('button', { name: '2. 속도는' }).boundingBox())!,
  ];
  expect(right.x).toBeGreaterThan(left.x + left.width);
  await expect(cards.first()).toBeVisible();
  await expectNoSideScroll(page);

  await page.getByRole('button', { name: '1. 얼마나' }).click();
  await page.getByRole('button', { name: '강의실 화면', exact: true }).click();
  const preview = page.getByRole('dialog', { name: '강의실 화면 미리 보기' });
  await expect(preview.getByRole('heading', { name: '얼마나 이해했나요?' })).toBeVisible();
  await expect(preview.getByText('%')).toHaveCount(4);
  await preview.getByRole('button', { name: '교수 화면으로' }).click();
  await expectNoSideScroll(page);
  await page.setViewportSize(PHONE);
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: '연습 화면' }).click();
  await expect(page.getByText('모든 문제를 연습했습니다')).toBeVisible();
});

test('시간이 끝나면 저절로 마감되고, 토론 뒤 다시 투표하면 두 결과를 한 그래프에 견준다', async ({ browser }) => {
  test.setTimeout(90_000);
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  await openEditor(host);
  await write(host, '링크를 만드는 태그는?', ['a', 'p', 'img', 'div']);
  await host.getByRole('button', { name: '1번을 정답으로' }).click();
  await host.getByLabel('풀이 시간').selectOption('10초');
  await host.getByRole('button', { name: '목록에 저장' }).click();
  await expect(host.getByRole('listitem')).toContainText('객관식 · 10초');
  await host.getByRole('link', { name: '입장 화면' }).click();

  // 입장한 학생을 세고, 같은 창이 QR에서 문제로 바뀐다.
  const screen = await openScreen(host);
  await expect(screen.getByRole('img', { name: `${code}번 방 입장 QR 코드` })).toBeVisible();
  const phones = [await device(browser, PHONE), await device(browser, PHONE)] as [Page, Page];
  for (const phone of phones) await phone.goto(`#/r/${code}`);
  await expect(host.getByTestId('joined-count')).toHaveText('2');
  await expect(screen.getByText('들어온 학생 2명')).toBeVisible();

  await host.getByRole('button', { name: '문제 미리보기' }).click();
  await expect(host.getByRole('dialog').getByRole('listitem').first()).toContainText('✓ 정답');
  await host.getByRole('button', { name: '닫기' }).click();

  await host.getByRole('button', { name: '퀴즈 시작' }).click();
  for (const page of [host, screen, ...phones]) {
    await expect(page.getByRole('timer')).toHaveText(/^0:(10|0\d)$/);
  }
  // 시간을 멈추면 흐르지 않고, 늘릴 수 있다.
  await host.getByRole('button', { name: '시간 멈추기' }).click();
  await host.getByRole('button', { name: '+ 10초' }).click();
  await expect(phones[0].getByRole('timer')).toHaveText(/^0:(1[5-9]|20)$/);
  const stopped = await phones[0].getByRole('timer').textContent();
  await phones[0].waitForTimeout(1500);
  await expect(phones[0].getByRole('timer')).toHaveText(stopped!);
  await answer(phones[0], 'p');
  await answer(phones[1], 'img');
  expect(await height(host)).toBeLessThanOrEqual(SCREEN.height);
  await host.getByRole('button', { name: '시간 다시 재기' }).click();
  for (const phone of phones) {
    await expect(phone.getByText('답변이 마감되었습니다')).toBeVisible({ timeout: 25_000 });
  }

  // 다시 투표: 처음 낸 답을 보면서 새로 고른다.
  await host.getByRole('button', { name: '토론하고 다시 투표' }).click();
  await expect(phones[0].getByText('두 번째 투표입니다.')).toBeVisible();
  await expect(phones[0].getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(phones[0].getByRole('radio', { name: 'p 처음 낸 답' })).toBeVisible();
  await expectNoSideScroll(phones[0]);
  for (const phone of phones) await answer(phone, 'a');
  await host.getByRole('button', { name: '지금 마감' }).click();
  await expect(screen.getByText('%')).toHaveCount(0);
  await host.getByRole('button', { name: '강의실에 결과 보이기' }).click();
  for (const page of [host, screen]) {
    await expect(page.getByRole('listitem').nth(0)).toContainText(/처음0명0%다시2명100%/);
    await expect(page.getByRole('listitem').nth(1)).toContainText(/처음1명50%다시0명0%/);
    expect(await height(page)).toBeLessThanOrEqual(SCREEN.height);
  }
  await host.getByRole('button', { name: '처음만' }).click();
  await expect(screen.getByText('%')).toHaveCount(4);
  await expect(screen.getByRole('listitem').nth(1)).toContainText('1명');
  await host.getByRole('button', { name: '다시만' }).click();
  await expect(screen.getByRole('listitem').nth(0)).toContainText('2명');

  // 늦게 온 학생을 위해 같은 창에 QR을 잠깐 띄운다.
  await host.getByRole('button', { name: '강의실에 QR' }).click();
  await expect(screen.getByRole('img', { name: `${code}번 방 입장 QR 코드` })).toBeVisible();
  await host.getByRole('button', { name: 'QR 내리기' }).click();
  await expect(screen.getByRole('heading', { name: '링크를 만드는 태그는?' })).toBeVisible();

  // 두 번의 답을 모두 세고 모두 지운다.
  await host.getByRole('button', { name: '문제 끝내기' }).click();
  await openEditor(host);
  await expect(host.getByRole('listitem')).toContainText('다시 투표함');
  await host.getByRole('button', { name: '답 전체 삭제' }).click();
  await expect(host.getByRole('dialog')).toContainText('답 4개');
  await host.getByRole('button', { name: '답 지우기' }).click();
  await expect(host.getByText('답을 모두 지웠습니다.')).toBeVisible();
  await expect(host.getByText('다시 투표함')).toHaveCount(0);
  await host.getByRole('link', { name: '입장 화면' }).click();
  await expect(host.getByTestId('joined-count')).toHaveText('2');
});

test('척도와 주관식도 두 투표를 나란히 보인다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  const phone = await device(browser, PHONE);
  await phone.goto(`#/r/${code}`);
  await openEditor(host);
  await host.getByRole('button', { name: '척도 1~5' }).click();
  await host.getByLabel('문제', { exact: true }).fill('자신 있나요?');
  await host.getByRole('button', { name: '저장하고 바로 시작' }).click();
  await answer(phone, '2');
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '토론하고 다시 투표' }).click();
  await expect(phone.getByText('두 번째 투표입니다.')).toBeVisible();
  await answer(phone, '5');
  await expect(host.getByText('처음 평균2.0점')).toBeVisible();
  await expect(host.getByText('다시 평균5.0점')).toBeVisible();
  expect(await height(host)).toBeLessThanOrEqual(SCREEN.height);
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '문제 끝내기' }).click();

  await openEditor(host);
  await host.getByRole('button', { name: '주관식' }).click();
  await host.getByLabel('문제', { exact: true }).fill('한 단어로?');
  await host.getByRole('button', { name: '저장하고 바로 시작' }).click();
  const write = async (text: string) => {
    await phone.getByLabel('내 답').fill(text);
    await phone.getByLabel('내 답').press('Enter');
    await expect(phone.getByRole('button', { name: '제출됨' })).toBeVisible();
  };
  await write('어려움');
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '토론하고 다시 투표' }).click();
  await expect(phone.getByText('처음 낸 답: 어려움')).toBeVisible();
  await write('알겠음');
  await expect(host.getByRole('region', { name: '처음 낸 답' }).getByText('어려움')).toBeVisible();
  const second = host.getByRole('region', { name: '다시 낸 답' });
  // 다시 낸 답도 숨길 수 있다.
  await second.getByRole('button', { name: /^알겠음 1명/ }).click();
  await expect(second.getByText('알겠음')).toHaveCount(0);
});

test('마감을 두 번 눌러도 그 자리에 새로 온 버튼이 눌리지 않는다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  await openRoom(host);
  await openEditor(host);
  await save(host, '첫 문제', ['O', 'X']);
  await save(host, '둘째 문제', ['O', 'X']);
  await host.getByRole('link', { name: '입장 화면' }).click();
  await host.getByRole('button', { name: '퀴즈 시작' }).click();
  const close = host.getByRole('button', { name: '지금 마감' });
  await expect(close).toBeEnabled();
  const box = (await close.boundingBox())!;
  const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await host.mouse.click(...at);
  await expect(host.getByRole('button', { name: '다음 문제 (2번)' })).toBeVisible();
  await host.mouse.click(...at);
  await host.waitForTimeout(1000);
  await expect(host.getByRole('heading', { name: '첫 문제' })).toBeVisible();

  // 버튼은 마감 뒤에 다른 버튼으로 바뀌어 쓰이지 않는다.
  await host.getByRole('button', { name: '마감 취소' }).click();
  const show = await host.getByRole('button', { name: '강의실에 결과 보이기' }).elementHandle();
  await close.click();
  await expect(host.getByRole('button', { name: '다음 문제 (2번)' })).toBeEnabled();
  expect(await show!.textContent()).toBe('강의실에 결과 보이기');
});

test('한 번만 내고 자동으로 넘어가게 정할 수 있다', async ({ browser }) => {
  test.setTimeout(60_000);
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  await openEditor(host);
  await write(host, '첫 문제', ['O', 'X']);
  await host.getByRole('button', { name: '1번을 정답으로' }).click();
  await host.getByRole('button', { name: '목록에 저장' }).click();
  await expect(host.getByRole('listitem')).toHaveCount(1);
  await save(host, '둘째 문제', ['O', 'X']);
  await host.getByRole('link', { name: '입장 화면' }).click();
  await host.getByRole('button', { name: '설정 바꾸기' }).click();
  await host.getByRole('radio', { name: /^한 번만/ }).check();
  await host.getByRole('radio', { name: /^자동으로/ }).check();
  await host.getByRole('button', { name: '설정 저장' }).click();
  await expect(host.getByRole('definition').filter({ hasText: '자동으로 넘기기' })).toBeVisible();
  await expect(host.getByRole('dialog')).toHaveCount(0);
  const phone = await device(browser, PHONE);
  await phone.goto(`#/r/${code}`);
  await host.getByRole('button', { name: '퀴즈 시작' }).click();
  await expect(phone.getByText('답은 한 번만 낼 수 있습니다.')).toBeVisible();
  await answer(phone, 'O');
  await expect(phone.getByRole('radio', { name: 'X' })).toBeDisabled();
  await phone.reload();
  await expect(phone.getByRole('radio', { name: 'O' })).toBeChecked();
  await expect(phone.getByRole('radio', { name: 'X' })).toBeDisabled();

  // 마감하면 정답까지 보이고, 10초 뒤 다음 문제가 저절로 시작된다.
  await host.getByRole('button', { name: '지금 마감' }).click();
  await expect(phone.getByText('정답입니다.')).toBeVisible();
  await expect(host.getByRole('button', { name: '자동 넘기기 멈추기' })).toBeVisible();
  await expect(phone.getByRole('heading', { name: '둘째 문제' })).toBeVisible({ timeout: 20_000 });
  // 마지막 문제의 결과는 그대로 남는다.
  await host.getByRole('button', { name: '지금 마감' }).click();
  await expect(host.getByRole('button', { name: '그룹 완료' })).toBeVisible();
  await expect(host.getByRole('button', { name: '자동 넘기기 멈추기' })).toHaveCount(0);
});

test('입장을 마감하면 먼저 들어온 학생만 남고, 끝난 방에는 아무도 들어오지 못한다', async ({ browser }) => {
  const host = await device(browser, SCREEN);
  const code = await openRoom(host);
  expect(code).toMatch(/^[1-9]\d{5}$/);
  const early = await device(browser, PHONE);
  await early.goto(`#/r/${code}`);
  await expect(host.getByTestId('joined-count')).toHaveText('1');
  await host.getByRole('button', { name: '입장 마감' }).click();
  await expect(host.getByText('입장이 마감되었습니다')).toBeVisible();

  const late = await device(browser, PHONE);
  await late.goto(`#/r/${code}`);
  await expect(late.getByText('입장이 마감되었습니다')).toBeVisible();
  await early.reload();
  await ask(host, '들리나요?', ['네', '아니요']);
  await expect(early.getByRole('heading', { name: '들리나요?' })).toBeVisible();
  await answer(early, '네');
  await expect(late.getByRole('heading', { name: '들리나요?' })).toHaveCount(0);
  await expect(host.getByTestId('present-count')).toHaveText('1');

  // 진행하는 중에도 QR 창에서 다시 열 수 있다.
  await host.getByRole('button', { name: 'QR 보기' }).click();
  await host.getByRole('button', { name: '입장 다시 열기' }).click();
  await expect(late.getByRole('heading', { name: '들리나요?' })).toBeVisible();
  await host.getByRole('dialog').getByRole('button', { name: '닫기' }).click();
  await host.getByRole('button', { name: '지금 마감' }).click();
  await host.getByRole('button', { name: '문제 끝내기' }).click();

  await host.getByRole('button', { name: '방 끝내기' }).click();
  await host.getByRole('dialog').getByRole('button', { name: '끝내기' }).click();
  await expect(host.getByRole('heading', { name: '끝난 방입니다' })).toBeVisible();
  const newcomer = await device(browser, PHONE);
  await newcomer.goto(`#/r/${code}`);
  for (const page of [early, late, newcomer]) await expect(page.getByText('끝난 퀴즈입니다')).toBeVisible();

  // 결과는 만든 교수만 다시 본다.
  await host.getByRole('link', { name: '낸 문제 결과 모아 보기' }).click();
  await expect(host.getByText('응답 1명')).toBeVisible();
  await newcomer.goto(`#/host/${code}/results`);
  await expect(newcomer.getByRole('button', { name: '구글로 로그인' })).toBeVisible();
  await host.getByRole('button', { name: '입장 화면' }).click();
  await host.getByRole('button', { name: '방 다시 열기' }).click();
  await expect(early.getByText('곧 문제가 시작됩니다')).toBeVisible();
});

test('PC에서는 화면을 나눠 넓게 쓴다', async ({ browser }) => {
  const page = await device(browser, { width: 1440, height: 900 });
  await signIn(page);
  await page.goto('#/host/questions');
  await write(page, `넓은 화면 문제 ${Date.now()}`, ['가', '나']);
  // 쓰는 대로 옆에 학생 화면 모양이 나온다.
  const preview = page.getByRole('region', { name: '문제 미리보기' });
  await expect(preview).toContainText('넓은 화면 문제');
  await page.getByRole('button', { name: '1번을 정답으로' }).click();
  await expect(preview).toContainText('✓ 정답');
  // 저장하지 않고 옮기려 하면 먼저 묻는다.
  await page.getByRole('button', { name: '문제 그룹' }).click();
  await expect(page.getByRole('dialog')).toContainText('저장하지 않은 내용이 있습니다');
  await page.getByRole('button', { name: '계속 쓰기' }).click();
  await expect(preview).toContainText('넓은 화면 문제');
  await page.getByRole('button', { name: '목록에 저장' }).click();
  await expect(page.getByText('저장했습니다.')).toBeVisible();
  await expectNoSideScroll(page);
  const host = await device(browser, { width: 1440, height: 900 });
  const code = await openRoom(host);
  await ask(host, '넓은 화면', OPTIONS);

  // 학생이 노트북으로 들어오면 문제와 답이 나란히 놓인다.
  const laptop = await device(browser, { width: 1280, height: 720 });
  await laptop.goto(`#/r/${code}`);
  const question = (await laptop.getByRole('heading', { name: '넓은 화면' }).boundingBox())!;
  const choice = (await laptop.getByRole('radio').first().boundingBox())!;
  expect(choice.x).toBeGreaterThan(question.x + question.width);
  await expect(laptop.getByRole('button', { name: '제출하기' })).toBeInViewport({ ratio: 1 });
  expect(await height(laptop)).toBeLessThanOrEqual(720);
});
