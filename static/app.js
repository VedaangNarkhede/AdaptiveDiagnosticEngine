/**
 * Adaptive Testing Engine — Client Application
 *
 * Manages the full test lifecycle: start → questions → results → study plan
 */

const API = '/api';

// ── State ────────────────────────────────────────────────────────────────────
let state = {
    sessionId: null,
    currentQuestion: null,
    selectedAnswer: null,
    questionsAnswered: 0,
    correctCount: 0,
    maxQuestions: 10,
    abilityHistory: [],
};

// ── DOM Helpers ──────────────────────────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function showScreen(id) {
    $$('.screen').forEach(s => s.classList.remove('active'));
    $(`#screen-${id}`).classList.add('active');
}

// ── START SCREEN ─────────────────────────────────────────────────────────────
$('#btn-start').addEventListener('click', async () => {
    const userId = $('#user-id-input').value.trim() || 'anonymous';
    $('#btn-start').disabled = true;
    $('#btn-start').querySelector('span').textContent = 'Starting...';

    try {
        const res = await fetch(`${API}/session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId }),
        });
        const data = await res.json();

        state.sessionId = data.session_id;
        state.maxQuestions = data.max_questions;
        state.questionsAnswered = 0;
        state.correctCount = 0;
        state.abilityHistory = [{ q: 0, ability: 0.5, se: 0.5 }];

        updateMetrics(0.5, 0.5, 0);
        showScreen('question');
        loadNextQuestion();
    } catch (err) {
        console.error('Failed to create session:', err);
        alert('Failed to connect to the server. Make sure it is running.');
    } finally {
        $('#btn-start').disabled = false;
        $('#btn-start').querySelector('span').textContent = 'Begin Adaptive Test';
    }
});

// ── LOAD NEXT QUESTION ──────────────────────────────────────────────────────
async function loadNextQuestion() {
    try {
        const res = await fetch(`${API}/session/${state.sessionId}/next`);
        const data = await res.json();

        if (data.completed) {
            showResults();
            return;
        }

        state.currentQuestion = data;
        state.selectedAnswer = null;

        // Update UI
        $('#question-text').textContent = data.question_text;
        $('#q-number').textContent = data.question_number;
        $('#q-total').textContent = data.total_questions;
        $('#question-topic').textContent = data.question_text.includes('∫') || data.question_text.includes('derivative') ? 'Calculus' : 'Question';

        // Render options
        const container = $('#options-container');
        container.innerHTML = '';
        const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

        data.options.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            btn.innerHTML = `
                <span class="option-letter">${letters[idx]}</span>
                <span>${opt}</span>
            `;
            btn.addEventListener('click', () => selectOption(idx, btn));
            container.appendChild(btn);
        });

        // Reset feedback and buttons
        const feedback = $('#feedback-area');
        feedback.classList.add('hidden');
        feedback.classList.remove('correct', 'incorrect');
        $('#btn-submit-answer').classList.remove('hidden');
        $('#btn-submit-answer').disabled = true;
        $('#btn-next-question').classList.add('hidden');

    } catch (err) {
        console.error('Failed to load question:', err);
    }
}

// ── SELECT OPTION ────────────────────────────────────────────────────────────
function selectOption(idx, btn) {
    if ($('#btn-submit-answer').classList.contains('hidden')) return;

    $$('.option-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    state.selectedAnswer = idx;
    $('#btn-submit-answer').disabled = false;
}

// ── SUBMIT ANSWER ────────────────────────────────────────────────────────────
$('#btn-submit-answer').addEventListener('click', async () => {
    if (state.selectedAnswer === null) return;

    $('#btn-submit-answer').disabled = true;

    try {
        const res = await fetch(`${API}/session/${state.sessionId}/answer`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                question_id: state.currentQuestion.question_id,
                selected_answer: state.selectedAnswer,
            }),
        });
        const data = await res.json();

        state.questionsAnswered = data.questions_answered;
        if (data.is_correct) state.correctCount++;

        // Track ability history
        state.abilityHistory.push({
            q: data.questions_answered,
            ability: data.ability_estimate,
            se: data.standard_error,
        });

        // Update metrics
        updateMetrics(data.ability_estimate, data.standard_error, data.questions_answered);
        $('#metric-info').textContent = data.information_value.toFixed(4);
        $('#metric-correct').textContent = state.correctCount;

        // Show feedback
        showFeedback(data);

        // Disable option selection
        $$('.option-btn').forEach(b => b.classList.add('disabled'));

        // Highlight correct/incorrect
        const options = $$('.option-btn');
        options[data.correct_answer].classList.add('correct');
        if (!data.is_correct) {
            options[state.selectedAnswer].classList.add('incorrect');
        }

        // Show next button
        $('#btn-submit-answer').classList.add('hidden');
        $('#btn-next-question').classList.remove('hidden');

        if (data.test_complete) {
            $('#btn-next-question').querySelector('svg')?.remove();
            const nextBtnText = document.createTextNode('View Results');
            $('#btn-next-question').textContent = '';
            const span = document.createElement('span');
            span.textContent = 'View Results →';
            $('#btn-next-question').appendChild(span);
        }

    } catch (err) {
        console.error('Failed to submit answer:', err);
        $('#btn-submit-answer').disabled = false;
    }
});

// ── NEXT QUESTION / VIEW RESULTS ─────────────────────────────────────────────
$('#btn-next-question').addEventListener('click', () => {
    loadNextQuestion();
});

// ── SHOW FEEDBACK ────────────────────────────────────────────────────────────
function showFeedback(data) {
    const el = $('#feedback-area');
    el.classList.remove('hidden', 'correct', 'incorrect');

    if (data.is_correct) {
        el.classList.add('correct');
        $('#feedback-content').innerHTML = `
            <strong>✓ Correct!</strong> 
            Ability updated to <strong>θ = ${data.ability_estimate.toFixed(3)}</strong> 
            (SE: ${data.standard_error.toFixed(3)})
        `;
    } else {
        el.classList.add('incorrect');
        const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
        $('#feedback-content').innerHTML = `
            <strong>✗ Incorrect.</strong> 
            The correct answer was <strong>${letters[data.correct_answer]}</strong>. 
            Ability updated to <strong>θ = ${data.ability_estimate.toFixed(3)}</strong> 
            (SE: ${data.standard_error.toFixed(3)})
        `;
    }
}

// ── UPDATE METRICS ───────────────────────────────────────────────────────────
function updateMetrics(ability, se, qNum) {
    // Ability value
    $('#metric-ability').textContent = ability.toFixed(3);

    // Ability gauge (map 0.0..1.0 → 0..100%)
    const pct = (ability / 1.0) * 100;
    const clampedPct = Math.max(0, Math.min(100, pct));
    $('#gauge-fill').style.width = clampedPct + '%';
    $('#gauge-marker').style.left = clampedPct + '%';

    // SE
    $('#metric-se').textContent = se.toFixed(3);
    const sePct = Math.min(100, (se / 0.6) * 100);
    $('#se-fill').style.width = sePct + '%';

    // Questions
    $('#metric-q-num').textContent = qNum;
    $('#metric-q-total').textContent = state.maxQuestions;
    const progressPct = (qNum / state.maxQuestions) * 100;
    $('#progress-fill').style.width = progressPct + '%';
}

// ── SHOW RESULTS ─────────────────────────────────────────────────────────────
async function showResults() {
    showScreen('results');

    try {
        const res = await fetch(`${API}/session/${state.sessionId}/results`);
        const data = await res.json();

        // Populate result stats
        $('#result-ability').textContent = data.ability_estimate.toFixed(3);
        $('#result-se').textContent = data.standard_error.toFixed(3);
        $('#result-ci').textContent = `[${data.confidence_interval[0]}, ${data.confidence_interval[1]}]`;
        $('#result-accuracy').textContent = (data.accuracy * 100).toFixed(1) + '%';
        $('#result-total').textContent = data.total_questions;
        $('#result-correct').textContent = data.correct_count;

        // Topics missed
        const topicsEl = $('#result-topics');
        if (data.topics_missed.length > 0) {
            topicsEl.innerHTML = data.topics_missed.map(t =>
                `<span class="topic-tag">${t}</span>`
            ).join('');
        } else {
            topicsEl.innerHTML = '<span style="color: var(--success);">No topics missed — excellent!</span>';
        }

        // Response table
        const tbody = $('#response-tbody');
        tbody.innerHTML = '';
        data.responses.forEach((r, i) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${i + 1}</td>
                <td style="max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${r.question_text}</td>
                <td class="${r.is_correct ? 'result-correct' : 'result-incorrect'}">${r.is_correct ? '✓' : '✗'}</td>
                <td class="mono">${r.ability_at_time.toFixed(3)}</td>
                <td class="mono">${r.standard_error_at_time.toFixed(3)}</td>
                <td class="mono">${r.information_value.toFixed(4)}</td>
            `;
            tbody.appendChild(tr);
        });

        // Draw ability chart
        drawAbilityChart();

        // Generate study plan
        generateStudyPlan();

    } catch (err) {
        console.error('Failed to load results:', err);
    }
}

