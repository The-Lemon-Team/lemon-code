const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const CLUSTERS_DIR = path.join(ROOT_DIR, 'clusters');
const LEMON_DIR = path.join(ROOT_DIR, '.lemon');
const TASKS_FILE = path.join(LEMON_DIR, 'tasks.json');
const CONFIG_FILE = path.join(LEMON_DIR, 'config.json');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function discoverTestFiles(topicDir) {
  return fs
    .readdirSync(topicDir)
    .filter((name) => /\.test\.(js|cjs|ts|tsx)$/.test(name))
    .sort();
}

function generate() {
  if (!fs.existsSync(CLUSTERS_DIR)) {
    throw new Error(`Clusters directory not found: ${CLUSTERS_DIR}`);
  }
  fs.mkdirSync(LEMON_DIR, { recursive: true });

  const clusterEntries = fs
    .readdirSync(CLUSTERS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  const clusters = [];
  const topics = [];
  const tasks = [];
  let globalOrder = 1;

  for (const clusterDirEntry of clusterEntries) {
    const clusterDir = path.join(CLUSTERS_DIR, clusterDirEntry.name);
    const clusterMetaPath = path.join(clusterDir, '_cluster.json');
    if (!fs.existsSync(clusterMetaPath)) continue;

    const clusterMeta = readJson(clusterMetaPath);
    const topicEntries = fs
      .readdirSync(clusterDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));

    const clusterTopics = [];

    for (const topicDirEntry of topicEntries) {
      const topicDir = path.join(clusterDir, topicDirEntry.name);
      const topicMetaPath = path.join(topicDir, '_topic.json');
      if (!fs.existsSync(topicMetaPath)) continue;

      const topicMeta = readJson(topicMetaPath);
      const discoveredSuites = discoverTestFiles(topicDir);
      const relFolderPath = `clusters/${clusterDirEntry.name}/${topicDirEntry.name}`;

      const configuredSuites = Array.isArray(topicMeta.task?.testSuites)
        ? topicMeta.task.testSuites
        : topicMeta.task?.testSuite
          ? [topicMeta.task.testSuite]
          : discoveredSuites;

      const normalizedSuites = configuredSuites.map((s) =>
        `${relFolderPath}/${s}`.replace(/\\/g, '/'),
      );
      const primarySuite = normalizedSuites[0] || '';
      const taskId = topicMeta.task?.id || topicMeta.id;
      const topicPath = `${clusterMeta.id}.${topicMeta.id}`;

      const topicNode = {
        id: topicMeta.id,
        clusterId: clusterMeta.id,
        topicPath,
        folderPath: relFolderPath,
        order: topicMeta.order ?? clusterTopics.length + 1,
        title: topicMeta.title,
        summary: topicMeta.summary,
        description: topicMeta.description,
        keyConcepts: topicMeta.keyConcepts || [],
        prerequisites: topicMeta.prerequisites || [],
        difficulty: topicMeta.difficulty || 'medium',
        tags: topicMeta.tags || [],
        source: topicMeta.source || 'local',
        taskId,
      };
      topics.push(topicNode);
      clusterTopics.push(topicNode.id);

      tasks.push({
        id: taskId,
        order: globalOrder++,
        clusterId: clusterMeta.id,
        topicId: topicMeta.id,
        topicPath,
        folderPath: relFolderPath,
        slug: topicMeta.id,
        title: topicMeta.task?.title || topicMeta.title,
        description: topicMeta.description,
        difficulty: topicMeta.difficulty || 'medium',
        tags: topicMeta.tags || [],
        testSuite: primarySuite,
        testSuites: normalizedSuites,
        prerequisites: topicMeta.prerequisites || [],
        keyConcepts: topicMeta.keyConcepts || [],
        createdAt: new Date().toISOString(),
      });
    }

    clusters.push({
      id: clusterMeta.id,
      folderPath: `clusters/${clusterDirEntry.name}`,
      order: clusterMeta.order ?? clusters.length + 1,
      title: clusterMeta.title,
      subtitle: clusterMeta.subtitle || '',
      description: clusterMeta.description || '',
      icon: clusterMeta.icon || 'folder',
      color: clusterMeta.color || '#ca8a04',
      prerequisites: clusterMeta.prerequisites || [],
      topicIds: clusterTopics,
      topicsCount: clusterTopics.length,
    });
  }

  const tasksPayload = {
    $schema: 'https://lemon-code.local/schemas/tasks.v2.json',
    version: '2.0',
    repository: 'lemon-code-js-practice',
    updatedAt: new Date().toISOString(),
    totalClusters: clusters.length,
    totalTopics: topics.length,
    totalTasks: tasks.length,
    clusters,
    topics,
    tasks,
  };

  fs.writeFileSync(TASKS_FILE, JSON.stringify(tasksPayload, null, 2), 'utf-8');
  console.log(
    `[Tasks Spec] Generated ${clusters.length} clusters, ${topics.length} topics, ${tasks.length} tasks -> ${TASKS_FILE}`,
  );

  const configPayload = {
    $schema: 'https://lemon-code.local/schemas/config.v1.json',
    name: 'Lemon Code — JS Topic Map & Lab',
    repoId: 'repo-lemon-code-js',
    defaultTags: ['#js', '#ts', '#algorithms', '#data-structures'],
    api: {
      baseUrl: process.env.LEMON_CODE_API_URL || 'http://127.0.0.1:3070/api/code-tasks',
      webhookEnabled: true,
      timeoutMs: 2500,
    },
    watch: {
      tasksFile: '.lemon/tasks.json',
      resultsFile: '.lemon/results.json',
    },
  };

  fs.writeFileSync(CONFIG_FILE, JSON.stringify(configPayload, null, 2), 'utf-8');
  console.log(`[Config] Generated -> ${CONFIG_FILE}`);
}

generate();
