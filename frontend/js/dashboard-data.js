document.addEventListener("DOMContentLoaded", () => {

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

    // =====================================
    // 2. ДАНІ ПРОФІЛЮ
    // =====================================

    const email = user.email || "Користувач";
    const initial = email.charAt(0).toUpperCase();

    const profileEmail = document.getElementById("profileEmail");
    const profileAvatar = document.getElementById("profileAvatar");
    const userAvatar = document.getElementById("userAvatar");

    if (profileEmail) profileEmail.textContent = email;
    if (profileAvatar) profileAvatar.textContent = initial;
    if (userAvatar) userAvatar.textContent = initial;

    // =====================================
    // 3. ДОПОМІЖНІ ФУНКЦІЇ
    // =====================================

    function setText(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    }

    function formatNumber(value) {
        return new Intl.NumberFormat("uk-UA", {
            maximumFractionDigits: 1
        }).format(value);
    }

    function validNumber(value) {
        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return false;
        }

        return Number.isFinite(Number(value));
    }

    function formatDate(dateValue) {
        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "";
        }

        return new Intl.DateTimeFormat("uk-UA", {
            day: "numeric",
            month: "long"
        }).format(date);
    }

    function getDateKey(dateValue) {
        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return null;
        }

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function getDuration(entry) {

        if (validNumber(entry.durationMinutes)) {
            return Number(entry.durationMinutes);
        }

        const start = new Date(entry.sleepStart);
        const end = new Date(entry.sleepEnd);

        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime())
        ) {
            return null;
        }

        const duration = Math.round(
            (end - start) / 60000
        );

        return duration > 0 ? duration : null;
    }

    // Формат тривалості для підказки над стовпчиком

    function formatDurationTooltip(minutes) {
        const totalMinutes = Math.round(minutes);
        const hours = Math.floor(totalMinutes / 60);
        const remainingMinutes = totalMinutes % 60;

        return `${hours} год ${remainingMinutes} хв`;
    }

    // =====================================
    // 4. ОНОВЛЕННЯ ПОКАЗНИКІВ
    // =====================================

    function updateMetric(valueId, descriptionId, value, dateLabel) {

        if (!validNumber(value)) {

            setText(valueId, "—");
            setText(descriptionId, "Немає вимірювань");

            return;
        }

        setText(valueId, formatNumber(Number(value)));

        setText(
            descriptionId,
            `Запис від ${dateLabel}`
        );
    }

    
