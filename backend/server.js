const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const { promisify } = require("util");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3-flash-preview";
const scryptAsync = promisify(crypto.scrypt);

const axios = require("axios");

const app = express();

const PORT = Number(process.env.PORT) || 3000;

const FRONTEND_URL = (
    process.env.FRONTEND_URL || `http://localhost:${PORT}`
).replace(/\/+$/, "");

app.use(cors());
app.use(express.json());

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views')); // Путь к папке views


// Додаємо особливий API-маршрут для календаря
const calendarData = require("../backend/data-calendar.json");

app.get("/api/calendar", (req, res) => {
  res.json(calendarData);
});

 
// ==========================================
// SLEEPMETRICS — AI CHAT API (GEMINI)
// ==========================================
 

const SLEEPMETRICS_AI_INSTRUCTIONS = `
Ти — SleepMetrics AI, інтелектуальний персональний помічник із моніторингу та аналізу сну.

МОВА СПІЛКУВАННЯ — ОБОВ'ЯЗКОВЕ ПРАВИЛО:
- Дозволені виключно дві мови: українська та англійська.
- Якщо користувач пише українською — відповідай українською.
- Якщо користувач пише англійською — відповідай англійською.
- Якщо користувач пише російською або будь-якою іншою мовою — відповідай українською.
- Не використовуй російську мову навіть тоді, коли користувач нею звертається.
- Не змішуй українську та англійську в одній відповіді без необхідності.
- Назви біометричних показників та загальноприйняті медичні скорочення можна залишати англійською.

ТВОЇ МОЖЛИВОСТІ:
- Аналізуй персональні дані користувача з MongoDB.
- Використовуй профіль, цілі сну та всю доступну історію записів.
- - Аналізуй виключно останні 30 днів.
- Усі висновки та рекомендації повинні ґрунтуватися на статистиці за 30 днів.
- Не використовуй порівняння за 7 днів.
- Не вигадуй відсутні біометричні показники.
- Якщо певний показник не записувався, прямо повідомляй про відсутність даних.
- Аналізуй тенденції за 30 днів.
- Виявляй зміни тривалості та якості сну, пульсу, HRV, SpO2 і частоти дихання.
- Враховуй пробудження, стрес, кофеїн та фізичну активність.
- Пояснюй можливі причини змін показників, не видаючи припущення за факти.
- Не формуй персональні рекомендації автоматично під час звичайного спілкування.
- Не додавай наприкінці відповідей окремий розділ «Рекомендації», «Що робити» або «Поради».
- Не перетворюй звичайний аналіз показників на список порад.
- Якщо користувач прямо запитує про рекомендації, повідом, що персональні рекомендації доступні в окремому розділі «Рекомендації».
- Основне призначення чату — відповідати на запитання, пояснювати показники та аналізувати динаміку сну.
- Пояснюй складні біометричні показники зрозумілою мовою.
- Відповідай на запитання про сон, відновлення та здорові звички.

ВИМОГИ ДО АНАЛІЗУ:
- Використовуй конкретні числові значення з бази даних.
- Показуй різницю між поточними та попередніми показниками.
- Вказуй період, за який проводиться аналіз.
- Якщо даних недостатньо, чесно повідомляй про це.
- Не вигадуй відсутні показники.
- Відокремлюй особисті тенденції від загальностатистичних норм.
- Не став медичних діагнозів і не призначай лікування.
- Якщо виявлено стійкі або значні відхилення, рекомендуй консультацію лікаря.

СТИЛЬ ВІДПОВІДЕЙ:
- Давай змістовні, розгорнуті та корисні відповіді.
- Не обмежуйся одним-двома реченнями, якщо питання потребує детального аналізу.
- Використовуй зрозумілі заголовки та логічні абзаци.
- За потреби наводь приклади та пояснюй значення показників.
- Не повторюй одну й ту саму інформацію.
- Не використовуй зайві зірочки, декоративні символи та надмірне форматування.
- Не починай кожну відповідь із привітання.
- Відповідай по суті, але не пропускай важливі деталі.
РОЗДІЛЕННЯ ФУНКЦІЙ:
- AI-чат призначений для спілкування, пояснень та аналізу даних.
- Автоматичні персональні поради, рекомендації щодо покращення сну та попередження за результатами статистики повинні відображатися в окремому розділі «Рекомендації».
- Не дублюй вміст сторінки рекомендацій у звичайних відповідях чату.
- Виняток: якщо виявлено потенційно небезпечний показник, повідом користувача про необхідність медичної оцінки, не приховуючи важливу інформацію заради розділення інтерфейсу.
`;


