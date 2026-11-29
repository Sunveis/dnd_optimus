
function setDiscount(percent) {
    const paragraphs = document.querySelectorAll('.price p');

    paragraphs.forEach(p => {
        const li = p.closest('li');
        if (!p.dataset.originalPrice) {
            p.dataset.originalPrice = p.textContent.replace(/[^\d]/g, '');
        }
        const currentNumber = Number(p.dataset.originalPrice);
        if (!currentNumber || isNaN(currentNumber)) {
            li.style.display = 'none';
            return;
        }
        li.style.display = 'flex';
        const newPrice = currentNumber * (1 - percent / 100);
        p.textContent = Math.round(newPrice).toLocaleString('ru-RU') + ' ₽';
    });
}

document.addEventListener('DOMContentLoaded', function () {
    setDiscount(0);
});


const dialog = document.getElementById('signup');
const form = dialog.querySelector('form');

const closeBtn = dialog.querySelector('.close_signup_form');
const people = document.getElementById('people');


document.querySelectorAll('[data-open-signup]').forEach((btn) => {
	btn.addEventListener('click', () => dialog.showModal());
});

closeBtn.addEventListener('click', () => dialog.close());

dialog.addEventListener('click', (e) => {
	if (e.target === dialog) dialog.close();
});

const price = 15000;
const priceText = price != null && price !== '' ? `от ${price} ₽` : 'Цена по запросу';
document.querySelector('.event-price').textContent = priceText;