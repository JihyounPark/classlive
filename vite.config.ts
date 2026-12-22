import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const LICENSES = 'licenses.txt';

/** vite가 만든 라이브러리 목록 뒤에, 목록에 빠지는 글꼴과 Apache 라이선스 전문을 붙인다. */
function completeLicenses(): Plugin {
  return {
    name: 'complete-licenses',
    apply: 'build',
    enforce: 'post',
    writeBundle({ dir }) {
      const texts = [
        'node_modules/pretendard/dist/LICENSE.txt',
        'licenses/Apache-2.0.txt',
        'licenses/qrcodegen-MIT.txt',
      ].map((name) =>
        readFileSync(new URL(`./${name}`, import.meta.url), 'utf8'),
      );
      appendFileSync(join(dir!, LICENSES), ['', ...texts].join('\n\n---\n\n'));
    },
  };
}

export default defineConfig({
  // GitHub Pages는 /저장소이름/ 아래에서 열리므로 상대 경로를 쓴다.
  base: './',
  plugins: [react(), tailwindcss(), completeLicenses()],
  // 공개 사이트이므로 가져다 쓴 라이브러리의 저작권 표시를 함께 배포한다.
  build: { license: { fileName: LICENSES } },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
  },
});