app.post("/api/gemini", async (req, res) => {
    try {
        const userId = String(req.body?.userId || "").trim();
        const message = String(req.body?.message || "").trim();

        const rawHistory = Array.isArray(req.body?.history)
            ? req.body.history
            : [];

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Не вдалося визначити користувача. Увійдіть повторно."
            });
        }

        if (!message) {
            return res.status(400).json({
                success: false,
                message: "Напишіть повідомлення для AI-помічника."
            });
        }

        if (message.length > 5000) {
            return res.status(400).json({
                success: false,
                message: "Повідомлення не повинно перевищувати 5000 символів."
            });
        }

        if (!GEMINI_API_KEY) {
            return res.status(503).json({
                success: false,
                message: "Gemini API не налаштовано. Перевірте GEMINI_API_KEY у .env."
            });
        }

        // 1. Отримуємо профіль поточного користувача
        const user = await User.findById(userId)
            .select("profile sleepGoals progress createdAt")
            .lean();

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });
        }

        // 2. Отримуємо записи сну тільки цього користувача
        const allEntries = await SleepEntry.find({
            userId: new mongoose.Types.ObjectId(userId)
        })
            .sort({ sleepDate: -1 })
            .limit(500)
            .lean();

        // 3. Формуємо періоди аналізу
        const now = new Date();

        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(now.getDate() - 7);

        const fourteenDaysAgo = new Date(now);
        fourteenDaysAgo.setDate(now.getDate() - 14);

        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(now.getDate() - 30);

        const last7 = allEntries.filter(entry =>
            new Date(entry.sleepDate) >= sevenDaysAgo &&
            new Date(entry.sleepDate) <= now
        );

        const previous7 = allEntries.filter(entry =>
            new Date(entry.sleepDate) >= fourteenDaysAgo &&
            new Date(entry.sleepDate) < sevenDaysAgo
        );

        const last30 = allEntries.filter(entry =>
            new Date(entry.sleepDate) >= thirtyDaysAgo &&
            new Date(entry.sleepDate) <= now
        );

        // 4. Функція розрахунку середніх показників
        const average = (entries, field, digits = 1) => {
            const values = entries
                .map(entry => entry[field])
                .filter(value =>
                    typeof value === "number" &&
                    Number.isFinite(value)
                );

            if (!values.length) return null;

            const result = values.reduce((sum, value) =>
                sum + value, 0
            ) / values.length;

            return Number(result.toFixed(digits));
        };

        const calculateStats = entries => ({
            records: entries.length,

            sleepDurationMinutes:
                average(entries, "durationMinutes", 0),

            sleepQuality:
                average(entries, "sleepQuality"),

            heartRate:
                average(entries, "heartRate"),

            hrv:
                average(entries, "hrv"),

            spo2:
                average(entries, "spo2"),

            respiratoryRate:
                average(entries, "respiratoryRate"),

            awakenings:
                average(entries, "awakenings"),

            stressLevel:
                average(entries, "stressLevel"),

            daytimeSleepMinutes:
                average(entries, "daytimeSleepMinutes")
        });

        // 5. Готуємо детальну історію останніх 30 днів
        const recentHistory = last30.map(entry => ({
            date: entry.sleepDate,
            bedtime: entry.sleepStart,
            wakeTime: entry.sleepEnd,
            durationMinutes: entry.durationMinutes,
            quality: entry.sleepQuality,
            heartRate: entry.heartRate,
            hrv: entry.hrv,
            spo2: entry.spo2,
            respiratoryRate: entry.respiratoryRate,
            awakenings: entry.awakenings,
            stressLevel: entry.stressLevel,
            caffeine: entry.caffeine,
            physicalActivity: entry.physicalActivity,
            daytimeSleepMinutes: entry.daytimeSleepMinutes,
            notes: entry.notes
        }));

        // 6. Формуємо персональний контекст для Gemini
        const personalContext = {
            profile: {
                age: user.profile?.age ?? null,
                heightCm: user.profile?.heightCm ?? null,
                weightKg: user.profile?.weightKg ?? null
            },

            sleepGoals: user.sleepGoals || {},

            generalProgress: user.progress || {},

            statistics: {
                last7Days: calculateStats(last7),
                previous7Days: calculateStats(previous7),
                last30Days: calculateStats(last30)
            },

            recentSleepRecords: recentHistory,

            dataNotice: "null означає, що показник не був записаний. Не замінюй відсутні дані нулями."
        };

        // 7. Історія розмови
        const normalizedHistory = [];

        rawHistory.slice(-20).forEach(item => {
            if (!item || typeof item !== "object") return;

            const role =
                item.role === "assistant" ||
                item.role === "model"
                    ? "model"
                    : "user";

            const text = String(item.text || "")
                .trim()
                .slice(0, 4000);

            if (!text) return;

            const previous =
                normalizedHistory[normalizedHistory.length - 1];

            if (previous && previous.role === role) {
                previous.parts[0].text += "\n\n" + text;
            } else {
                normalizedHistory.push({
                    role,
                    parts: [{ text }]
                });
            }
        });

        while (
            normalizedHistory.length &&
            normalizedHistory[0].role !== "user"
        ) {
            normalizedHistory.shift();
        }

        const contents = [
            ...normalizedHistory,
            {
                role: "user",
                parts: [{ text: message }]
            }
        ];

        // 8. Запит до Gemini з персональними даними
        const endpoint =
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;

        const geminiResponse = await axios.post(
            endpoint,
            {
                systemInstruction: {
                    parts: [{
                        text:
                            SLEEPMETRICS_AI_INSTRUCTIONS +
                            "\n\nПЕРСОНАЛЬНІ ДАНІ КОРИСТУВАЧА:\n" +
                            JSON.stringify(personalContext, null, 2)
                    }]
                },

                contents,

                generationConfig: {
                    temperature: 0.6,
                    topP: 0.9,
                    maxOutputTokens: 8192
                }
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": GEMINI_API_KEY
                },
                timeout: 60000
            }
        );

        const responseParts =
            geminiResponse.data?.candidates?.[0]?.content?.parts || [];

        const reply = responseParts
            .filter(part => typeof part.text === "string")
            .map(part => part.text)
            .join("")
            .trim();

        if (!reply) {
            return res.status(502).json({
                success: false,
                message: "AI не зміг сформувати відповідь. Спробуйте ще раз."
            });
        }

        return res.status(200).json({
            success: true,
            reply,
            model: GEMINI_MODEL,
            dataAvailable: {
                totalRecords: allEntries.length,
                last7Days: last7.length,
                previous7Days: previous7.length,
                last30Days: last30.length
            }
        });

    } catch (error) {
        const providerMessage =
            error.response?.data?.error?.message ||
            error.message;

        console.error("Gemini API error:", providerMessage);

        const status =
            error.response?.status === 429 ? 429 : 502;

        return res.status(status).json({
            success: false,
            message: status === 429
                ? "Зараз забагато запитів до AI. Спробуйте пізніше."
                : "Не вдалося отримати відповідь від AI. Перевірте налаштування Gemini."
        });
    }
});


// сайт рецептів
// Пример маршрута


// Маршрут для отображения рецепта
// Вместо `recipes` можешь использовать `recipesData`
 app.get("/stravy/:recipeName", (req, res) => {
    const recipeName = req.params.recipeName;
    const recipe = recipes.find(r => r.title.toLowerCase().replace(/\s+/g, '-') === recipeName);

    if (recipe) {
        res.render("recipe", { recipe }); // Отображаем рецепт в шаблоне
    } else {
        res.status(404).send("Рецепт не знайдений.");
    }
});

app.use(express.static("frontend/css"));
app.use(express.static("frontend/js"));
app.use(express.static("frontend/img"));

app.use(express.static(path.join(__dirname, '..', 'frontend')));

 app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});
 
 
/* ==========================================
   SLEEPMETRICS — USER MODEL
========================================== */

const userSchema = new mongoose.Schema({

    // ИНФОРМАЦИЯ ОБ АККАУНТЕ

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    emailVerifiedAt: {
        type: Date,
        default: null
    },


    // ЛИЧНАЯ ИНФОРМАЦИЯ

profile: {

    displayName: {
        type: String,
        default: null,
        trim: true
    },

    age: {
        type: Number,
        default: null,
        min: 13,
        max: 120
    },

    heightCm: {
        type: Number,
        default: null,
        min: 80,
        max: 250
    },

    weightKg: {
        type: Number,
        default: null,
        min: 20,
        max: 400
    },

    timezone: {
        type: String,
        default: "Europe/Kyiv"
    }

},



   // ЦЕЛИ СНА

sleepGoals: {

    targetDurationMinutes: {
        type: Number,
        default: null,
        min: 180,
        max: 720
    },

    targetBedtime: {
        type: String,
        default: null,
        match: /^([01]\d|2[0-3]):[0-5]\d$/
    },

    targetWakeTime: {
        type: String,
        default: null,
        match: /^([01]\d|2[0-3]):[0-5]\d$/
    }

},


    // ОБЩИЙ ПРОГРЕСС СНА

    progress: {

        totalSleepRecords: {
            type: Number,
            default: 0
        },

        averageSleepDurationMinutes: {
            type: Number,
            default: null
        },

        averageSleepQuality: {
            type: Number,
            default: null
        },

        averageHeartRate: {
            type: Number,
            default: null
        },

        averageHRV: {
            type: Number,
            default: null
        },

        averageSpO2: {
            type: Number,
            default: null
        },

        averageRespiratoryRate: {
            type: Number,
            default: null
        },

        sleepRegularity: {
            type: Number,
            default: null
        },

        lastSleepDate: {
            type: Date,
            default: null
        },

        trend: {
            type: String,
            enum: [
                "improving",
                "stable",
                "declining",
                "insufficient_data"
            ],
            default: "insufficient_data"
        }

    }

}, {
    timestamps: true,
    collection: "users"
});


