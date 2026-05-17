let currentTestId = null;
let currentQuestions = [];

async function loadQuestions() {
    try {
        const res = await fetch('/api/questions');
        const data = await res.json();
        currentTestId = data.testId;
        currentQuestions = data.questions;
        renderExam(currentQuestions);
        document.getElementById('examArea').style.display = 'block';
        document.getElementById('resultArea').style.display = 'none';
    } catch (err) {
        alert('加载题目失败，请刷新页面重试');
        console.error(err);
    }
}

function renderExam(questions) {
    const container = document.getElementById('questionsContainer');
    if (!container) return;
    let html = '';
    questions.forEach((q, idx) => {
        const questionNumber = idx + 1;
        if (q.type === 'choice') {
            html += `
                <div class="question-card" data-idx="${idx}">
                    <div class="question-title">
                        <span>${questionNumber}. ${q.questionText}</span>
                        <span class="badge">选择题</span>
                    </div>
                    <div class="options">
            `;
            q.options.forEach(opt => {
                html += `
                    <label class="option">
                        <input type="radio" name="q${idx}" value="${escapeHtml(opt)}"> 
                        ${escapeHtml(opt)}
                    </label>
                `;
            });
            html += `</div></div>`;
        } else {
            html += `
                <div class="question-card" data-idx="${idx}">
                    <div class="question-title">
                        <span>${questionNumber}. ${q.questionText}</span>
                        <span class="badge">拼写题</span>
                    </div>
                    <input type="text" class="spelling-input" name="q${idx}" placeholder="请输入英文单词" autocomplete="off">
                </div>
            `;
        }
    });
    container.innerHTML = html;
}

function escapeHtml(str) {
    if(!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if(m === '&') return '&amp;';
        if(m === '<') return '&lt;';
        if(m === '>') return '&gt;';
        return m;
    });
}

function collectAnswers() {
    const answers = [];
    for (let i = 0; i < currentQuestions.length; i++) {
        const q = currentQuestions[i];
        if (q.type === 'choice') {
            const selected = document.querySelector(`input[name="q${i}"]:checked`);
            answers.push(selected ? selected.value : '');
        } else {
            const input = document.querySelector(`input[name="q${i}"]`);
            answers.push(input ? input.value : '');
        }
    }
    return answers;
}

async function submitExam(studentName, testId, answers) {
    const response = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentName, testId, answers })
    });
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || '提交失败');
    }
    return await response.json();
}

function showResult(score, details) {
    const resultArea = document.getElementById('resultArea');
    const scoreDisplay = document.getElementById('scoreDisplay');
    const feedbackList = document.getElementById('feedbackList');
    scoreDisplay.innerText = `${score} / 100`;
    let feedbackHtml = '<h4>📝 详细反馈</h4>';
    details.forEach((item, idx) => {
        const status = item.isCorrect ? '✅ 正确' : '❌ 错误';
        let userShow = item.userAnswer || '(未作答)';
        if (item.type === 'choice') {
            feedbackHtml += `<div class="feedback-item"><strong>${idx+1}. ${item.questionText}</strong><br> 你的选择: ${userShow} | 正确答案: ${item.correctAnswer} | ${status} (${item.points}分)</div>`;
        } else {
            feedbackHtml += `<div class="feedback-item"><strong>${idx+1}. 拼写: ${item.questionText}</strong><br> 你的答案: ${userShow} | 正确答案: ${item.correctAnswer} | ${status} (${item.points}分)</div>`;
        }
    });
    feedbackList.innerHTML = feedbackHtml;
    resultArea.style.display = 'block';
    document.getElementById('examArea').style.display = 'none';
}

document.getElementById('startBtn').addEventListener('click', () => {
    const studentName = document.getElementById('studentName').value.trim();
    if (!studentName) {
        alert('请填写姓名后再开始考试');
        return;
    }
    localStorage.setItem('exam_student_name', studentName);
    loadQuestions();
});

const examForm = document.getElementById('examForm');
if (examForm) {
    examForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const studentName = document.getElementById('studentName').value.trim();
        if (!studentName) {
            alert('请填写姓名');
            return;
        }
        if (!currentQuestions.length || !currentTestId) {
            alert('题目未加载，请点击“开始考试”');
            return;
        }
        const answers = collectAnswers();
        const unanswered = answers.some(ans => ans === '');
        if (unanswered) {
            if (!confirm('有题目未作答，确定提交吗？未答题目将计0分。')) return;
        }
        try {
            const result = await submitExam(studentName, currentTestId, answers);
            showResult(result.score, result.details);
        } catch (err) {
            alert('提交出错：' + err.message);
        }
    });
}

document.getElementById('retakeBtn')?.addEventListener('click', () => {
    document.getElementById('resultArea').style.display = 'none';
    const name = document.getElementById('studentName').value.trim();
    if (name) loadQuestions();
    else document.getElementById('startBtn').click();
});

const savedName = localStorage.getItem('exam_student_name');
if (savedName) document.getElementById('studentName').value = savedName;