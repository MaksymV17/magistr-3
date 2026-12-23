const express = require('express');
const Food = require('../models/Food');
const router = express.Router();

// Отримати всі продукти або тільки для конкретного користувача
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId;  // Отримуємо userId із запиту

    // Якщо є userId, то фільтруємо продукти за користувачем
    const foods = userId 
      ? await Food.find({ createdBy: userId })  // Фільтруємо продукти за користувачем
      : await Food.find();  // Якщо userId не передано, беремо всі продукти

    res.json(foods);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Додати новий продукт
router.post('/', async (req, res) => {
  const { name, calories, protein = 0, carbs = 0, fat = 0, userId } = req.body;

  // Перевірка наявності userId
  if (!userId) {
    return res.status(400).json({ message: "UserId is required" });
  }

  const food = new Food({
    name,
    calories,
    protein,
    carbs,
    fat,
    createdBy: userId,  // Прив'язуємо продукт до конкретного користувача
  });

  try {
    const newFood = await food.save();
    res.status(201).json(newFood);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
