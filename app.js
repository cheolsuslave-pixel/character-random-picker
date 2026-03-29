// ===== State =====
const state = {
    results: {},
    locked: {},
    history: []
};

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
    renderCards();
});

function renderCards() {
    const grid = document.getElementById('cardGrid');
    grid.innerHTML = '';

    CATEGORIES.forEach(cat => {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.category = cat.id;

        const result = state.results[cat.id];
        const isLocked = state.locked[cat.id];

        card.innerHTML = `
            <div class="card-header">
                <div class="card-label">
                    <span class="card-emoji">${cat.emoji}</span>
                    <span class="card-title">${cat.title}</span>
                </div>
                <div style="display:flex;gap:6px;align-items:center;">
                    <button class="card-lock ${isLocked ? 'locked' : ''}"
                            onclick="toggleLock('${cat.id}')"
                            title="${isLocked ? '잠금 해제' : '잠금 (전체 뽑기 시 제외)'}">
                        ${isLocked ? '🔒' : '🔓'}
                    </button>
                    <button class="card-roll-btn" onclick="rollSingle('${cat.id}')" title="개별 뽑기">
                        🎲
                    </button>
                </div>
            </div>
            <div class="card-result ${result ? '' : 'empty'}" id="result-${cat.id}">
                ${result || '뽑기를 눌러주세요'}
            </div>
        `;

        grid.appendChild(card);
    });
}

// ===== Roll Single =====
function rollSingle(categoryId) {
    const cat = CATEGORIES.find(c => c.id === categoryId);
    if (!cat) return;

    const el = document.getElementById(`result-${categoryId}`);
    el.classList.remove('empty');
    el.classList.add('rolling');

    let count = 0;
    const totalSpins = 12 + Math.floor(Math.random() * 6);
    const baseDelay = 50;

    function spin() {
        const randomItem = cat.items[Math.floor(Math.random() * cat.items.length)];
        el.textContent = randomItem;
        count++;

        if (count < totalSpins) {
            const delay = baseDelay + (count * count * 2);
            setTimeout(spin, delay);
        } else {
            el.classList.remove('rolling');
            const finalItem = cat.items[Math.floor(Math.random() * cat.items.length)];
            el.textContent = finalItem;
            state.results[categoryId] = finalItem;

            // Pulse effect
            el.style.transform = 'scale(1.1)';
            el.style.color = '#a78bfa';
            setTimeout(() => {
                el.style.transform = 'scale(1)';
                el.style.color = '';
            }, 300);
        }
    }

    spin();
}

// ===== Roll All =====
function rollAll() {
    const btn = document.getElementById('rollAll');
    btn.style.pointerEvents = 'none';
    btn.style.opacity = '0.6';

    let delay = 0;
    CATEGORIES.forEach((cat, i) => {
        if (state.locked[cat.id]) return;

        setTimeout(() => {
            rollSingle(cat.id);
        }, delay);
        delay += 150;
    });

    const totalDuration = delay + 1500;
    setTimeout(() => {
        btn.style.pointerEvents = '';
        btn.style.opacity = '';
        addToHistory();
        showToast('캐릭터가 생성되었습니다!');
    }, totalDuration);
}

// ===== Toggle Lock =====
function toggleLock(categoryId) {
    state.locked[categoryId] = !state.locked[categoryId];
    renderCards();
}

// ===== Reset =====
function resetAll() {
    state.results = {};
    state.locked = {};
    renderCards();
    showToast('초기화되었습니다');
}

// ===== History =====
function addToHistory() {
    const filled = CATEGORIES.filter(c => state.results[c.id]);
    if (filled.length === 0) return;

    const entry = {
        time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        results: { ...state.results }
    };

    state.history.unshift(entry);
    if (state.history.length > 20) state.history.pop();
    renderHistory();
}

function renderHistory() {
    const list = document.getElementById('historyList');

    if (state.history.length === 0) {
        list.innerHTML = '<p class="history-empty">아직 뽑기 기록이 없습니다</p>';
        return;
    }

    list.innerHTML = state.history.map((entry, idx) => {
        const tags = Object.entries(entry.results).map(([catId, value]) => {
            const cat = CATEGORIES.find(c => c.id === catId);
            return `<span class="history-tag">${cat ? cat.emoji : ''} ${value}</span>`;
        }).join('');

        return `
            <div class="history-item" onclick="loadHistory(${idx})">
                <div class="history-time">${entry.time}</div>
                <div>${tags}</div>
            </div>
        `;
    }).join('');
}

function loadHistory(index) {
    const entry = state.history[index];
    if (!entry) return;

    state.results = { ...entry.results };
    state.locked = {};
    renderCards();
    showToast('기록을 불러왔습니다');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== Save as Image =====
function saveAsImage() {
    const filled = CATEGORIES.filter(c => state.results[c.id]);
    if (filled.length === 0) {
        showToast('먼저 뽑기를 진행해주세요!');
        return;
    }

    // Generate text summary and copy to clipboard
    let text = '⚔️ 캐릭터 시트 ⚔️\n';
    text += '━'.repeat(24) + '\n';
    filled.forEach(cat => {
        text += `${cat.emoji} ${cat.title}: ${state.results[cat.id]}\n`;
    });
    text += '━'.repeat(24) + '\n';
    text += '🎲 캐릭터 랜덤 뽑기로 생성됨';

    navigator.clipboard.writeText(text).then(() => {
        showToast('캐릭터 시트가 클립보드에 복사되었습니다!');
    }).catch(() => {
        // Fallback: download as text file
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `character_${Date.now()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('캐릭터 시트를 파일로 저장했습니다!');
    });
}

// ===== Toast =====
function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}
