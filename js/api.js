/**
 * API client for communicating with the FastAPI backend.
 */

const API = {
    // Vercel deployment connects to our local backend via Localtunnel
    baseUrl: 'https://thick-clubs-train.loca.lt',

    /**
     * Make an API request with Telegram initData auth header.
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            'X-Telegram-Init-Data': TG.initData || '',
            'Bypass-Tunnel-Reminder': 'true',
            ...options.headers,
        };

        try {
            const response = await fetch(url, {
                ...options,
                headers,
            });

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                throw new Error(err.detail || `HTTP ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error(`[API] ${endpoint}:`, error);
            throw error;
        }
    },

    /**
     * Get active tournament info with prize pool.
     */
    async getActiveTournament() {
        return this.request('/api/tournament/active');
    },

    /**
     * Join the active tournament. Returns payment amount and card info.
     */
    async joinTournament() {
        return this.request('/api/tournament/join', { method: 'POST' });
    },

    /**
     * Check payment status for the current user.
     */
    async checkPaymentStatus(telegramId) {
        return this.request(`/api/payments/check/${telegramId}`);
    },

    /**
     * Get user's tournament participation status.
     */
    async getUserStatus(telegramId) {
        return this.request(`/api/tournament/status/${telegramId}`);
    },

    /**
     * Health check.
     */
    async healthCheck() {
        return this.request('/api/health');
    }
};
