(() => {
    const stats = (window.DND_SITE && window.DND_SITE.stats) || {};
    document.querySelectorAll('[data-stat]').forEach(block => {
        const item = stats[block.dataset.stat];
        if (!item) return;
        const value = block.querySelector('dd');
        const label = block.querySelector('dt');
        if (value) value.textContent = item.value;
        if (label) label.textContent = item.label;
    });
})();
