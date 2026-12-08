// Адрес показывается текстом, если карта не загрузилась (карточка 12.3).
const MAP_ADDRESS = 'г. Краснодар, улица Красная, 176лит5/2';

function showMapFallback() {
    const box = document.getElementById("map");
    if (!box || box.querySelector(".map-fallback")) return;
    box.textContent = "";
    const note = document.createElement("p");
    note.className = "map-fallback";
    note.textContent = "Карта не загрузилась. Мы находимся по адресу: " + MAP_ADDRESS;
    box.appendChild(note);
}

if (typeof ymaps === "undefined") {
    // скрипт Яндекс.Карт не загрузился (нет интернета, блокировка и т.п.)
    showMapFallback();
} else {
    ymaps.ready(init, showMapFallback);
}

function init() {
    try {
        let myMap = new ymaps.Map("map", {
            center: [45.046163, 38.981726],
            zoom: 16,
            controls: [],
            suppressMapOpenBlock: true
        });

        let myPlacemark = new ymaps.Placemark(
            [45.046163, 38.981726], { balloonContent: "Красная ул., 176, Краснодар" }
        );

        myMap.geoObjects.add(myPlacemark);
    } catch (error) {
        showMapFallback();
    }
}
