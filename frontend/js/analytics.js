
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. КОРИСТУВАЧ І СТАН СТОРІНКИ
    // ==========================================

    let user = null;

    try {
        user = JSON.parse(sessionStorage.getItem("sleepMetricsUser"));
    } catch (error) {
        user = null;
    }

    const userId = user?._id || user?.id || user?.userId;

    if (!userId) {
        window.location.replace("login.html");
        return;
    }

    let allEntries = [];
    let currentPeriod = "30";
    const charts = {};

    const periodButtons = document.querySelectorAll(".period-button[data-period]");
    const loadingElement = document.getElementById("analyticsLoading");
    const emptyElement = document.getElementById("analyticsEmptyState");
    const contentElement = document.getElementById("analyticsContent");
    const messageElement = document.getElementById("analyticsMessage");

    // ==========================================
    // 2. ДОПОМІЖНІ ФУНКЦІЇ
    // ==========================================

    function getElement(selector) {
        return document.querySelector(selector);
    }

    function setText(selector, value) {
        const element = getElement(selector);
        if (element) element.textContent = value;
    }

    function getLocalDate() {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        return date;
    }

    function getEntryDate(entry) {
        if (!entry?.sleepDate) return null;

        const value = String(entry.sleepDate);
        const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

        if (dateOnly) {
            return new Date(
                Number(dateOnly[1]),
                Number(dateOnly[2]) - 1,
                Number(dateOnly[3])
            );
        }

        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
    }

    function formatDate(date) {
        if (!date) return "—";

        return new Intl.DateTimeFormat("uk-UA", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }).format(date);
    }

    function formatShortDate(date) {
        if (!date) return "";

        return new Intl.DateTimeFormat("uk-UA", {
            day: "2-digit",
            month: "2-digit"
        }).format(date);
    }

    function parseTimeToMinutes(value) {
        if (value === null || value === undefined || value === "") {
            return null;
        }

        const match = String(value).trim().match(/^(\d{1,2}):(\d{2})/);

        if (!match) return null;

        const hours = Number(match[1]);
        const minutes = Number(match[2]);

        if (
            !Number.isInteger(hours) ||
            !Number.isInteger(minutes) ||
            hours < 0 || hours > 23 ||
            minutes < 0 || minutes > 59
        ) {
            return null;
        }

        return hours * 60 + minutes;
    }

    function getDurationMinutes(entry) {
        const savedDuration = Number(entry?.durationMinutes);

        if (
            entry?.durationMinutes !== null &&
            entry?.durationMinutes !== undefined &&
            entry?.durationMinutes !== "" &&
            Number.isFinite(savedDuration) &&
            savedDuration > 0
        ) {
            return savedDuration;
        }

        const start = parseTimeToMinutes(entry?.sleepStart);
        const end = parseTimeToMinutes(entry?.sleepEnd);

        if (start === null || end === null || start === end) {
            return null;
        }

        let difference = end - start;

        if (difference < 0) {
            difference += 24 * 60;
        }

        return difference;
    }

    function getFieldValue(entry, field) {
        if (field === "durationMinutes") {
            return getDurationMinutes(entry);
        }

        return entry?.[field];
    }

    function getNumbers(entries, field) {
        return entries
            .map(entry => getFieldValue(entry, field))
            .filter(value =>
                value !== null &&
                value !== undefined &&
                value !== "" &&
                Number.isFinite(Number(value))
            )
            .map(Number);
    }

    function average(values) {
        if (!values.length) return null;

        return values.reduce(
            (total, value) => total + value, 0
        ) / values.length;
    }

    function averageField(entries, field) {
        return average(getNumbers(entries, field));
    }

    function formatDuration(minutes) {
        if (minutes === null || !Number.isFinite(minutes)) {
            return "—";
        }

        const rounded = Math.round(minutes);
        const hours = Math.floor(rounded / 60);
        const remainingMinutes = rounded % 60;

        return `${hours} год ${remainingMinutes} хв`;
    }

    function formatNumber(value, decimals = 1) {

    if (value === null || !Number.isFinite(Number(value))) {
        return "—";
    }

    return new Intl.NumberFormat("uk-UA", {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals
    }).format(Number(value));
}

    function formatTime(value) {
        if (!value) return "—";

        const minutes = parseTimeToMinutes(value);

        if (minutes !== null) {
            const hours = Math.floor(minutes / 60);
            const mins = minutes % 60;

            return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return new Intl.DateTimeFormat("uk-UA", {
            hour: "2-digit",
            minute: "2-digit"
        }).format(date);
    }

    function getClockMinutes(value) {
        let minutes = parseTimeToMinutes(value);

        if (minutes === null && value) {
            const date = new Date(value);

            if (!Number.isNaN(date.getTime())) {
                minutes = date.getHours() * 60 + date.getMinutes();
            }
        }

        if (minutes === null) return null;

        if (minutes < 12 * 60) {
            minutes += 24 * 60;
        }

        return minutes;
    }

    function averageClock(entries, field) {
        const values = entries
            .map(entry => getClockMinutes(entry[field]))
            .filter(value => value !== null);

        if (!values.length) return "—";

        const result = Math.round(average(values)) % (24 * 60);

        const hours = Math.floor(result / 60);
        const minutes = result % 60;

        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    }

    function calculateRegularity(entries) {

        function standardDeviation(field) {
            const values = entries
                .map(entry => getClockMinutes(entry[field]))
                .filter(value => value !== null);

            if (values.length < 2) return null;

            const mean = average(values);

            const variance = average(
                values.map(value => (value - mean) ** 2)
            );

            return Math.sqrt(variance);
        }

        const bedtimeDeviation = standardDeviation("sleepStart");
        const wakeDeviation = standardDeviation("sleepEnd");

        const deviations = [
            bedtimeDeviation,
            wakeDeviation
        ].filter(value => value !== null);

        if (!deviations.length) return "Недостатньо даних";

        const meanDeviation = average(deviations);

        if (meanDeviation < 30) return "Висока";
        if (meanDeviation < 60) return "Помірна";

        return "Нестабільна";
    }

    // ==========================================
    // 3. ФІЛЬТРАЦІЯ ЗА ПЕРІОДОМ
    // ==========================================

    function getFilteredEntries() {

        if (currentPeriod === "all") {
            return [...allEntries];
        }

        const days = Number(currentPeriod);
        const today = getLocalDate();

        const startDate = new Date(today);
        startDate.setDate(today.getDate() - days + 1);

        const endDate = new Date(today);
        endDate.setHours(23, 59, 59, 999);

        return allEntries.filter(entry => {
            const date = getEntryDate(entry);

            return date &&
                date >= startDate &&
                date <= endDate;
        });
    }

    function updatePeriodDescription() {

        const descriptions = {
            "7": "Показники за останні 7 днів",
            "30": "Показники за останні 30 днів",
            "90": "Показники за останні 90 днів",
            "all": "Показники за весь час"
        };

        setText(
            "#periodDescription",
            descriptions[currentPeriod] || ""
        );
    }

    // ==========================================
    // 4. СТАН СТОРІНКИ
    // ==========================================

    function setLoading(isLoading) {
        if (loadingElement) {
            loadingElement.hidden = !isLoading;
        }
    }

    function showMessage(message, type = "error") {

        if (!messageElement) return;

        messageElement.textContent = message;
        messageElement.className = `analytics-message ${type}`;
        messageElement.hidden = false;
    }

    function hideMessage() {
        if (messageElement) {
            messageElement.hidden = true;
        }
    }

    function showEmptyState(isEmpty) {

        if (emptyElement) {
            emptyElement.hidden = !isEmpty;
        }

        const sections = document.querySelectorAll(
            ".statistics-section, " +
            ".charts-section, " +
            ".biometrics-section, " +
            ".regularity-section, " +
            ".recent-records-section"
        );

        sections.forEach(section => {
            section.hidden = isEmpty;
        });
    }

    // ==========================================
    // 5. ОТРИМАННЯ ДАНИХ ІЗ MONGODB
    // ==========================================

    async function loadSleepData() {

        setLoading(true);
        hideMessage();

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
                    "Не вдалося отримати дані про сон."
                );
            }

            allEntries = Array.isArray(result.entries)
                ? result.entries
                : [];

            allEntries.sort((a, b) => {
                return (
                    (getEntryDate(b)?.getTime() || 0) -
                    (getEntryDate(a)?.getTime() || 0)
                );
            });

            renderAnalytics();

        } catch (error) {

            console.error("Analytics error:", error);

            showMessage(
                error.message ||
                "Помилка завантаження аналітики."
            );

            if (contentElement) {
                contentElement.hidden = true;
            }

            if (emptyElement) {
                emptyElement.hidden = true;
            }

        } finally {

            setLoading(false);

        }
    }

    // ==========================================
    // 6. ЗАГАЛЬНА СТАТИСТИКА
    // ==========================================

    function renderStatistics(entries) {

        const totalRecords = entries.length;

        const avgDuration = averageField(entries, "durationMinutes");
// Середня якість сну за ВСІ записи користувача
        const avgQuality = averageField(allEntries, "sleepQuality");
        const avgHeartRate = averageField(entries, "heartRate");
        const avgHRV = averageField(entries, "hrv");
        const avgSpO2 = averageField(entries, "spo2");
        const avgRespiratoryRate = averageField(entries, "respiratoryRate");
        const avgAwakenings = averageField(entries, "awakenings");

        setText(
            "#totalRecords, #totalSleepRecords, [data-stat='records']",
            totalRecords
        );

        setText(
            "#avgSleepDuration, #averageDuration, #avgDuration, [data-stat='duration']",
            formatDuration(avgDuration)
        );

        setText(
            "#avgSleepDurationHint",
            avgDuration === null
                ? "Немає даних"
                : "Середнє значення за обраний період"
        );

        setText(
    "#avgSleepQuality, #averageQuality, #avgQuality, [data-stat='quality']",
    avgQuality === null
        ? "—"
        : `${formatNumber(avgQuality, 1)} / 5`
);

setText(
    "#avgSleepQualityHint",
    avgQuality === null
        ? "Немає оцінок"
        : "Середня оцінка за всіма записами"
);

        setText(
            "#avgSleepQualityHint",
            avgQuality === null
                ? "Немає оцінок"
                : "Середня оцінка за шкалою 1–5"
        );

        setText(
            "#averageHeartRate, #avgHeartRate, [data-stat='heart-rate']",
            avgHeartRate === null
                ? "—"
                : `${Math.round(avgHeartRate)} уд./хв`
        );

        setText(
            "#avgHeartRateHint",
            avgHeartRate === null
                ? "Немає вимірювань"
                : "Середнє значення за обраний період"
        );

        setText(
            "#averageHRV, #avgHRV, [data-stat='hrv']",
            avgHRV === null
                ? "—"
                : `${Math.round(avgHRV)} мс`
        );

        setText(
            "#averageSpO2, #avgSpO2, [data-stat='spo2']",
            avgSpO2 === null
                ? "—"
                : `${formatNumber(avgSpO2)} %`
        );

        setText(
            "#averageRespiratoryRate, #avgRespiratoryRate, [data-stat='respiratory-rate']",
            avgRespiratoryRate === null
                ? "—"
                : `${formatNumber(avgRespiratoryRate)} /хв`
        );

        setText(
            "#averageAwakenings, #avgAwakenings, [data-stat='awakenings']",
            avgAwakenings === null
                ? "—"
                : formatNumber(avgAwakenings)
        );

        setText(
            "#averageBedtime",
            averageClock(entries, "sleepStart")
        );

        setText(
            "#averageWakeTime",
            averageClock(entries, "sleepEnd")
        );

        setText(
            "#sleepRegularity",
            calculateRegularity(entries)
        );

        setText(
            "#averageDaytimeSleep",
            formatDuration(
                averageField(entries, "daytimeSleepMinutes")
            )
        );
    }

    // ==========================================
    // 7. ГРАФІКИ CHART.JS
    // ==========================================

    function createChart(
        canvasId,
        entries,
        field,
        title,
        color,
        unit
    ) {

        const canvas = document.getElementById(canvasId);

        if (!canvas) {
            console.warn(`Не знайдено canvas #${canvasId}`);
            return;
        }

        if (typeof Chart === "undefined") {
            console.error("Chart.js не підключений.");

            showMessage(
                "Не вдалося завантажити бібліотеку графіків. Онови сторінку."
            );

            return;
        }

        if (charts[canvasId]) {
            charts[canvasId].destroy();
        }

        const sortedEntries = [...entries].sort(
            (a, b) =>
                (getEntryDate(a)?.getTime() || 0) -
                (getEntryDate(b)?.getTime() || 0)
        );

        const labels = sortedEntries.map(entry =>
            formatShortDate(getEntryDate(entry))
        );

        const values = sortedEntries.map(entry => {

            const value = getFieldValue(entry, field);

            if (
                value === null ||
                value === undefined ||
                value === "" ||
                !Number.isFinite(Number(value))
            ) {
                return null;
            }

            return field === "durationMinutes"
                ? Number(value) / 60
                : Number(value);
        });

        const plot = canvas.closest(".chart-plot");

        if (plot) {
            plot.style.height = "260px";
        }

        charts[canvasId] = new Chart(canvas, {

            type: "line",

            data: {
                labels,

                datasets: [{
                    label: title,
                    data: values,
                    borderColor: color,
                    backgroundColor: `${color}20`,
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.35,
                    spanGaps: true,
                    pointRadius: 4,
                    pointHoverRadius: 7,
                    pointBackgroundColor: color
                }]
            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                interaction: {
                    intersect: false,
                    mode: "index"
                },

                plugins: {

                    legend: {
                        display: false
                    },

                    tooltip: {

                        backgroundColor: "#332443",
                        padding: 12,

                        callbacks: {

                            label: context =>
                                `${title}: ${formatNumber(context.raw)} ${unit}`

                        }
                    }
                },

                scales: {

                    x: {

                        grid: {
                            display: false
                        },

                        ticks: {
                            maxRotation: 0,
                            autoSkip: true,
                            maxTicksLimit: 10
                        }
                    },

                    y: {

                        beginAtZero: false,

                        grid: {
                            color: "#f0ebf5"
                        },

                        ticks: {

                            callback: value =>
                                `${value} ${unit}`

                        }
                    }
                }
            }
        });
    }

    function renderCharts(entries) {

        createChart(
            "durationChart",
            entries,
            "durationMinutes",
            "Тривалість сну",
            "#965bd4",
            "год"
        );

        createChart(
            "qualityChart",
            entries,
            "sleepQuality",
            "Якість сну",
            "#ed79a0",
            "/ 5"
        );

        createChart(
            "heartRateChart",
            entries,
            "heartRate",
            "Середній пульс",
            "#619fe2",
            "уд./хв"
        );

        createChart(
            "hrvChart",
            entries,
            "hrv",
            "Варіабельність пульсу",
            "#9b75dc",
            "мс"
        );

        createChart(
            "spo2Chart",
            entries,
            "spo2",
            "Насичення киснем",
            "#60b99a",
            "%"
        );

        createChart(
            "respiratoryChart",
            entries,
            "respiratoryRate",
            "Частота дихання",
            "#65a9cb",
            "/хв"
        );
    }

    // ==========================================
    // 8. ОСТАННІ ЗАПИСИ СНУ
    // ==========================================

    function renderRecentRecords(entries) {

        const tableBody = document.getElementById("recentRecordsBody");

        if (!tableBody) return;

        tableBody.innerHTML = "";

        const recentEntries = [...entries]
            .sort((a, b) =>
                (getEntryDate(b)?.getTime() || 0) -
                (getEntryDate(a)?.getTime() || 0)
            )
            .slice(0, 5);

        if (!recentEntries.length) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 6;

            cell.textContent =
                "Записів за цей період немає.";

            row.appendChild(cell);
            tableBody.appendChild(row);

            return;
        }

        recentEntries.forEach(entry => {

            const row = document.createElement("tr");

            const values = [

                formatDate(getEntryDate(entry)),

                formatTime(entry.sleepStart),

                formatTime(entry.sleepEnd),

                formatDuration(
                    getDurationMinutes(entry)
                ),

                entry.sleepQuality != null
                    ? `${entry.sleepQuality} / 5`
                    : "—",

                entry.heartRate != null
                    ? `${entry.heartRate} уд./хв`
                    : "—"

            ];

            values.forEach(value => {

                const cell = document.createElement("td");

                cell.textContent = value;

                row.appendChild(cell);

            });

            tableBody.appendChild(row);

        });
    }

    // ==========================================
    // 9. ПЕРЕМИКАННЯ ПЕРІОДІВ
    // ==========================================

    periodButtons.forEach(button => {

        button.addEventListener("click", () => {

            periodButtons.forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            currentPeriod = button.dataset.period;

            renderAnalytics();

        });

    });

    // ==========================================
    // 10. ОНОВЛЕННЯ АНАЛІТИКИ
    // ==========================================

    function renderAnalytics() {

        const filteredEntries = getFilteredEntries();

        const isEmpty = filteredEntries.length === 0;

        updatePeriodDescription();

        showEmptyState(isEmpty);

        if (contentElement) {
            contentElement.hidden = isEmpty;
        }

        if (isEmpty) {

            if (emptyElement) {

                const title =
                    emptyElement.querySelector("#emptyTitle");

                const description =
                    emptyElement.querySelector("#emptyDescription");

                if (title) {

                    title.textContent = allEntries.length
                        ? "За цей період записів немає"
                        : "Твоя історія сну починається тут";

                }

                if (description) {

                    description.textContent = allEntries.length
                        ? "Обери інший період або додай новий запис сну."
                        : "Додай перший запис у щоденник сну, щоб побачити персональну аналітику.";

                }
            }

            renderStatistics([]);

            renderRecentRecords([]);

            return;
        }

        renderStatistics(filteredEntries);

        renderCharts(filteredEntries);

        renderRecentRecords(filteredEntries);
    }

    // ==========================================
    // 11. НАВІГАЦІЯ ТА ВИХІД
    // ==========================================

    function logout() {

        sessionStorage.removeItem("sleepMetricsUser");

        window.location.replace("login.html");
    }

    document
        .getElementById("topLogoutBtn")
        ?.addEventListener("click", logout);

    document
        .getElementById("sidebarLogoutBtn")
        ?.addEventListener("click", logout);

    const mobileMenu =
        document.getElementById("mobileMenu");

    const sidebar =
        document.getElementById("sidebar");

    if (mobileMenu && sidebar) {

        mobileMenu.addEventListener("click", () => {

            sidebar.classList.toggle("open");

        });
    }

    const currentDate =
        document.getElementById("currentDate");

    if (currentDate) {

        currentDate.textContent =
            new Intl.DateTimeFormat("uk-UA", {
                day: "numeric",
                month: "long",
                year: "numeric"
            }).format(new Date()) + " р.";

    }

    const userAvatar =
        document.getElementById("userAvatar");

    if (userAvatar) {

        const displayName =
            user?.username ||
            user?.name ||
            user?.email ||
            "S";

        userAvatar.textContent =
            String(displayName).trim().charAt(0).toUpperCase();

    }

    // ==========================================
    // 12. ЗАПУСК АНАЛІТИКИ
    // ==========================================

    updatePeriodDescription();

    loadSleepData();

});
