const Food = require('./models/Food');
const mongoose = require('mongoose');
require('dotenv').config();

const foods = [
  { name: "Вода питна", calories: 0 },
  { name: "Банан", calories: 94 },
  // Додайте інші продукти з вашого списку
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Food.deleteMany();
  await Food.insertMany(foods);
  console.log('Database seeded!');
  process.exit();
}

seed();