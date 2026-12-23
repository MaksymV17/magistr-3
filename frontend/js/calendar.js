document.addEventListener("DOMContentLoaded", () => {

    // =========================================
    // 1. ЕЛЕМЕНТИ СТОРІНКИ
    // =========================================

    const calendarGrid = document.getElementById("calendarGrid");
    const monthTitle = document.getElementById("monthTitle");

    const prevMonthBtn = document.getElementById("prevMonth");
    const nextMonthBtn = document.getElementById("nextMonth");
    const todayBtn = document.getElementById("todayBtn");

    const selectedDateTitle = document.getElementById("selectedDateTitle");
    const selectedDateStatus = document.getElementById("selectedDateStatus");
    const dayDetails = document.getElementById("dayDetails");

    const monthEntries = document.getElementById("monthEntries");
    const monthAvgDuration = document.getElementById("monthAvgDuration");
    const monthAvgQuality = document.getElementById("monthAvgQuality");

    const addRecordBtn = document.getElementById("addRecordBtn");

    const calendarMessage = document.getElementById("calendarMessage");

    // Модальне вікно

    const modal = document.getElementById("quickEntryModal");
    const quickEntryForm = document.getElementById("quickEntryForm");

    const closeModalBtn = document.getElementById("closeModalBtn");
    const cancelModalBtn = document.getElementById("cancelModalBtn");

    const quickSaveBtn = document.getElementById("quickSaveBtn");

    const quickSleepDate = document.getElementById("quickSleepDate");
    const modalDate = document.getElementById("modalDate");
    const modalMessage = document.getElementById("modalMessage");
// Режим редактирования записи
let editingEntry = false;
let editingEntryId = null;

    // =========================================
    // 2. КОРИСТУВАЧ
    // =========================================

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

    const userEmailElement = document.getElementById("userEmail");
    if (userEmailElement) {
        userEmailElement.textContent = user.email || "";
    }

    // =========================================
    // 2.1 НАВІГАЦІЯ ОСОБИСТОГО КАБІНЕТУ
    // =========================================

    const displayName =
        user?.username ||
        user?.name ||
        user?.email ||
        "S";

    const userAvatar = document.getElementById("userAvatar");
    if (userAvatar) {
        userAvatar.textContent =
            String(displayName).trim().charAt(0).toUpperCase();
    }

    const currentDate = document.getElementById("currentDate");
    if (currentDate) {
        currentDate.textContent =
            new Intl.DateTimeFormat("uk-UA", {
                day: "numeric",
                month: "long",
                year: "numeric"
            }).format(new Date()) + " р.";
    }

    function logout() {
        sessionStorage.removeItem("sleepMetricsUser");
        window.location.replace("login.html");
    }

    document
        .getElementById("topLogoutBtn")
        ?.addEventListener("click", logout);

    document
        .getElementById("logoutButton")
        ?.addEventListener("click", logout);

    const mobileMenu = document.getElementById("mobileMenu");
    const sidebar = document.getElementById("sidebar");

    if (mobileMenu && sidebar) {
        mobileMenu.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });

        sidebar.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                sidebar.classList.remove("open");
            });
        });

        document.addEventListener("click", event => {
            if (
                window.innerWidth <= 800 &&
                sidebar.classList.contains("open") &&
                !sidebar.contains(event.target) &&
                !mobileMenu.contains(event.target)
            ) {
                sidebar.classList.remove("open");
            }
        });
    }


    // =========================================
    // 3. ЗМІННІ КАЛЕНДАРЯ
    // =========================================

    let entries = [];

    let entriesByDate = new Map();
     const today = new Date();

    today.setHours(0, 0, 0, 0);

    let currentMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    let selectedDate = new Date(today);


    // =========================================
    // 4. ДОПОМІЖНІ ФУНКЦІЇ ДАТ
    // =========================================

    function getDateKey(date) {

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;

    }


    function getEntryDateKey(entry) {

        const date = new Date(entry.sleepDate);

        if (Number.isNaN(date.getTime())) {
            return null;
        }

        return getDateKey(date);

    }


    function formatDate(date) {

        return date.toLocaleDateString("uk-UA", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    }


    function formatTime(value) {

        if (!value) {
            return "Не вказано";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Не вказано";
        }

        return date.toLocaleTimeString("uk-UA", {
            hour: "2-digit",
            minute: "2-digit"
        });

    }


    function formatDuration(minutes) {

        if (minutes === null || minutes === undefined) {
            return "—";
        }

        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;

        return `${hours} год ${remainingMinutes} хв`;

    }


    function formatMonth(date) {

        const value = date.toLocaleDateString("uk-UA", {
            month: "long",
            year: "numeric"
        });

        return value.charAt(0).toUpperCase() + value.slice(1);

    }


    function escapeHTML(value) {

        return String(value ?? "").replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[character]
        );

    }


    // =========================================
    // 5. ПОВІДОМЛЕННЯ
    // =========================================

    function showCalendarMessage(message, type = "success") {

        calendarMessage.textContent = message;

        calendarMessage.className =
            `calendar-message ${type}`;

        calendarMessage.hidden = false;

        calendarMessage.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    }


    function showModalMessage(message) {

        modalMessage.textContent = message;
        modalMessage.hidden = false;

    }


    // =========================================
    // 6. ОТРИМАННЯ ЗАПИСІВ ІЗ MONGODB
    // =========================================

    async function loadEntries() {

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
                    result.message || "Не вдалося завантажити записи."
                );

            }

            entries = result.entries || [];

            entriesByDate = new Map();

            entries.forEach(entry => {

                const key = getEntryDateKey(entry);

                if (!key) return;

                // Якщо існує декілька записів за одну дату,
                // відображаємо останній отриманий запис.

                if (!entriesByDate.has(key)) {
                    entriesByDate.set(key, entry);
                }

            });

            renderCalendar();

            updateStatistics();

            updateSelectedDay();

        } catch (error) {

            console.error("Calendar loading error:", error);

            showCalendarMessage(
                error.message || "Помилка завантаження календаря.",
                "error"
            );

        }

    }


    // =========================================
    // 7. ПОБУДОВА КАЛЕНДАРЯ
    // =========================================

    function renderCalendar() {

        calendarGrid.innerHTML = "";

        monthTitle.textContent = formatMonth(currentMonth);

        const year = currentMonth.getFullYear();

        const month = currentMonth.getMonth();

        const firstDay = new Date(year, month, 1);

        const daysInMonth = new Date(
            year,
            month + 1,
            0
        ).getDate();

        // Понеділок — перший день тижня

        let startOffset = (firstDay.getDay() + 6) % 7;


        // Порожні комірки перед першим днем

        for (let i = 0; i < startOffset; i++) {

            const empty = document.createElement("div");

            empty.className = "calendar-empty";

            calendarGrid.appendChild(empty);

        }


        // Дні місяця

        for (let day = 1; day <= daysInMonth; day++) {

            const date = new Date(year, month, day);

            const key = getDateKey(date);

            const entry = entriesByDate.get(key);

            const isToday = key === getDateKey(today);

            const isSelected =
                key === getDateKey(selectedDate);


            const button = document.createElement("button");

            button.type = "button";

            button.className = "calendar-day";

            button.dataset.date = key;


            // Поточна дата

            if (isToday) {
                button.classList.add("today");
            }


            // Обрана дата

            if (isSelected) {
                button.classList.add("selected");
            }


            // Наявність запису

            if (entry) {

                button.classList.add("has-entry");

                if (
                    entry.sleepQuality !== null &&
                    entry.sleepQuality !== undefined
                ) {

                    if (entry.sleepQuality >= 4) {

                        button.classList.add("quality-good");

                    } else if (entry.sleepQuality === 3) {

                        button.classList.add("quality-medium");

                    } else {

                        button.classList.add("quality-poor");

                    }

                }

            }


            button.innerHTML = `
                <span class="day-number">${day}</span>
                <span class="day-indicator"></span>
            `;


            if (entry) {

                button.title =
                    `Тривалість сну: ${formatDuration(entry.durationMinutes)}`;

            } else {

                button.title = formatDate(date);

            }


            calendarGrid.appendChild(button);

        }

    }


    // =========================================
    // 8. ВИБІР ДНЯ
    // =========================================

    calendarGrid.addEventListener("click", event => {

        const button = event.target.closest(".calendar-day");

        if (!button) return;

        const dateString = button.dataset.date;

        const [year, month, day] =
            dateString.split("-").map(Number);

        selectedDate = new Date(
            year,
            month - 1,
            day
        );

        renderCalendar();

        updateSelectedDay();

    });


    // =========================================
    // 9. ІНФОРМАЦІЯ ЗА ВИБРАНИЙ ДЕНЬ
    // =========================================

    function updateSelectedDay() {

        const key = getDateKey(selectedDate);

        const entry = entriesByDate.get(key);

        selectedDateTitle.textContent =
            formatDate(selectedDate);

     const canEdit = key <= getDateKey(today);

addRecordBtn.hidden = !canEdit;

addRecordBtn.innerHTML = entry
    ? `<span>✎</span> Редагувати запис`
    : `<span>+</span> Додати запис`;


        if (entry) {

            selectedDateStatus.textContent = "Є запис";

            selectedDateStatus.className =
                "status-badge has-data";

            renderEntryDetails(entry);

        } else {

            selectedDateStatus.textContent = "Немає запису";

            selectedDateStatus.className =
                "status-badge no-data";

            dayDetails.innerHTML = `

                <div class="empty-day">

                    <div class="empty-icon">☾</div>

                    <h3>Записів поки немає</h3>

                    <p>
                        Для цієї дати ще не внесено інформацію
                        про сон. Ти можеш додати її безпосередньо
                        через календар.
                    </p>

                </div>

            `;

        }

    }


    // =========================================
    // 10. ВІДОБРАЖЕННЯ ПОКАЗНИКІВ
    // =========================================

    function metricHTML(label, value, unit = "") {

        const displayValue =
            value === null || value === undefined || value === ""
                ? "Не вказано"
                : escapeHTML(value) + unit;

        return `

            <div class="detail-item">

                <span>${label}</span>

                <strong>${displayValue}</strong>

            </div>

        `;

    }


    function renderEntryDetails(entry) {

        const caffeineText =
            entry.caffeine === true
                ? "Так"
                : entry.caffeine === false
                    ? "Ні"
                    : "Не вказано";

        const qualityText =
            entry.sleepQuality !== null &&
            entry.sleepQuality !== undefined
                ? `${entry.sleepQuality} / 5`
                : "Не вказано";


        dayDetails.innerHTML = `

            <div class="detail-main-metric">

                <span>Тривалість сну</span>

                <strong>
                    ${formatDuration(entry.durationMinutes)}
                </strong>

            </div>


            <div class="detail-grid">

                ${metricHTML(
                    "Час засинання",
                    formatTime(entry.sleepStart)
                )}

                ${metricHTML(
                    "Час пробудження",
                    formatTime(entry.sleepEnd)
                )}

                ${metricHTML(
                    "Якість сну",
                    qualityText
                )}

                ${metricHTML(
                    "Нічні пробудження",
                    entry.awakenings
                )}

                ${metricHTML(
                    "Пульс",
                    entry.heartRate,
                    entry.heartRate != null ? " уд/хв" : ""
                )}

                ${metricHTML(
                    "HRV",
                    entry.hrv,
                    entry.hrv != null ? " мс" : ""
                )}

                ${metricHTML(
                    "SpO₂",
                    entry.spo2,
                    entry.spo2 != null ? "%" : ""
                )}

                ${metricHTML(
                    "Частота дихання",
                    entry.respiratoryRate,
                    entry.respiratoryRate != null ? " /хв" : ""
                )}

                ${metricHTML(
                    "Рівень стресу",
                    entry.stressLevel
                )}

                ${metricHTML(
                    "Денний сон",
                    entry.daytimeSleepMinutes,
                    entry.daytimeSleepMinutes != null ? " хв" : ""
                )}

                ${metricHTML(
                    "Кофеїн перед сном",
                    caffeineText
                )}

                ${metricHTML(
                    "Фізична активність",
                    entry.physicalActivity
                )}

            </div>


            ${
                entry.notes
                ? `
                    <div class="detail-notes">

                        <strong>Примітки</strong>

                        <p>${escapeHTML(entry.notes)}</p>

                    </div>
                `
                : ""
            }

        `;

    }


    // =========================================
    // 11. СТАТИСТИКА ЗА МІСЯЦЬ
    // =========================================

    function updateStatistics() {

        const year = currentMonth.getFullYear();

        const month = currentMonth.getMonth();

        const monthKey =
            `${year}-${String(month + 1).padStart(2, "0")}`;


        const monthData = entries.filter(entry => {

            const key = getEntryDateKey(entry);

            return key && key.startsWith(monthKey);

        });


        // Кількість записів

        monthEntries.textContent = monthData.length;


        // Середня тривалість

        const durations = monthData
            .map(entry => entry.durationMinutes)
            .filter(value =>
                typeof value === "number" &&
                Number.isFinite(value)
            );


        if (durations.length > 0) {

            const averageDuration =
                Math.round(
                    durations.reduce((a, b) => a + b, 0) /
                    durations.length
                );

            monthAvgDuration.textContent =
                formatDuration(averageDuration);

        } else {

            monthAvgDuration.textContent = "—";

        }


        // Середня якість

        const qualities = monthData
            .map(entry => entry.sleepQuality)
            .filter(value =>
                typeof value === "number" &&
                Number.isFinite(value)
            );


        if (qualities.length > 0) {

            const averageQuality =
                qualities.reduce((a, b) => a + b, 0) /
                qualities.length;

            monthAvgQuality.textContent =
                `${averageQuality.toFixed(1)} / 5`;

        } else {

            monthAvgQuality.textContent = "—";

        }

    }


    // =========================================
    // 12. ПЕРЕМИКАННЯ МІСЯЦІВ
    // =========================================

    prevMonthBtn.addEventListener("click", () => {

        currentMonth = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth() - 1,
            1
        );

        selectedDate = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth(),
            1
        );

        renderCalendar();

        updateStatistics();

        updateSelectedDay();

    });


    nextMonthBtn.addEventListener("click", () => {

        currentMonth = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth() + 1,
            1
        );

        selectedDate = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth(),
            1
        );

        renderCalendar();

        updateStatistics();

        updateSelectedDay();

    });


    // =========================================
    // 13. КНОПКА СЬОГОДНІ
    // =========================================

    todayBtn.addEventListener("click", () => {

        selectedDate = new Date(today);

        currentMonth = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        renderCalendar();

        updateStatistics();

        updateSelectedDay();

    });


    // =========================================
    // 14. ВІДКРИТТЯ МОДАЛЬНОГО ВІКНА
    // =========================================

 
