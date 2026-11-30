import { spawn } from 'node:child_process';
import { startDemoApi } from './demo-api.mjs';
if (process.argv.includes('--offline')) process.env.DEMO_FAIL_READS = '1';
const server = startDemoApi();
const child = spawn(
  process.execPath,
  [
    'node_modules/@angular/cli/bin/ng.js',
    'serve',
    '--configuration=demo',
    '--host=0.0.0.0',
    `--port=${process.env.PORT || 4200}`,
  ],
  { stdio: 'inherit' },
);
function close() {
  child.kill('SIGTERM');
  server.close();
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
child.on('exit', (code) => {
  server.close();
  process.exitCode = code || 0;
});
