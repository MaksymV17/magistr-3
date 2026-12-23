
document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("sleepEntryForm");

    const saveButton = document.getElementById("saveSleepBtn");

    const clearButton = document.getElementById("clearFormBtn");

    const messageBox = document.getElementById("formMessage");

    const durationValue = document.getElementById("durationValue");

    const sleepDate = document.getElementById("sleepDate");

    const sleepStart = document.getElementById("sleepStart");

    const sleepEnd = document.getElementById("sleepEnd");


    // =====================================
    // 1. ОТРИМАННЯ КОРИСТУВАЧА
    // =====================================

    let user = null;

    try {

        user = JSON.parse(
            sessionStorage.getItem("sleepMetricsUser")
        );

    } catch (error) {

        user = null;

    }

    const userId = user?._id || user?.id || user?.userId;

    if (!userId) {

        window.location.replace("login.html");

        return;

    }

    // Елемент userEmail відсутній у поточній розмітці сторінки,
    // тому оновлюємо його лише тоді, коли він реально існує.
    const userEmailElement = document.getElementById("userEmail");

    if (userEmailElement) {
        userEmailElement.textContent = user.email || "";
    }


    // =====================================
    // 2. ПОТОЧНА ДАТА
    // =====================================

    function getLocalDate() {

        const now = new Date();

        const year = now.getFullYear();

        const month = String(now.getMonth() + 1).padStart(2, "0");

        const day = String(now.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;

    }

    sleepDate.value = getLocalDate();


    // =====================================
    // 3. РОЗРАХУНОК ТРИВАЛОСТІ СНУ
    // =====================================

    function calculateDuration() {

        const start = sleepStart.value;

        const end = sleepEnd.value;

        if (!start || !end) {

            durationValue.textContent = "—";

            return;

        }

        const [startHour, startMinute] =
            start.split(":").map(Number);

        const [endHour, endMinute] =
            end.split(":").map(Number);


        const startTotal = startHour * 60 + startMinute;

        const endTotal = endHour * 60 + endMinute;


        let difference = endTotal - startTotal;


        if (difference === 0) {

            durationValue.textContent = "Перевірте час";

            return;

        }

        if (difference < 0) {

            difference += 1440;

        }


        const hours = Math.floor(difference / 60);

        const minutes = difference % 60;


        durationValue.textContent =
            `${hours} год ${minutes} хв`;

    }


    sleepStart.addEventListener("change", calculateDuration);

    sleepEnd.addEventListener("change", calculateDuration);


    // =====================================
    // 4. ПОВІДОМЛЕННЯ
    // =====================================

    function showMessage(message, type) {

        messageBox.textContent = message;

        messageBox.className = `form-message ${type}`;

        messageBox.hidden = false;

        messageBox.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    }


    // =====================================
    // 5. ОТРИМАННЯ ЧИСЛОВИХ ПОКАЗНИКІВ
    // =====================================

    function getNumber(id) {

        const value = document.getElementById(id).value.trim();

        return value === "" ? null : Number(value);

    }


    // =====================================
    // 6. ОЧИЩЕННЯ ФОРМИ
    // =====================================

    function clearForm() {

        form.reset();

        sleepDate.value = getLocalDate();

        durationValue.textContent = "—";

        messageBox.hidden = true;

    }


    clearButton.addEventListener("click", clearForm);


    // =====================================
    // 7. ЗБЕРЕЖЕННЯ ЗАПИСУ
    // =====================================

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        messageBox.hidden = true;


        // Перевірка часу

        if (sleepStart.value === sleepEnd.value) {

            showMessage(
                "Час засинання та пробудження не може бути однаковим.",
                "error"
            );

            return;

        }


        // Формування даних

        const caffeineValue =
            document.getElementById("caffeine").value;


        const data = {

            userId: userId,

            sleepDate: sleepDate.value,

            sleepStart: sleepStart.value,

            sleepEnd: sleepEnd.value,

            heartRate: getNumber("heartRate"),

            hrv: getNumber("hrv"),

            spo2: getNumber("spo2"),

            respiratoryRate: getNumber("respiratoryRate"),

            sleepQuality: getNumber("sleepQuality"),

            awakenings: getNumber("awakenings"),

            stressLevel: getNumber("stressLevel"),

            daytimeSleepMinutes: getNumber("daytimeSleepMinutes"),

            caffeine:
                caffeineValue === ""
                    ? null
                    : caffeineValue === "true",

            physicalActivity:
                document.getElementById("physicalActivity")
                    .value.trim(),

            notes:
                document.getElementById("notes")
                    .value.trim()

        };


        // Блокування кнопки

        saveButton.disabled = true;

        saveButton.querySelector("span:first-child").textContent =
            "Збереження...";


        try {

            // Відправлення на сервер

            const response = await fetch("/api/sleep", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(data)

            });


            const result = await response.json();


            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Не вдалося зберегти запис."
                );

            }


            // Успішне збереження

            clearForm();

            showMessage(
                "Запис сну успішно збережено! Дані додано до твоєї історії.",
                "success"
            );


        } catch (error) {

            console.error("Sleep entry error:", error);

            showMessage(
                error.message ||
                "Помилка під час збереження даних. Перевір підключення до сервера.",
                "error"
            );

        } finally {

            saveButton.disabled = false;

            saveButton.querySelector("span:first-child").textContent =
                "Зберегти запис";

        }

    });

});
