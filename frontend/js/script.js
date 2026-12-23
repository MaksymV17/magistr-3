document.addEventListener("DOMContentLoaded", () => {
    const productsContainer = document.querySelector(".products-container");
    const prevButton = document.querySelector(".scroll-btn-prev");
    const nextButton = document.querySelector(".scroll-btn-next");

    let products = [];
    let currentIndex = 0;
    const productsPerPage = 5;

    async function loadProducts() {
        try {
            const response = await fetch("http://localhost:3000/api/products");
            if (!response.ok) {
                throw new Error(`HTTP помилка! Статус: ${response.status}`);
            }
            products = await response.json();
            renderProducts();
        } catch (error) {
            console.error("Помилка завантаження продуктів:", error);
        }
    }

    function renderProducts() {
        productsContainer.innerHTML = "";
        let visibleProducts = products.slice(currentIndex, currentIndex + productsPerPage);
        visibleProducts.forEach(product => {
            const productElement = document.createElement("div");
            productElement.classList.add("fs-item");
            productElement.innerHTML = `
                <a class="fs-link">
                    <img class="best-fs-image" src="${product.img}" alt="${product.title}">
                    <div class="best-fs-title">${product.title}</div>
                    <div class="best-fs-kcal-info">${product.kcal}</div>
                    <div class="best-fs-protein">
                        <div class="best-fs-nutrient-title">Білки</div>
                        <div class="best-fs-nutrient-value">${product.protein}</div>
                    </div>
                    <div class="best-fs-carb">
                        <div class="best-fs-nutrient-title">Вуглеводи</div>
                        <div class="best-fs-nutrient-value">${product.carbs}</div>
                    </div>
                    <div class="best-fs-fat">
                        <div class="best-fs-nutrient-title">Жири</div>
                        <div class="best-fs-nutrient-value">${product.fat}</div>
                    </div>
                </a>
            `;
            productsContainer.appendChild(productElement);
        });

        // Перевіряємо кількість елементів і показуємо стрілки тільки, якщо їх більше ніж один
        if (products.length > productsPerPage) {
            prevButton.style.display = "block";
            nextButton.style.display = "block";
        } else {
            prevButton.style.display = "none";
            nextButton.style.display = "none";
        }
    }

    function moveProducts(direction) {
        if (direction === "prev") {
            currentIndex = (currentIndex - productsPerPage < 0) ? products.length - productsPerPage : currentIndex - productsPerPage;
        } else {
            currentIndex = (currentIndex + productsPerPage >= products.length) ? 0 : currentIndex + productsPerPage;
        }
        renderProducts();
    }

    prevButton.addEventListener("click", () => moveProducts("prev"));
    nextButton.addEventListener("click", () => moveProducts("next"));

    loadProducts();
 

    // Рецепти
   // Рецепты
const recipeCardsContainer = document.getElementById("best-recipe-cards");
let recipes = [];
let currentRecipeIndex = 0;
let currentBlock = 0;  // 0 - первый блок, 1 - второй блок с голубцами

// Завантаження рецептів з API
async function loadRecipes() {
    try {
        const response = await fetch("http://localhost:3000/api/recipes");
        if (!response.ok) {
            throw new Error(`HTTP помилка! Статус: ${response.status}`);
        }
        recipes = await response.json();
        renderRecipes();
    } catch (error) {
        console.error("Помилка завантаження рецептів:", error);
    }
}

function renderRecipes() {
    recipeCardsContainer.innerHTML = "";

    // Отображаем 7 рецептов
    let visibleRecipes = recipes.slice(currentRecipeIndex, currentRecipeIndex + 7);

    if (currentBlock === 1) {
        // Если это второй блок, то "Ліниві голубці" должны быть на первой позиции
        const liiniviRecipe = recipes.find(recipe => recipe.id === 8);
        if (liiniviRecipe) {
            visibleRecipes[0] = liiniviRecipe; // Ставим "Ліниві голубці" на первое место
        }
    }

    // Рендерим рецепты
    visibleRecipes.forEach((recipe, index) => {
        const card = document.createElement("div");
        card.classList.add("best-recipe-card");

        // Если это первая карточка, то добавляем ей класс first-card
        if (index === 0) {
            card.classList.add("first-card");
        }

        // Добавляем ссылку на подробную страницу рецепта
        card.innerHTML = `
            <a href="/stravy/${recipe.title.toLowerCase().replace(/\s+/g, '-')}" class="recipe-link">
                <img class="best-recipe-image ${index === 0 ? "first-card-image" : ""}" 
                     src="${recipe.img}" 
                     alt="${recipe.title}" 
                     title="${recipe.title}">
                <div class="best-recipe-title">${recipe.title}</div>
            </a>
        `;
        recipeCardsContainer.appendChild(card);
    });
}

// Функция для переключения рецептов
function moveRecipes(direction) {
    if (direction === "next") {
        currentRecipeIndex = (currentRecipeIndex + 7) % recipes.length; // Перемещаемся на 7 рецептов вперед
        currentBlock = (currentBlock + 1) % 2; // Меняем блок на следующий (0 -> 1, 1 -> 0)
    } else if (direction === "prev") {
        currentRecipeIndex = (currentRecipeIndex - 7 + recipes.length) % recipes.length; // Перемещаемся на 7 рецептов назад
        currentBlock = (currentBlock - 1 + 2) % 2; // Меняем блок на предыдущий (0 -> 1, 1 -> 0)
    }
    renderRecipes(); // Перерисовываем рецепты
}

document.querySelector(".scroll-btn-prev-2").addEventListener("click", () => moveRecipes("prev"));
document.querySelector(".scroll-btn-next-2").addEventListener("click", () => moveRecipes("next"));

loadRecipes(); // Загружаем рецепты при инициализации

});



