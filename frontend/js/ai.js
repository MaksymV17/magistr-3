document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    // ==========================================
    // 1. КОРИСТУВАЧ ТА ДОСТУП
    // ==========================================

    let user = null;

    try {
        user = JSON.parse(sessionStorage.getItem("sleepMetricsUser") || "null");
    } catch (error) {
        user = null;
    }

    const userId = user?._id || user?.id || user?.userId;

    if (!userId || !user.email) {
        window.location.replace("login.html");
        return;
    }

    const $ = id => document.getElementById(id);

    const chatMessages = $("chatMessages");
    const chatForm = $("chatForm");
    const chatInput = $("chatInput");
    const sendButton = $("sendMessageButton");
    const clearButton = $("clearChatButton");

    if (!chatMessages || !chatForm || !chatInput || !sendButton) {
        console.error("AI chat: не знайдено необхідні елементи сторінки.");
        return;
    }

    // ==========================================
    // 2. ШАПКА, ВИХІД ТА МОБІЛЬНЕ МЕНЮ
    // ==========================================

    const displayName =
        user?.profile?.displayName ||
        user?.username ||
        user?.name ||
        user.email ||
        "Користувач";

    const initial = String(displayName).trim().charAt(0).toUpperCase() || "S";

    if ($("userAvatar")) {
        $("userAvatar").textContent = initial;
    }

    if ($("currentDate")) {
        $("currentDate").textContent =
            new Date().toLocaleDateString("uk-UA", {
                day: "numeric",
                month: "long",
                year: "numeric"
            }) + " р.";
    }

    function logout() {
        sessionStorage.removeItem("sleepMetricsUser");
        window.location.replace("login.html");
    }

    $("logoutButton")?.addEventListener("click", logout);
    $("topLogoutBtn")?.addEventListener("click", logout);

    const sidebar = $("sidebar");
    const mobileMenu = $("mobileMenu");

    mobileMenu?.addEventListener("click", () => {
        sidebar?.classList.toggle("open");
    });

    sidebar?.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            sidebar.classList.remove("open");
        });
    });

    document.addEventListener("click", event => {
        if (
            window.innerWidth <= 800 &&
            sidebar?.classList.contains("open") &&
            !sidebar.contains(event.target) &&
            !mobileMenu?.contains(event.target)
        ) {
            sidebar.classList.remove("open");
        }
    });

    // ==========================================
    // 3. ІСТОРІЯ ЧАТУ
    // ==========================================

    const storageKey = `sleepMetricsAIChat_${userId}`;
    const MAX_LOCAL_MESSAGES = 40;
    let history = [];
    let isSending = false;
    let typingElement = null;

    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");

        if (Array.isArray(saved)) {
            history = saved
                .filter(item =>
                    item &&
                    ["user", "assistant"].includes(item.role) &&
                    typeof item.text === "string"
                )
                .slice(-MAX_LOCAL_MESSAGES);
        }
    } catch (error) {
        console.warn("Не вдалося прочитати історію чату:", error);
        history = [];
    }

    function saveHistory() {
        history = history.slice(-MAX_LOCAL_MESSAGES);

        try {
            localStorage.setItem(storageKey, JSON.stringify(history));
        } catch (error) {
            console.warn("Не вдалося зберегти історію чату:", error);
        }
    }

    function getTimeLabel() {
        return new Date().toLocaleTimeString("uk-UA", {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function createAssistantAvatar() {
        const avatar = document.createElement("div");
        avatar.className = "message-avatar";
        avatar.innerHTML = `
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14.5 2.8A8.8 8.8 0 1 0 21.2 15a7.2 7.2 0 0 1-6.7-12.2Z"/>
                <path d="m17.5 2 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/>
            </svg>
        `;
        return avatar;
    }

    function renderWelcome() {
        const welcome = document.createElement("div");
        welcome.className = "chat-welcome";
        welcome.id = "chatWelcome";
        welcome.innerHTML = `
            <div class="welcome-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M14.5 2.8A8.8 8.8 0 1 0 21.2 15a7.2 7.2 0 0 1-6.7-12.2Z"/>
                    <path d="m17.5 2 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/>
                </svg>
            </div>
            <h3>Привіт! Чим можу допомогти?</h3>
            <p>
                Я SleepMetrics AI. Можемо поговорити про сон, звички,
                самопочуття або будь-яку іншу тему.
            </p>
            <div class="quick-prompts">
                <button type="button" class="prompt-chip" data-prompt="Як покращити якість сну?">Як покращити якість сну?</button>
                <button type="button" class="prompt-chip" data-prompt="Поясни простими словами, що таке HRV.">Що таке HRV?</button>
                <button type="button" class="prompt-chip" data-prompt="Допоможи скласти вечірній режим перед сном.">Вечірній режим</button>
                <button type="button" class="prompt-chip" data-prompt="Розкажи, як кофеїн впливає на сон.">Кофеїн і сон</button>
            </div>
        `;
        chatMessages.appendChild(welcome);
    }
function renderAssistantText(container, text) {
    container.textContent = "";

    String(text).split(/\r?\n/).forEach(line => {
        const row = document.createElement("div");

        if (!line.trim()) {
            row.appendChild(document.createElement("br"));
            container.appendChild(row);
            return;
        }

        const isHeading = /^#{1,6}\s+/.test(line);

        line = line
            .replace(/^#{1,6}\s+/, "")
            .replace(/^\s*[-*+]\s+/, "• ");

        const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);

        parts.forEach(part => {
            if (part.startsWith("**") && part.endsWith("**")) {
                const strong = document.createElement("strong");
                strong.textContent = part.slice(2, -2);
                row.appendChild(strong);
            } else if (part.startsWith("*") && part.endsWith("*")) {
                const em = document.createElement("em");
                em.textContent = part.slice(1, -1);
                row.appendChild(em);
            } else {
                row.appendChild(document.createTextNode(part));
            }
        });

        if (isHeading) {
            row.style.fontWeight = "700";
            row.style.fontSize = "16px";
            row.style.marginTop = "12px";
        }

        container.appendChild(row);
    });
}
    function appendMessage(role, text, options = {}) {
        const isUser = role === "user";
        const article = document.createElement("article");
        article.className = `chat-message ${isUser ? "user-message" : "assistant-message"}`;

        const avatar = isUser
            ? document.createElement("div")
            : createAssistantAvatar();

        if (isUser) {
            avatar.className = "message-avatar";
            avatar.textContent = initial;
        }

        const body = document.createElement("div");
        body.className = "message-body";

        const meta = document.createElement("div");
        meta.className = "message-meta";

        const author = document.createElement("span");
        author.className = "message-author";
        author.textContent = isUser ? "Ви" : "SleepMetrics AI";

        const time = document.createElement("span");
        time.className = "message-time";
        time.textContent = options.time || getTimeLabel();

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
if (isUser) {
    bubble.textContent = text;
} else {
    renderAssistantText(bubble, text);
}
        meta.append(author, time);
        body.append(meta, bubble);
        article.append(avatar, body);
        chatMessages.appendChild(article);

        if (options.scroll !== false) {
            scrollToBottom();
        }

        return article;
    }

    function appendNotice(text) {
        const notice = document.createElement("div");
        notice.className = "chat-notice";
        notice.textContent = text;
        chatMessages.appendChild(notice);
        scrollToBottom();
    }

    function renderHistory() {
        chatMessages.innerHTML = "";

        if (!history.length) {
            renderWelcome();
            return;
        }

        history.forEach(item => {
            appendMessage(item.role, item.text, {
                time: item.time,
                scroll: false
            });
        });

        scrollToBottom();
    }

    function scrollToBottom() {
        requestAnimationFrame(() => {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        });
    }

    // ==========================================
    // 4. ІНДИКАТОР ГЕНЕРАЦІЇ
    // ==========================================

    function showTyping() {
        hideTyping();

        typingElement = document.createElement("div");
        typingElement.className = "typing-indicator";
        typingElement.innerHTML = `
            <div class="message-avatar">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M14.5 2.8A8.8 8.8 0 1 0 21.2 15a7.2 7.2 0 0 1-6.7-12.2Z"/>
                </svg>
            </div>
            <div class="typing-bubble" aria-label="AI формує відповідь">
                <span></span><span></span><span></span>
            </div>
        `;
        chatMessages.appendChild(typingElement);
        scrollToBottom();
    }

    function hideTyping() {
        typingElement?.remove();
        typingElement = null;
    }

    function setBusy(value) {
        isSending = value;
        sendButton.disabled = value;
        chatInput.disabled = value;
        sendButton.setAttribute("aria-busy", String(value));
    }

    // ==========================================
    // 5. ВІДПРАВЛЕННЯ ПОВІДОМЛЕННЯ
    // ==========================================

    async function sendMessage(rawText) {
        const message = String(rawText || "").trim();

        if (!message || isSending) {
            return;
        }

        if (message.length > 5000) {
            appendNotice("Повідомлення задовге. Скороти його до 5000 символів.");
            return;
        }

        const welcome = $("chatWelcome");
        welcome?.remove();

        const historyForRequest = history.map(item => ({
            role: item.role,
            text: item.text
        }));

        history.push({
            role: "user",
            text: message,
            time: getTimeLabel()
        });

        saveHistory();
        appendMessage("user", message);

        chatInput.value = "";
        resizeInput();

        setBusy(true);
        showTyping();

        try {
            const response = await fetch("/api/gemini", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    userId,
                    message,
                    history: historyForRequest
                })
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok || !result.success || !result.reply) {
                throw new Error(
                    result.message ||
                    result.error ||
                    "Не вдалося отримати відповідь від AI."
                );
            }

            hideTyping();

            history.push({
                role: "assistant",
                text: result.reply,
                time: getTimeLabel()
            });

            saveHistory();
            appendMessage("assistant", result.reply);

        } catch (error) {
            hideTyping();
            console.error("AI chat error:", error);

            appendNotice(
                error.message ||
                "Не вдалося зв'язатися з AI. Перевір підключення та спробуй ще раз."
            );

        } finally {
            setBusy(false);
            chatInput.focus();
        }
    }

    chatForm.addEventListener("submit", event => {
        event.preventDefault();
        sendMessage(chatInput.value);
    });

    chatInput.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            chatForm.requestSubmit();
        }
    });

    function resizeInput() {
        chatInput.style.height = "auto";
        chatInput.style.height = `${Math.min(chatInput.scrollHeight, 130)}px`;
    }

    chatInput.addEventListener("input", resizeInput);

    // ==========================================
    // 6. ШВИДКІ ЗАПИТАННЯ
    // ==========================================

    chatMessages.addEventListener("click", event => {
        const chip = event.target.closest("[data-prompt]");

        if (!chip || isSending) {
            return;
        }

        sendMessage(chip.dataset.prompt);
    });

    // ==========================================
    // 7. ОЧИЩЕННЯ ІСТОРІЇ
    // ==========================================

    clearButton?.addEventListener("click", () => {
        if (!history.length) {
            return;
        }

        const confirmed = window.confirm(
            "Очистити історію цього чату? Цю дію не можна скасувати."
        );

        if (!confirmed) {
            return;
        }

        history = [];

        try {
            localStorage.removeItem(storageKey);
        } catch (error) {
            console.warn("Не вдалося очистити історію:", error);
        }

        renderHistory();
        chatInput.focus();
    });

    // ==========================================
    // 8. ПОЧАТКОВЕ ВІДОБРАЖЕННЯ
    // ==========================================

    renderHistory();
    chatInput.focus();
});
