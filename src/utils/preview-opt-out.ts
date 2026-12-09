import { ButtonStyle, createButton } from "@utils/html";
import { SettingsDialog } from "@/modules/ui/dialog/settings-dialog";
import { RemotePlayManager } from "@/modules/remote-play-manager";
import { t } from "@utils/translation";
import { getPreferredServerRegion } from "@utils/region";
import { BxEventBus } from "@utils/bx-event-bus";
import { getGlobalPref } from "@utils/pref-utils";
import { GlobalPref } from "@/enums/pref-keys";
import { BlockFeature } from "@/enums/pref-values";

export function isPlayXboxHost(): boolean {
    return window.location.hostname === 'play.xbox.com';
}

/**
 * play.xbox.com is the site in the screenshot. Do not send it back to
 * xbox.com/play. The old page patcher does not match this app, so mount
 * the same settings button directly.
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
