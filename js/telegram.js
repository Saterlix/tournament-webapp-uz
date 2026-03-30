/**
 * Telegram WebApp SDK integration.
 * Handles initialization, theme, haptic feedback, etc.
 */

const TG = {
    webapp: null,
    user: null,
    initData: '',
    isReady: false,

    init() {
        if (window.Telegram && window.Telegram.WebApp) {
            this.webapp = window.Telegram.WebApp;
            this.webapp.ready();
            this.webapp.expand();

            this.initData = this.webapp.initData || '';
            this.user = this.webapp.initDataUnsafe?.user || null;

            // Apply Telegram theme colors
            this.applyTheme();

            this.isReady = true;
            console.log('[TG] WebApp initialized', this.user);
        } else {
            // Running outside Telegram — demo mode
            console.log('[TG] Running in browser demo mode');
            this.user = {
                id: 123456789,
                first_name: 'Demo',
                last_name: 'User',
                username: 'demo_user'
            };
            this.initData = JSON.stringify(this.user);
            this.isReady = true;
        }
    },

    applyTheme() {
        if (!this.webapp) return;

        const theme = this.webapp.themeParams;
        if (theme) {
            const root = document.documentElement;
            if (theme.bg_color) root.style.setProperty('--tg-bg', theme.bg_color);
            if (theme.text_color) root.style.setProperty('--tg-text', theme.text_color);
            if (theme.hint_color) root.style.setProperty('--tg-hint', theme.hint_color);
            if (theme.button_color) root.style.setProperty('--tg-button', theme.button_color);
        }
    },

    haptic(type = 'impact') {
        if (!this.webapp?.HapticFeedback) return;

        switch (type) {
            case 'impact':
                this.webapp.HapticFeedback.impactOccurred('medium');
                break;
            case 'success':
                this.webapp.HapticFeedback.notificationOccurred('success');
                break;
            case 'error':
                this.webapp.HapticFeedback.notificationOccurred('error');
                break;
            case 'light':
                this.webapp.HapticFeedback.impactOccurred('light');
                break;
        }
    },

    close() {
        if (this.webapp) {
            this.webapp.close();
        }
    },

    getUserId() {
        return this.user?.id || 123456789;
    },

    getUserName() {
        if (!this.user) return 'Участник';
        return this.user.first_name || this.user.username || 'Участник';
    }
};

// Initialize on load
TG.init();
