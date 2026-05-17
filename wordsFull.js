const fullWordList = [
  { word: "breakthrough", meaning: "突破；重大发现" },
  { word: "barrier", meaning: "障碍" },
  { word: "liable", meaning: "可能（易于）做某事的" },
  { word: "establishment", meaning: "建立；创立" },
  { word: "dean", meaning: "院长；系主任" },
  { word: "sole", meaning: "唯一的" },
  { word: "solely", meaning: "只；唯一地" },
  { word: "reservoir", meaning: "积蓄；水库" },
  { word: "outstanding", meaning: "杰出的" },
  { word: "accounting", meaning: "会计学" },
  { word: "calculate", meaning: "估计；计算" },
  { word: "boost", meaning: "促进；推动" },
  { word: "prospect", meaning: "前景；可能的事情" },
  { word: "defect", meaning: "缺点；背叛" },
  { word: "applied", meaning: "应用的" },
  { word: "bet", meaning: "肯定；打赌" },
  { word: "persist", meaning: "坚持；持续" },
  { word: "accelerate", meaning: "加快；促进" },
  { word: "succession", meaning: "一连串；系列" },
  { word: "liberal", meaning: "文科的；开明的" },
  { word: "logical", meaning: "合乎逻辑的" },
  { word: "bound", meaning: "一定的；几乎肯定的" },
  { word: "dominant", meaning: "有优势的；统治的" },
  { word: "pillar", meaning: "支柱；非常重要的部分" },
  { word: "vivid", meaning: "清晰的；生动的" },
  { word: "compel", meaning: "强迫；迫使" },
  { word: "promote", meaning: "支持；提倡" },
  { word: "speculate", meaning: "思索；推测" },
  { word: "mystery", meaning: "不可思议的事物；谜" },
  { word: "destruction", meaning: "毁灭；破坏" },
  { word: "self-destruction", meaning: "自残；自毁" },
  { word: "unconscious", meaning: "潜意识的；无意识的" },
  { word: "destructive", meaning: "破坏性的" },
  { word: "architect", meaning: "建筑师" },
  { word: "philosopher", meaning: "哲学家" },
  { word: "landscape", meaning: "风景；风景画" },
  { word: "fertile", meaning: "肥沃的；富有成果的" },
  { word: "elegant", meaning: "优美的；巧妙的" },
  { word: "analysis", meaning: "分析" },
  { word: "spectacular", meaning: "引人入胜的；壮观的" },
  { word: "brand", meaning: "品牌" },
  { word: "invest", meaning: "投资" },
  { word: "insight", meaning: "洞察力；顿悟" },
  { word: "thereby", meaning: "因此；从而" },
  { word: "scope", meaning: "范围" },
  { word: "undertake", meaning: "承担；着手" },
  { word: "candidate", meaning: "候选人" }
];

// 用于生成选择题的错误选项（从其他单词的释义中随机取3个）
function getRandomDistractors(correctMeaning, count = 3) {
  const otherMeanings = fullWordList.filter(item => item.meaning !== correctMeaning).map(item => item.meaning);
  // 随机取不重复的
  const shuffled = [...otherMeanings];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

// 随机抽题：返回指定数量的选择题和拼写题（每个学生独立随机）
function generateRandomQuestions(choiceCount = 10, spellingCount = 10) {
  // 从完整列表中随机打乱
  const shuffledAll = [...fullWordList];
  for (let i = shuffledAll.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledAll[i], shuffledAll[j]] = [shuffledAll[j], shuffledAll[i]];
  }
  // 取前 choiceCount + spellingCount 个不同单词
  const selected = shuffledAll.slice(0, choiceCount + spellingCount);
  const choiceWords = selected.slice(0, choiceCount);
  const spellingWords = selected.slice(choiceCount, choiceCount + spellingCount);

  const questions = [];
  let id = 1;

  // 生成选择题
  for (const w of choiceWords) {
    const distractors = getRandomDistractors(w.meaning, 3);
    const options = [w.meaning, ...distractors];
    // 打乱选项顺序
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    questions.push({
      id: id++,
      type: 'choice',
      word: w.word,
      questionText: w.word,
      options: options,
      correctMeaning: w.meaning
    });
  }

  // 生成拼写题
  for (const w of spellingWords) {
    questions.push({
      id: id++,
      type: 'spelling',
      word: w.word,
      questionText: w.meaning,  // 显示中文，让学生拼写英文
      correctWord: w.word
    });
  }

  return questions;
}

module.exports = { generateRandomQuestions };