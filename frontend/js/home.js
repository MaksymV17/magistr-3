
// ==========================================
// SLEEPMETRICS — HOME PAGE
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    const header = document.getElementById('header');

    const menuButton = document.getElementById('mobileMenuButton');

    const navigation = document.getElementById('mainNavigation');


    // ---------- MOBILE MENU ----------

    if (menuButton && header && navigation) {

        menuButton.addEventListener('click', () => {

            const isOpen = header.classList.toggle('menu-open');

            menuButton.setAttribute(
                'aria-expanded',
                String(isOpen)
            );

            menuButton.setAttribute(
                'aria-label',
                isOpen ? 'Закрити меню' : 'Відкрити меню'
            );

        });


        // Закриття меню після переходу

        navigation.querySelectorAll('a').forEach(link => {

            link.addEventListener('click', () => {

                header.classList.remove('menu-open');

                menuButton.setAttribute('aria-expanded', 'false');

                menuButton.setAttribute(
                    'aria-label',
                    'Відкрити меню'
                );

            });

        });


        // Закриття при натисканні поза меню

        document.addEventListener('click', event => {

            if (
                !header.contains(event.target) &&
                header.classList.contains('menu-open')
            ) {

                header.classList.remove('menu-open');

                menuButton.setAttribute('aria-expanded', 'false');

                menuButton.setAttribute(
                    'aria-label',
                    'Відкрити меню'
                );

            }

        });


        // Закриття клавішею Escape

        document.addEventListener('keydown', event => {

            if (event.key === 'Escape') {

                header.classList.remove('menu-open');

                menuButton.setAttribute('aria-expanded', 'false');

                menuButton.setAttribute(
                    'aria-label',
                    'Відкрити меню'
                );

            }

        });

    }


    // ---------- HEADER SCROLL EFFECT ----------

    const updateHeader = () => {

        if (!header) return;

        if (window.scrollY > 30) {

            header.classList.add('scrolled');

        } else {

            header.classList.remove('scrolled');

        }

    };


    window.addEventListener('scroll', updateHeader, {
        passive: true
    });

    updateHeader();


    console.log('SleepMetrics: головна сторінка завантажена.');

});

// ==========================================
// SLEEPMETRICS — SLEEP FACTS CAROUSEL
// ==========================================
 