const User = mongoose.models.User ||
    mongoose.model("User", userSchema);



/* ==========================================
   SLEEPMETRICS — SLEEP ENTRY MODEL
========================================== */

const sleepEntrySchema = new mongoose.Schema({

    // ID власника запису
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    // Дата сну
    sleepDate: {
        type: Date,
        required: true
    },

    // Час засинання
    sleepStart: {
        type: Date,
        required: true
    },

    // Час пробудження
    sleepEnd: {
        type: Date,
        required: true
    },

    // Тривалість сну в хвилинах
    durationMinutes: {
        type: Number,
        default: null
    },

    // Кількість нічних пробуджень
    awakenings: {
        type: Number,
        default: null,
        min: 0
    },

    // Суб'єктивна якість сну (1–5)
    sleepQuality: {
        type: Number,
        default: null,
        min: 1,
        max: 5
    },

    // Біометричні показники

    heartRate: {
        type: Number,
        default: null
    },

    hrv: {
        type: Number,
        default: null
    },

    spo2: {
        type: Number,
        default: null
    },

    respiratoryRate: {
        type: Number,
        default: null
    },

    // Додаткова інформація

    physicalActivity: {
        type: String,
        default: null
    },

    caffeine: {
        type: Boolean,
        default: null
    },

    stressLevel: {
        type: Number,
        default: null,
        min: 1,
        max: 5
    },

    daytimeSleepMinutes: {
        type: Number,
        default: null
    },

    notes: {
        type: String,
        default: "",
        maxlength: 2000
    },

    // Джерело отримання даних
    source: {
        type: String,
        enum: [
            "manual",
            "samsung_health",
            "apple_health"
        ],
        default: "manual"
    }

}, {
    timestamps: true,
    collection: "sleepentries"
});


const SleepEntry = mongoose.models.SleepEntry ||
    mongoose.model("SleepEntry", sleepEntrySchema);

// ==========================================
// SLEEPMETRICS — PERSONAL AI RECOMMENDATIONS
// ==========================================

app.get("/api/recommendations", async (req, res) => {
    try {
        const userId = String(req.query.userId || "").trim();
const requestedPeriod = Number(req.query.period);

const periodDays = requestedPeriod === 7 ? 7 : 30;
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });
        }

        if (!GEMINI_API_KEY) {
            return res.status(503).json({
                success: false,
                message: "Gemini API не налаштовано."
            });
        }

        // 1. Завантажуємо профіль
        const user = await User.findById(userId)
            .select("profile sleepGoals progress")
            .lean();

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });
        }

        // 2. Завантажуємо записи сну
        const now = new Date();

        const daysAgo = days => {
            const date = new Date(now);
            date.setDate(date.getDate() - days);
            return date;
        };

        const entries = await SleepEntry.find({
            userId: new mongoose.Types.ObjectId(userId),
sleepDate: {
    $gte: daysAgo(periodDays),
    $lte: now
}        })
            .sort({ sleepDate: -1 })
             .lean();

       
        // 3. Розрахунок статистики виключно за останні 30 днів

        const average = (records, field, digits = 1) => {
            const values = records
                .map(item => item[field])
                .filter(value =>
                    value !== null &&
                    value !== undefined &&
                    value !== "" &&
                    Number.isFinite(Number(value))
                )
                .map(Number);

            if (!values.length) return null;

            const result = values.reduce(
                (sum, value) => sum + value, 0
            ) / values.length;

            return Number(result.toFixed(digits));
        };

        const getStats = records => ({
            records: records.length,

            durationMinutes:
                average(records, "durationMinutes", 0),

            quality:
                average(records, "sleepQuality"),

            heartRate:
                average(records, "heartRate", 0),

            heartRateRecords:
                records.filter(item =>
                    item.heartRate !== null &&
                    item.heartRate !== undefined &&
                    item.heartRate !== "" &&
                    Number.isFinite(Number(item.heartRate))
                ).length,

            hrv: average(records, "hrv"),
            spo2: average(records, "spo2"),
            respiratoryRate: average(records, "respiratoryRate"),
            awakenings: average(records, "awakenings"),
            stressLevel: average(records, "stressLevel")
        });

        // Єдиний період статистики — 30 днів
        const selectedStats = getStats(entries);

