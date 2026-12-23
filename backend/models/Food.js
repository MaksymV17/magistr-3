const mongoose = require('mongoose');

// Схема для продукту
const foodSchema = new mongoose.Schema({
  name: { type: String, required: true },           // Назва продукту
  calories: { type: Number, required: true },       // Ккал
  protein: { type: Number, default: 0 },            // Протеїн
  carbs: { type: Number, default: 0 },              // Вуглеводи
  fat: { type: Number, default: 0 },                // Жири
  isCustom: { type: Boolean, default: false },      // Кастомний продукт чи ні
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Користувач, який додав продукт
}, { timestamps: true }); // Автоматичні поля createdAt та updatedAt

module.exports = mongoose.model('Food', foodSchema);
