import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const taskFile = fileURLToPath(new URL('./assets/sfx/task.md', import.meta.url));
/** Dev-only API that serves the TODO list so the Debug Task Viewer can poll it. */
const taskApi = {
    name: 'task-api',
    configureServer(server) {
        server.middlewares.use('/api/tasks', (_req, res) => {
            const tasks = fs.existsSync(taskFile)
                ? fs
                    .readFileSync(taskFile, 'utf8')
                    .split(/\r?\n/)
                    .map((line) => /^- \[([ xX])\]\s*(.+)$/.exec(line.trim()))
                    .filter((m) => m !== null)
                    .map((m) => ({ done: m[1] !== ' ', text: m[2].trim() }))
                : [];
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ tasks }));
        });
    },
};
export default defineConfig({
    plugins: [react(), taskApi],
});
