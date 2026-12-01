import { defineConfig, devices } from '@playwright/test';

// Vive en tests/e2e para no sumar archivos a la raíz (project-structure.md).
// Corre contra el build de producción: el service worker solo existe ahí.
export default defineConfig({
	testDir: '.',
	testMatch: '**/*.e2e.ts',
	use: { baseURL: 'http://localhost:4173' },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: 'pnpm content:build && pnpm build && pnpm preview --port 4173 --strictPort',
		cwd: '../..',
		port: 4173,
		reuseExistingServer: !process.env.CI
	}
});
