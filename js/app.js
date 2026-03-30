/**
 * Tournament App — Main application logic.
 * Manages screens, data fetching, polling, and animations.
 */

// ═══════════════════════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════════════════════

const state = {
    currentScreen: 'home',
    tournament: null,
    participation: null,
    pollingInterval: null,
    prizePoolTarget: 0,
    prizePoolCurrent: 0,
};

// ═══════════════════════════════════════════════════════════════
//  INITIALIZATION
// ═══════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', async () => {
    console.log('[APP] Init');
    showLoading(true);

    try {
        // Load tournament data
        await loadTournament();

        // Check if user already has a participation
        await checkExistingParticipation();
    } catch (error) {
        console.error('[APP] Init error:', error);
        showToast('⚠️ Не удалось загрузить данные');
    }

    showLoading(false);
});


// ═══════════════════════════════════════════════════════════════
//  DATA LOADING
// ═══════════════════════════════════════════════════════════════

async function loadTournament() {
    try {
        const data = await API.getActiveTournament();
        state.tournament = data;
        updateTournamentUI(data);
        console.log('[APP] Tournament loaded:', data);
    } catch (error) {
        console.warn('[APP] Could not load tournament, using defaults');
        // Show defaults
        updateTournamentUI({
            title: '🏆 Главный Турнир',
            prize_pool: 0,
            paid_count: 0,
            base_amount: 50000,
        });
    }
}


async function checkExistingParticipation() {
    try {
        const userId = TG.getUserId();
        const data = await API.checkPaymentStatus(userId);

        if (data.status === 'paid') {
            // User already paid — show success screen
            state.participation = data;
            showScreen('success');
            updateSuccessUI(data);
        } else if (data.status === 'pending') {
            // User has pending payment — show payment screen
            const joinData = await API.joinTournament();
            state.participation = joinData;
            showScreen('payment');
            updatePaymentUI(joinData);
            startPolling();
        }
    } catch (error) {
        // No participation yet, stay on home screen
        console.log('[APP] No existing participation');
    }
}


// ═══════════════════════════════════════════════════════════════
//  UI UPDATES
// ═══════════════════════════════════════════════════════════════

function updateTournamentUI(data) {
    // Title
    const titleEl = document.getElementById('tournament-title');
    if (titleEl && data.title) {
        titleEl.textContent = data.title.replace('🏆 ', '');
    }

    // Prize pool — animate counter
    state.prizePoolTarget = data.prize_pool || 0;
    animateCounter('prize-pool', state.prizePoolTarget);

    // Participants
    const participantsEl = document.getElementById('participants-count');
    if (participantsEl) {
        participantsEl.textContent = data.paid_count || 0;
    }

    // Base amount
    const baseEl = document.getElementById('base-amount');
    if (baseEl) {
        baseEl.textContent = formatNumber(data.base_amount || 50000);
    }

    // Prize bar
    const barFill = document.getElementById('prize-bar-fill');
    if (barFill) {
        const maxPool = (data.base_amount || 50000) * 100 * (data.prize_multiplier || 0.7);
        const pct = maxPool > 0 ? Math.min((data.prize_pool || 0) / maxPool * 100, 100) : 5;
        setTimeout(() => {
            barFill.style.width = Math.max(pct, 3) + '%';
        }, 500);
    }
}


function updatePaymentUI(data) {
    const amountEl = document.getElementById('payment-amount');
    if (amountEl) {
        amountEl.textContent = formatNumber(data.payment_amount);
    }

    const cardEl = document.getElementById('card-number');
    if (cardEl) {
        cardEl.textContent = data.card_number || '8600 1234 5678 9012';
    }

    const holderEl = document.getElementById('card-holder');
    if (holderEl) {
        holderEl.textContent = data.card_holder || 'JOHN DOE';
    }
}


function updateSuccessUI(data) {
    const ticketEl = document.getElementById('ticket-number');
    if (ticketEl) {
        ticketEl.textContent = data.ticket_number || 'T1-0001';
    }

    const tournamentEl = document.getElementById('success-tournament');
    if (tournamentEl) {
        tournamentEl.textContent = state.tournament?.title?.replace('🏆 ', '') || 'Главный Турнир';
    }

    const prizeEl = document.getElementById('success-prize');
    if (prizeEl) {
        const pool = data.prize_pool || state.tournament?.prize_pool || 0;
        prizeEl.textContent = formatNumber(pool) + ' сум';
    }

    const participantsEl = document.getElementById('success-participants');
    if (participantsEl) {
        participantsEl.textContent = data.paid_count || state.tournament?.paid_count || 0;
    }

    // Start confetti
    setTimeout(() => startConfetti(), 300);
}


// ═══════════════════════════════════════════════════════════════
//  ACTIONS
// ═══════════════════════════════════════════════════════════════