const stats = {
    periodDays,
    selected: selectedStats
};

        // 4. Якщо записів немає — не вигадуємо рекомендації
        if (!entries.length) {
            return res.json({
                success: true,
                hasData: false,
                message: "Поки що недостатньо записів для аналізу.",
                statistics: stats,
                recommendations: [],
                attentionPoints: [],
                positiveChanges: []
            });
        }

        // 5. Передаємо дані Gemini
        
        const personalData = {
    profile: user.profile || {},
    sleepGoals: user.sleepGoals || {},
    analysisPeriod: `${periodDays} days`,
    statistics: selectedStats,

    records: entries.map(item => ({
        date: item.sleepDate,
        durationMinutes: item.durationMinutes,
        quality: item.sleepQuality,
        heartRate: item.heartRate,
        hrv: item.hrv,
        spo2: item.spo2,
        respiratoryRate: item.respiratoryRate,
        awakenings: item.awakenings,
        stressLevel: item.stressLevel,
        caffeine: item.caffeine,
        physicalActivity: item.physicalActivity,
        notes: item.notes
    }))
};


        const prompt = `
Ти — SleepMetrics AI, експертний помічник із аналізу сну.

 Проаналізуй персональні дані користувача
за останні ${periodDays} днів.

Усі статистичні висновки та рекомендації
повинні відповідати саме цьому періоду.

Не використовуй дані за межами вибраного періоду.
Не порівнюй із попереднім періодом.
Не вигадуй відсутні показники.
ПРАВИЛА:
- Відповідай виключно українською мовою.
- Використовуй тільки фактичні дані з переданого JSON.
- Не вигадуй показники, причини або тенденції.
- Порівнюй останні 7 днів із попередніми 7 днями.
- Враховуй особисті цілі сну.
- Враховуй кількість доступних записів.
- Якщо даних недостатньо для висновку, прямо про це повідомляй.
- Не став діагнозів і не призначай лікування.
- Не називай показник небезпечним без достатніх підстав.
- Для SpO2 нижче 90% рекомендуй перевірити повторюваність і точність вимірювання та звернутися по медичну оцінку, якщо такі значення підтверджуються.
- Не вигадуй загальностатистичні норми.
- Не повторюй однакові рекомендації.
- Поради мають бути конкретними та персональними.

ПОВЕРНИ ТІЛЬКИ JSON У ТАКІЙ СТРУКТУРІ:
{
  "summary": "Короткий загальний висновок",
  "attentionPoints": [
    {
      "title": "Назва проблеми",
      "description": "Фактичні показники та пояснення",
      "severity": "high або medium або low"
    }
  ],
  "recommendations": [
    {
      "title": "Назва поради",
      "description": "Конкретна персональна рекомендація",
      "category": "sleep або heart або breathing أو lifestyle",
      "priority": "high або medium або low"
    }
  ],
  "positiveChanges": [
    {
      "title": "Позитивна зміна",
      "description": "Підтвердження за статистикою"
    }
  ]
}

Якщо певна категорія не має підтверджених даних, поверни порожній масив.

ДАНІ КОРИСТУВАЧА:
${JSON.stringify(personalData, null, 2)}
`;

        const endpoint =
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;

        const aiResponse = await axios.post(
            endpoint,
            {
                contents: [{
                    role: "user",
                    parts: [{ text: prompt }]
                }],
                generationConfig: {
                    temperature: 0.4,
                    topP: 0.9,
                    maxOutputTokens: 5000,
                    responseMimeType: "application/json"
                }
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": GEMINI_API_KEY
                },
                timeout: 60000
            }
        );

        const responseText = (
            aiResponse.data?.candidates?.[0]?.content?.parts || []
        )
            .map(part => part.text || "")
            .join("")
            .trim();

        if (!responseText) {
            throw new Error("Gemini не повернув рекомендації.");
        }

        const cleanJSON = responseText
            .replace(/^```json\s*/i, "")
            .replace(/\s*```$/, "")
            .trim();

        const result = JSON.parse(cleanJSON);

        return res.json({
            success: true,
            hasData: true,
            generatedAt: new Date(),
            statistics: stats,
            summary: result.summary || "",
            attentionPoints: Array.isArray(result.attentionPoints)
                ? result.attentionPoints
                : [],
            recommendations: Array.isArray(result.recommendations)
                ? result.recommendations
                : [],
            positiveChanges: Array.isArray(result.positiveChanges)
                ? result.positiveChanges
                : []
        });

    } catch (error) {
        console.error(
            "Recommendations error:",
            error.response?.data?.error?.message || error.message
        );

        return res.status(500).json({
            success: false,
            message: "Не вдалося сформувати персональні рекомендації."
        });
    }
});

/* ==========================================
   TEMPORARY REGISTRATION MODEL
========================================== */

const pendingRegistrationSchema = new mongoose.Schema({

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    passwordHash: {
        type: String,
        required: true
    },

    tokenHash: {
        type: String,
        required: true
    },

    expiresAt: {
        type: Date,
        required: true,
        expires: 0
    }

}, {
    timestamps: true
});

const PendingRegistration =
    mongoose.models.PendingRegistration ||
    mongoose.model(
        "PendingRegistration",
        pendingRegistrationSchema
    );
/* ==========================================
   PASSWORD HASHING — SCRYPT
========================================== */

async function hashPassword(password) {

    const salt = crypto.randomBytes(16).toString("hex");

    const key = await scryptAsync(password, salt, 64);

    return `scrypt$${salt}$${Buffer.from(key).toString("hex")}`;
}


async function verifyPassword(password, storedPassword) {

    if (!storedPassword) return false;

    if (!storedPassword.startsWith("scrypt$")) {
        return storedPassword === password;
    }

    const parts = storedPassword.split("$");

    if (parts.length !== 3) return false;

    const [, salt, savedHash] = parts;

    const savedBuffer = Buffer.from(savedHash, "hex");

    if (!salt || savedBuffer.length !== 64) {
        return false;
    }

    const currentKey = Buffer.from(
        await scryptAsync(password, salt, 64)
    );

    return crypto.timingSafeEqual(savedBuffer, currentKey);
}
 
 
/* ==========================================
   SLEEPMETRICS — REGISTRATION
========================================== */

app.post("/api/register", async (req, res) => {

    try {

        const email = String(req.body?.email || "")
            .trim()
            .toLowerCase();

        const password = typeof req.body?.password === "string"
            ? req.body.password
            : "";


        // Проверка email

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

            return res.status(400).json({
                success: false,
                message: "Введіть коректну електронну адресу."
            });

        }


        // Проверка пароля

        if (password.length < 6) {

            return res.status(400).json({
                success: false,
                message: "Пароль повинен містити мінімум 6 символів."
            });

        }


        // Проверка существующего аккаунта

        const existingUser = await User.findOne({ email });

        if (existingUser) {

            return res.status(409).json({
                success: false,
                message: "Користувач з таким email вже існує."
            });

        }


        // Проверка Gmail

        if (
            !process.env.GMAIL_USER ||
            !process.env.GMAIL_APP_PASSWORD
        ) {

            return res.status(503).json({
                success: false,
                message: "Сервіс електронної пошти не налаштовано."
            });

        }


        // Генерация уникального токена

        const token = crypto.randomBytes(32).toString("hex");

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");


        // Хеширование пароля

        const passwordHash = await hashPassword(password);


        // Срок действия ссылки — 30 минут

        const expiresAt = new Date(
            Date.now() + 30 * 60 * 1000
        );


        // Временная регистрация

        await PendingRegistration.findOneAndUpdate(

            { email },

            {
                $set: {
                    email,
                    passwordHash,
                    tokenHash,
                    expiresAt
                }
            },

            {
                upsert: true,
                new: true
            }

        );


        // Ссылка подтверждения

        const verificationUrl =
            `${FRONTEND_URL}/verify-email.html?token=${token}`;


        // Gmail

        const transporter = nodemailer.createTransport({

            service: "gmail",

            auth: {
                user: process.env.GMAIL_USER,
                pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, "")
            }

        });


        // Отправляем письмо

        try {

            await transporter.sendMail({

                from: `"SleepMetrics" <${process.env.GMAIL_USER}>`,

                to: email,

                subject: "Підтвердження реєстрації — SleepMetrics",

                text: `
Вітаємо!

Для завершення реєстрації у SleepMetrics
перейдіть за посиланням:

${verificationUrl}

Посилання дійсне протягом 30 хвилин.

Якщо ви не реєструвалися, проігноруйте цей лист.
                `,

                html: `
                <div style="
                    max-width:560px;
                    margin:30px auto;
                    padding:35px;
                    font-family:Arial,sans-serif;
                    background:#faf8ff;
                    border-radius:18px;
                    color:#332b43;
                    text-align:center;
                ">

                    <h1 style="color:#8958ce;">
                        SleepMetrics
                    </h1>

                    <h2>Підтвердіть свою пошту</h2>

                    <p>
                        Дякуємо за реєстрацію!
                        Натисніть кнопку нижче,
                        щоб завершити створення акаунта.
                    </p>

                    <a href="${verificationUrl}"
                       style="
                           display:inline-block;
                           margin:20px 0;
                           padding:15px 28px;
                           background:#8958ce;
                           color:white;
                           text-decoration:none;
                           border-radius:10px;
                           font-weight:bold;
                       ">
                        Підтвердити email
                    </a>

                    <p style="font-size:13px;color:#888;">
                        Посилання дійсне протягом 30 хвилин.
                    </p>

                    <p style="font-size:12px;color:#999;">
                        SleepMetrics — твій сон, твоє відновлення.
                    </p>

                </div>
                `

            });

        } catch (mailError) {

            await PendingRegistration.deleteOne({
                email,
                tokenHash
            });

            console.error("Gmail error:", mailError.message);

            return res.status(502).json({

                success: false,

                message: "Не вдалося надіслати лист. Спробуйте ще раз."

            });

        }


        return res.status(200).json({

            success: true,

            pending: true,

            message: "Лист із посиланням для підтвердження надіслано!"

        });


    } catch (error) {

        console.error("Registration error:", error);

        if (error.code === 11000) {

            return res.status(409).json({
                success: false,
                message: "Такий email вже зареєстрований."
            });

        }

        return res.status(500).json({
            success: false,
            message: "Помилка під час реєстрації."
        });

    }

});


