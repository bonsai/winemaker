import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const TASK_FILE = path.join(__dirname, '..', 'task.md');

test('task file updates reflect in Task Viewer UI', async ({ page }) => {
  await page.goto('/');
  // Toggle debug mode
  await page.click('.w-4.h-4'); // secret debug toggle
  await page.click('text=View Tasks (DEV)');

  // Ensure Task Viewer opens and displays at least one known task
  await expect(page.locator('text=効果音着ける')).toBeVisible({ timeout: 5000 });

  // Backup original content
  const original = fs.readFileSync(TASK_FILE, 'utf8');
  const newLine = '\n- [ ] Playwright sync test added\n';
  try {
    // Append a new task to the file
    fs.appendFileSync(TASK_FILE, newLine);

    // Wait for the UI to pick up the change
    await expect(page.locator('text=Playwright sync test added')).toBeVisible({ timeout: 5000 });
  } finally {
    // Restore original file
    fs.writeFileSync(TASK_FILE, original, 'utf8');
  }
});
