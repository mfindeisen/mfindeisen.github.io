/**
 * Tooltip - Short messages at the top of the page
 */
export class Tooltip {
    private current: HTMLElement | undefined;

    /**
     * @param message HTML, so messages can contain an icon
     */
    show(message: string, duration = 2000) {
        // All messages share one spot, so a new one replaces the last
        this.current?.remove();

        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        tooltip.setAttribute('role', 'status');
        tooltip.style.setProperty('--tooltip-duration', `${duration}ms`);
        tooltip.innerHTML = message;
        document.body.appendChild(tooltip);
        this.current = tooltip;

        setTimeout(() => tooltip.remove(), duration);
    }
}
