
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. ПЕРЕВІРКА КОРИСТУВАЧА
    // ==========================================

    let user = null;

    try {
        user = JSON.parse(
            sessionStorage.getItem("sleepMetricsUser")
        );
    } catch (error) {
        user = null;
    }

    const userId = user?._id || user?.id || user?.userId;

    if (!userId || !user.email) {
        window.location.replace("login.html");
        return;
    }

    const $ = id => document.getElementById(id);


    // ==========================================
    // 2. ДАНІ КОРИСТУВАЧА
    // ==========================================

    function updateUserHeader(profile = {}) {

        const email = user.email || "";
        const name = profile.displayName ||
            email.split("@")[0] ||
            "Користувач";

        const initial = (
            profile.displayName || email
        ).charAt(0).toUpperCase();

        if ($("profileDisplayName")) {
            $("profileDisplayName").textContent = name;
        }

        if ($("profileEmail")) {
            $("profileEmail").textContent = email;
        }

        if ($("profileAvatar")) {
            $("profileAvatar").textContent = initial;
        }

        if ($("userAvatar")) {
            $("userAvatar").textContent = initial;
        }
    }

    updateUserHeader(user.profile || {});


    // ==========================================
    // 3. ПОТОЧНА ДАТА
    // ==========================================

    if ($("currentDate")) {

        $("currentDate").textContent =
            new Date().toLocaleDateString("uk-UA", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });
    }


    // ==========================================
    // 4. ВИХІД З АКАУНТУ
    // ==========================================

    function logout() {

        sessionStorage.removeItem("sleepMetricsUser");

        window.location.replace("login.html");
    }

    $("logoutButton")?.addEventListener("click", logout);

    $("topLogoutBtn")?.addEventListener("click", logout);


    // ==========================================
    // 5. МОБІЛЬНЕ МЕНЮ
    // ==========================================

    const sidebar = $("sidebar");

    $("mobileMenu")?.addEventListener("click", () => {

        sidebar?.classList.toggle("open");

    });


    // ==========================================
    // 6. ПОВІДОМЛЕННЯ
    // ==========================================

    let messageTimeout;

    function showMessage(message, type = "success") {

        const box = $("profileMessage");

        if (!box) return;

        box.textContent = message;

        box.className = `profile-message ${type}`;

        box.hidden = false;

        box.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        clearTimeout(messageTimeout);

        messageTimeout = setTimeout(() => {

            box.hidden = true;

        }, 6000);
    }


    // ==========================================
    // 7. НЕЗАВЕРШЕНІ РОЗДІЛИ
    // ==========================================

    const toast = $("dashboardToast");

    let toastTimeout;

    function showToast(message) {

        if (!toast) return;

        toast.textContent = message;

        toast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {

            toast.classList.remove("show");

        }, 2800);
    }

    document.querySelectorAll("[data-coming-soon]")
        .forEach(item => {

            item.addEventListener("click", event => {

                event.preventDefault();

                showToast(
                    "Цей розділ буде доступний після наступного етапу розробки."
                );

                sidebar?.classList.remove("open");

            });

        });


    // ==========================================
    // 8. АКТИВНИЙ ПУНКТ МЕНЮ
    // ==========================================

    document.querySelectorAll(".nav-item")
        .forEach(item => {

            item.addEventListener("click", () => {

                if (item.dataset.comingSoon === undefined) {

                    document.querySelectorAll(".nav-item")
                        .forEach(link => {
                            link.classList.remove("active");
                        });

                    item.classList.add("active");

                }

            });

        });


    // ==========================================
    // 9. ДОПОМІЖНІ ФУНКЦІЇ
    // ==========================================

    function setValue(id, value) {

        const element = $(id);

        if (element) {
            element.value = value ?? "";
        }
    }

    function setText(id, value) {

        const element = $(id);

        if (element) {
            element.textContent = value;
        }
    }

    function getNumber(id) {

        const element = $(id);

        if (!element || element.value.trim() === "") {
            return null;
        }

        const number = Number(element.value);

        return Number.isFinite(number) ? number : null;
    }

    // Перетворює збережену тривалість у хвилинах на формат HH:MM для input[type="time"].
    function durationMinutesToTime(value) {

        if (value === null || value === undefined || value === "") {
            return "";
        }

        const totalMinutes = Number(value);

        if (!Number.isFinite(totalMinutes) || totalMinutes < 0 || totalMinutes >= 1440) {
            return "";
        }

        const hours = Math.floor(totalMinutes / 60);
        const minutes = Math.round(totalMinutes % 60);

        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    }

    // Перетворює вибране значення HH:MM на хвилини для збереження в MongoDB.
    function timeDurationToMinutes(id) {

        const value = $(id)?.value;

        if (!value) {
            return null;
        }

        const match = /^(\d{2}):(\d{2})$/.exec(value);

        if (!match) {
            return null;
        }

        const hours = Number(match[1]);
        const minutes = Number(match[2]);

        if (hours > 23 || minutes > 59) {
            return null;
        }

        return hours * 60 + minutes;
    }

    function formatNumber(value) {

        return new Intl.NumberFormat("uk-UA", {
            maximumFractionDigits: 1
        }).format(value);
    }

    function average(values) {

        const validValues = values
            .filter(value =>
                value !== null &&
                value !== undefined &&
                value !== "" &&
                Number.isFinite(Number(value))
            )
            .map(Number);

        if (!validValues.length) {
            return null;
        }

        const sum = validValues.reduce(
            (total, value) => total + value,
            0
        );

        return sum / validValues.length;
    }

    function formatAverage(value, suffix = "") {

        if (value === null) {
            return "—";
        }

        return formatNumber(value) + suffix;
    }

    function formatDuration(minutes) {

        if (minutes === null || !Number.isFinite(minutes)) {
            return "—";
        }

        const total = Math.round(minutes);

        const hours = Math.floor(total / 60);

        const remaining = total % 60;

        return `${hours} год ${remaining} хв`;
    }

    function getDuration(entry) {

        if (
            entry.durationMinutes !== null &&
            entry.durationMinutes !== undefined &&
            entry.durationMinutes !== ""
        ) {

            const duration = Number(entry.durationMinutes);

            return Number.isFinite(duration) && duration > 0
                ? duration
                : null;
        }

        const start = new Date(entry.sleepStart);

        const end = new Date(entry.sleepEnd);

        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime())
        ) {
            return null;
        }

        let duration = (end - start) / 60000;

        if (duration <= 0) {
            duration += 1440;
        }

        return duration > 0 ? duration : null;
    }


    // ==========================================
    // 10. ЗАВАНТАЖЕННЯ ПРОФІЛЮ З MONGODB
    // ==========================================

    async function loadProfile() {

        try {

            const response = await fetch(
                `/api/profile?userId=${encodeURIComponent(userId)}`,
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
                    result.message ||
                    "Не вдалося завантажити профіль."
                );
            }

            const profile = result.user.profile || {};

            const goals = result.user.sleepGoals || {};

            // Особиста інформація

            setValue("displayName", profile.displayName);

            setValue("age", profile.age);

            setValue("heightCm", profile.heightCm);

            setValue("weightKg", profile.weightKg);


            // Цілі сну

            setValue(
                "targetDurationTime",
                durationMinutesToTime(goals.targetDurationMinutes)
            );

            setValue(
                "targetBedtime",
                goals.targetBedtime
            );

            setValue(
                "targetWakeTime",
                goals.targetWakeTime
            );


            // Оновлення шапки профілю

            updateUserHeader(profile);


            // Дата реєстрації

            if (result.user.createdAt) {

                const date = new Date(result.user.createdAt);

                setText(
                    "profileCreatedAt",
                    date.toLocaleDateString("uk-UA", {
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    })
                );
            }

        } catch (error) {

            console.error(
                "Profile loading error:",
                error
            );

            showMessage(
                error.message ||
                "Помилка завантаження профілю.",
                "error"
            );
        }
    }


    // ==========================================
    // 11. ЗБЕРЕЖЕННЯ ОСОБИСТИХ ДАНИХ
    // ==========================================

    $("profileForm")?.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            const button = $("saveProfileButton");

            const data = {

                userId,

                profile: {

                    displayName:
                        $("displayName").value.trim(),

                    age: getNumber("age"),

                    heightCm: getNumber("heightCm"),

                    weightKg: getNumber("weightKg")

                },

                sleepGoals: {

                    targetDurationMinutes:
                        timeDurationToMinutes("targetDurationTime"),

                    targetBedtime:
                        $("targetBedtime").value || null,

                    targetWakeTime:
                        $("targetWakeTime").value || null

                }

            };


            // Блокуємо кнопку

            button.disabled = true;

            button.textContent = "Збереження...";


            try {

                const response = await fetch(
                    "/api/profile",
                    {
                        method: "PUT",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify(data)
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {

                    throw new Error(
                        result.message ||
                        "Не вдалося зберегти профіль."
                    );
                }


                // Оновлюємо інформацію на сторінці

                updateUserHeader(data.profile);


                // Оновлюємо локальні дані користувача

                user.profile = data.profile;

                sessionStorage.setItem(
                    "sleepMetricsUser",
                    JSON.stringify(user)
                );


                showMessage(
                    "Особисті дані та цілі сну успішно збережено!",
                    "success"
                );

            } catch (error) {

                console.error(
                    "Profile saving error:",
                    error
                );

                showMessage(
                    error.message ||
                    "Помилка збереження профілю.",
                    "error"
                );

            } finally {

                button.disabled = false;

                button.textContent = "Зберегти зміни";

            }

        }
    );


    // ==========================================
    // 12. ЗАВАНТАЖЕННЯ СТАТИСТИКИ СНУ
    // ==========================================

    async function loadSleepStatistics() {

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
                    result.message ||
                    "Не вдалося отримати статистику."
                );
            }

            const entries = Array.isArray(result.entries)
                ? result.entries
                : [];


            // Загальна кількість записів

            setText(
                "statTotalRecords",
                entries.length
            );


            if (entries.length === 0) {

                [
                    "statAverageDuration",
                    "statAverageQuality",
                    "statHeartRate",
                    "statHRV",
                    "statSpO2",
                    "statRespiratoryRate"
                ].forEach(id => {
                    setText(id, "—");
                });

                return;
            }


            // Середня тривалість сну

            const durations = entries
                .map(getDuration)
                .filter(value => value !== null);

            setText(
                "statAverageDuration",
                formatDuration(average(durations))
            );


            // Середня якість сну

            setText(
                "statAverageQuality",
                formatAverage(
                    average(
                        entries.map(entry => entry.sleepQuality)
                    ),
                    " / 5"
                )
            );


            // Середній пульс

            setText(
                "statHeartRate",
                formatAverage(
                    average(
                        entries.map(entry => entry.heartRate)
                    )
                )
            );


            // Середній HRV

            setText(
                "statHRV",
                formatAverage(
                    average(
                        entries.map(entry => entry.hrv)
                    )
                )
            );


            // Середній SpO2

            setText(
                "statSpO2",
                formatAverage(
                    average(
                        entries.map(entry => entry.spo2)
                    )
                )
            );


            // Середня частота дихання

            setText(
                "statRespiratoryRate",
                formatAverage(
                    average(
                        entries.map(entry => entry.respiratoryRate)
                    )
                )
            );


        } catch (error) {

            console.error(
                "Sleep statistics error:",
                error
            );

            [
                "statTotalRecords",
                "statAverageDuration",
                "statAverageQuality",
                "statHeartRate",
                "statHRV",
                "statSpO2",
                "statRespiratoryRate"
            ].forEach(id => {
                setText(id, "—");
            });

        }
    }


    // ==========================================
    
    // ==========================================
    // 13. ЗМІНА ПАРОЛЯ
    // ==========================================

    $("passwordForm")?.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            const currentPassword =
                $("currentPassword").value;

            const newPassword =
                $("newPassword").value;

            const confirmPassword =
                $("confirmPassword").value;


            // Перевірка довжини пароля

            if (newPassword.length < 8) {

                showMessage(
                    "Новий пароль повинен містити щонайменше 8 символів.",
                    "error"
                );

                return;
            }


            // Перевірка підтвердження

            if (newPassword !== confirmPassword) {

                showMessage(
                    "Нові паролі не збігаються.",
                    "error"
                );

                return;
            }


            // Перевірка нового пароля

            if (currentPassword === newPassword) {

                showMessage(
                    "Новий пароль повинен відрізнятися від поточного.",
                    "error"
                );

                return;
            }


            const button = $("changePasswordButton");

            button.disabled = true;

            button.textContent = "Зміна пароля...";


            try {

                const response = await fetch(
                    "/api/profile/change-password",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            userId: userId,
                            currentPassword: currentPassword,
                            newPassword: newPassword
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {

                    throw new Error(
                        result.message || "Не вдалося змінити пароль."
                    );
                }

                showMessage(
                    "Пароль успішно змінено!",
                    "success"
                );

                $("passwordForm").reset();

            } catch (error) {

                console.error("Password change error:", error);

                showMessage(
                    error.message || "Помилка зміни пароля.",
                    "error"
                );

            } finally {

                button.disabled = false;

                button.textContent = "Змінити пароль";

            }

        }
    );


    // ==========================================
    // 14. ПОЧАТКОВЕ ЗАВАНТАЖЕННЯ
    // ==========================================

    loadProfile();

    loadSleepStatistics();

});