// ==========================================
// SLEEPMETRICS — SIMPLE CAROUSEL
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    const track = document.querySelector('[data-facts-track]');
    const prev = document.querySelector('[data-facts-prev]');
    const next = document.querySelector('[data-facts-next]');

    const currentCounter = document.querySelector('[data-facts-current]');
    const totalCounter = document.querySelector('[data-facts-total]');

    if (!track || !prev || !next) return;

    const cards = [...track.querySelectorAll('.fact-card')];

    if (!cards.length) return;

    let activeIndex = 0;
    let programmaticScroll = false;
    let scrollTimer;


    // ======================================
    // UPDATE COUNTER AND ACTIVE CARD
    // ======================================

    function updateInterface() {

        // Лічильник

        currentCounter.textContent =
            String(activeIndex + 1).padStart(2, '0');

        totalCounter.textContent =
            String(cards.length).padStart(2, '0');


        // Виділення активної картки

        cards.forEach((card, index) => {

            card.classList.toggle(
                'is-current',
                index === activeIndex
            );

        });


        // Стрілки

        prev.disabled = activeIndex === 0;

        next.disabled = activeIndex === cards.length - 1;

    }


    // ======================================
    // KEEP ACTIVE CARD VISIBLE
    // ======================================

    function showCard(index, behavior = 'smooth') {

        const card = cards[index];

        const trackRect = track.getBoundingClientRect();

        const cardRect = card.getBoundingClientRect();

        const styles = getComputedStyle(track);

        const paddingLeft = parseFloat(styles.paddingLeft) || 0;

        const paddingRight = parseFloat(styles.paddingRight) || 0;

        const visibleLeft = trackRect.left + track.clientLeft + paddingLeft;

        const visibleRight =
            trackRect.left + track.clientLeft +
            track.clientWidth - paddingRight;

        let difference = 0;


        // Картка знаходиться ліворуч

        if (cardRect.left < visibleLeft) {

            difference = cardRect.left - visibleLeft;

        }

        // Картка знаходиться праворуч

        else if (cardRect.right > visibleRight) {

            difference = cardRect.right - visibleRight;

        }


        if (Math.abs(difference) < 2) return;

        const maxScroll = track.scrollWidth - track.clientWidth;

        const target = Math.max(
            0,
            Math.min(maxScroll, track.scrollLeft + difference)
        );


        programmaticScroll = true;

        clearTimeout(scrollTimer);

        track.scrollTo({
            left: target,
            behavior: behavior
        });


        scrollTimer = setTimeout(() => {

            programmaticScroll = false;

        }, behavior === 'smooth' ? 650 : 50);

    }


    // ======================================
    // NEXT / PREVIOUS
    // ======================================

    next.addEventListener('click', () => {

        if (activeIndex < cards.length - 1) {

            activeIndex++;

            updateInterface();

            showCard(activeIndex);

        }

    });


    prev.addEventListener('click', () => {

        if (activeIndex > 0) {

            activeIndex--;

            updateInterface();

            showCard(activeIndex);

        }

    });


    // ======================================
    // MANUAL SCROLL
    // ======================================

    track.addEventListener('scroll', () => {

        if (programmaticScroll) return;

        clearTimeout(scrollTimer);

        scrollTimer = setTimeout(() => {

            const trackRect = track.getBoundingClientRect();

            const styles = getComputedStyle(track);

            const leftEdge =
                trackRect.left +
                track.clientLeft +
                (parseFloat(styles.paddingLeft) || 0);

            let closestIndex = activeIndex;

            let smallestDistance = Infinity;


            cards.forEach((card, index) => {

                const rect = card.getBoundingClientRect();

                if (rect.right <= leftEdge) return;

                const distance = Math.abs(rect.left - leftEdge);

                if (distance < smallestDistance) {

                    smallestDistance = distance;

                    closestIndex = index;

                }

            });


            activeIndex = closestIndex;

            updateInterface();

        }, 150);

    }, { passive: true });


    // ======================================
    // RESIZE
    // ======================================

    window.addEventListener('resize', () => {

        showCard(activeIndex, 'auto');

    });


    // ======================================
    // INITIALIZATION
    // ======================================

    updateInterface();

    console.log('SleepMetrics carousel ready');

});

