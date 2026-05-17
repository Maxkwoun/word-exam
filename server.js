const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// 数据库
const db = new sqlite3.Database('./exam.db');
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_name TEXT NOT NULL,
    submit_time TEXT NOT NULL,
    score INTEGER NOT NULL,
    details TEXT NOT NULL
  )`);
});

// ========== Unit4 完整单词库 ==========
// 每个单词包含：英文、中文释义（用于选择题的题干和正确答案）
// 拼写题使用中文作为题干，英文作为答案
const WORD_BANK = [
  { word: 'indifferent', meaning: '不关心的；不在乎的' },
  { word: 'impulse', meaning: '冲动' },
  { word: 'incline', meaning: '倾向于' },
  { word: 'inclined', meaning: '有...意向的' },
  { word: 'daring', meaning: '勇敢的；大胆的' },
  { word: 'notion', meaning: '概念；观点' },
  { word: 'abnormal', meaning: '不正常的；反常的' },
  { word: 'initiative', meaning: '主动性；主动权' },
  { word: 'contact', meaning: '联系；联络' },
  { word: 'spark', meaning: '火花；活力' },
  { word: 'idle', meaning: '空闲的；不工作的' },
  { word: 'phenomenon', meaning: '现象' },
  { word: 'approval', meaning: '赞成；批准' },
  { word: 'leisure', meaning: '空闲；闲暇' },
  { word: 'occasion', meaning: '场合；时刻' },
  { word: 'bonus', meaning: '意外收获；奖金' },
  { word: 'bond', meaning: '形成牢固关系；纽带' },
  { word: 'alternate', meaning: '轮流；交替' },
  { word: 'substitute', meaning: '替换物' },
  { word: 'mingle', meaning: '应酬；来往' },
  { word: 'circulate', meaning: '循环' },
  { word: 'undergo', meaning: '经历' },
  { word: 'preliminary', meaning: '初步的' },
  { word: 'diverse', meaning: '多种的；多元的' },
  { word: 'variety', meaning: '形形色色；各种各样' },
  { word: 'chip', meaning: '芯片；切下' },
  { word: 'clarify', meaning: '澄清；阐明' },
  { word: 'definite', meaning: '肯定的；明确的' },
  { word: 'whip', meaning: '突然移动' },
  { word: 'frown', meaning: '皱眉' },
  { word: 'hasty', meaning: '匆忙的；仓促的' },
  { word: 'hastily', meaning: '飞快地；仓促地' },
  { word: 'exceedingly', meaning: '非常；极其' },
  { word: 'convey', meaning: '表达；传递' },
  { word: 'blast', meaning: '欢乐的经历；一阵风' },
  { word: 'thrive', meaning: '兴旺；欣欣向荣' },
  { word: 'dimension', meaning: '方面' },
  { word: 'formula', meaning: '准则；公式' },
  { word: 'nonsense', meaning: '胡说；荒谬的想法' },
  { word: 'pat', meaning: '轻拍' },
  { word: 'pit', meaning: '坑；凹痕' },
  { word: 'conquer', meaning: '克服；制服' },
  { word: 'conceal', meaning: '隐藏；隐瞒' },
  { word: 'thrill', meaning: '使兴奋；使激动' },
  { word: 'thrilled', meaning: '非常激动的' }
];

// 辅助函数：从数组中随机取 n 个不重复元素
function getRandomItems(arr, n) {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, n);
}

// 生成一套随机题目（10选择 + 10拼写）
function generateRandomQuestions() {
  // 随机取20个不同单词
  const selectedWords = getRandomItems(WORD_BANK, 20);
  const choiceWords = selectedWords.slice(0, 10);
  const spellingWords = selectedWords.slice(10, 20);

  // 为选择题生成干扰项（从单词库中随机取其他单词的中文释义）
  const choiceQuestions = choiceWords.map((item, idx) => {
    // 随机取3个不同的干扰项（不能与正确答案相同）
    let otherMeanings = WORD_BANK.filter(w => w.word !== item.word).map(w => w.meaning);
    otherMeanings = [...new Set(otherMeanings)]; // 去重
    const shuffled = getRandomItems(otherMeanings, 3);
    const options = [item.meaning, ...shuffled];
    // 打乱选项顺序
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    return {
      id: idx + 1,
      type: 'choice',
      questionText: item.word,
      options: options,
      correct: item.meaning
    };
  });

  const spellingQuestions = spellingWords.map((item, idx) => ({
    id: idx + 11,
    type: 'spelling',
    questionText: item.meaning,
    correct: item.word
  }));

  return [...choiceQuestions, ...spellingQuestions];
}

// 存储当前活跃的测试（testId -> 题目集）
const activeTests = new Map();

// 每30分钟清理过期测试
setInterval(() => {
  const now = Date.now();
  for (let [id, data] of activeTests.entries()) {
    if (now - data.createdAt > 30 * 60 * 1000) {
      activeTests.delete(id);
    }
  }
}, 60 * 1000);

// API: 获取新题目（随机生成）
app.get('/api/questions', (req, res) => {
  const testId = crypto.randomBytes(16).toString('hex');
  const questions = generateRandomQuestions();
  activeTests.set(testId, {
    questions: questions,
    createdAt: Date.now()
  });
  res.json({ testId, questions });
});

// API: 提交答卷（需要携带 testId）
app.post('/api/submit', (req, res) => {
  const { studentName, testId, answers } = req.body;
  if (!studentName || !testId || !answers || !Array.isArray(answers)) {
    return res.status(400).json({ error: '无效的提交数据' });
  }
  const testData = activeTests.get(testId);
  if (!testData) {
    return res.status(400).json({ error: '测试已过期，请刷新页面重新开始' });
  }
  const questions = testData.questions;

  let totalScore = 0;
  const details = [];
  questions.forEach((q, idx) => {
    const userAnswer = answers[idx] || '';
    let isCorrect = false;
    let correctAnswer = q.correct;
    if (q.type === 'spelling') {
      const normalizedUser = userAnswer.trim().toLowerCase();
      const normalizedCorrect = q.correct.toLowerCase();
      isCorrect = (normalizedUser === normalizedCorrect);
    } else {
      isCorrect = (userAnswer === q.correct);
    }
    const points = isCorrect ? 5 : 0;
    totalScore += points;
    details.push({
      id: q.id,
      type: q.type,
      questionText: q.questionText,
      userAnswer: userAnswer,
      correctAnswer: correctAnswer,
      isCorrect: isCorrect,
      points: points
    });
  });

  const submitTime = new Date().toISOString();
  const detailsJson = JSON.stringify(details);
  db.run(
    `INSERT INTO submissions (student_name, submit_time, score, details) VALUES (?, ?, ?, ?)`,
    [studentName, submitTime, totalScore, detailsJson],
    function(err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: '保存记录失败' });
      }
      // 可选：提交后删除该 testId，防止重复提交
      activeTests.delete(testId);
      res.json({ score: totalScore, details });
    }
  );
});

// API: 获取所有成绩（教师端）
app.get('/api/results', (req, res) => {
  db.all(`SELECT id, student_name, submit_time, score, details FROM submissions ORDER BY submit_time DESC`, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: '查询失败' });
    }
    const records = rows.map(row => ({
      id: row.id,
      student_name: row.student_name,
      submit_time: row.submit_time,
      score: row.score,
      details: JSON.parse(row.details)
    }));
    res.json(records);
  });
});

// API: 导出成绩为 CSV
app.get('/api/export', (req, res) => {
  db.all(`SELECT student_name, submit_time, score FROM submissions ORDER BY submit_time DESC`, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: '导出失败' });
    }
    let csv = "姓名,提交时间,得分\n";
    rows.forEach(row => {
      csv += `"${row.student_name}","${row.submit_time}",${row.score}\n`;
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="exam_results.csv"');
    res.send(csv);
  });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
  console.log(`学生端: http://localhost:${PORT}/student.html`);
  console.log(`教师端: http://localhost:${PORT}/teacher.html`);
});