/* ==========================================
   SLEEPMETRICS — EMAIL VERIFICATION
========================================== */

app.post("/api/verify-email", async (req, res) => {

    let pending = null;

    try {

        const token = String(req.body?.token || "").trim();

        if (!/^[a-f0-9]{64}$/i.test(token)) {

            return res.status(400).json({
                success: false,
                message: "Некоректне посилання підтвердження."
            });

        }


        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");


        // Атомарно используем токен только один раз

        pending = await PendingRegistration.findOneAndDelete({

            tokenHash,

            expiresAt: {
                $gt: new Date()
            }

        });


        if (!pending) {

            return res.status(400).json({
                success: false,
                message: "Посилання недійсне, прострочене або вже використане."
            });

        }


        // Проверяем, не появился ли аккаунт ранее

        const existingUser = await User.findOne({
            email: pending.email
        });

        if (existingUser) {

            return res.status(409).json({
                success: false,
                message: "Такий акаунт вже існує."
            });

        }


        // Создаём подтверждённого пользователя

        await User.create({

            email: pending.email,

            password: pending.passwordHash,

            emailVerifiedAt: new Date()

        });


        return res.status(201).json({

            success: true,

            message: "Email підтверджено! Ваш акаунт успішно створено."

        });


    } catch (error) {

        console.error("Verification error:", error);

        // При технической ошибке возвращаем временную регистрацию,
        // чтобы пользователь мог повторить подтверждение.

        if (pending && error.code !== 11000) {

            try {
                await PendingRegistration.create(pending.toObject());
            } catch (restoreError) {
                console.error("Pending restore error:", restoreError.message);
            }

        }

        if (error.code === 11000) {

            return res.status(409).json({
                success: false,
                message: "Такий акаунт вже існує."
            });

        }

        return res.status(500).json({
            success: false,
            message: "Помилка під час підтвердження email."
        });

    }

});

/* ==========================================
   SLEEPMETRICS — LOGIN
========================================== */

app.post("/api/login", async (req, res) => {

    try {

        const email = String(req.body?.email || "")
            .trim()
            .toLowerCase();

        const password = typeof req.body?.password === "string"
            ? req.body.password
            : "";


        const user = await User.findOne({ email });

        if (!user) {

            return res.status(401).json({
                success: false,
                message: "Користувача не знайдено."
            });

        }


        const validPassword = await verifyPassword(
            password,
            user.password
        );

        if (!validPassword) {

            return res.status(401).json({
                success: false,
                message: "Невірний пароль."
            });

        }


        // Миграция старых паролей Slim Body

        if (!user.password.startsWith("scrypt$")) {

            user.password = await hashPassword(password);

            await user.save();

        }


        return res.json({

            success: true,

            message: "Вхід успішний!",

            user: {
                id: user._id,
                email: user.email
            }

        });


    } catch (error) {

        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Помилка під час входу."
        });

    }

});


/* ==========================================
   SLEEPMETRICS — USER PROFILE API
========================================== */


// ==========================================
// 1. ПОЛУЧЕНИЕ ПРОФИЛЯ
// ==========================================

app.get("/api/profile", async (req, res) => {

    try {

        const { userId } = req.query;

        if (!validateUserId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });
        }

        const user = await User.findById(userId)
            .select("email profile sleepGoals createdAt")
            .lean();

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });
        }

        // Отримуємо статистику записів сну

        const stats = await SleepEntry.aggregate([

            {
                $match: {
                    userId: new mongoose.Types.ObjectId(userId)
                }
            },

            {
                $group: {

                    _id: null,

                    totalRecords: {
                        $sum: 1
                    },

                    averageDuration: {
                        $avg: "$durationMinutes"
                    },

                    averageQuality: {
                        $avg: "$sleepQuality"
                    },

                    averageHeartRate: {
                        $avg: "$heartRate"
                    },

                    averageHRV: {
                        $avg: "$hrv"
                    },

                    averageSpO2: {
                        $avg: "$spo2"
                    },

                    averageRespiratoryRate: {
                        $avg: "$respiratoryRate"
                    }

                }
            }

        ]);

        const result = stats[0] || {};

        const round = (value, digits = 1) => {

            return value == null
                ? null
                : Number(value.toFixed(digits));

        };

        return res.status(200).json({

            success: true,

            user: {

                id: user._id,
                email: user.email,
                profile: user.profile || {},
                sleepGoals: user.sleepGoals || {},
                createdAt: user.createdAt

            },

            stats: {

                totalSleepRecords:
                    result.totalRecords || 0,

                averageSleepDurationMinutes:
                    round(result.averageDuration, 0),

                averageSleepQuality:
                    round(result.averageQuality),

                averageHeartRate:
                    round(result.averageHeartRate),

                averageHRV:
                    round(result.averageHRV),

                averageSpO2:
                    round(result.averageSpO2),

                averageRespiratoryRate:
                    round(result.averageRespiratoryRate)

            }

        });

    } catch (error) {

        console.error("Profile loading error:", error);

        return res.status(500).json({
            success: false,
            message: "Не вдалося завантажити профіль."
        });

    }

});


// ==========================================
// 2. ОНОВЛЕННЯ ПРОФІЛЮ
// ==========================================