function updateDashboard(entry, allEntries = []) {

    if (!entry) return;

    const dateLabel = formatDate(
        entry.sleepDate || entry.sleepStart
    );

    // =====================================
    // ТРИВАЛІСТЬ СНУ
    // =====================================

    const duration = getDuration(entry);

    if (duration !== null) {

        const hours = duration / 60;

        setText(
            "metricDuration",
            formatNumber(Math.round(hours * 10) / 10)
        );

        const fullHours = Math.floor(duration / 60);
        const minutes = duration % 60;

        setText(
            "metricDurationDescription",
            `${fullHours} год ${minutes} хв · ${dateLabel}`
        );

    } else {

        setText("durationValue", "—");
        setText("durationDescription", "Немає даних");
    }

   
    // =====================================
    // ПУЛЬС
    // =====================================

    updateMetric(
        "heartRateValue",
        "heartRateDescription",
        entry.heartRate,
        dateLabel
    );


    // =====================================
    // HRV
    // =====================================

    updateMetric(
        "hrvValue",
        "hrvDescription",
        entry.hrv,
        dateLabel
    );


    // =====================================
    // SpO2 — НАСИЩЕННЯ КИСНЕМ
    // =====================================

    // =====================================
    // SpO2 — НАСИЧЕННЯ КИСНЕМ
    // Беремо останнє заповнене значення
    // серед усіх записів користувача
    // =====================================

    const spo2Entry = allEntries.find(item =>
        validNumber(item.spo2)
    );

    if (spo2Entry) {

        const spo2Date = formatDate(
            spo2Entry.sleepDate || spo2Entry.sleepStart
        );

        updateMetric(
            "spo2Value",
            "spo2Description",
            spo2Entry.spo2,
            spo2Date || dateLabel
        );

    } else {

        setText("spo2Value", "—");

        setText(
            "spo2Description",
            "Немає вимірювань"
        );

    }


    // =====================================
    // ЧАСТОТА ДИХАННЯ
    // =====================================

    updateMetric(
        "respiratoryRateValue",
        "respiratoryRateDescription",
        entry.respiratoryRate,
        dateLabel
    );


    // =====================================
    // НІЧНІ ПРОБУДЖЕННЯ
    // =====================================

    updateMetric(
        "awakeningsValue",
        "awakeningsDescription",
        entry.awakenings,
        dateLabel
    );



    // =====================================
    // СЕРЕДНЯ ЯКІСТЬ СНУ ЗА ВСІ ЗАПИСИ
    // =====================================

    const qualityValues = allEntries

        .map(item => Number(item.sleepQuality))

        .filter(value =>
            Number.isFinite(value) &&
            value >= 1 &&
            value <= 5
        );


    if (qualityValues.length > 0) {

        const total = qualityValues.reduce(
            (sum, value) => sum + value,
            0
        );

        const average = total / qualityValues.length;

        const roundedAverage = Math.round(average * 10) / 10;

        const averageText = formatNumber(roundedAverage);

        setText(
            "metricSleepQuality",
            averageText
        );

        setText(
            "sleepQualityTitle",
            "Середня оцінка"
        );

        setText("sleepQualityMessage", "");

    } else {

        setText("metricSleepQuality", "—");

        setText(
            "sleepQualityTitle",
            "Немає оцінки"
        );

        setText(
            "sleepQualityMessage",
            "Додай записи сну з оцінкою якості, щоб побачити середній результат."
        );

    }

}


    // =====================================
    // 5. ШКАЛА ГОДИН ДЛЯ ТИЖНЕВОГО ГРАФІКА
    // =====================================

    function renderWeeklyChartScale(chartPlaceholder, barsContainer) {

        // Видаляємо стару шкалу, якщо графік перемальовується

        chartPlaceholder
            .querySelectorAll(".weekly-chart-axis, .weekly-chart-gridline")
            .forEach(element => element.remove());

        chartPlaceholder
            .querySelectorAll(".chart-grid-line")
            .forEach(element => element.remove());

        chartPlaceholder.style.position = "relative";

        // Відступ зліва для підписів шкали

        barsContainer.style.left = "50px";
        barsContainer.style.right = "15px";
        barsContainer.style.top = "15px";
        barsContainer.style.bottom = "5px";
        barsContainer.style.zIndex = "2";

        const axis = document.createElement("div");
        axis.className = "weekly-chart-axis";

        Object.assign(axis.style, {
            position: "absolute",
            top: "15px",
            left: "0",
            bottom: "5px",
            width: "43px",
            zIndex: "4",
            pointerEvents: "none"
        });

        const chartTicks = [12, 9, 6, 3, 0];

        const plotTop = 15;
        const plotBottom = 5;

        const plotHeight = Math.max(
            chartPlaceholder.clientHeight - plotTop - plotBottom,
            0
        );

        chartTicks.forEach((hours, index) => {

            const position = index * 25;

            // Підпис шкали

            const label = document.createElement("span");

            label.textContent = `${hours} год`;

            Object.assign(label.style, {
                position: "absolute",
                left: "0",
                width: "36px",
                fontSize: "11px",
                lineHeight: "14px",
                textAlign: "right",
                color: "#9b93a5",
                background: "#ffffff",
                paddingRight: "3px",
                boxSizing: "border-box"
            });

            if (index === 0) {
                label.style.top = "0";
            } else if (index === chartTicks.length - 1) {
                label.style.bottom = "0";
            } else {
                label.style.top = `${position}%`;
                label.style.transform = "translateY(-50%)";
            }

            axis.appendChild(label);

            // Горизонтальна лінія сітки

            const gridLine = document.createElement("div");

            gridLine.className = "weekly-chart-gridline";

            Object.assign(gridLine.style, {
                position: "absolute",
                left: "49px",
                right: "15px",
                borderTop: "1px dashed #e8e2ed",
                zIndex: "1",
                pointerEvents: "none"
            });

            const lineTop = plotTop + plotHeight * (position / 100);

            gridLine.style.top = `${lineTop}px`;

            chartPlaceholder.appendChild(gridLine);

        });

        chartPlaceholder.appendChild(axis);
    }

    // =====================================
    // 6. ГРАФІК ЗА ОСТАННІ 7 ДНІВ
    // =====================================

    function renderWeeklyChart(entries) {

        const barsContainer = document.getElementById("weeklyChartBars");
        const emptyMessage = document.getElementById("weeklyChartEmpty");
        const daysContainer = document.getElementById("weeklyChartDays");

        if (!barsContainer || !emptyMessage || !daysContainer) {
            return;
        }

        const chartPlaceholder = barsContainer.closest(".chart-placeholder");

        if (!chartPlaceholder) {
            return;
        }

        barsContainer.innerHTML = "";
        daysContainer.innerHTML = "";

        const today = new Date();

        const days = [];

        for (let i = 6; i >= 0; i--) {

            const date = new Date(today);

            date.setHours(0, 0, 0, 0);
            date.setDate(today.getDate() - i);

            days.push(date);
        }

        const entryMap = new Map();

        entries.forEach(entry => {

            const key = getDateKey(
                entry.sleepDate || entry.sleepStart
            );

            if (key) {

                const existing = entryMap.get(key);

                if (
                    !existing ||
                    new Date(entry.sleepEnd) >
                    new Date(existing.sleepEnd)
                ) {
                    entryMap.set(key, entry);
                }
            }
        });

        const chartEntries = days.map(date => {

            const key = getDateKey(date);

            return {
                date,
                entry: entryMap.get(key) || null
            };

        });

        const hasData = chartEntries.some(item => {
            return item.entry && getDuration(item.entry) !== null;
        });

        emptyMessage.hidden = hasData;
        barsContainer.hidden = !hasData;

        const weekdays = [
            "Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"
        ];

        if (hasData) {

            renderWeeklyChartScale(
                chartPlaceholder,
                barsContainer
            );

        } else {

            // Повертаємо початкові відступи, якщо даних немає

            barsContainer.style.left = "";
            barsContainer.style.right = "";
            barsContainer.style.top = "";
            barsContainer.style.bottom = "";
            barsContainer.style.zIndex = "";
        }

        chartEntries.forEach(item => {

            const dayLabel = document.createElement("span");

            dayLabel.textContent = weekdays[item.date.getDay()];

            daysContainer.appendChild(dayLabel);

            if (!hasData) return;

            const column = document.createElement("div");

            column.className = "chart-bar-column";

            const track = document.createElement("div");

            track.className = "chart-bar-track";

            const fill = document.createElement("div");

            fill.className = "chart-bar-fill";

            if (item.entry) {

                const duration = getDuration(item.entry);

                if (duration !== null) {

                    const hours = duration / 60;

                    // Максимальна висота відповідає 12 годинам

                    const height = Math.min(
                        (hours / 12) * 100,
                        100
                    );

                    fill.style.height = `${Math.max(height, 2)}%`;

                    // Точне значення при наведенні

                    fill.title = formatDurationTooltip(duration);

                    // Додатково для доступності

                    fill.setAttribute(
                        "aria-label",
                        `${weekdays[item.date.getDay()]}: ${formatDurationTooltip(duration)}`
                    );

                } else {

                    fill.style.height = "2%";
                }

            } else {

                fill.style.height = "2%";

                fill.classList.add("chart-bar-empty");

                fill.title = "Немає запису за цей день";
            }

            track.appendChild(fill);

            column.appendChild(track);

            barsContainer.appendChild(column);

        });
    }

    // =====================================
    // 7. ОТРИМАННЯ ЗАПИСІВ ІЗ MONGODB
    // =====================================

    async function loadDashboard() {

        try {

const isEditing = Boolean(editingEntry);

if (isEditing && !editingEntryId) {
    throw new Error("Не вдалося визначити ID запису.");
}

const url = isEditing
    ? `/api/sleep/${encodeURIComponent(editingEntryId)}`
    : "/api/sleep";

const response = await fetch(url, {

    method: isEditing ? "PUT" : "POST",

    headers: {
        "Content-Type": "application/json"
    },

    body: JSON.stringify(data)

});


            const result = await response.json();

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Не вдалося отримати записи сну."
                );
            }

            const entries = Array.isArray(result.entries)
                ? result.entries
                : [];

            // Сортування від найновішого запису

            entries.sort((a, b) => {

                const dateA = new Date(
                    a.sleepEnd || a.sleepStart || a.sleepDate
                ).getTime();

                const dateB = new Date(
                    b.sleepEnd || b.sleepStart || b.sleepDate
                ).getTime();

                return dateB - dateA;
            });

            // Останній запис та всі записи користувача

if (entries.length > 0) {

    updateDashboard(entries[0], entries);

}
            // Графік

            renderWeeklyChart(entries);

        } catch (error) {

            console.error(
                "Помилка завантаження показників:",
                error
            );

            setText(
                "sleepQualityTitle",
                "Не вдалося завантажити дані"
            );

        }
    }

    // =====================================
    // 8. ЗАПУСК
    // =====================================

    loadDashboard();

});