function setModalField(id, value) {

    const field = document.getElementById(id);

    if (field) {
        field.value =
            value === null || value === undefined
                ? ""
                : String(value);
    }

}


// Перетворення дати у формат HH:MM

function toTimeInput(value) {

    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${hours}:${minutes}`;

}


function openModal() {

    const key = getDateKey(selectedDate);

    if (key > getDateKey(today)) {
        return;
    }

     
    // =========================================
    // ПЕРЕВІРКА ІСНУВАННЯ ЗАПИСУ ЗА ДАТУ
    // =========================================

    const existingEntry = entriesByDate.get(key);

    // Визначаємо режим редагування
    editingEntry = Boolean(existingEntry);

    // Зберігаємо ID запису для оновлення MongoDB
    editingEntryId = existingEntry
        ? (existingEntry._id || existingEntry.id || null)
        : null;


    // =========================================
    // ОЧИЩЕННЯ ФОРМИ
    // =========================================

    quickEntryForm.reset();

    quickSleepDate.value = key;


    // =========================================
    // ЗАПОВНЕННЯ ФОРМИ СТАРИМИ ДАНИМИ
    // =========================================

    if (existingEntry) {

        setModalField(
            "quickSleepStart",
            toTimeInput(existingEntry.sleepStart)
        );

        setModalField(
            "quickSleepEnd",
            toTimeInput(existingEntry.sleepEnd)
        );

        setModalField("quickAwakenings", existingEntry.awakenings);

        setModalField("quickSleepQuality", existingEntry.sleepQuality);

        setModalField("quickHeartRate", existingEntry.heartRate);

        setModalField("quickHRV", existingEntry.hrv);

        setModalField("quickSpO2", existingEntry.spo2);

        setModalField(
            "quickRespiratoryRate",
            existingEntry.respiratoryRate
        );

        setModalField("quickStressLevel", existingEntry.stressLevel);

        setModalField(
            "quickDaytimeSleep",
            existingEntry.daytimeSleepMinutes
        );

        setModalField(
            "quickCaffeine",
            existingEntry.caffeine === null ||
            existingEntry.caffeine === undefined
                ? ""
                : String(existingEntry.caffeine)
        );

        setModalField(
            "quickActivity",
            existingEntry.physicalActivity
        );

        setModalField("quickNotes", existingEntry.notes);

    }


    // =========================================
    // ЗМІНА ЗАГОЛОВКА МОДАЛЬНОГО ВІКНА
    // =========================================

    const eyebrow = document.querySelector(
        ".modal-header .details-eyebrow"
    );

    if (eyebrow) {

        eyebrow.textContent = editingEntry
            ? "РЕДАГУВАННЯ ЗАПИСУ"
            : "НОВИЙ ЗАПИС";

    }


    const title = document.getElementById("modalTitle");

    if (title) {

        title.textContent = editingEntry
            ? "Редагувати дані про сон"
            : "Додати дані про сон";

    }


    // Зміна тексту кнопки
    quickSaveBtn.textContent = editingEntry
        ? "Зберегти зміни →"
        : "Зберегти запис →";


    // =========================================
    // ВІДКРИТТЯ МОДАЛЬНОГО ВІКНА
    // =========================================

    modalDate.textContent = formatDate(selectedDate);

    modalMessage.hidden = true;

    modal.hidden = false;

    document.body.style.overflow = "hidden";

    document.getElementById("quickSleepStart").focus();

}


// =========================================
// ЗАКРИТТЯ МОДАЛЬНОГО ВІКНА
// =========================================

function closeModal() {

    modal.hidden = true;

    // Скидаємо режим редагування
    editingEntry = false;

    // Очищуємо ID редагованого запису
    editingEntryId = null;

    document.body.style.overflow = "";

    quickEntryForm.reset();

    modalMessage.hidden = true;

    // Повертаємо стандартний текст кнопки
    quickSaveBtn.textContent = "Зберегти запис →";

}


// =========================================
// ОБРОБНИКИ КНОПОК МОДАЛЬНОГО ВІКНА
// =========================================

addRecordBtn.addEventListener("click", openModal);

closeModalBtn.addEventListener("click", closeModal);

cancelModalBtn.addEventListener("click", closeModal);


// Закриття при натисканні поза вікном
modal.addEventListener("click", event => {

    if (event.target === modal) {
        closeModal();
    }

});


// Закриття клавішею Escape
document.addEventListener("keydown", event => {

    if (event.key === "Escape" && !modal.hidden) {
        closeModal();
    }

});


    // =========================================
    // 15. ОТРИМАННЯ ЧИСЛОВИХ ЗНАЧЕНЬ
    // =========================================

    function getNumber(id) {

        const value =
            document.getElementById(id).value.trim();

        return value === "" ? null : Number(value);

    }


    // =========================================
    // 16. ЗБЕРЕЖЕННЯ ЗАПИСУ ЧЕРЕЗ API
    // =========================================

    quickEntryForm.addEventListener("submit", async event => {

        event.preventDefault();

        modalMessage.hidden = true;


        const sleepStart =
            document.getElementById("quickSleepStart").value;

        const sleepEnd =
            document.getElementById("quickSleepEnd").value;


        if (!sleepStart || !sleepEnd) {

            showModalMessage(
                "Вкажіть час засинання та пробудження."
            );

            return;

        }


        if (sleepStart === sleepEnd) {

            showModalMessage(
                "Час засинання та пробудження не може бути однаковим."
            );

            return;

        }


        const caffeineValue =
            document.getElementById("quickCaffeine").value;


        // Формуємо об'єкт відповідно до моделі MongoDB

        const data = {

            userId: userId,

            sleepDate: quickSleepDate.value,

            sleepStart: sleepStart,

            sleepEnd: sleepEnd,

            awakenings: getNumber("quickAwakenings"),

            sleepQuality: getNumber("quickSleepQuality"),

            heartRate: getNumber("quickHeartRate"),

            hrv: getNumber("quickHRV"),

            spo2: getNumber("quickSpO2"),

            respiratoryRate: getNumber("quickRespiratoryRate"),

            stressLevel: getNumber("quickStressLevel"),

            daytimeSleepMinutes: getNumber("quickDaytimeSleep"),

            caffeine:
                caffeineValue === ""
                    ? null
                    : caffeineValue === "true",

            physicalActivity:
                document.getElementById("quickActivity")
                    .value.trim(),

            notes:
                document.getElementById("quickNotes")
                    .value.trim()

        };

console.log("ПРОВЕРКА РЕДАГУВАННЯ:", {
    editingEntry: editingEntry,
    editingEntryId: editingEntryId
});
       
// ПЕРЕВІРКА РЕЖИМУ РЕДАГУВАННЯ

console.log("ПРОВЕРКА РЕДАКТИРОВАНИЯ:", {
    editingEntry: editingEntry,
    editingEntryId: editingEntryId
});


// Блокуємо кнопку

quickSaveBtn.disabled = true;

quickSaveBtn.textContent = "Збереження...";



try {

    // Визначаємо: новий запис чи редагування
    const isEditing = Boolean(editingEntry && editingEntryId);

    const url = isEditing
        ? `/api/sleep/${encodeURIComponent(editingEntryId)}`
        : "/api/sleep";

    const method = isEditing ? "PUT" : "POST";

    // Перевірка запиту
    console.log("МЕТОД ЗАПИТУ:", method);
    console.log("URL ЗАПИТУ:", url);

    // Відправлення запиту
    const response = await fetch(url, {

        method: method,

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


            // Закриваємо форму

            closeModal();


            // Оновлюємо дані з MongoDB

            await loadEntries();


            showCalendarMessage(
                "Запис успішно збережено! Календар оновлено.",
                "success"
            );


        } catch (error) {

            console.error("Save calendar entry error:", error);

            showModalMessage(
                error.message ||
                "Помилка збереження запису."
            );

        } finally {

            quickSaveBtn.disabled = false;

            quickSaveBtn.textContent = "Зберегти запис →";

        }

    });


    // =========================================
    // 17. ПОЧАТКОВЕ ЗАВАНТАЖЕННЯ
    // =========================================

    loadEntries();

});