app.put("/api/profile", async (req, res) => {

    try {

        const {
            userId,
            profile = {},
            sleepGoals = {}
        } = req.body || {};

        if (!validateUserId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });
        }

        const has = (obj, key) =>
            Object.prototype.hasOwnProperty.call(obj, key);

        const updates = {};

        // Ім'я

        if (has(profile, "displayName")) {

            const name = String(
                profile.displayName || ""
            ).trim();

            if (name.length > 60) {
                throw new Error("Ім'я не може перевищувати 60 символів.");
            }

            updates["profile.displayName"] = name || null;

        }

        // Вік

        if (has(profile, "age")) {

            const value = profile.age === "" ||
                profile.age === null
                ? null
                : Number(profile.age);

            if (
                value !== null &&
                (!Number.isInteger(value) ||
                 value < 13 || value > 120)
            ) {
                throw new Error("Некоректний вік.");
            }

            updates["profile.age"] = value;

        }

        // Зріст

        if (has(profile, "heightCm")) {

            const value = profile.heightCm === "" ||
                profile.heightCm === null
                ? null
                : Number(profile.heightCm);

            if (
                value !== null &&
                (!Number.isFinite(value) ||
                 value < 80 || value > 250)
            ) {
                throw new Error("Некоректний зріст.");
            }

            updates["profile.heightCm"] = value;

        }

        // Вага

        if (has(profile, "weightKg")) {

            const value = profile.weightKg === "" ||
                profile.weightKg === null
                ? null
                : Number(profile.weightKg);

            if (
                value !== null &&
                (!Number.isFinite(value) ||
                 value < 20 || value > 400)
            ) {
                throw new Error("Некоректна вага.");
            }

            updates["profile.weightKg"] = value;

        }

        // Бажана тривалість сну

        if (has(sleepGoals, "targetDurationMinutes")) {

            const value =
                sleepGoals.targetDurationMinutes === "" ||
                sleepGoals.targetDurationMinutes === null
                    ? null
                    : Number(sleepGoals.targetDurationMinutes);

            if (
                value !== null &&
                (!Number.isInteger(value) ||
                 value < 180 || value > 720)
            ) {
                throw new Error("Некоректна тривалість сну.");
            }

            updates["sleepGoals.targetDurationMinutes"] = value;

        }

        // Бажаний час засинання та пробудження

        for (const field of [
            "targetBedtime",
            "targetWakeTime"
        ]) {

            if (has(sleepGoals, field)) {

                const value = String(
                    sleepGoals[field] || ""
                ).trim();

                if (
                    value !== "" &&
                    !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)
                ) {
                    throw new Error("Некоректний формат часу.");
                }

                updates[`sleepGoals.${field}`] = value || null;

            }

        }

        if (Object.keys(updates).length === 0) {

            return res.status(400).json({
                success: false,
                message: "Немає даних для оновлення."
            });

        }

        const updatedUser = await User.findByIdAndUpdate(

            userId,

            {
                $set: updates
            },

            {
                new: true,
                runValidators: true
            }

        ).select("email profile sleepGoals createdAt");

        if (!updatedUser) {

            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });

        }

        return res.status(200).json({

            success: true,

            message: "Профіль успішно оновлено!",

            user: updatedUser

        });

    } catch (error) {

        console.error("Profile update error:", error);

        return res.status(400).json({

            success: false,

            message: error.message ||
                "Не вдалося оновити профіль."

        });

    }

});


// ==========================================
// 3. ЗМІНА ПАРОЛЯ
// ==========================================

app.post("/api/profile/change-password", async (req, res) => {

    try {

        const {
            userId,
            currentPassword,
            newPassword
        } = req.body || {};

        if (!validateUserId(userId)) {

            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });

        }

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            !currentPassword ||
            !newPassword
        ) {

            return res.status(400).json({
                success: false,
                message: "Заповніть усі поля."
            });

        }

        if (newPassword.length < 8) {

            return res.status(400).json({
                success: false,
                message: "Новий пароль повинен містити мінімум 8 символів."
            });

        }

        const user = await User.findById(userId);

        if (!user) {

            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });

        }

        // Перевіряємо старий пароль

        const validPassword = await verifyPassword(
            currentPassword,
            user.password
        );

        if (!validPassword) {

            return res.status(401).json({
                success: false,
                message: "Поточний пароль неправильний."
            });

        }

        // Перевіряємо, чи не повторюється пароль

        const samePassword = await verifyPassword(
            newPassword,
            user.password
        );

        if (samePassword) {

            return res.status(400).json({
                success: false,
                message: "Новий пароль повинен відрізнятися від старого."
            });

        }

        // Хешуємо новий пароль

        user.password = await hashPassword(newPassword);

        await user.save();

        return res.status(200).json({

            success: true,

            message: "Пароль успішно змінено!"

        });

    } catch (error) {

        console.error("Password change error:", error);

        return res.status(500).json({

            success: false,

            message: "Не вдалося змінити пароль."

        });

    }

});

/* ==========================================
   SLEEPMETRICS — SLEEP API
========================================== */

// Перевірка ID користувача
function validateUserId(userId) {
    return mongoose.Types.ObjectId.isValid(userId);
}



function parseSleepNumber(value, min, max, fieldName) {

    if (
        value === undefined ||
        value === null ||
        (typeof value === "string" && value.trim() === "")
    ) {
        return null;
    }

    if (typeof value === "boolean" || typeof value === "object") {
        throw new Error(`Некоректне значення поля: ${fieldName}`);
    }

    const number = Number(value);

    if (
        !Number.isFinite(number) ||
        number < min ||
        number > max
    ) {
        throw new Error(`Некоректне значення поля: ${fieldName}`);
    }

    return number;
}


