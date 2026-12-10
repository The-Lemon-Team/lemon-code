const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const CLUSTERS_DIR = path.join(ROOT_DIR, 'clusters');
const LEMON_DIR = path.join(ROOT_DIR, '.lemon');
const COURSE_FILE = path.join(LEMON_DIR, 'course.json');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function generate() {
  if (!fs.existsSync(CLUSTERS_DIR)) {
    throw new Error(`Clusters directory not found: ${CLUSTERS_DIR}`);
  }
  fs.mkdirSync(LEMON_DIR, { recursive: true });

  const moduleDirs = fs
    .readdirSync(CLUSTERS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  const modules = [];
  const topics = [];
  let globalOrder = 1;

  for (const modDir of moduleDirs) {
    const modPath = path.join(CLUSTERS_DIR, modDir.name);
    const modMetaPath = path.join(modPath, '_cluster.json');
    if (!fs.existsSync(modMetaPath)) continue;

    const modMeta = readJson(modMetaPath);
    const topicDirs = fs
      .readdirSync(modPath, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));

    const moduleTopicIds = [];

    for (const topicDir of topicDirs) {
      const topicPathDir = path.join(modPath, topicDir.name);
      const topicMetaPath = path.join(topicPathDir, '_topic.json');
      if (!fs.existsSync(topicMetaPath)) continue;

      const meta = readJson(topicMetaPath);
      const relFolderPath = `clusters/${modDir.name}/${topicDir.name}`.replace(/\\/g, '/');
      const theoryPath = path.join(topicPathDir, 'theory.md');
      const quizPath = path.join(topicPathDir, 'quiz.json');

      const theoryExists = fs.existsSync(theoryPath);
      const quizData = fs.existsSync(quizPath) ? readJson(quizPath) : { questions: [] };
      const testFiles = fs
        .readdirSync(topicPathDir)
        .filter((f) => /\.test\.ts$/.test(f))
        .sort();

      const testSuite = meta.task?.testSuite
        ? `${relFolderPath}/${meta.task.testSuite}`
        : testFiles[0]
          ? `${relFolderPath}/${testFiles[0]}`
          : '';
      const taskFile = meta.task?.entryFile
        ? `${relFolderPath}/${meta.task.entryFile}`
        : `${relFolderPath}/task.ts`;

      const topicRecord = {
        id: meta.id,
        moduleId: modMeta.id,
        order: meta.order ?? moduleTopicIds.length + 1,
        globalOrder: globalOrder++,
        folderPath: relFolderPath,
        title: meta.title,
        bookRef: meta.bookRef || '',
        summary: meta.summary || '',
        description: meta.description || '',
        keyConcepts: meta.keyConcepts || [],
        prerequisites: meta.prerequisites || [],
        difficulty: meta.difficulty || 'medium',
        estimatedMinutes: meta.estimatedMinutes ?? 30,
        theoryFile: theoryExists ? `${relFolderPath}/theory.md` : '',
        quizFile: fs.existsSync(quizPath) ? `${relFolderPath}/quiz.json` : '',
        quizCount: Array.isArray(quizData.questions) ? quizData.questions.length : 0,
        task: {
          id: meta.task?.id || `${modMeta.id}-${meta.id}`,
          title: meta.task?.title || meta.title,
          description: meta.task?.description || meta.summary || '',
          entryFile: taskFile,
          testSuite,
        },
      };

      topics.push(topicRecord);
      moduleTopicIds.push(topicRecord.id);
    }

    modules.push({
      id: modMeta.id,
      folderPath: `clusters/${modDir.name}`,
      order: modMeta.order ?? modules.length + 1,
      title: modMeta.title,
      subtitle: modMeta.subtitle || '',
      bookChapter: modMeta.bookChapter || '',
      description: modMeta.description || '',
      icon: modMeta.icon || 'menu_book',
      color: modMeta.color || '#986801',
      prerequisites: modMeta.prerequisites || [],
      topicIds: moduleTopicIds,
      topicsCount: moduleTopicIds.length,
    });
  }

  const payload = {
    version: '1.0',
    book: {
      title: 'Теоретический минимум по Computer Science',
      author: 'Владстон Феррейра Фило',
      language: 'TypeScript + Jest',
    },
    updatedAt: new Date().toISOString(),
    modules,
    topics,
  };

  fs.writeFileSync(COURSE_FILE, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(`[CS Course] Generated ${modules.length} modules, ${topics.length} topics -> ${COURSE_FILE}`);
}

generate();
