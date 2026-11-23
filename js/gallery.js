const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const closeBtn = document.getElementById('lightbox-close');

document.querySelectorAll('.gallery-item img').forEach(img => {
		img.addEventListener('click', () => {
				lightboxImg.src = img.src;
				lightboxImg.alt = img.alt;
				lightbox.classList.add('active');
		});
});

function closeLightbox() { lightbox.classList.remove('active'); }
closeBtn.addEventListener('click', closeLightbox);

lightbox.addEventListener('click', (event) => {
		if (event.target === lightbox) { closeLightbox(); }
});

document.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') { closeLightbox(); }
});