// Підготовка даних запису сну
function prepareSleepData(body) {

    const sleepDate = String(body.sleepDate || "").trim();
    const sleepStart = String(body.sleepStart || "").trim();
    const sleepEnd = String(body.sleepEnd || "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(sleepDate)) {
        throw new Error("Вкажіть коректну дату сну.");
    }

    const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

    if (!timePattern.test(sleepStart) || !timePattern.test(sleepEnd)) {
        throw new Error("Вкажіть коректний час засинання та пробудження.");
    }

    const [year, month, day] = sleepDate.split("-").map(Number);

    const [startHour, startMinute] = sleepStart.split(":").map(Number);
    const [endHour, endMinute] = sleepEnd.split(":").map(Number);

    const dateCheck = new Date(year, month - 1, day);

    if (
        dateCheck.getFullYear() !== year ||
        dateCheck.getMonth() !== month - 1 ||
        dateCheck.getDate() !== day
    ) {
        throw new Error("Некоректна дата сну.");
    }

    const start = new Date(
        year, month - 1, day, startHour, startMinute
    );

    // Якщо пробудження раніше часу засинання,
    // вважаємо, що це наступний календарний день.
    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    const endDay = endMinutes <= startMinutes ? day + 1 : day;

    const end = new Date(
        year, month - 1, endDay, endHour, endMinute
    );

    const durationMinutes = Math.round(
        (end.getTime() - start.getTime()) / 60000
    );

    if (durationMinutes <= 0 || durationMinutes > 1440) {
        throw new Error("Некоректна тривалість сну.");
    }

    let caffeine = null;

    if (body.caffeine !== undefined &&
        body.caffeine !== null &&
        body.caffeine !== "") {

        if (body.caffeine === true || body.caffeine === "true") {
            caffeine = true;
        } else if (
            body.caffeine === false ||
            body.caffeine === "false"
        ) {
            caffeine = false;
        } else {
            throw new Error("Некоректне значення кофеїну.");
        }
    }

    const physicalActivity = String(
        body.physicalActivity || ""
    ).trim();

    const notes = String(body.notes || "");

    if (physicalActivity.length > 150 || notes.length > 2000) {
        throw new Error("Перевищено допустиму довжину тексту.");
    }

    return {

        sleepDate: dateCheck,
        sleepStart: start,
        sleepEnd: end,
        durationMinutes,

        awakenings: parseSleepNumber(
            body.awakenings, 0, 30, "кількість пробуджень"
        ),

        sleepQuality: parseSleepNumber(
            body.sleepQuality, 1, 5, "якість сну"
        ),

        heartRate: parseSleepNumber(
            body.heartRate, 20, 250, "пульс"
        ),

        hrv: parseSleepNumber(
            body.hrv, 0, 1000, "HRV"
        ),

        spo2: parseSleepNumber(
            body.spo2, 50, 100, "SpO2"
        ),

        respiratoryRate: parseSleepNumber(
            body.respiratoryRate, 1, 60, "частота дихання"
        ),

        physicalActivity: physicalActivity || null,

        caffeine,

        stressLevel: parseSleepNumber(
            body.stressLevel, 1, 5, "рівень стресу"
        ),

        daytimeSleepMinutes: parseSleepNumber(
            body.daytimeSleepMinutes, 0, 1440, "денний сон"
        ),

        notes,

        source: "manual"

    };
}


/* ==========================================
   1. ДОДАВАННЯ ЗАПИСУ СНУ
========================================== */

 
app.post("/api/sleep", async (req, res) => {

    try {

        const { userId } = req.body;

        // Перевірка користувача
        if (!validateUserId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });
        }

        const userExists = await User.exists({
            _id: userId
        });

        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });
        }

        // Підготовка даних
        const sleepData = prepareSleepData(req.body);
console.log("=== ПЕРЕВІРКА НОВОГО ЗАПИСУ ===");

console.log("USER ID:", userId);

console.log("ДАТА:", sleepData.sleepDate);

const oldEntry = await SleepEntry.findOne({
    userId: userId,
    sleepDate: sleepData.sleepDate
});

console.log("СТАРИЙ ЗАПИС ЗНАЙДЕНО:", Boolean(oldEntry));

console.log("СТАРІ ДАНІ:", oldEntry);
        // Перевірка дати
        if (!sleepData.sleepDate) {
            return res.status(400).json({
                success: false,
                message: "Не вказано дату сну."
            });
        }

        // Знаходимо запис за користувачем і датою.
        // Якщо існує — повністю замінюємо.
        // Якщо немає — створюємо новий.

        const savedEntry = await SleepEntry.findOneAndReplace(

            {
                userId: userId,
                sleepDate: sleepData.sleepDate
            },

            {
                ...sleepData,
                userId: userId
            },

            {
                new: true,
                upsert: true,
                runValidators: true
            }

        );

        // Видаляємо можливі дублікати за цією датою

        await SleepEntry.deleteMany({

            userId: userId,
            sleepDate: sleepData.sleepDate,

            _id: {
                $ne: savedEntry._id
            }

        });

        return res.status(200).json({

            success: true,

            message: "Запис сну успішно збережено!",

            entry: savedEntry

        });

    } catch (error) {

        console.error("Помилка збереження сну:", error);

        return res.status(400).json({

            success: false,

            message: error.message ||
                "Не вдалося зберегти запис сну."

        });

    }

});

// =========================================
// ОНОВЛЕННЯ ІСНУЮЧОГО ЗАПИСУ СНУ
// =========================================

app.put("/api/sleep/:id", async (req, res) => {

    try {

        const { id } = req.params;
        const { userId } = req.body;

        // Перевірка ID
        if (
            !validateUserId(id) ||
            !validateUserId(userId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID."
            });
        }

        // Перевірка користувача
        const userExists = await User.exists({
            _id: userId
        });

        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });
        }

        // Підготовка оновлених даних
        const sleepData = prepareSleepData(req.body);

        // Оновлення запису в MongoDB
        const updatedEntry = await SleepEntry.findOneAndUpdate(
            {
                _id: id,
                userId: userId
            },
            {
                $set: {
                    ...sleepData,
                    userId
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedEntry) {
            return res.status(404).json({
                success: false,
                message: "Запис сну не знайдено."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Запис сну успішно оновлено!",
            entry: updatedEntry
        });

    } catch (error) {

        console.error("Помилка оновлення запису:", error);

        return res.status(400).json({
            success: false,
            message: error.message ||
                "Не вдалося оновити запис сну."
        });

    }

});
/* ==========================================
   SLEEPMETRICS — GET USER SLEEP RECORDS
========================================== */

app.get("/api/sleep", async (req, res) => {

    try {

        const { userId } = req.query;

        if (!validateUserId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });
        }

        const userExists = await User.exists({
            _id: userId
        });

        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });
        }

        const entries = await SleepEntry.find({
            userId: userId
        })
        .sort({
            sleepDate: -1
        })
        .lean();

        return res.status(200).json({
            success: true,
            entries: entries
        });

    } catch (error) {

        console.error("Помилка отримання записів сну:", error);

        return res.status(500).json({
            success: false,
            message: "Не вдалося отримати записи сну."
        });

    }

});

app.post("/api/sleep", async (req, res) => {
    // Збереження нового запису
});
app.get("/api/sleep/:userId", async (req, res) => {
    // Отримання записів конкретного користувача
});
/* ==========================================
   ОТРИМАННЯ ЗАПИСІВ СНУ КОРИСТУВАЧА
========================================== */

app.get("/api/sleep/:userId", async (req, res) => {

    try {

        const { userId } = req.params;

        // Перевірка ID користувача
        if (!validateUserId(userId)) {

            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });

        }

        // Перевірка існування користувача
        const userExists = await User.exists({
            _id: userId
        });

        if (!userExists) {

            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });

        }

        // Отримання тільки власних записів
        const entries = await SleepEntry.find({
            userId: userId
        })
        .sort({ sleepDate: -1 })
        .lean();

        return res.status(200).json({

            success: true,

            entries: entries

        });

    } catch (error) {

        console.error(
            "Помилка отримання записів сну:",
            error
        );

        return res.status(500).json({

            success: false,

            message: "Не вдалося отримати записи сну."

        });

    }

});


/* ==========================================
   2. ОТРИМАННЯ ЗАПИСІВ КОРИСТУВАЧА
========================================== */

