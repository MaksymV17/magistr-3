
document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");

    const showPasswordBtn = document.getElementById("showPasswordBtn");
    const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");

    const messageBox = document.getElementById("loginMessage");
    const submitButton = document.getElementById("loginSubmit");


    // Показать / скрыть пароль

    showPasswordBtn.addEventListener("click", () => {

        const isPassword = passwordInput.type === "password";

        passwordInput.type = isPassword ? "text" : "password";

        showPasswordBtn.textContent = isPassword
            ? "Сховати"
            : "Показати";

    });


    // Показать сообщение

    function showMessage(message, type = "error") {

        messageBox.textContent = message;

        messageBox.className = `login-message ${type}`;

        messageBox.hidden = false;

    }


    // Кнопка восстановления пароля

    forgotPasswordBtn.addEventListener("click", () => {

        showMessage(
            "Функція відновлення пароля буде доступна найближчим часом.",
            "info"
        );

    });


    // Авторизация

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;

        if (!email || !password) {

            showMessage("Заповніть усі поля.");

            return;

        }

        messageBox.hidden = true;

        submitButton.disabled = true;

        submitButton.querySelector("span").textContent = "Виконуємо вхід...";


        try {

            const response = await fetch("/api/login", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email,
                    password
                })

            });


            const data = await response.json();


            if (!response.ok || !data.success) {

                showMessage(
                    data.message || "Невірна електронна пошта або пароль."
                );

                return;

            }


            // Зберігаємо дані користувача для інтерфейсу

            if (data.user) {

                sessionStorage.setItem(
                    "sleepMetricsUser",
                    JSON.stringify(data.user)
                );

            }


            showMessage(
                "Вхід успішний! Перенаправляємо до особистого кабінету...",
                "success"
            );


            // Перехід до особистого кабінету

            setTimeout(() => {

                window.location.href = "dashboard.html";

            }, 700);


        } catch (error) {

            console.error("Login error:", error);

            showMessage(
                "Не вдалося зв'язатися із сервером. Перевірте, чи запущений сервер."
            );

        } finally {

            submitButton.disabled = false;

            submitButton.querySelector("span").textContent =
                "Увійти до акаунту";

        }

    });

});