// ── ABILITY TRAJECTORY CHART ─────────────────────────────────────────────────
function drawAbilityChart() {
    const canvas = $('#ability-chart');
    const ctx = canvas.getContext('2d');

    // High-DPI support
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;
    const pad = { top: 30, right: 30, bottom: 40, left: 50 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const history = state.abilityHistory;
    if (history.length < 2) return;

    const maxQ = history[history.length - 1].q;
    const minA = 0.0, maxA = 1.0;

    const xScale = (q) => pad.left + (q / maxQ) * plotW;
    const yScale = (a) => pad.top + (1 - (a - minA) / (maxA - minA)) * plotH;

    // Clear
    ctx.clearRect(0, 0, W, H);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let a = 0; a <= 1.0; a += 0.25) {
        const y = yScale(a);
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(W - pad.right, y);
        ctx.stroke();
    }

    // Baseline line (0.5)
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.setLineDash([4, 4]);
    const baselineY = yScale(0.5);
    ctx.beginPath();
    ctx.moveTo(pad.left, baselineY);
    ctx.lineTo(W - pad.right, baselineY);
    ctx.stroke();
    ctx.setLineDash([]);

    // SE band
    ctx.fillStyle = 'rgba(99, 102, 241, 0.08)';
    ctx.beginPath();
    ctx.moveTo(xScale(history[0].q), yScale(history[0].ability + history[0].se));
    for (let i = 1; i < history.length; i++) {
        ctx.lineTo(xScale(history[i].q), yScale(history[i].ability + history[i].se));
    }
    for (let i = history.length - 1; i >= 0; i--) {
        ctx.lineTo(xScale(history[i].q), yScale(history[i].ability - history[i].se));
    }
    ctx.closePath();
    ctx.fill();

    // Ability line
    const gradient = ctx.createLinearGradient(pad.left, 0, W - pad.right, 0);
    gradient.addColorStop(0, '#6366f1');
    gradient.addColorStop(0.5, '#8b5cf6');
    gradient.addColorStop(1, '#a78bfa');

    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < history.length; i++) {
        const x = xScale(history[i].q);
        const y = yScale(history[i].ability);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Points
    history.forEach((h, i) => {
        const x = xScale(h.q);
        const y = yScale(h.ability);

        ctx.fillStyle = i === history.length - 1 ? '#a78bfa' : '#6366f1';
        ctx.beginPath();
        ctx.arc(x, y, i === history.length - 1 ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();

        if (i === history.length - 1) {
            ctx.strokeStyle = 'rgba(167, 139, 250, 0.4)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, 9, 0, Math.PI * 2);
            ctx.stroke();
        }
    });

    // Axes labels
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';

    // X axis
    for (let q = 0; q <= maxQ; q++) {
        ctx.fillText(q, xScale(q), H - pad.bottom + 20);
    }
    ctx.fillText('Question', W / 2, H - 5);

    // Y axis
    ctx.textAlign = 'right';
    for (let a = 0; a <= 1.0; a += 0.25) {
        ctx.fillText(a.toFixed(2), pad.left - 8, yScale(a) + 4);
    }

    ctx.save();
    ctx.translate(12, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('Ability Score', 0, 0);
    ctx.restore();
}

// ── STUDY PLAN ───────────────────────────────────────────────────────────────
async function generateStudyPlan() {
    try {
        const res = await fetch(`${API}/session/${state.sessionId}/study-plan`, {
            method: 'POST',
        });
        const data = await res.json();

        // Simple markdown-ish rendering
        const html = markdownToHtml(data.study_plan);
        $('#study-plan-content').innerHTML = html;
    } catch (err) {
        console.error('Failed to generate study plan:', err);
        $('#study-plan-content').innerHTML = `
            <p style="color: var(--text-muted);">Unable to generate study plan. Please check your Gemini API key.</p>
        `;
    }
}

// ── SIMPLE MARKDOWN → HTML ───────────────────────────────────────────────────
function markdownToHtml(md) {
    if (!md) return '<p>No study plan available.</p>';

    return md
        .replace(/^### (.+)$/gm, '<h3>$1</h3>')
        .replace(/^## (.+)$/gm, '<h2>$1</h2>')
        .replace(/^# (.+)$/gm, '<h1>$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/^- (.+)$/gm, '<li>$1</li>')
        .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>')
        .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>')
        .replace(/^/, '<p>')
        .replace(/$/, '</p>');
}

// ── RESTART ──────────────────────────────────────────────────────────────────
$('#btn-restart').addEventListener('click', () => {
    state = {
        sessionId: null,
        currentQuestion: null,
        selectedAnswer: null,
        questionsAnswered: 0,
        correctCount: 0,
        maxQuestions: 10,
        abilityHistory: [],
    };
    $('#user-id-input').value = '';
    showScreen('start');
});