// 
document.addEventListener('DOMContentLoaded', function() {
    const foodList = document.querySelector('.food-list');
    
    // Завантажити продукти з бази даних
    async function loadFoods() {
      try {
        const response = await fetch('/api/foods');
        const foods = await response.json();
        
        foodList.innerHTML = '';
        foods.forEach(food => {
          const foodItem = document.createElement('div');
          foodItem.className = 'food-item';
          foodItem.innerHTML = `
            <div>
              <span class="food-title">${food.name}</span>
              <span class="kcal">${food.calories} ккал/100 г</span>
            </div>
          `;
          foodList.appendChild(foodItem);
        });
      } catch (err) {
        console.error('Error loading foods:', err);
      }
    }
    
    // Додати новий продукт
    document.getElementById('open-add-modal').addEventListener('click', async () => {
      const name = prompt('Введіть назву продукту:');
      const calories = prompt('Введіть калорійність (на 100г):');
      
      if (name && calories) {
        try {
          await fetch('/api/foods', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, calories })
          });
          loadFoods();
        } catch (err) {
          console.error('Error adding food:', err);
        }
      }
    });
    
    // Початкове завантаження
    loadFoods();
  });


  document.addEventListener("DOMContentLoaded", () => {
    const prevButton = document.querySelector(".scroll-btn-prev");
    const nextButton = document.querySelector(".scroll-btn-next");

    if (prevButton) {
        prevButton.addEventListener("click", () => moveProducts("prev"));
    }

    if (nextButton) {
        nextButton.addEventListener("click", () => moveProducts("next"));
    }
});


// пошук
document.addEventListener("DOMContentLoaded", () => {
    const searchButton = document.getElementById("search-button");
    const searchInput = document.getElementById("search-input");
    const searchResultsContainer = document.getElementById("search-results");

    // Завантаження страв з API
    async function loadDishes() {
        try {
            const response = await fetch("http://localhost:3000/api/recipes"); // Адаптуй URL для страв
            if (!response.ok) {
                throw new Error(`HTTP помилка! Статус: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error("Помилка завантаження страв:", error);
            return [];
        }
    }

    // Функція для відображення результатів пошуку
    function renderSearchResults(results) {
        searchResultsContainer.innerHTML = ''; // Очищаємо попередні результати
        if (results.length === 0) {
            searchResultsContainer.innerHTML = '<p>Нічого не знайдено</p>';
            return;
        }
        results.forEach(dish => {
            const resultItem = document.createElement("div");
            resultItem.classList.add("search-result-item");
            resultItem.innerHTML = `
                <img src="${dish.img}" alt="${dish.title}">
                <div class="result-title">${dish.title}</div>
            `;
            resultItem.addEventListener("click", () => {
                // Переадресація на сторінку страви
                window.location.href = `/stravy/${dish.title.toLowerCase().replace(/\s+/g, '-')}`;
            });
            searchResultsContainer.appendChild(resultItem);
        });
    }

    // Функція пошуку
    async function searchDishes() {
        const query = searchInput.value.toLowerCase().trim();
        if (!query) {
            // Якщо поле порожнє, очищуємо результати
            searchResultsContainer.innerHTML = '';
            return;
        }

        const dishes = await loadDishes();
        const filteredDishes = dishes.filter(dish => 
            dish.title.toLowerCase().includes(query)
        );
        renderSearchResults(filteredDishes);
    }

    // Подія для кнопки пошуку
    searchButton.addEventListener("click", searchDishes);

    // Подія для натискання Enter
    searchInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            searchDishes();
        }
    });

    // Очистка результатів при видаленні тексту в полі пошуку
    searchInput.addEventListener("input", () => {
        if (!searchInput.value.trim()) {
            searchResultsContainer.innerHTML = ''; // Очищаємо контент при порожньому полі
        }
    });
});

