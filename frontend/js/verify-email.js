
document.addEventListener("DOMContentLoaded", async () => {

    const title = document.getElementById("verificationTitle");
    const message = document.getElementById("verificationMessage");
    const loader = document.getElementById("verificationLoader");
    const button = document.getElementById("verificationButton");
    const icon = document.getElementById("verificationIcon");

    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    function showResult(success, text) {

        loader.hidden = true;
        button.hidden = false;

        title.textContent = success
            ? "Пошту підтверджено!"
            : "Не вдалося підтвердити пошту";

        message.textContent = text;

        icon.innerHTML = success ? "✓" : "!";
        
        icon.style.background = success
            ? "#e6f8ef"
            : "#fff0f0";

        icon.style.color = success
            ? "#269b61"
            : "#d9534f";

        button.textContent = success
            ? "Увійти в акаунт"
            : "Спробувати знову";

        button.href = success
            ? "login.html"
            : "register.html";
    }

    if (!token) {

        showResult(
            false,
            "Посилання не містить токена підтвердження. Спробуйте зареєструватися ще раз."
        );

        return;
    }

    try {

        const response = await fetch("/api/verify-email", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                token: token
            })

        });

        const data = await response.json();

        if (!response.ok || !data.success) {

            showResult(
                false,
                data.message || "Посилання недійсне або прострочене."
            );

            return;
        }

        showResult(
            true,
            data.message || "Ваш обліковий запис успішно створено. Тепер ви можете увійти."
        );

    } catch (error) {

        console.error("Email verification error:", error);

        showResult(
            false,
            "Не вдалося зв'язатися із сервером. Перевірте підключення та спробуйте ще раз."
        );

    }

});
