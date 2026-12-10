const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const LEMON_DIR = path.join(ROOT_DIR, '.lemon');
const COURSE_FILE = path.join(LEMON_DIR, 'course.json');
const RESULTS_FILE = path.join(LEMON_DIR, 'results.json');
const TEMP_JEST_FILE = path.join(LEMON_DIR, 'jest-raw.json');

function loadCourse() {
  if (!fs.existsSync(COURSE_FILE)) {
    throw new Error(`Course spec not found: ${COURSE_FILE}. Run: npm run spec:generate`);
  }
  return JSON.parse(fs.readFileSync(COURSE_FILE, 'utf-8'));
}

function loadPreviousResults() {
  if (!fs.existsSync(RESULTS_FILE)) return new Map();
  try {
    const raw = JSON.parse(fs.readFileSync(RESULTS_FILE, 'utf-8'));
    const map = new Map();
    for (const r of raw.results || []) {
      map.set(r.topicId, r);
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
        .filter((l) => !l.trim().startsWith('at ') && l.trim().length > 0)
        .slice(0, 6)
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
      .slice(0, 8)
      .join('\n');
    logs.push({ test: 'suite_error', error: cleanSuite });
  }
  return logs;
}

function parseArgs(argv) {
  let moduleId = null;
  let topicId = null;
  let filter = null;
  for (const arg of argv) {
    if (arg.startsWith('--module=')) moduleId = arg.slice('--module='.length);
    else if (arg.startsWith('--topic=')) topicId = arg.slice('--topic='.length);
    else if (!arg.startsWith('-')) filter = arg;
  }
  return { moduleId, topicId, filter };
}

function run() {
  fs.mkdirSync(LEMON_DIR, { recursive: true });
  const course = loadCourse();
  const prevMap = loadPreviousResults();
  const { moduleId, topicId, filter } = parseArgs(process.argv.slice(2));

  const targetTopics = (course.topics || []).filter((t) => {
    if (moduleId && t.moduleId !== moduleId) return false;
    if (topicId && t.id !== topicId) return false;
    if (filter && !t.id.includes(filter) && !t.task.testSuite.includes(filter)) return false;
    return Boolean(t.task?.testSuite);
  });

  if (targetTopics.length === 0) {
    console.error('[CS Course] No matching topics with test suites found.');
    process.exit(1);
  }

  const jestBin = path.join(ROOT_DIR, 'node_modules', 'jest', 'bin', 'jest.js');
  const jestArgs = [
    jestBin,
    '--json',
    `--outputFile=${TEMP_JEST_FILE}`,
    '--no-coverage',
    '--forceExit',
    ...targetTopics.map((t) => t.task.testSuite),
  ];

  const startedAt = Date.now();
  const spawnRes = spawnSync(process.execPath, jestArgs, {
    cwd: ROOT_DIR,
    encoding: 'utf-8',
    env: { ...process.env, NODE_ENV: 'test' },
  });
  const totalDurationMs = Date.now() - startedAt;

  if (spawnRes.stdout) process.stdout.write(spawnRes.stdout);
  if (spawnRes.stderr) process.stderr.write(spawnRes.stderr);

  let jestReport = { testResults: [] };
  if (fs.existsSync(TEMP_JEST_FILE)) {
    jestReport = JSON.parse(fs.readFileSync(TEMP_JEST_FILE, 'utf-8'));
    fs.unlinkSync(TEMP_JEST_FILE);
  }

  const suiteMap = new Map();
  for (const tr of jestReport.testResults || []) {
    const rel = path.relative(ROOT_DIR, tr.name).replace(/\\/g, '/');
    suiteMap.set(rel, tr);
  }

  const targetSet = new Set(targetTopics.map((t) => t.id));
  const results = [];

  for (const topic of course.topics || []) {
    const suitePath = topic.task?.testSuite;
    const isTargeted = targetSet.has(topic.id);
    const tr = suitePath ? suiteMap.get(suitePath) : undefined;

    if (isTargeted && tr) {
      const assertions = tr.assertionResults || [];
      const passed = assertions.filter((a) => a.status === 'passed').length;
      const failed = assertions.filter((a) => a.status === 'failed').length;
      const skipped = assertions.filter((a) => a.status === 'pending' || a.status === 'skipped').length;
      const total = assertions.length;
      const status =
        tr.status === 'passed' && total > 0 && failed === 0
          ? 'PASSED'
          : total === 0 && tr.status === 'failed'
            ? 'FAILED'
            : failed > 0
              ? 'FAILED'
              : 'STUB';

      results.push({
        topicId: topic.id,
        taskId: topic.task.id,
        moduleId: topic.moduleId,
        status,
        tests: { total, passed, failed, skipped },
        durationMs: Math.max(0, Math.round((tr.endTime || 0) - (tr.startTime || 0))),
        logs: cleanFailureLogs(assertions, tr.message),
      });
    } else if (prevMap.has(topic.id)) {
      results.push(prevMap.get(topic.id));
    } else {
      results.push({
        topicId: topic.id,
        taskId: topic.task?.id || topic.id,
        moduleId: topic.moduleId,
        status: 'STUB',
        tests: { total: 0, passed: 0, failed: 0, skipped: 0 },
        durationMs: null,
        logs: [],
      });
    }
  }

  const summary = {
    totalTopics: results.length,
    passedTopics: results.filter((r) => r.status === 'PASSED').length,
    failedTopics: results.filter((r) => r.status === 'FAILED').length,
    stubTopics: results.filter((r) => r.status === 'STUB').length,
    totalTests: results.reduce((acc, r) => acc + (r.tests?.total || 0), 0),
    passedTests: results.reduce((acc, r) => acc + (r.tests?.passed || 0), 0),
    failedTests: results.reduce((acc, r) => acc + (r.tests?.failed || 0), 0),
  };

  const outPayload = {
    version: '1.0',
    timestamp: new Date().toISOString(),
    runner: 'cs-course-jest',
    totalDurationMs,
    summary,
    results,
  };

  fs.writeFileSync(RESULTS_FILE, JSON.stringify(outPayload, null, 2), 'utf-8');
  console.log(
    `[CS Course] ${summary.passedTopics}/${summary.totalTopics} topics passed (${summary.passedTests}/${summary.totalTests} tests) in ${totalDurationMs}ms`,
  );

  process.exit(spawnRes.status ?? 0);
}

run();
