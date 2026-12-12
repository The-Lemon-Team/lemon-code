const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

const ROOT_DIR = path.resolve(__dirname, '..');
const LEMON_DIR = path.join(ROOT_DIR, '.lemon');
const TASKS_FILE = path.join(LEMON_DIR, 'tasks.json');
const RESULTS_FILE = path.join(LEMON_DIR, 'results.json');
const CONFIG_FILE = path.join(LEMON_DIR, 'config.json');

function loadConfig() {
  const defaults = {
    repoId: 'repo-lemon-code-js',
    api: {
      baseUrl: 'http://127.0.0.1:3070/api/code-tasks',
      webhookEnabled: true,
      timeoutMs: 2500,
    },
  };
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      return { ...defaults, ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8')) };
    } catch {
      return defaults;
    }
  }
  return defaults;
}

function loadSpec() {
  if (!fs.existsSync(TASKS_FILE)) {
    console.error(`Tasks spec not found: ${TASKS_FILE}. Run: npm run spec:generate`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(TASKS_FILE, 'utf-8'));
}

function loadPreviousResults() {
  if (!fs.existsSync(RESULTS_FILE)) return new Map();
  try {
    const data = JSON.parse(fs.readFileSync(RESULTS_FILE, 'utf-8'));
    const map = new Map();
    for (const r of data.results || []) {
      map.set(r.taskId, r);
    }
    return map;
  } catch {
    return new Map();
  }
}

function cleanFailureLogs(assertionResults, suiteMessage) {
  const logs = [];
  for (const a of assertionResults || []) {
    if (a.status === 'failed') {
      const cleanMsg = (a.failureMessages || [])
        .join('\n')
        .replace(/\u001b\[[0-9;]*m/g, '')
        .split('\n')
        .filter((l) => !l.includes('at ') && l.trim().length > 0)
        .slice(0, 5)
        .join('; ');
      logs.push({
        test: a.fullName || a.title || 'Assertion Error',
        error: cleanMsg || 'Test assertion failed',
      });
    }
  }
  if (logs.length === 0 && suiteMessage) {
    const cleanSuite = String(suiteMessage)
      .replace(/\u001b\[[0-9;]*m/g, '')
      .split('\n')
      .slice(0, 6)
      .join('\n');
    logs.push({ test: 'suite_error', error: cleanSuite });
  }
  return logs;
}

async function notifyApi(config, payload) {
  if (!config.api?.webhookEnabled) return;
  const endpointUrl = `${config.api.baseUrl}/repos/${config.repoId}/results`;
  return new Promise((resolve) => {
    try {
      const url = new URL(endpointUrl);
      const isHttps = url.protocol === 'https:';
      const client = isHttps ? https : http;
      const body = JSON.stringify({
        runner: payload.runner,
        summary: payload.summary,
        results: payload.results,
      });

      const req = client.request(
        {
          hostname: url.hostname,
          port: url.port || (isHttps ? 443 : 80),
          path: url.pathname + url.search,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
          },
          timeout: config.api.timeoutMs || 2500,
        },
        (res) => {
          console.log(`[API Webhook] ${endpointUrl} -> HTTP ${res.statusCode}`);
          res.resume();
          resolve();
        },
      );
      req.on('error', () => {
        console.log('[API Webhook] Backend offline; results saved locally to .lemon/results.json');
        resolve();
      });
      req.on('timeout', () => {
        req.destroy();
        resolve();
      });
      req.write(body);
      req.end();
    } catch {
      resolve();
    }
  });
}

async function main() {
  const config = loadConfig();
  const spec = loadSpec();
  const allTasks = spec.tasks || [];
  const prevMap = loadPreviousResults();

  const args = process.argv.slice(2);
  const skipWebhook = args.includes('--no-webhook');
  const clusterArg = args.find((a) => a.startsWith('--cluster='));
  const filterArg = args.find((a) => !a.startsWith('--'));

  let targetTasks = allTasks;
  if (clusterArg) {
    const cId = clusterArg.replace('--cluster=', '').toLowerCase();
    targetTasks = allTasks.filter((t) => String(t.clusterId).toLowerCase() === cId);
  } else if (filterArg) {
    const q = filterArg.toLowerCase();
    targetTasks = allTasks.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.topicId.toLowerCase().includes(q) ||
        t.topicPath.toLowerCase().includes(q) ||
        t.testSuite.toLowerCase().includes(q),
    );
  }

  if (targetTasks.length === 0) {
    console.error('No matching tasks found.');
    process.exit(1);
  }

  const suitePatterns = Array.from(
    new Set(targetTasks.flatMap((t) => (Array.isArray(t.testSuites) && t.testSuites.length > 0 ? t.testSuites : [t.testSuite]))),
  ).filter(Boolean);

  console.log(`[Lemon Code Runner] Running ${targetTasks.length} tasks (${suitePatterns.length} test suites)...`);

  const jestEntry = require.resolve('jest/bin/jest');
  const rawReportPath = path.join(LEMON_DIR, '.jest-raw.json');
  if (fs.existsSync(rawReportPath)) {
    fs.unlinkSync(rawReportPath);
  }

  const startTime = Date.now();
  const jestArgs = [jestEntry, '--json', `--outputFile=${rawReportPath}`, '--maxWorkers=2'];
  if (clusterArg || filterArg) {
    jestArgs.push(...suitePatterns);
  }

  const runResult = spawnSync(process.execPath, ['--max-old-space-size=4096', ...jestArgs], {
    cwd: ROOT_DIR,
    encoding: 'utf-8',
    maxBuffer: 50 * 1024 * 1024,
    env: { ...process.env, NODE_ENV: 'test' },
  });
  const totalDurationMs = Date.now() - startTime;

  let jestJson = null;
  if (fs.existsSync(rawReportPath)) {
    try {
      jestJson = JSON.parse(fs.readFileSync(rawReportPath, 'utf-8'));
    } catch (err) {
      console.warn(`Failed to parse Jest output file: ${err.message}`);
    } finally {
      try {
        fs.unlinkSync(rawReportPath);
      } catch {
        /* ignore */
      }
    }
  }
  if (!jestJson) {
    const stdout = runResult.stdout || '';
    const jsonIdx = stdout.indexOf('{"numFailedTestSuites"');
    if (jsonIdx !== -1) {
      try {
        jestJson = JSON.parse(stdout.slice(jsonIdx));
      } catch (err) {
        console.warn(`Failed to parse Jest stdout JSON: ${err.message}`);
      }
    }
  }

  const suiteMap = new Map();
  if (jestJson && Array.isArray(jestJson.testResults)) {
    for (const suite of jestJson.testResults) {
      const norm = (suite.name || '').toLowerCase().replace(/\\/g, '/');
      suiteMap.set(norm, suite);
    }
  }

  const executedMap = new Map();
  for (const task of targetTasks) {
    const suites = (Array.isArray(task.testSuites) && task.testSuites.length > 0 ? task.testSuites : [task.testSuite]).map(
      (s) => s.toLowerCase().replace(/\\/g, '/'),
    );

    const matchedSuites = [];
    for (const [normPath, suiteObj] of suiteMap.entries()) {
      if (suites.some((exp) => normPath.endsWith(exp) || normPath.includes('/' + exp))) {
        matchedSuites.push(suiteObj);
      }
    }

    if (matchedSuites.length > 0) {
      let total = 0;
      let passed = 0;
      let failed = 0;
      let skipped = 0;
      let durationMs = 0;
      let logs = [];
      let allSuitesPassed = true;

      for (const s of matchedSuites) {
        const assertions = s.assertionResults || [];
        const p = assertions.filter((a) => a.status === 'passed').length;
        const f = assertions.filter((a) => a.status === 'failed').length;
        const sk = assertions.filter((a) => a.status === 'pending' || a.status === 'skipped' || a.status === 'todo').length;
        total += assertions.length || (s.status === 'passed' ? 1 : 0);
        passed += p;
        failed += f;
        skipped += sk;
        if (s.endTime && s.startTime) {
          durationMs += s.endTime - s.startTime;
        }
        if (s.status !== 'passed') {
          allSuitesPassed = false;
          logs = logs.concat(cleanFailureLogs(assertions, s.message));
        }
      }

      const status = allSuitesPassed && failed === 0 ? 'PASSED' : 'FAILED';
      executedMap.set(task.id, {
        taskId: task.id,
        topicId: task.topicId,
        clusterId: task.clusterId,
        status,
        tests: { total, passed, failed, skipped },
        durationMs,
        logs,
      });
    }
  }

  let completedTasks = 0;
  let failedTasks = 0;
  let stubTasks = 0;
  let totalTests = 0;
  let passedTests = 0;

  const finalResults = allTasks.map((task) => {
    const res =
      executedMap.get(task.id) ||
      prevMap.get(task.id) || {
        taskId: task.id,
        topicId: task.topicId,
        clusterId: task.clusterId,
        status: 'STUB',
        tests: { total: 0, passed: 0, failed: 0, skipped: 0 },
        logs: [],
      };

    if (res.status === 'PASSED') completedTasks++;
    else if (res.status === 'FAILED') failedTasks++;
    else stubTasks++;

    totalTests += res.tests?.total || 0;
    passedTests += res.tests?.passed || 0;

    return res;
  });

  const payload = {
    $schema: 'https://lemon-code.local/schemas/test-results.v2.json',
    version: '2.0',
    timestamp: new Date().toISOString(),
    runner: 'lemon-code-jest',
    totalDurationMs,
    summary: {
      totalTasks: allTasks.length,
      completedTasks,
      failedTasks,
      stubTasks,
      totalTests,
      passedTests,
      failedTests: totalTests - passedTests,
    },
    results: finalResults,
  };

  fs.writeFileSync(RESULTS_FILE, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(
    `[Results] ${completedTasks}/${allTasks.length} passed, ${failedTasks} failed, ${stubTasks} stub | Tests: ${passedTests}/${totalTests} -> ${RESULTS_FILE}`,
  );

  if (!skipWebhook) {
    await notifyApi(config, payload);
  }
}

main();
