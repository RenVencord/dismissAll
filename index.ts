import definePlugin from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { FluxDispatcher, SelectedChannelStore } from "@webpack/common";

const MessageStore = findByPropsLazy("getMessages", "getMessage");

const SELECTOR = "[class*=ephemeralMessage_] a[role='link']";

export default definePlugin({
    name: "DismissAllEphemeral",
    description: "Shift-click 'Dismiss message' to dismiss all ephemeral messages in the current channel",
    authors: [{ name: "ren", id: 163734654040539136n }],

    _listeners: {} as Record<string, (e: any) => void>,

    _setDismissText(all: boolean) {
        document.querySelectorAll<HTMLElement>(SELECTOR).forEach(el => {
            el.textContent = all ? "Dismiss all messages" : "Dismiss message";
        });
    },

    start() {
        this._listeners.click = (e: MouseEvent) => {
            if (!e.shiftKey) return;
            const target = e.target as HTMLElement;
            if (target.tagName !== "A" || target.getAttribute("role") !== "link") return;
            if (!target.closest("[class*=ephemeralMessage_]")) return;

            e.stopImmediatePropagation();
            e.preventDefault();

            const channelId = SelectedChannelStore.getChannelId();
            if (!channelId) return;

            const all: any[] = MessageStore.getMessages(channelId)?._array ?? [];
            for (const msg of all) {
                if (msg?.flags & 64)
                    FluxDispatcher.dispatch({ type: "MESSAGE_DELETE", id: msg.id, channelId });
            }
        };

        this._listeners.keydown = (e: KeyboardEvent) => {
            if (e.key === "Shift") this._setDismissText(true);
        };

        this._listeners.keyup = (e: KeyboardEvent) => {
            if (e.key === "Shift") this._setDismissText(false);
        };

        // Restore if window loses focus while shift is held
        this._listeners.blur = () => this._setDismissText(false);

        document.addEventListener("click", this._listeners.click, true);
        document.addEventListener("keydown", this._listeners.keydown);
        document.addEventListener("keyup", this._listeners.keyup);
        window.addEventListener("blur", this._listeners.blur);
    },

    stop() {
        document.removeEventListener("click", this._listeners.click, true);
        document.removeEventListener("keydown", this._listeners.keydown);
        document.removeEventListener("keyup", this._listeners.keyup);
        window.removeEventListener("blur", this._listeners.blur);
        this._setDismissText(false);
        this._listeners = {};
    },
});