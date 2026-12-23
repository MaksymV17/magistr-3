
document.addEventListener("DOMContentLoaded", () => {

    // ПРОВЕРКА ПОЛЬЗОВАТЕЛЯ

    let user;

    try {

        const savedUser = sessionStorage.getItem("sleepMetricsUser");

        if (!savedUser) {
            window.location.replace("login.html");
            return;
        }

        user = JSON.parse(savedUser);

        if (!user || !user.email || !user.id) {
            sessionStorage.removeItem("sleepMetricsUser");
            window.location.replace("login.html");
            return;
        }

    } catch (error) {

        console.error("User data error:", error);

        sessionStorage.removeItem("sleepMetricsUser");

        window.location.replace("login.html");

        return;
    }


    // ДАННЫЕ ПОЛЬЗОВАТЕЛЯ

    const email = user.email;

    const avatarLetter = email.charAt(0).toUpperCase();

    const greeting = document.getElementById("userGreeting");

    const profileEmail = document.getElementById("profileEmail");

    const userAvatar = document.getElementById("userAvatar");

    const profileAvatar = document.getElementById("profileAvatar");


    greeting.textContent = email.split("@")[0];

    profileEmail.textContent = email;

    userAvatar.textContent = avatarLetter;

    profileAvatar.textContent = avatarLetter;


    // ТЕКУЩАЯ ДАТА

    const currentDate = document.getElementById("currentDate");

    currentDate.textContent = new Date().toLocaleDateString("uk-UA", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });


    // ВЫХОД ИЗ АККАУНТА

    const logoutButton = document.getElementById("logoutButton");

    logoutButton.addEventListener("click", () => {

        sessionStorage.removeItem("sleepMetricsUser");

        window.location.replace("login.html");

    });


    // МОБИЛЬНОЕ МЕНЮ

    const mobileMenu = document.getElementById("mobileMenu");

    const sidebar = document.getElementById("sidebar");

    mobileMenu.addEventListener("click", () => {

        sidebar.classList.toggle("open");

    });


    // СООБЩЕНИЯ О ЕЩЁ НЕ СОЗДАННЫХ РАЗДЕЛАХ

    const toast = document.getElementById("dashboardToast");

    let toastTimeout;

    function showToast(message) {

        toast.textContent = message;

        toast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {

            toast.classList.remove("show");

        }, 2800);

    }


    document.querySelectorAll("[data-coming-soon]").forEach(item => {

        item.addEventListener("click", event => {

            event.preventDefault();

            showToast(
                "Цей розділ буде доступний після наступного етапу розробки."
            );

            sidebar.classList.remove("open");

        });

    });


    // АКТИВНЫЙ ПУНКТ МЕНЮ

    document.querySelectorAll(".nav-item").forEach(item => {

        item.addEventListener("click", () => {

            if (item.dataset.comingSoon === undefined) {

                document.querySelectorAll(".nav-item").forEach(link => {
                    link.classList.remove("active");
                });

                item.classList.add("active");

            }

        });

    });

});
// =========================================
// ВИХІД З ОБЛІКОВОГО ЗАПИСУ
// =========================================

const topLogoutBtn = document.getElementById("topLogoutBtn");

if (topLogoutBtn) {

    topLogoutBtn.addEventListener("click", () => {

        // Очищення даних користувача
        sessionStorage.removeItem("sleepMetricsUser");

        // Перехід на сторінку входу
        window.location.replace("login.html");

    });

}