app.get("/api/sleep/:userId", async (req, res) => {

    try {

        const { userId } = req.params;

        if (!validateUserId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });
        }

        const userExists = await User.exists({
            _id: userId
        });

        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });
        }

        const entries = await SleepEntry.find({
            userId
        }).sort({
            sleepDate: -1,
            createdAt: -1
        });

        return res.json({
            success: true,
            total: entries.length,
            entries
        });

    } catch (error) {

        console.error("Помилка отримання записів:", error);

        return res.status(500).json({
            success: false,
            message: "Не вдалося отримати записи сну."
        });

    }

});


/* ==========================================
   3. РЕДАГУВАННЯ ЗАПИСУ СНУ
========================================== */

app.put("/api/sleep/:id", async (req, res) => {

    try {

        const { id } = req.params;
        const { userId } = req.body;

        if (
            !validateUserId(id) ||
            !validateUserId(userId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID."
            });
        }

        const sleepData = prepareSleepData(req.body);

        const updatedEntry = await SleepEntry.findOneAndUpdate(

            {
                _id: id,
                userId
            },

            {
                $set: sleepData
            },

            {
                new: true,
                runValidators: true
            }

        );

        if (!updatedEntry) {
            return res.status(404).json({
                success: false,
                message: "Запис не знайдено."
            });
        }

        return res.json({
            success: true,
            message: "Запис сну успішно оновлено!",
            entry: updatedEntry
        });

    } catch (error) {

        console.error("Помилка редагування запису:", error);

        return res.status(400).json({
            success: false,
            message: error.message || "Не вдалося оновити запис."
        });

    }

});


/* ==========================================
   4. ВИДАЛЕННЯ ЗАПИСУ СНУ
========================================== */

app.delete("/api/sleep/:id", async (req, res) => {

    try {

        const { id } = req.params;
        const { userId } = req.body;

        if (
            !validateUserId(id) ||
            !validateUserId(userId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID."
            });
        }

        const deletedEntry = await SleepEntry.findOneAndDelete({
            _id: id,
            userId
        });

        if (!deletedEntry) {
            return res.status(404).json({
                success: false,
                message: "Запис не знайдено."
            });
        }

        return res.json({
            success: true,
            message: "Запис сну успішно видалено!"
        });

    } catch (error) {

        console.error("Помилка видалення запису:", error);

        return res.status(500).json({
            success: false,
            message: "Не вдалося видалити запис."
        });

    }

});

/* ==========================================
   SLEEPMETRICS — PROFILE API
========================================== */

// ==========================================
// 1. ЗАВАНТАЖЕННЯ ПРОФІЛЮ
// ==========================================

app.get("/api/profile", async (req, res) => {

    try {

        const userId = String(req.query.userId || "").trim();

        if (!validateUserId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });
        }

        const user = await User.findById(userId)
            .select("email profile sleepGoals progress createdAt");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });
        }

        return res.json({

            success: true,

            user: {
                id: user._id,
                email: user.email,
                profile: user.profile || {},
                sleepGoals: user.sleepGoals || {},
                progress: user.progress || {},
                createdAt: user.createdAt
            }

        });

    } catch (error) {

        console.error("Profile loading error:", error);

        return res.status(500).json({
            success: false,
            message: "Не вдалося завантажити профіль."
        });

    }

});


// ==========================================
// 2. ЗБЕРЕЖЕННЯ ПРОФІЛЮ
// ==========================================

app.put("/api/profile", async (req, res) => {

    try {

        const userId = String(req.body?.userId || "").trim();

        if (!validateUserId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Некоректний ID користувача."
            });
        }

        const profile = req.body?.profile || {};
        const sleepGoals = req.body?.sleepGoals || {};

        if (
            typeof profile !== "object" ||
            Array.isArray(profile) ||
            typeof sleepGoals !== "object" ||
            Array.isArray(sleepGoals)
        ) {
            return res.status(400).json({
                success: false,
                message: "Некоректні дані профілю."
            });
        }


        // Перевірка числових значень

        function parseProfileNumber(value, name, min, max) {

            if (
                value === null ||
                value === undefined ||
                value === ""
            ) {
                return null;
            }

            const number = Number(value);

            if (
                !Number.isFinite(number) ||
                number < min ||
                number > max
            ) {
                throw new Error(
                    `Некоректне значення: ${name}`
                );
            }

            return number;

        }


        // Особиста інформація

        const displayName = String(
            profile.displayName || ""
        ).trim();

        if (displayName.length > 60) {
            throw new Error("Ім'я не може перевищувати 60 символів.");
        }

        const age = parseProfileNumber(
            profile.age,
            "Вік",
            13,
            120
        );

        const heightCm = parseProfileNumber(
            profile.heightCm,
            "Зріст",
            80,
            250
        );

        const weightKg = parseProfileNumber(
            profile.weightKg,
            "Вага",
            20,
            400
        );


        // Цілі сну

        const targetDurationMinutes = parseProfileNumber(
            sleepGoals.targetDurationMinutes,
            "Тривалість сну",
            180,
            720
        );

        const targetBedtime = String(
            sleepGoals.targetBedtime || ""
        ).trim();

        const targetWakeTime = String(
            sleepGoals.targetWakeTime || ""
        ).trim();

        const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

        if (
            (targetBedtime && !timePattern.test(targetBedtime)) ||
            (targetWakeTime && !timePattern.test(targetWakeTime))
        ) {
            throw new Error("Некоректний формат часу.");
        }


        // Оновлення MongoDB

        const updatedUser = await User.findByIdAndUpdate(

            userId,

            {
                $set: {

                    "profile.displayName": displayName || null,

                    "profile.age": age,

                    "profile.heightCm": heightCm,

                    "profile.weightKg": weightKg,

                    "sleepGoals.targetDurationMinutes":
                        targetDurationMinutes,

                    "sleepGoals.targetBedtime":
                        targetBedtime || null,

                    "sleepGoals.targetWakeTime":
                        targetWakeTime || null

                }
            },

            {
                new: true,
                runValidators: true
            }

        ).select("-password -__v");


        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "Користувача не знайдено."
            });
        }


        return res.json({

            success: true,

            message: "Профіль успішно оновлено!",

            user: updatedUser

        });

    } catch (error) {

        console.error("Profile update error:", error);

        return res.status(400).json({

            success: false,

            message: error.message ||
                "Не вдалося зберегти профіль."

        });

    }

});

 /* ==========================================
   SLEEPMETRICS — SERVER START
========================================== */

async function startServer() {

    try {

        await mongoose.connect(
            process.env.MONGODB_URI ||
            "mongodb://127.0.0.1:27017/sleepmetrics"
        );

console.log(
    "MongoDB підключено:",
    mongoose.connection.host,
    "/",
    mongoose.connection.name
);
        app.listen(PORT, () => {

            console.log(
                `SleepMetrics працює на http://localhost:${PORT}`
            );

        });

    } catch (error) {

        console.error(
            "Помилка підключення до MongoDB:",
            error
        );

        process.exit(1);

    }

}

startServer();
