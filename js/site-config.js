/*
 * Настройки сайта клуба.
 * Ключевые показатели с главной страницы (карточка 3 бэклога) меняются здесь,
 * в вёрстке main.html их нет: скрипт js/stats.js подставляет значения на страницу.
 */
window.DND_SITE = window.DND_SITE || {};
window.DND_SITE.stats = {
    duration: { value: '5 часов', label: 'Длительность игры' },
    group:    { value: '4-6',     label: 'игроков в группе' },
    studio:   { value: '80 м²',   label: 'Площадь студии' }
};