// ==========================================
// ЗАВАНТАЖЕННЯ ПОКАЗНИКІВ СНУ З MONGODB
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {

    const user = JSON.parse(
        sessionStorage.getItem("sleepMetricsUser") || "null"
    );

    const userId = user?._id || user?.id || user?.userId;

    if (!userId) {
        console.error("Не знайдено ID користувача.");
        return;
    }

    const elements = {
        duration: document.getElementById("durationValue"),
        heartRate: document.getElementById("heartRateValue"),
        hrv: document.getElementById("hrvValue"),
        spo2: document.getElementById("spo2Value"),
        respiratoryRate: document.getElementById("respiratoryRateValue"),
        awakenings: document.getElementById("awakeningsValue")
     };

   const descriptions = {
    duration: document.getElementById("durationDescription"),
    heartRate: document.getElementById("heartRateDescription"),
    hrv: document.getElementById("hrvDescription"),
    spo2: document.getElementById("spo2Description"),
    respiratoryRate: document.getElementById("respiratoryRateDescription"),
    awakenings: document.getElementById("awakeningsDescription")
};
// ==========================================
// ЕЛЕМЕНТИ КАРТКИ ЯКОСТІ СНУ
// ==========================================

const sleepQualityValue =
    document.getElementById("metricSleepQuality");

const sleepQualityTitle =
    document.getElementById("sleepQualityTitle");

const sleepQualityMessage =
    document.getElementById("sleepQualityMessage");

    function setValue(element, value, decimals = 0) {

        if (!element) return;

        if (value === null || value === undefined || value === "") {
            element.textContent = "—";
            return;
        }

        const number = Number(value);

        element.textContent = Number.isFinite(number)
            ? number.toFixed(decimals).replace(".", ",")
            : "—";
    }

    function setDescription(element, text) {

        if (element) {
            element.textContent = text;
        }

    }

    function formatDate(dateValue) {

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) {
            return "";
        }

        return date.toLocaleDateString("uk-UA", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    }
    // ==========================================
// РОЗРАХУНОК СЕРЕДНЬОЇ ЯКОСТІ СНУ
// ==========================================

function calculateAverageSleepQuality(entries) {

    const qualityValues = entries
        .map(entry => entry.sleepQuality)
        .filter(value => {

            if (value === null || value === undefined || value === "") {
                return false;
            }

            const number = Number(value);

            return Number.isFinite(number) &&
                   number >= 1 &&
                   number <= 5;

        })
        .map(Number);

    if (qualityValues.length === 0) {

        if (sleepQualityValue) {
            sleepQualityValue.textContent = "—";
        }

        if (sleepQualityTitle) {
            sleepQualityTitle.textContent = "Поки немає оцінки";
        }

        if (sleepQualityMessage) {
            sleepQualityMessage.textContent =
                "Додай записи сну, щоб побачити середню оцінку.";
        }

        return;

    }

    const sum = qualityValues.reduce(
        (total, value) => total + value,
        0
    );

    const average = sum / qualityValues.length;

    const averageText = average
        .toFixed(1)
        .replace(".", ",");

    if (sleepQualityValue) {
        sleepQualityValue.textContent = averageText;
    }

    if (sleepQualityTitle) {
        sleepQualityTitle.textContent = "Середня оцінка";
    }

    if (sleepQualityMessage) {

        sleepQualityMessage.textContent =
            `Середня якість сну за ${qualityValues.length} записами: ` +
            `${averageText} із 5.`;

    }

    console.log("Середня якість сну:", averageText);

}

    try {

        const response = await fetch(
            `/api/sleep?userId=${encodeURIComponent(userId)}`,
            {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Помилка завантаження записів."
            );
        }

        const entries = result.entries || [];

        if (entries.length === 0) {

            console.log("У користувача поки немає записів сну.");

            return;

        }
// Розрахунок середньої якості за всіма записами
calculateAverageSleepQuality(entries);
        // Знаходимо останній запис
        entries.sort((a, b) => {

            return new Date(b.sleepEnd || b.sleepDate) -
                   new Date(a.sleepEnd || a.sleepDate);

        });

        const latest = entries[0];

        const dateText = formatDate(latest.sleepDate);

        const descriptionText = dateText
            ? `Останній запис: ${dateText}`
            : "Останній запис";

        // Тривалість сну
        if (latest.durationMinutes != null) {

            setValue(
                elements.duration,
                latest.durationMinutes / 60,
                1
            );

            setDescription(
                descriptions.duration,
                descriptionText
            );

        }

        // Середній пульс
        if (latest.heartRate != null) {

            setValue(elements.heartRate, latest.heartRate);

            setDescription(
                descriptions.heartRate,
                descriptionText
            );

        }

        // Варіабельність пульсу
        if (latest.hrv != null) {

            setValue(elements.hrv, latest.hrv);

            setDescription(
                descriptions.hrv,
                descriptionText
            );

        }

        // Насичення киснем
        if (latest.spo2 != null) {

            setValue(elements.spo2, latest.spo2);

            setDescription(
                descriptions.spo2,
                descriptionText
            );

        }

        // Частота дихання
        if (latest.respiratoryRate != null) {

            setValue(
                elements.respiratoryRate,
                latest.respiratoryRate
            );

            setDescription(
                descriptions.respiratoryRate,
                descriptionText
            );

        }

        // Нічні пробудження
        if (latest.awakenings != null) {

            setValue(
                elements.awakenings,
                latest.awakenings
            );

            setDescription(
                descriptions.awakenings,
                descriptionText
            );

        }

        console.log("Показники сну успішно завантажено:", latest);

    } catch (error) {

        console.error(
            "Помилка завантаження показників:",
            error
        );

    }

});
