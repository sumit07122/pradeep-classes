/**
 * Unified test runner for Pradeep Classes ERP test suites.
 */
import { spawn } from 'child_process';
import path from 'path';

const testSuites = [
  'src/erp/rbac.test.ts',
  'src/erp/academic.test.ts',
  'src/erp/attendance.test.ts',
  'src/erp/communication.test.ts',
  'src/erp/exam.test.ts',
  'src/erp/fee.test.ts',
  'src/erp/staff.test.ts',
  'src/erp/student.test.ts',
  'src/erp/security.test.ts',
  'server/provisioning.test.ts',
];

async function runTestSuite(filePath: string): Promise<boolean> {
  return new Promise((resolve) => {
    console.log(`\n========================================`);
    console.log(`Running: ${filePath}`);
    console.log(`========================================`);

    const isWindows = process.platform === 'win32';
    const npxCommand = isWindows ? 'npx.cmd' : 'npx';

    const proc = spawn(npxCommand, ['tsx', filePath], {
      stdio: 'inherit',
      shell: isWindows,
    });

    proc.on('close', (code) => {
      if (code === 0) {
        console.log(`PASS: ${filePath}`);
        resolve(true);
      } else {
        console.error(`FAIL (${code}): ${filePath}`);
        resolve(false);
      }
    });

    proc.on('error', (err) => {
      console.error(`ERROR launching test ${filePath}:`, err);
      resolve(false);
    });
  });
}

async function main() {
  console.log(`Starting execution of ${testSuites.length} ERP test suites...`);
  let passedCount = 0;
  const failedSuites: string[] = [];

  for (const suite of testSuites) {
    const passed = await runTestSuite(suite);
    if (passed) {
      passedCount++;
    } else {
      failedSuites.push(suite);
    }
  }

  console.log(`\n----------------------------------------`);
  console.log(`Test Execution Summary:`);
  console.log(`Total Suites:  ${testSuites.length}`);
  console.log(`Passed Suites: ${passedCount}`);
  console.log(`Failed Suites: ${failedSuites.length}`);
  if (failedSuites.length > 0) {
    console.log(`Failed: ${failedSuites.join(', ')}`);
    process.exit(1);
  } else {
    console.log(`All ERP test suites passed successfully!`);
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Fatal runner error:', err);
  process.exit(1);
});
