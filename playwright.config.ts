import { defineConfig } from '@playwright/test';

// 두 빌드를 서로 다른 포트에서 함께 띄우므로 vite의 중복 실행 막기를 끈다.
const serve = (outDir: string, port: number) => ({
  command: `npx vite preview --outDir ${outDir} --port ${port} --strictPort --bypass-lock`,
  url: `http://localhost:${port}/`,
  reuseExistingServer: !process.env.CI,
});

export default defineConfig({
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { browserName: 'chromium' },
  projects: [
    { name: '수업 흐름', testDir: './tests/e2e', use: { baseURL: 'http://localhost:4174/' } },
    { name: '공개용 빌드', testDir: './tests/release', use: { baseURL: 'http://localhost:4173/' } },
  ],
  webServer: [serve('dist', 4173), serve('dist-emulator', 4174)],
});
