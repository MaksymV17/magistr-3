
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

    
// Поточний період аналізу
let selectedPeriod = 30;

function updatePeriodInterface() {
    const label = $("analysisPeriodLabel");
    const durationLabel = $("statDurationPeriod");

    if (label) {
        label.textContent = `Останні ${selectedPeriod} днів`;
    }

    if (durationLabel) {
        durationLabel.textContent =
            `Середнє за ${selectedPeriod} днів`;
    }

    document.querySelectorAll("[data-analysis-period]")
        .forEach(button => {
            const active =
                Number(button.dataset.analysisPeriod) === selectedPeriod;

            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
}

// Обробники перемикання
document.querySelectorAll("[data-analysis-period]")
    .forEach(button => {
        button.addEventListener("click", () => {
            const period = Number(button.dataset.analysisPeriod);

            if (![7, 30].includes(period)) return;
            if (period === selectedPeriod) return;

            selectedPeriod = period;
            updatePeriodInterface();
            loadRecommendations();
        });
    });


    // ==========================================
    // 2. ІНФОРМАЦІЯ ПРО КОРИСТУВАЧА
    // ==========================================

    const initial = (
        user.profile?.displayName ||
        user.email ||
        "S"
    ).charAt(0).toUpperCase();

    if ($("userAvatar")) {
        $("userAvatar").textContent = initial;
    }

    if ($("currentDate")) {
        $("currentDate").textContent =
            new Date().toLocaleDateString("uk-UA", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });
    }


    // ==========================================
    // 3. ВИХІД З АКАУНТУ
    // ==========================================

    function logout() {
        sessionStorage.removeItem("sleepMetricsUser");
        window.location.replace("login.html");
    }

    $("logoutButton")?.addEventListener("click", logout);
    $("topLogoutBtn")?.addEventListener("click", logout);


    // ==========================================
    // 4. МОБІЛЬНЕ МЕНЮ
    // ==========================================

    $("mobileMenu")?.addEventListener("click", () => {
        $("sidebar")?.classList.toggle("open");
    });


    // ==========================================
    // 5. ДОПОМІЖНІ ФУНКЦІЇ
    // ==========================================

    function setText(id, value) {
        const element = $(id);

        if (element) {
            element.textContent = value;
        }
    }

    function formatNumber(value, digits = 1) {
        if (
            value === null ||
            value === undefined ||
            !Number.isFinite(Number(value))
        ) {
            return "—";
        }

        return new Intl.NumberFormat("uk-UA", {
            maximumFractionDigits: digits
        }).format(Number(value));
    }

    function formatDuration(minutes) {
        if (
            minutes === null ||
            minutes === undefined ||
            !Number.isFinite(Number(minutes))
        ) {
            return "—";
        }

        const total = Math.round(Number(minutes));
        const hours = Math.floor(total / 60);
        const remaining = total % 60;

        return `${hours} год ${remaining} хв`;
    }

    function showStatus(message, type = "info") {
        const box = $("recommendationsStatus");

        if (!box) return;

        box.textContent = message;
        box.className = "recommendations-status";

        if (type === "error") {
            box.classList.add("error");
        }

        box.hidden = false;
    }

    function hideStatus() {
        const box = $("recommendationsStatus");

        if (box) {
            box.hidden = true;
        }
    }


    // ==========================================
    // 6. ІКОНКИ КАТЕГОРІЙ
    // ==========================================

    function getIcon(category) {
        const icons = {
            sleep: "🌙",
            heart: "♥",
            breathing: "◉",
            lifestyle: "✦"
        };

        return icons[category] || "✦";
    }


    // ==========================================
    // 7. ПРІОРИТЕТИ
    // ==========================================

    function getPriority(priority) {
        const values = {
            high: {
                text: "Важливо",
                className: "priority-high"
            },
            medium: {
                text: "Увага",
                className: "priority-medium"
            },
            low: {
                text: "Інформація",
                className: "priority-low"
            }
        };

        return values[String(priority || "").toLowerCase()]
            || values.low;
    }


    // ==========================================
    // 8. СТВОРЕННЯ КАРТОК
    // ==========================================

    function createCard({
        title,
        description,
        priority = "low",
        category = "sleep",
        type = "recommendation"
    }) {

        const card = document.createElement("article");

        card.className = "recommendation-card";

        if (type === "attention") {
            card.classList.add(
                `attention-${priority}`
            );
        }

        if (type === "positive") {
            card.classList.add("positive-card");
        }

        const top = document.createElement("div");
        top.className = "recommendation-card-top";

        const icon = document.createElement("div");
        icon.className = "recommendation-card-icon";
        icon.textContent = getIcon(category);

        const priorityInfo = getPriority(priority);

        const badge = document.createElement("span");
        badge.className =
            `recommendation-priority ${priorityInfo.className}`;

        badge.textContent = type === "positive"
            ? "Позитивна зміна"
            : priorityInfo.text;

        top.append(icon, badge);

        const heading = document.createElement("h3");
        heading.textContent = title || "Аналіз показника";

        const paragraph = document.createElement("p");
        paragraph.textContent = description || "";

        card.append(top, heading, paragraph);

        return card;
    }


    // ==========================================
    // 9. ВІДОБРАЖЕННЯ КАРТОК
    // ==========================================

    function renderCards(containerId, items, type) {
        const container = $(containerId);

        if (!container) return;

        container.replaceChildren();

        if (!Array.isArray(items) || items.length === 0) {
            const empty = document.createElement("div");

            empty.className = "recommendations-empty";

            const messages = {
                attention:
                    "За наявними даними підтверджених проблем не виявлено.",
                recommendation:
                    "Поки що немає достатньо даних для персональних рекомендацій.",
                positive:
                    "Позитивних змін поки не вдалося підтвердити."
            };

            empty.textContent = messages[type];

            container.appendChild(empty);

            return;
        }

        items.forEach(item => {
            container.appendChild(
                createCard({
                    title: item.title,
                    description: item.description,
                    priority:
                        type === "attention"
                            ? item.severity
                            : item.priority,
                    category: item.category,
                    type
                })
            );
        });
    }


    // ==========================================
    // 10. ВІДОБРАЖЕННЯ СТАТИСТИКИ
    // ==========================================

 

function renderStatistics(data) {
    const stats =
        data.statistics?.selected ||
        data.statistics?.last30Days ||
        data.statistics?.last7Days ||
        {};

    setText("statRecords", stats.records ?? 0);

    setText(
        "statDuration",
        formatDuration(stats.durationMinutes)
    );

    setText(
        "statQuality",
        stats.quality == null
            ? "—"
            : `${formatNumber(stats.quality)} / 5`
    );

    setText(
        "statHeartRate",
        stats.heartRate == null
            ? "—"
            : `${formatNumber(stats.heartRate, 0)} уд/хв`
    );

    updatePeriodInterface();
}





    // ==========================================
    // 11. ОЧИЩЕННЯ СТОРІНКИ
    // ==========================================

    function showEmptyData() {
        setText(
            "recommendationSummary",
            "Поки що немає записів сну за останні 30 днів. Додай дані до щоденника, щоб отримати персональний аналіз."
        );

        setText("statRecords", "0");
        setText("statDuration", "—");
        setText("statQuality", "—");
        setText("statHeartRate", "—");

        renderCards("attentionContainer", [], "attention");
        renderCards("recommendationsContainer", [], "recommendation");
        renderCards("positiveContainer", [], "positive");

        setText("attentionCount", "0");
        setText("recommendationCount", "0");
        setText("positiveCount", "0");
    }


    // ==========================================
    // 12. ЗАВАНТАЖЕННЯ РЕКОМЕНДАЦІЙ
    // ==========================================

    async function loadRecommendations() {
        const button = $("refreshRecommendations");

        if (button?.disabled) return;

        if (button) {
            button.disabled = true;
            button.classList.add("loading");
        }

        hideStatus();

        setText(
            "recommendationSummary",
            "AI аналізує твої показники сну..."
        );

        try {
            const response = await fetch(
                `/api/recommendations?userId=${encodeURIComponent(userId)}&period=${selectedPeriod}`,
                {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    },
                    cache: "no-store"
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message ||
                    "Не вдалося завантажити рекомендації."
                );
            }

            if (!data.hasData) {
                showEmptyData();

                showStatus(
                    data.message ||
                    "Недостатньо даних для аналізу."
                );

                return;
            }

            // Загальний висновок
            setText(
                "recommendationSummary",
                data.summary ||
                "Аналіз завершено. Переглянь персональні результати нижче."
            );

            // Статистика
            renderStatistics(data);

            // Проблеми
            const attention = Array.isArray(data.attentionPoints)
                ? data.attentionPoints
                : [];

            renderCards(
                "attentionContainer",
                attention,
                "attention"
            );

            setText("attentionCount", attention.length);

            // Рекомендації
            const recommendations = Array.isArray(data.recommendations)
                ? data.recommendations
                : [];

            renderCards(
                "recommendationsContainer",
                recommendations,
                "recommendation"
            );

            setText(
                "recommendationCount",
                recommendations.length
            );

            // Позитивні зміни
            const positive = Array.isArray(data.positiveChanges)
                ? data.positiveChanges
                : [];

            renderCards(
                "positiveContainer",
                positive,
                "positive"
            );

            setText("positiveCount", positive.length);

            // Дата аналізу
            if (data.generatedAt) {
                const date = new Date(data.generatedAt);

                showStatus(
                    `Аналіз оновлено: ${date.toLocaleString("uk-UA")}`
                );
            }

        } catch (error) {
            console.error(
                "Recommendations loading error:",
                error
            );

            showStatus(
                error.message ||
                "Сталася помилка під час аналізу.",
                "error"
            );

            setText(
                "recommendationSummary",
                "Не вдалося сформувати аналіз. Спробуй оновити сторінку."
            );

        } finally {
            if (button) {
                button.disabled = false;
                button.classList.remove("loading");
            }
        }
    }


    // ==========================================
    // 13. КНОПКА ОНОВЛЕННЯ
    // ==========================================

    $("refreshRecommendations")?.addEventListener(
        "click",
        loadRecommendations
    );


    // ==========================================
    // 14. ЗАПУСК
    // ==========================================

    loadRecommendations();

});
