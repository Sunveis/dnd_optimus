(() => {
    const API_BASE = String(window.DND_API_BASE || '').replace(/\/$/, '');
    const rubles = new Intl.NumberFormat('ru-RU');

    const PRICES = {
        weekday: {
            day: { person: 1200, table: 6000 },
            evening: { person: 1600, table: 8000 }
        },
        weekend: {
            day: { person: 1500, table: 7500 },
            evening: { person: 1900, table: 9500 }
        }
    };
    const FIRST_TIME_DISCOUNT = 0.15;

    // Контакты клуба: показываются игроку, если заявка не ушла (карточка 18.2).
    const CLUB_CONTACTS = {
        phoneText: '8 (800) 555-35-35',
        phoneHref: 'tel:88005553535',
        telegramText: '@Dnd_optimus',
        telegramHref: 'https://t.me/Dnd_optimus'
    };
    const CONTACT_EXAMPLE = '+7 900 123-45-67 или @nickname';
    const PEOPLE_MESSAGE = 'Количество человек должно быть целым числом не меньше 1';
    const SUCCESS_MESSAGE = 'Заявка принята, мы свяжемся с вами';
    const SUCCESS_CLOSE_DELAY = 2500;

    // Стили для ошибок и сообщений формы лежат здесь, чтобы не дублировать их в CSS каждой страницы.
    const formStyle = document.createElement('style');
    formStyle.textContent = [
        '.signup .field-error { margin: 0; font-size: 14px; color: #b3261e; }',
        '.signup .invalid { border-color: #b3261e !important; }',
        '.signup .form-feedback { margin-top: 8px; }',
        '.signup .form-feedback.is-error { color: #b3261e; }',
        '.signup .form-feedback.is-ok { color: #1b6e2e; font-weight: 600; }',
        '.signup .form-feedback a { color: inherit; text-decoration: underline; }'
    ].join('\n');
    document.head.appendChild(formStyle);

    async function sendJson(path, data) {
        let response;
        try {
            response = await fetch(API_BASE + path, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } catch (networkError) {
            const error = new Error('Не удалось отправить: нет связи с сервером.');
            error.kind = 'network';
            throw error;
        }
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            const isServerFault = response.status >= 500;
            const error = new Error(isServerFault
                ? 'Не удалось отправить: на сервере произошла ошибка.'
                : (result.error || 'Не удалось отправить данные. Попробуйте ещё раз.'));
            error.kind = isServerFault ? 'server' : 'rejected';
            error.field = result.field || null;
            throw error;
        }
        return result;
    }

    function setFeedback(form, message, isError = false, withContacts = false) {
        let output = form.querySelector('[data-submit-feedback]');
        if (!output) {
            output = document.createElement('p');
            output.dataset.submitFeedback = 'true';
            const button = form.querySelector('button[type="submit"]');
            if (button) button.insertAdjacentElement('afterend', output);
            else form.appendChild(output);
        }
        output.className = 'hint form-feedback' + (message ? (isError ? ' is-error' : ' is-ok') : '');
        output.setAttribute('role', isError ? 'alert' : 'status');
        output.textContent = message;

        if (message && withContacts) {
            const phone = document.createElement('a');
            phone.href = CLUB_CONTACTS.phoneHref;
            phone.textContent = CLUB_CONTACTS.phoneText;
            const telegram = document.createElement('a');
            telegram.href = CLUB_CONTACTS.telegramHref;
            telegram.target = '_blank';
            telegram.rel = 'noopener noreferrer';
            telegram.textContent = CLUB_CONTACTS.telegramText;

            output.append(
                ' Данные в форме сохранены — попробуйте отправить ещё раз или свяжитесь с нами: ',
                phone, ' или Telegram ', telegram, '.'
            );
        }
        if (message) output.scrollIntoView({ block: 'nearest' });
    }

    // Телефон (10–15 цифр, можно с +, пробелами, скобками и дефисами) или Telegram-ник вида @nickname.
    function isValidContact(value) {
        const text = String(value).trim();
        if (/^@[A-Za-z0-9_]{5,32}$/.test(text)) return true;
        if (!/^[+\d\s\-().]+$/.test(text)) return false;
        return /^\+?\d{10,15}$/.test(text.replace(/[\s\-().]/g, ''));
    }

    function fieldContainer(control) {
        return control.closest('.field') || control.closest('fieldset') || control.parentElement;
    }

    function clearFieldError(control) {
        fieldContainer(control).querySelectorAll('.field-error').forEach(note => note.remove());
        control.classList.remove('invalid');
        control.removeAttribute('aria-invalid');
    }

    function clearAllFieldErrors(form) {
        form.querySelectorAll('.field-error').forEach(note => note.remove());
        form.querySelectorAll('.invalid').forEach(control => {
            control.classList.remove('invalid');
            control.removeAttribute('aria-invalid');
        });
    }

    function showFieldError(control, message) {
        const container = fieldContainer(control);
        container.querySelectorAll('.field-error').forEach(note => note.remove());
        const note = document.createElement('span');
        note.className = 'field-error';
        note.setAttribute('role', 'alert');
        note.textContent = message;
        container.appendChild(note);
        if (control.type !== 'radio') {
            control.classList.add('invalid');
            control.setAttribute('aria-invalid', 'true');
        }
    }

    // Проверка формы записи (карточки 17.1–17.4). Возвращает список ошибок в порядке полей на странице.
    function validateSignupForm(form) {
        const problems = [];
        const add = (control, message) => { if (control) problems.push({ control, message }); };
        const textOf = control => (control ? String(control.value).trim() : '');
        const companyInput = form.querySelector('[name="company"]');
        const isEvent = Boolean(companyInput);

        if (isEvent && !textOf(companyInput)) add(companyInput, 'Укажите название компании');

        const nameInput = form.elements.name;
        if (!textOf(nameInput)) add(nameInput, isEvent ? 'Укажите контактное лицо' : 'Укажите имя или ник');

        const contactInput = form.elements.contact;
        if (!textOf(contactInput)) {
            add(contactInput, 'Укажите Telegram или телефон. Пример: ' + CONTACT_EXAMPLE);
        } else if (!isValidContact(contactInput.value)) {
            add(contactInput, 'Неверный формат контакта. Пример: ' + CONTACT_EXAMPLE);
        }

        const peopleInput = form.elements.people;
        const isAlone = form.elements.typerecord?.value === 'ialone';
        if (peopleInput && !isAlone) {
            const raw = textOf(peopleInput);
            if (peopleInput.validity && peopleInput.validity.badInput) {
                add(peopleInput, PEOPLE_MESSAGE);
            } else if (!raw) {
                // На форме события число участников необязательно.
                if (!isEvent) add(peopleInput, 'Укажите количество человек');
            } else if (!/^\d+$/.test(raw) || Number(raw) < 1) {
                add(peopleInput, PEOPLE_MESSAGE);
            } else if (peopleInput.max && Number(raw) > Number(peopleInput.max)) {
                add(peopleInput, 'Количество человек — не больше ' + peopleInput.max);
            }
        }

        const dateInput = form.elements.date;
        if (dateInput) {
            if (!dateInput.value) {
                if (!isEvent) add(dateInput, 'Выберите дату игры');
            } else if (dateInput.min && dateInput.value < dateInput.min) {
                add(dateInput, 'Дата не может быть в прошлом');
            }
        }

        if (form.elements.format && !form.elements.format.value) {
            add(form.querySelector('input[name="format"]'), 'Выберите формат: день или вечер');
        }

        return problems.sort((a, b) =>
            a.control.compareDocumentPosition(b.control) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    }

    function openCloseDialog(dialog) {
        if (!dialog) return;
        dialog.querySelectorAll('.close_signup_form').forEach(button => {
            button.addEventListener('click', () => dialog.close());
        });
        dialog.addEventListener('click', event => {
            if (event.target === dialog) dialog.close();
        });
    }

    // Форма записи на игру / аренду / событие.
    const signupDialog = document.getElementById('signup');
    if (signupDialog) {
        const form = signupDialog.querySelector('form');
        const submitButton = form?.querySelector('button[type="submit"]');
        const peopleInput = form?.elements.people;
        const companyOption = form?.querySelector('#company');
        const standardOption = form?.querySelector('input[name="typerecord"][value="standard"]');
        const aloneOption = form?.querySelector('input[name="typerecord"][value="ialone"]');
        const totalOutput = form?.querySelector('.itog');

        // Дата игры не может быть раньше сегодняшней
        function updateMinDate() {
            const dateInput = form?.elements.date;
            if (!dateInput) return;
            const now = new Date();
            const pad = n => String(n).padStart(2, '0');
            dateInput.min = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
        }
        updateMinDate();

        document.querySelectorAll('[data-open-signup]').forEach(button => {
            button.addEventListener('click', () => {
                updateMinDate();
                signupDialog.showModal();
            });
        });
        openCloseDialog(signupDialog);

        function calcPrice() {
            // На странице «Стоимость» другая форма — это заявка на событие.
            if (!form?.elements.typerecord || !form.elements.format || !form.elements.date || !totalOutput) {
                return null;
            }
            const type = form.elements.typerecord.value;
            const format = form.elements.format.value;
            const dateValue = form.elements.date.value;
            if (!format || !dateValue) return null;

            const weekday = new Date(dateValue + 'T00:00:00').getDay();
            const season = weekday >= 1 && weekday <= 4 ? 'weekday' : 'weekend';
            const price = PRICES[season][format];
            let total;

            if (type === 'yourowncompany') {
                total = price.table;
            } else {
                const count = type === 'ialone' ? 1 : Number(form.elements.people.value);
                if (!count || count < 1) return null;
                total = price.person * count;
            }
            if (form.elements.first_time?.checked) {
                total = Math.round(total * (1 - FIRST_TIME_DISCOUNT));
            }
            return total;
        }

        function updatePrice() {
            if (!totalOutput) return;
            const total = calcPrice();
            totalOutput.textContent = total === null
                ? 'Выберите дату и формат'
                : rubles.format(total) + ' ₽';
        }

        function syncCompany() {
            if (!peopleInput || !companyOption) return;
            const enough = Number(peopleInput.value) >= 5;
            companyOption.disabled = !enough;
            if (!enough && companyOption.checked && standardOption) standardOption.checked = true;
            updatePrice();
        }

        if (peopleInput && form.elements.typerecord) {
            peopleInput.addEventListener('input', syncCompany);
            // «change» у радиокнопки срабатывает только на той, что стала выбранной,
            // поэтому слушаем все варианты типа записи, а не только «Я один(а)».
            let peopleBeforeAlone = peopleInput.value;
            form.querySelectorAll('input[name="typerecord"]').forEach(option => {
                option.addEventListener('change', () => {
                    if (aloneOption?.checked) {
                        if (!peopleInput.disabled) peopleBeforeAlone = peopleInput.value;
                        peopleInput.value = 1;
                        peopleInput.disabled = true;
                    } else if (peopleInput.disabled) {
                        peopleInput.disabled = false;
                        peopleInput.value = peopleBeforeAlone && Number(peopleBeforeAlone) > 1 ? peopleBeforeAlone : 2;
                    }
                    clearFieldError(peopleInput);
                    syncCompany();
                });
            });
            form.addEventListener('input', updatePrice);
            form.addEventListener('change', updatePrice);
            syncCompany();
        }

        if (form && submitButton) {
            // Проверку делаем сами (с сообщениями под полями), встроенные всплывающие подсказки браузера отключаем.
            form.noValidate = true;
            const submitLabel = submitButton.textContent;
            let submitting = false;   // защита от повторной отправки (карточка 16.3)
            let submitted = false;
            let closeTimer = null;

            function resetForm() {
                window.clearTimeout(closeTimer);
                closeTimer = null;
                form.reset();
                clearAllFieldErrors(form);
                setFeedback(form, '');
                submitButton.disabled = false;
                submitButton.textContent = submitLabel;
                if (peopleInput) peopleInput.disabled = false;
                submitting = false;
                submitted = false;
                syncCompany();
                updatePrice();
            }

            // После успешной отправки форма очищается, когда окно закрыто (самим таймером, крестиком или Esc).
            signupDialog.addEventListener('close', () => {
                if (submitted) resetForm();
            });

            form.addEventListener('input', event => clearFieldError(event.target));
            form.addEventListener('change', event => clearFieldError(event.target));

            form.addEventListener('submit', async event => {
                event.preventDefault();
                if (submitting) return;

                clearAllFieldErrors(form);
                setFeedback(form, '');
                const problems = validateSignupForm(form);
                if (problems.length) {
                    problems.forEach(problem => showFieldError(problem.control, problem.message));
                    problems[0].control.focus();
                    return;
                }

                submitting = true;
                submitButton.disabled = true;
                submitButton.textContent = 'Отправляем...';

                const data = Object.fromEntries(new FormData(form).entries());
                const eventForm = Boolean(form.querySelector('[name="company"]'));
                data.type = eventForm
                    ? 'Событие'
                    : ({ standard: 'Обычная', ialone: 'Одиночная', yourowncompany: 'Компания' }[data.typerecord] || 'Обычная');
                data.name = String(data.name || '').trim();
                data.contact = String(data.contact || '').trim();
                const rawPeople = String(data.people ?? '').trim();
                if (data.typerecord === 'ialone') data.people = 1;
                else if (rawPeople === '') delete data.people;   // на форме события поле необязательное
                else data.people = Number(rawPeople);
                data.first_time = Boolean(form.elements.first_time?.checked);
                data.source = window.location.pathname;

                try {
                    await sendJson('/api/requests', data);
                } catch (error) {
                    // Введённые данные остаются в форме (карточка 18.3).
                    submitting = false;
                    submitButton.disabled = false;
                    submitButton.textContent = submitLabel;
                    if (error.kind === 'rejected') {
                        const control = error.field && form.querySelector('[name="' + error.field + '"]');
                        if (control) {
                            showFieldError(control, error.message);
                            control.focus();
                        } else {
                            setFeedback(form, error.message, true);
                        }
                    } else {
                        setFeedback(form, error.message, true, true);
                    }
                    return;
                }

                submitted = true;
                submitButton.textContent = 'Отправлено ✓';
                setFeedback(form, SUCCESS_MESSAGE);
                if (signupDialog.open) {
                    closeTimer = window.setTimeout(() => signupDialog.close(), SUCCESS_CLOSE_DELAY);
                } else {
                    resetForm();
                }
            });
        }
    }

    // Форма «Задать вопрос» присутствует на главной странице.
    const questionDialog = document.getElementById('Askaquestion_Window');
    if (questionDialog) {
        const form = questionDialog.querySelector('form');
        const submitButton = form?.querySelector('button[type="submit"]');
        const questionInput = form?.querySelector('textarea[name="question"]');
        const questionHint = form?.querySelector('.question_hint');

        document.querySelectorAll('.Askaquestion').forEach(button => {
            button.addEventListener('click', () => questionDialog.showModal());
        });
        openCloseDialog(questionDialog);

        questionInput?.addEventListener('input', () => {
            if (questionInput.value.trim().length >= 5 && questionHint) questionHint.hidden = true;
        });

        form?.addEventListener('submit', async event => {
            event.preventDefault();
            if (!form.reportValidity()) return;
            const questionText = questionInput?.value.trim() || '';
            if (questionText.length < 5) {
                if (questionHint) questionHint.hidden = false;
                questionInput?.focus();
                return;
            }

            const data = Object.fromEntries(new FormData(form).entries());
            data.question = questionText;
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = 'Отправляем...';
            }
            setFeedback(form, '');
            try {
                await sendJson('/api/questions', data);
                setFeedback(form, 'Вопрос отправлен! Спасибо.');
                if (submitButton) submitButton.textContent = 'Отправлено ✓';
                window.setTimeout(() => {
                    questionDialog.close();
                    form.reset();
                    if (questionHint) questionHint.hidden = true;
                    if (submitButton) {
                        submitButton.disabled = false;
                        submitButton.textContent = 'Отправить';
                    }
                }, 1100);
            } catch (error) {
                setFeedback(form, error.message, true);
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = 'Отправить';
                }
            }
        });
    }
})();
