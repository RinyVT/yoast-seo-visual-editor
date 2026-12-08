import Client from "@typo3/backend/storage/client.js";
export const WIDTH_PROPERTY = "--yoast-visual-editor-width";
const WIDTH_KEY = "yoast-seo-visual-editor.width";
const DEFAULT_WIDTH = 400;
const MIN_WIDTH = 320;
const MAX_WIDTH_RATIO = 0.6;
const KEYBOARD_STEP = 16;
// The width is stored on the handle's aria-valuenow and applied as a CSS property
export default function initializeResize(handle) {
    const width = () => Number(handle.getAttribute("aria-valuenow"));
    const save = () => Client.set(WIDTH_KEY, String(width()));
    const apply = (value) => {
        const maxWidth = Math.max(MIN_WIDTH, Math.round(window.innerWidth * MAX_WIDTH_RATIO));
        const clamped = Math.round(Math.min(Math.max(value, MIN_WIDTH), maxWidth));
        document.documentElement.style.setProperty(WIDTH_PROPERTY, clamped + "px");
        handle.setAttribute("aria-valuenow", String(clamped));
        handle.setAttribute("aria-valuemin", String(MIN_WIDTH));
        handle.setAttribute("aria-valuemax", String(maxWidth));
    };
    let startX = 0;
    let startWidth = 0;
    const move = (event) => apply(startWidth + startX - event.clientX);
    const stop = () => {
        handle.removeEventListener("pointermove", move);
        document.body.classList.remove("yoast-visual-editor-resizing");
        save();
    };
    handle.addEventListener("pointerdown", (event) => {
        if (event.button !== 0)
            return;
        event.preventDefault();
        startX = event.clientX;
        startWidth = width();
        handle.setPointerCapture(event.pointerId);
        handle.addEventListener("pointermove", move);
        // Follows pointerup as well as pointercancel
        handle.addEventListener("lostpointercapture", stop, { once: true });
        document.body.classList.add("yoast-visual-editor-resizing");
    });
    handle.addEventListener("keydown", (event) => {
        const step = { ArrowLeft: KEYBOARD_STEP, ArrowRight: -KEYBOARD_STEP }[event.key];
        if (step === undefined)
            return;
        event.preventDefault();
        apply(width() + step);
        save();
    });
    handle.addEventListener("dblclick", () => {
        Client.unset(WIDTH_KEY);
        apply(DEFAULT_WIDTH);
    });
    window.addEventListener("resize", () => apply(width()));
    apply(Number(Client.get(WIDTH_KEY)) || DEFAULT_WIDTH);
}
