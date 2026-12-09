import { ButtonStyle, createButton } from "@utils/html";
import { SettingsDialog } from "@/modules/ui/dialog/settings-dialog";
import { RemotePlayManager } from "@/modules/remote-play-manager";
import { t } from "@utils/translation";
import { getPreferredServerRegion } from "@utils/region";
import { BxEventBus } from "@utils/bx-event-bus";
import { getGlobalPref } from "@utils/pref-utils";
import { GlobalPref } from "@/enums/pref-keys";
import { BlockFeature } from "@/enums/pref-values";

const PLAY_HOST = 'play.xbox.com';
const LEGACY_PLAY_PAGE = 'https://www.xbox.com/en-IN/play';

// Microsoft's opt-out. The "?=" is the real query shape. It clears the
// preview cookie and 302s to the old play page. Do not call window.stop()
// here: that aborts the 302 and the tab bounces forever.
const OPT_OUT_URL = 'https://play.xbox.com/migration/clear?=returnUrl=' + LEGACY_PLAY_PAGE;

export function isPlayXboxHost(): boolean {
    return window.location.hostname === PLAY_HOST;
}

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
 * Leave play.xbox.com for the old India play page. /migration/* is excluded
 * in the script header so this file does not run there and cancel the 302.
 */
export function redirectPlayXboxToLegacy(): boolean {
    const host = window.location.hostname;

    if (host === PLAY_HOST) {
        if (!window.location.pathname.startsWith('/migration')) {
            window.location.replace(OPT_OUT_URL);
        }
        return true;
    }

    if (host === 'www.xbox.com' || host === 'xbox.com') {
        blockPreviewNavigation();
    }

    return false;
}

/**
 * Fallback when play.xbox.com stays open. The old page patcher does not
 * match this app, so mount the same settings button directly.
 */
export function mountPlayXboxControls(): void {
    if (!isPlayXboxHost() || document.getElementById('bx-play-controls')) {
        return;
    }

    const settings = createButton({
        label: t('better-xcloud'),
        style: ButtonStyle.FROSTED | ButtonStyle.DROP_SHADOW | ButtonStyle.FOCUSABLE,
        onClick: () => SettingsDialog.getInstance().show(),
    });

    const remote = createButton({
        label: t('remote-play'),
        style: ButtonStyle.GHOST | ButtonStyle.FOCUSABLE,
        onClick: () => RemotePlayManager.getInstance()?.togglePopup(),
    });

    const bar = document.createElement('div');
    bar.id = 'bx-play-controls';
    bar.style.cssText = 'position:fixed;top:12px;right:16px;z-index:2147483646;display:flex;gap:8px;align-items:center;';
    if (!getGlobalPref(GlobalPref.BLOCK_FEATURES).includes(BlockFeature.REMOTE_PLAY)) {
        bar.append(remote);
    }
    bar.append(settings);
    document.documentElement.append(bar);

    BxEventBus.Script.on('xcloud.server', ({ status }) => {
        if (status !== 'ready') {
            return;
        }
        const label = settings.querySelector('span');
        if (label) {
            label.textContent = getPreferredServerRegion(true) || t('better-xcloud');
        }
    });
}
