import definePlugin from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { FluxDispatcher, SelectedChannelStore } from "@webpack/common";

const MessageStore = findByPropsLazy("getMessages", "getMessage");

export default definePlugin({
    name: "DismissAllEphemeral",
    description: "Shift-click 'Dismiss message' to dismiss all ephemeral messages in the current channel",
    authors: [{ name: "ren", id: 163734654040539136n }],

    _listener: null as ((e: MouseEvent) => void) | null,

    start() {
        this._listener = (e: MouseEvent) => {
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
        document.addEventListener("click", this._listener, true);
    },

    stop() {
        if (this._listener) {
            document.removeEventListener("click", this._listener, true);
            this._listener = null;
        }
    },
});