// ==========================================
// SLEEPMETRICS — HEALTHY HABITS CAROUSEL
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    const track = document.querySelector('[data-habits-track]');

    const prev = document.querySelector('[data-habits-prev]');

    const next = document.querySelector('[data-habits-next]');

    const currentCounter = document.querySelector('[data-habits-current]');

    const totalCounter = document.querySelector('[data-habits-total]');


    if (!track || !prev || !next) return;


    const cards = [...track.querySelectorAll('.habit-card')];

    if (!cards.length) return;


    let activeIndex = 0;

    let programmaticScroll = false;

    let programmaticTimer;

    let manualScrollTimer;


    // ======================================
    // UPDATE INTERFACE
    // ======================================

    function updateInterface() {

        currentCounter.textContent =
            String(activeIndex + 1).padStart(2, '0');

        totalCounter.textContent =
            String(cards.length).padStart(2, '0');


        cards.forEach((card, index) => {

            card.classList.toggle(
                'is-current',
                index === activeIndex
            );

        });


        prev.disabled = activeIndex === 0;

        next.disabled = activeIndex === cards.length - 1;

    }


    // ======================================
    // KEEP ACTIVE CARD VISIBLE
    // ======================================

    function showCard(index, behavior = 'smooth') {

        const card = cards[index];

        const trackRect = track.getBoundingClientRect();

        const cardRect = card.getBoundingClientRect();

        const styles = getComputedStyle(track);

        const paddingLeft = parseFloat(styles.paddingLeft) || 0;

        const paddingRight = parseFloat(styles.paddingRight) || 0;

        const visibleLeft =
            trackRect.left + track.clientLeft + paddingLeft;

        const visibleRight =
            trackRect.left + track.clientLeft +
            track.clientWidth - paddingRight;

        let difference = 0;


        if (cardRect.left < visibleLeft) {

            difference = cardRect.left - visibleLeft;

        } else if (cardRect.right > visibleRight) {

            difference = cardRect.right - visibleRight;

        }


        if (Math.abs(difference) < 2) return;


        const maxScroll = track.scrollWidth - track.clientWidth;

        const target = Math.max(
            0,
            Math.min(maxScroll, track.scrollLeft + difference)
        );


        programmaticScroll = true;

        clearTimeout(programmaticTimer);

        track.scrollTo({

            left: target,

            behavior

        });


        programmaticTimer = setTimeout(() => {

            programmaticScroll = false;

        }, behavior === 'smooth' ? 650 : 50);

    }


    // ======================================
    // NEXT / PREVIOUS
    // ======================================

    next.addEventListener('click', () => {

        if (activeIndex < cards.length - 1) {

            activeIndex++;

            updateInterface();

            showCard(activeIndex);

        }

    });


    prev.addEventListener('click', () => {

        if (activeIndex > 0) {

            activeIndex--;

            updateInterface();

            showCard(activeIndex);

        }

    });


    // ======================================
    // MANUAL SCROLL
    // ======================================

    track.addEventListener('scroll', () => {

        if (programmaticScroll) return;

        clearTimeout(manualScrollTimer);

        manualScrollTimer = setTimeout(() => {

            const trackRect = track.getBoundingClientRect();

            const styles = getComputedStyle(track);

            const leftEdge =
                trackRect.left +
                track.clientLeft +
                (parseFloat(styles.paddingLeft) || 0);

            let closestIndex = activeIndex;

            let smallestDistance = Infinity;


            cards.forEach((card, index) => {

                const rect = card.getBoundingClientRect();

                if (rect.right <= leftEdge) return;

                const distance = Math.abs(rect.left - leftEdge);

                if (distance < smallestDistance) {

                    smallestDistance = distance;

                    closestIndex = index;

                }

            });


            activeIndex = closestIndex;

            updateInterface();

        }, 150);

    }, { passive: true });


    // ======================================
    // RESIZE
    // ======================================

    window.addEventListener('resize', () => {

        showCard(activeIndex, 'auto');

    });


    // ======================================
    // INITIALIZATION
    // ======================================

    updateInterface();

    console.log(
        'SleepMetrics: Healthy Habits Carousel ready. Cards:',
        cards.length
    );

});

/* ==========================================
   KNOWLEDGE LIBRARY — SEARCH AND FILTER
========================================== */

(() => {

    const searchInput = document.getElementById('knowledgeSearch');
    const filterButtons = document.querySelectorAll('[data-knowledge-filter]');
    const cards = document.querySelectorAll('[data-knowledge-card]');
    const emptyMessage = document.getElementById('knowledgeEmpty');

    if (!searchInput || !cards.length) return;

    let activeCategory = 'all';

    function filterKnowledge() {

        const searchValue = searchInput.value
            .trim()
            .toLocaleLowerCase('uk');

        let visibleCount = 0;

        cards.forEach(card => {

            const category = card.dataset.category;
            const searchText = card.dataset.search
                .toLocaleLowerCase('uk');

            const matchesCategory =
                activeCategory === 'all' ||
                category === activeCategory;

            const matchesSearch =
                searchText.includes(searchValue);

            const isVisible =
                matchesCategory && matchesSearch;

            card.hidden = !isVisible;

            if (isVisible) visibleCount++;

        });

        if (emptyMessage) {
            emptyMessage.hidden = visibleCount !== 0;
        }

    }

    searchInput.addEventListener('input', filterKnowledge);

    filterButtons.forEach(button => {

        button.addEventListener('click', () => {

            activeCategory = button.dataset.knowledgeFilter;

            filterButtons.forEach(item => {

                const isActive = item === button;

                item.classList.toggle('active', isActive);
                item.setAttribute('aria-pressed', String(isActive));

            });

            filterKnowledge();

        });

    });

})();


