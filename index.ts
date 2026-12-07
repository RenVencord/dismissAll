import definePlugin from "@utils/types";
import { findStoreLazy } from "@webpack";
import { MessageActions } from "@webpack/common";

const EphemeralMessageStore = findStoreLazy("EphemeralMessageStore");

// MessageFlags.Ephemeral
const EPHEMERAL_FLAG = 64;
// Discord's isEphemeral check also excludes this message type
const IN_GAME_MESSAGE_NUX = 51;

function isDismissableEphemeral(message: any): boolean {
    return ((message?.flags ?? 0) & EPHEMERAL_FLAG) !== 0 && message.type !== IN_GAME_MESSAGE_NUX;
}

function getEphemeralMessage(el: HTMLElement): any {
    const fiberKey = Object.keys(el).find(k => k.startsWith("__reactFiber$"));
    if (!fiberKey) return null;
    let fiber: any = (el as any)[fiberKey];
    for (let depth = 0; fiber != null && depth < 20; depth++, fiber = fiber.return) {
        const { message, onDeleteMessage } = fiber?.memoizedProps ?? {};
        if (isDismissableEphemeral(message) && typeof onDeleteMessage === "function")
            return message;
    }
    return null;
}

function dismissAll(channelId: string) {
    for (const message of EphemeralMessageStore.getMessages(channelId)) {
        if (isDismissableEphemeral(message))
            MessageActions.dismissAutomatedMessage(message);
    }
}

export default definePlugin({
    name: "DismissAllEphemeral",
    description: "Shift-click 'Dismiss message' to dismiss all ephemeral messages in the current channel",
    authors: [{ name: "ren", id: 163734654040539136n }],

    _listeners: {} as Record<string, any>,

    _setDismissText(all: boolean) {
        document.querySelectorAll<HTMLElement>("a[role='link']").forEach(el => {
            if (getEphemeralMessage(el))
                el.textContent = all ? "Dismiss all messages" : "Dismiss message";
        });
    },

    start() {
        this._listeners.click = (e: MouseEvent) => {
            if (!e.shiftKey) return;
            const target = (e.target as HTMLElement).closest("a[role='link']") as HTMLElement | null;
            if (!target) return;
            const message = getEphemeralMessage(target);
            if (!message) return;

            e.stopImmediatePropagation();
            e.preventDefault();

            dismissAll(message.channel_id);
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
