
/* ==========================================
   SLEEPMETRICS — AUTHENTICATION
   REGISTRATION
========================================== */

document.addEventListener('DOMContentLoaded', () => {

    const registerForm = document.getElementById('registerForm');

    // Динамический год
    const authYear = document.getElementById('authYear');

    if (authYear) {
        authYear.textContent = new Date().getFullYear();
    }

    // Если мы не на странице регистрации — завершаем
    if (!registerForm) return;


    // ELEMENTS

    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');

    const errorMessage = document.getElementById('registerError');
    const successMessage = document.getElementById('registerSuccess');

    const submitButton = document.getElementById('registerSubmit');

    const strengthContainer = document.querySelector('.password-strength');
    const strengthText = document.getElementById('passwordStrengthText');


    // API

    const API_URL = 'http://localhost:3000/api/register';


    // MESSAGE HANDLING

    function showError(message) {

        errorMessage.textContent = message;
        errorMessage.hidden = false;

        successMessage.hidden = true;

    }

    function showSuccess(message) {

        successMessage.textContent = message;
        successMessage.hidden = false;

        errorMessage.hidden = true;

    }

    function clearMessages() {

        errorMessage.hidden = true;
        successMessage.hidden = true;

    }


    // SHOW / HIDE PASSWORD

    document.querySelectorAll('[data-password-toggle]').forEach(button => {

        button.addEventListener('click', () => {

            const inputId = button.dataset.passwordToggle;
            const input = document.getElementById(inputId);

            if (!input) return;

            const isPassword = input.type === 'password';

            input.type = isPassword ? 'text' : 'password';

            button.textContent = isPassword ? 'Сховати' : 'Показати';

            button.setAttribute(
                'aria-label',
                isPassword ? 'Сховати пароль' : 'Показати пароль'
            );

        });

    });


    // PASSWORD STRENGTH

    function checkPasswordStrength(password) {

        if (!password) {

            return {
                score: 0,
                label: 'Надійність пароля'
            };

        }

        let score = 0;

        if (password.length >= 6) score++;
        if (password.length >= 10) score++;
        if (/[A-ZА-Я]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^a-zA-Zа-яА-Я0-9]/.test(password)) score++;

        if (password.length < 6) {
            return {
                score: 1,
                label: 'Занадто короткий'
            };
        }

        if (score <= 2) {
            return {
                score: 1,
                label: 'Слабкий пароль'
            };
        }

        if (score === 3) {
            return {
                score: 2,
                label: 'Середній пароль'
            };
        }

        if (score === 4) {
            return {
                score: 3,
                label: 'Хороший пароль'
            };
        }

        return {
            score: 4,
            label: 'Надійний пароль'
        };

    }


    function updatePasswordStrength() {

        const password = passwordInput.value;

        const result = checkPasswordStrength(password);

        strengthContainer.className = 'password-strength';

        if (password.length > 0) {

            if (result.score === 1) {
                strengthContainer.classList.add('weak');
            }

            if (result.score === 2) {
                strengthContainer.classList.add('medium');
            }

            if (result.score === 3) {
                strengthContainer.classList.add('good');
            }

            if (result.score === 4) {
                strengthContainer.classList.add('strong');
            }

        }

        strengthText.textContent = result.label;

    }


    passwordInput.addEventListener('input', () => {

        updatePasswordStrength();

        clearMessages();

    });


    // CLEAR ERRORS WHILE TYPING

    emailInput.addEventListener('input', clearMessages);
    confirmPasswordInput.addEventListener('input', clearMessages);


    // FORM SUBMISSION

    registerForm.addEventListener('submit', async (event) => {

        event.preventDefault();

        clearMessages();

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;


        // EMAIL VALIDATION

        if (!email || !emailInput.checkValidity()) {

            showError('Введіть коректну адресу електронної пошти.');

            emailInput.focus();

            return;

        }


        // PASSWORD LENGTH

        if (password.length < 6) {

            showError('Пароль повинен містити щонайменше 6 символів.');

            passwordInput.focus();

            return;

        }


        // PASSWORD CONFIRMATION

        if (password !== confirmPassword) {

            showError('Паролі не збігаються. Перевірте введені дані.');

            confirmPasswordInput.focus();

            return;

        }


        // PREVENT MULTIPLE SUBMISSIONS

        submitButton.disabled = true;

        const submitText = submitButton.querySelector('span:first-child');

        submitText.textContent = 'Створення акаунту...';


        try {

            // SEND DATA TO BACKEND

            const response = await fetch(API_URL, {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    email,
                    password
                })

            });


            // RESPONSE

            const result = await response.json().catch(() => ({}));


            if (!response.ok || result.success === false) {

                throw new Error(
                    result.message || 'Не вдалося створити акаунт. Спробуйте ще раз.'
                );

            }


            // SUCCESS

            showSuccess(
                result.message || 'Реєстрація успішна! Перенаправляємо на сторінку входу...'
            );

            registerForm.reset();

            updatePasswordStrength();


            // REDIRECT TO LOGIN

            setTimeout(() => {

                window.location.href = 'login.html';

            }, 1500);


        } catch (error) {

            console.error('Registration error:', error);

            if (error instanceof TypeError) {

                showError(
                    'Не вдалося з’єднатися із сервером. Перевірте, чи запущений Backend.'
                );

            } else {

                showError(error.message);

            }

        } finally {

            submitButton.disabled = false;

            submitText.textContent = 'Створити акаунт';

        }

    });

});