/* ==========================================
   KNOWLEDGE LIBRARY — ARTICLES
========================================== */

(() => {

    const dialog = document.getElementById('knowledgeDialog');
    const dialogBody = document.getElementById('knowledgeDialogBody');
    const closeButton = document.getElementById('knowledgeDialogClose');

    if (!dialog || !dialogBody || !closeButton) return;

    const articles = {

        'sleep-basics': {
            title: 'Чому сон такий важливий?',
            content: `
                <p>
                    Сон — це природний фізіологічний процес,
                    необхідний для підтримки здоров'я та нормального
                    функціонування організму.
                </p>

                <h3>Що відбувається під час сну?</h3>

                <p>
                    Під час нічного відпочинку відбуваються процеси,
                    пов'язані з відновленням фізичних ресурсів,
                    обробкою інформації, закріпленням пам'яті
                    та регуляцією багатьох фізіологічних функцій.
                </p>

                <h3>Чому важливо достатньо спати?</h3>

                <ul>
                    <li>Підтримка концентрації та уваги.</li>
                    <li>Нормальне функціонування імунної системи.</li>
                    <li>Відновлення після фізичної активності.</li>
                    <li>Підтримка емоційного та психологічного стану.</li>
                    <li>Збереження когнітивних функцій.</li>
                </ul>

                <h3>Сон та щоденна активність</h3>

                <p>
                    Недостатня тривалість або нерегулярність сну
                    можуть негативно впливати на самопочуття,
                    працездатність та здатність концентруватися.
                </p>

                <div class="knowledge-article-note">
                    SleepMetrics допомагає відстежувати тривалість
                    та регулярність сну, щоб бачити зміни у власній
                    історії спостережень.
                </div>
            `
        },

        'sleep-stages': {
            title: 'Фази та цикли сну',
            content: `
                <p>
                    Сон має складну структуру та складається
                    з двох основних типів: NREM і REM.
                    Вони чергуються протягом ночі.
                </p>

                <h3>1. NREM-сон</h3>

                <p>
                    NREM (Non-Rapid Eye Movement) — сон без
                    швидких рухів очей. Він включає три стадії:
                </p>

                <ul>
                    <li>
                        N1 — перехід від неспання до сну.
                    </li>
                    <li>
                        N2 — стабільніша стадія сну зі змінами
                        активності мозку.
                    </li>
                    <li>
                        N3 — глибокий сон, який пов'язаний
                        із фізіологічним відновленням.
                    </li>
                </ul>

                <h3>2. REM-сон</h3>

                <p>
                    REM (Rapid Eye Movement) — стадія сну,
                    під час якої спостерігаються швидкі рухи очей
                    та активність мозку, характерна для сновидінь.
                    Ця стадія відіграє важливу роль у процесах
                    пам'яті та емоційної обробки інформації.
                </p>

                <h3>Як чергуються фази?</h3>

                <p>
                    Протягом ночі людина проходить через декілька
                    циклів NREM і REM-сну. Їхня тривалість
                    та співвідношення змінюються залежно від
                    часу ночі та індивідуальних особливостей.
                </p>

                <div class="knowledge-article-note">
                    Важливо: ручне введення показників у SleepMetrics
                    не дозволяє достовірно визначити стадії сну.
                    Для цього потрібні спеціальні методи вимірювання.
                </div>
            `
        },

        'sleep-duration': {
            title: 'Скільки потрібно спати?',
            content: `
                <p>
                    Потреба у сні залежить від віку,
                    індивідуальних особливостей та стану здоров'я.
                </p>

                <h3>Рекомендована тривалість сну</h3>

                <ul>
                    <li>Дорослі 18–60 років — щонайменше 7 годин.</li>
                    <li>Підлітки 13–17 років — 8–10 годин.</li>
                    <li>Діти 6–12 років — 9–12 годин.</li>
                </ul>

                <h3>Чому важлива регулярність?</h3>

                <p>
                    Важливо не лише скільки людина спить,
                    але й наскільки стабільним є її графік.
                    Постійні зміни часу засинання та пробудження
                    можуть порушувати регулярність біологічних ритмів.
                </p>

                <h3>Що варто контролювати?</h3>

                <ul>
                    <li>Час засинання.</li>
                    <li>Час пробудження.</li>
                    <li>Загальну тривалість сну.</li>
                    <li>Різницю між режимом у будні та вихідні.</li>
                </ul>

                <div class="knowledge-article-note">
                    Наведені рекомендації є орієнтирами,
                    а не індивідуальним медичним призначенням.
                </div>
            `
        },

        'biometrics': {
            title: 'Біометричні показники сну',
            content: `
                <p>
                    Біометричні показники дозволяють оцінювати
                    фізіологічні зміни організму під час нічного
                    відпочинку.
                </p>

                <h3>Основні показники</h3>

                <ul>
                    <li>
                        <strong>Пульс (HR).</strong>
                        Кількість серцевих скорочень за хвилину.
                    </li>
                    <li>
                        <strong>HRV.</strong>
                        Варіабельність часових інтервалів
                        між серцевими скороченнями.
                    </li>
                    <li>
                        <strong>SpO₂.</strong>
                        Показник насичення крові киснем.
                    </li>
                    <li>
                        <strong>Частота дихання.</strong>
                        Кількість дихальних циклів за хвилину.
                    </li>
                    <li>
                        <strong>Нічні пробудження.</strong>
                        Кількість зафіксованих пробуджень.
                    </li>
                </ul>

                <h3>Навіщо відстежувати показники?</h3>

                <p>
                    Регулярні спостереження допомагають виявляти
                    зміни та порівнювати поточні вимірювання
                    з попередньою історією користувача.
                </p>

                <div class="knowledge-article-note">
                    Біометричні показники не є самостійним
                    діагностичним інструментом. Їх необхідно
                    оцінювати з урахуванням контексту та методу
                    вимірювання.
                </div>
            `
        },

        'hrv': {
            title: 'Що таке HRV?',
            content: `
                <p>
                    HRV (Heart Rate Variability) — це варіабельність
                    серцевого ритму, тобто зміна часових інтервалів
                    між послідовними серцевими скороченнями.
                </p>

                <h3>Що відображає HRV?</h3>

                <p>
                    Показник пов'язаний із діяльністю автономної
                    нервової системи, яка бере участь у регуляції
                    серцевого ритму та інших функцій організму.
                </p>

                <h3>Чому важливо враховувати індивідуальний рівень?</h3>

                <p>
                    Значення HRV суттєво відрізняються між людьми.
                    На них можуть впливати вік, фізична активність,
                    стрес, захворювання, алкоголь та інші фактори.
                </p>

                <p>
                    Тому універсальне значення HRV не може
                    однаково характеризувати стан усіх користувачів.
                </p>

                <h3>Як використовує HRV SleepMetrics?</h3>

                <ul>
                    <li>Зберігає історію вимірювань.</li>
                    <li>Визначає індивідуальний базовий рівень.</li>
                    <li>Порівнює нові значення з попередніми.</li>
                    <li>Допомагає виявляти незвичну динаміку.</li>
                </ul>

                <div class="knowledge-article-note">
                    Окреме значення HRV не є діагнозом
                    і не повинно використовуватися для
                    самостійного визначення захворювань.
                </div>
            `
        },

        'caffeine': {
            title: 'Кофеїн та якість сну',
            content: `
                <p>
                    Кофеїн — стимулювальна речовина, яка впливає
                    на центральну нервову систему та може
                    тимчасово зменшувати відчуття сонливості.
                </p>

                <h3>Де міститься кофеїн?</h3>

                <ul>
                    <li>Кава.</li>
                    <li>Чорний та зелений чай.</li>
                    <li>Енергетичні напої.</li>
                    <li>Деякі газовані напої.</li>
                    <li>Шоколад та окремі харчові продукти.</li>
                </ul>

                <h3>Як кофеїн впливає на сон?</h3>

                <p>
                    Вживання кофеїну може збільшувати час,
                    необхідний для засинання, скорочувати
                    загальну тривалість сну та змінювати
                    його структуру.
                </p>

                <h3>Що можна відстежувати?</h3>

                <p>
                    У щоденнику SleepMetrics можна фіксувати
                    факт вживання кофеїну, приблизний час
                    та зіставляти ці записи з показниками сну.
                </p>

                <div class="knowledge-article-note">
                    Чутливість до кофеїну індивідуальна.
                    Важливо враховувати кількість та час
                    його вживання.
                </div>
            `
        },

        'stress': {
            title: 'Стрес та нічний відпочинок',
            content: `
                <p>
                    Стрес є одним із факторів, що можуть впливати
                    на процес засинання, якість нічного відпочинку
                    та суб'єктивне відчуття відновлення.
                </p>

                <h3>Як стрес пов'язаний зі сном?</h3>

                <ul>
                    <li>Може ускладнювати засинання.</li>
                    <li>Може сприяти нічним пробудженням.</li>
                    <li>Може впливати на суб'єктивну якість сну.</li>
                    <li>Може супроводжуватися змінами HRV та пульсу.</li>
                </ul>

                <h3>Що може допомогти?</h3>

                <ul>
                    <li>Дотримання стабільного режиму сну.</li>
                    <li>Спокійні вечірні ритуали.</li>
                    <li>Дихальні та релаксаційні практики.</li>
                    <li>Обмеження надмірного інформаційного навантаження.</li>
                    <li>Регулярна фізична активність.</li>
                </ul>

                <h3>Навіщо фіксувати рівень стресу?</h3>

                <p>
                    У щоденнику можна зазначати суб'єктивний
                    рівень стресу. Це допоможе надалі
                    досліджувати взаємозв'язки між способом життя
                    та показниками сну.
                </p>

                <div class="knowledge-article-note">
                    Тривалі порушення сну та значний психологічний
                    дискомфорт потребують консультації фахівця.
                </div>
            `
        },

        'hygiene': {
            title: 'Гігієна здорового сну',
            content: `
                <p>
                    Гігієна сну — це сукупність повсякденних
                    звичок та умов, які сприяють повноцінному
                    нічному відпочинку.
                </p>

                <h3>Основні правила</h3>

                <ul>
                    <li>
                        Дотримуйся приблизно однакового часу
                        засинання та пробудження.
                    </li>
                    <li>
                        Підтримуй комфортну температуру
                        в спальні.
                    </li>
                    <li>
                        Забезпеч достатню темряву та тишу.
                    </li>
                    <li>
                        Обмежуй яскраве освітлення перед сном.
                    </li>
                    <li>
                        Уникай важкої їжі безпосередньо перед сном.
                    </li>
                    <li>
                        Не вживай кофеїн у вечірній час,
                        якщо він впливає на твоє засинання.
                    </li>
                    <li>
                        Підтримуй регулярну фізичну активність.
                    </li>
                </ul>

                <h3>Чому важливо формувати звички?</h3>

                <p>
                    Стабільний режим та комфортне середовище
                    допомагають створити умови для якісного
                    нічного відпочинку.
                </p>

                <div class="knowledge-article-note">
                    Не існує єдиного набору правил,
                    який однаково підходить кожній людині.
                    Важливо враховувати власні потреби
                    та спостерігати за змінами.
                </div>
            `
        }

    };


    /* OPEN ARTICLE */

    document.querySelectorAll('[data-knowledge-open]').forEach(button => {

        button.addEventListener('click', () => {

            const articleId = button.dataset.knowledgeOpen;
            const article = articles[articleId];

            if (!article) return;

            dialogBody.innerHTML = `
                <h2>${article.title}</h2>
                ${article.content}
            `;

            dialog.showModal();

        });

    });


    /* CLOSE ARTICLE */

    closeButton.addEventListener('click', () => {
        dialog.close();
    });


    /* CLOSE BY CLICKING BACKDROP */

    dialog.addEventListener('click', event => {

        if (event.target === dialog) {
            dialog.close();
        }

    });

})();
/* ==========================================
   FOOTER — DYNAMIC YEAR
========================================== */

const footerYear = document.getElementById('footerYear');

if (footerYear) {
    footerYear.textContent = new Date().getFullYear();
}