const PLAY_HOST = 'play.xbox.com';

// Microsoft's opt-out. The "?=" is the real query shape. It clears the
// migrationuserstate cookie and 302s to www.xbox.com/play.
const OPT_OUT_URL = 'https://play.xbox.com/migration/clear?=returnUrl=https://www.xbox.com/play';

function isPlayPreviewUrl(value: string): boolean {
    try {
        return new URL(value, window.location.href).hostname === PLAY_HOST;
    } catch {
        return false;
    }
}

function blockPreviewNavigation(): void {
    const assign = Location.prototype.assign;
    const replace = Location.prototype.replace;

    Location.prototype.assign = function(url: string | URL) {
        if (isPlayPreviewUrl(String(url))) {
            console.warn('[Better xCloud] Blocked jump to play.xbox.com');
            return;
        }
        return assign.call(this, url);
    };

    Location.prototype.replace = function(url: string | URL) {
        if (isPlayPreviewUrl(String(url))) {
            console.warn('[Better xCloud] Blocked jump to play.xbox.com');
            return;
        }
        return replace.call(this, url);
    };

    const open = window.open;
    window.open = function(url?: string | URL, target?: string, features?: string) {
        if (url && isPlayPreviewUrl(String(url))) {
            console.warn('[Better xCloud] Blocked jump to play.xbox.com');
            return null;
        }
        return open.call(window, url, target, features);
    };

    document.addEventListener('click', event => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        const link = target.closest('a');
        if (!link || !isPlayPreviewUrl(link.href)) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
    }, true);
}

/**
 * The published script only runs on xbox.com/play. play.xbox.com is the new
 * preview, and the old opt-out script matched that host including
 * /migration/clear, then called window.stop(). That aborted the 302 which
 * clears the preview cookie, so the tab bounced forever.
 *
 * Leave the preview once, and do not touch /migration/*. On the old site,
 * refuse client-side jumps back to play.xbox.com.
 */
export function leavePlayPreview(): void {
    const host = window.location.hostname;

    if (host === PLAY_HOST) {
        if (!window.location.pathname.startsWith('/migration')) {
            window.location.replace(OPT_OUT_URL);
        }
        throw new Error('[Better xCloud] Leaving the play.xbox.com preview');
    }

    if (host === 'www.xbox.com' || host === 'xbox.com') {
        blockPreviewNavigation();
    }
}