async function joinTournament() {
    const btn = document.getElementById('btn-join');
    if (btn) btn.disabled = true;

    TG.haptic('impact');
    showLoading(true);

    try {
        const data = await API.joinTournament();
        state.participation = data;

        console.log('[APP] Joined:', data);

        if (data.status === 'paid') {
            showScreen('success');
            updateSuccessUI(data);
            TG.haptic('success');
        } else {
            showScreen('payment');
            updatePaymentUI(data);
            startPolling();
        }
    } catch (error) {
        console.error('[APP] Join error:', error);
        showToast('❌ Ошибка: ' + (error.message || 'Попробуйте снова'));
        TG.haptic('error');
    }

    showLoading(false);
    if (btn) btn.disabled = false;
}


function copyAmount() {
    const amountEl = document.getElementById('payment-amount');
    if (!amountEl) return;

    const amount = amountEl.textContent.replace(/\s/g, '');
    copyToClipboard(amount);

    const btn = document.getElementById('btn-copy-amount');
    if (btn) {
        btn.classList.add('copied');
        btn.querySelector('.copy-text').textContent = 'Скопировано ✓';
        TG.haptic('light');
        setTimeout(() => {
            btn.classList.remove('copied');
            btn.querySelector('.copy-text').textContent = 'Скопировать сумму';
        }, 2000);
    }
}


function copyCard() {
    const cardEl = document.getElementById('card-number');
    if (!cardEl) return;

    const card = cardEl.textContent.replace(/\s/g, '');
    copyToClipboard(card);
    showToast('📋 Номер карты скопирован');
    TG.haptic('light');
}


function closeApp() {
    TG.close();
}


// ═══════════════════════════════════════════════════════════════
//  POLLING
// ═══════════════════════════════════════════════════════════════

function startPolling() {
    if (state.pollingInterval) return;

    console.log('[APP] Starting payment polling');

    state.pollingInterval = setInterval(async () => {
        try {
            const userId = TG.getUserId();
            const data = await API.checkPaymentStatus(userId);

            if (data.status === 'paid') {
                stopPolling();
                state.participation = { ...state.participation, ...data };

                TG.haptic('success');

                // Reload tournament for updated prize pool
                await loadTournament();

                showScreen('success');
                updateSuccessUI(data);
            }
        } catch (error) {
            console.warn('[APP] Poll error:', error);
        }
    }, 3000);
}


function stopPolling() {
    if (state.pollingInterval) {
        clearInterval(state.pollingInterval);
        state.pollingInterval = null;
        console.log('[APP] Polling stopped');
    }
}


// ═══════════════════════════════════════════════════════════════
//  SCREEN MANAGEMENT
// ═══════════════════════════════════════════════════════════════

function showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const screen = document.getElementById(`screen-${name}`);
    if (screen) {
        screen.classList.add('active');
        state.currentScreen = name;

        // Re-trigger animations
        screen.querySelectorAll('.fade-in').forEach(el => {
            el.style.animation = 'none';
            el.offsetHeight; // trigger reflow
            el.style.animation = '';
        });
    }
}


// ═══════════════════════════════════════════════════════════════
//  UTILITIES
// ═══════════════════════════════════════════════════════════════

function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}


function animateCounter(elementId, target) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const duration = 1500;
    const start = state.prizePoolCurrent;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(start + (target - start) * eased);

        el.textContent = formatNumber(current);
        state.prizePoolCurrent = current;

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}


function showLoading(show) {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.classList.toggle('hidden', !show);
    }
}


function showToast(text, duration = 3000) {
    const toast = document.getElementById('toast');
    const toastText = document.getElementById('toast-text');
    if (!toast || !toastText) return;

    toastText.textContent = text;
    toast.classList.remove('hidden');

    // Force reflow for animation
    toast.offsetHeight;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.classList.add('hidden'), 400);
    }, duration);
}


function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(err => {
            fallbackCopy(text);
        });
    } else {
        fallbackCopy(text);
    }
}


function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
    } catch (err) {
        console.error('Copy failed:', err);
    }
    document.body.removeChild(textarea);
}


// ═══════════════════════════════════════════════════════════════
//  CONFETTI ANIMATION
// ═══════════════════════════════════════════════════════════════

function startConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = [
        '#fbbf24', '#06d6a0', '#3b82f6', '#8b5cf6',
        '#ef4444', '#22c55e', '#f59e0b', '#ec4899'
    ];

    const confettiPieces = [];
    const TOTAL = 120;

    for (let i = 0; i < TOTAL; i++) {
        confettiPieces.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            w: Math.random() * 10 + 5,
            h: Math.random() * 6 + 3,
            color: colors[Math.floor(Math.random() * colors.length)],
            vx: (Math.random() - 0.5) * 4,
            vy: Math.random() * 3 + 2,
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 10,
            opacity: 1,
        });
    }

    let frame = 0;
    const maxFrames = 200;

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        confettiPieces.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.05; // gravity
            p.rotation += p.rotationSpeed;

            // Fade out near end
            if (frame > maxFrames * 0.7) {
                p.opacity -= 0.02;
                if (p.opacity < 0) p.opacity = 0;
            }

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = p.opacity;
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        });

        frame++;
        if (frame < maxFrames) {
            requestAnimationFrame(animate);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }

    animate();
}


// Handle window resize for confetti canvas
window.addEventListener('resize', () => {
    const canvas = document.getElementById('confetti-canvas');
    if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
});
