// app.js: used by restaurants.html, favorites.html, index.html (small parts)

const API_BASE = 'https://www.themealdb.com/api/json/v1/1';
const resultsEl = document.getElementById('results');
let currentMeals = [];

// Helper: random rating and fake address (for city-based restaurant view)
function randomRating(){ return (Math.random()*1.8 + 3.2).toFixed(1); }
function randomAddress(city){
  const roads = ['Main St','Park Lane','Market Rd','Heritage Rd','Riverside Ave'];
  const r = roads[Math.floor(Math.random()*roads.length)];
  return `${Math.floor(Math.random()*200)+10} ${r}, ${city}`;
}

// Local storage favorites (store meal ids)
function getFavorites(){
  return JSON.parse(localStorage.getItem('ff_favorites') || '[]');
}
function saveFavorites(arr){
  localStorage.setItem('ff_favorites', JSON.stringify(arr));
}
function isFavorited(id){
  return getFavorites().includes(id);
}
function toggleFavoriteByMeal(meal){
  const favs = getFavorites();
  const id = meal.idMeal;
  if(favs.includes(id)){
    const nf = favs.filter(x=>x!==id);
    saveFavorites(nf);
  } else {
    favs.push(id);
    saveFavorites(favs);
  }
  // re-render
  renderResults(currentMeals);
}

// API helpers
async function searchMealsByName(q){
  try{
    const res = await fetch(`${API_BASE}/search.php?s=${encodeURIComponent(q)}`);
    const j = await res.json();
    return j.meals || [];
  } catch(e){ return []; }
}
async function searchMealsByArea(area){
  try{
    const res = await fetch(`${API_BASE}/filter.php?a=${encodeURIComponent(area)}`);
    const j = await res.json();
    return j.meals || [];
  } catch(e){ return []; }
}
async function lookupMeal(id){
  try{
    const res = await fetch(`${API_BASE}/lookup.php?i=${id}`);
    const j = await res.json();
    return j.meals ? j.meals[0] : null;
  } catch(e){ return null; }
}
async function fetchRandomMeals(n=6){
  const arr=[];
  for(let i=0;i<n;i++){
    try{
      const res = await fetch(`${API_BASE}/random.php`);
      const j = await res.json();
      if(j.meals && j.meals[0]) arr.push(j.meals[0]);
    } catch(e){}
  }
  return arr;
}

// Rendering logic
function renderResults(meals){
  // If results element not present (page may be index.html), return
  if(!resultsEl) return;
  resultsEl.innerHTML = '';
  if(!meals || meals.length===0){
    resultsEl.innerHTML = '<p style="padding:20px;color:#6b6460;">No results found.</p>';
    return;
  }

  currentMeals = meals;
  meals.forEach(meal=>{
    // Ensure we have thumbnail and name
    const thumb = meal.strMealThumb || 'https://via.placeholder.com/400x250?text=Food';
    const name = meal.strMeal || 'Dish';
    // city is optional (set earlier for city queries)
    const city = meal.city || meal.strArea || 'Local';
    const rating = randomRating();
    const address = meal.city ? randomAddress(meal.city) : randomAddress(city);

    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <img src="${thumb}" alt="${name}" />
      <div class="card-content">
        <h3>${name}</h3>
        <div class="meta">⭐ ${rating} · ${meal.strArea || 'Cuisine'}</div>
        <div class="meta">${address}</div>
        <div class="actions">
          <button class="btn-like ${isFavorited(meal.idMeal)?'fav':''}" data-id="${meal.idMeal}">
            ${isFavorited(meal.idMeal)?'★ Favorited':'☆ Favorite'}
          </button>
          <a class="badge" href="#" data-id="${meal.idMeal}">Details</a>
        </div>
      </div>
    `;
    // event delegation will handle clicks
    resultsEl.appendChild(card);
  });
}

// Event delegation for favorite/detail clicks when results element exists
if(resultsEl){
  resultsEl.addEventListener('click', async (e)=>{
    const favBtn = e.target.closest('.btn-like');
    if(favBtn){
      const id = favBtn.dataset.id;
      // find meal in currentMeals or lookup
      let meal = currentMeals.find(m=>m.idMeal === id);
      if(!meal){
        meal = await lookupMeal(id);
      }
      if(meal) toggleFavoriteByMeal(meal);
      return;
    }
    const det = e.target.closest('.badge');
    if(det){
      e.preventDefault();
      const id = det.dataset.id;
      const meal = await lookupMeal(id);
      if(meal){
        // simple details modal via alert (replace with modal if desired)
        const str = `${meal.strMeal}\n\nCuisine: ${meal.strArea}\nCategory: ${meal.strCategory}\n\nInstructions:\n${meal.strInstructions ? meal.strInstructions.slice(0,400) : 'N/A'}\n\nSource: ${meal.strSource || 'N/A'}`;
        alert(str);
      }
    }
  });
}

// PUBLIC functions (used by restaurants.html / favorites.html)
async function handleSearch(query){
  query = (query || '').trim();
  if(!query) return;

  // Decide: if query matches a known city => simulate restaurants using random meals
  const knownCities = ['Warangal','Hyderabad','Mumbai','Delhi','Bangalore','Chennai','Pune','Goa','Jaipur','Kochi'];
  const norm = query.charAt(0).toUpperCase() + query.slice(1).toLowerCase();
  if(knownCities.includes(norm)){
    // get some random meals and set meal.city to the city so address shows correctly
    const meals = await fetchRandomMeals(8);
    meals.forEach(m=>m.city = norm);
    renderResults(meals);
    return;
  }

  // Try cuisine by area (filter.php by area) then fallback to name search
  let meals = await searchMealsByArea(query);
  if(!meals || meals.length === 0){
    meals = await searchMealsByName(query);
  }
  // If meal objects from filter.php are light (no thumb or area), we will lookup details for first 8
  if(meals && meals.length > 0){
    // filter.php returns objects with idMeal, strMeal, strMealThumb — that's OK
    renderResults(meals.slice(0,12));
    return;
  }

  // fallback: show random selections
  const randoms = await fetchRandomMeals(8);
  renderResults(randoms);
}

// Favorites page helper
async function showFavoritesPage(){
  const favs = getFavorites();
  if(!favs || favs.length===0){
    const el = document.getElementById('favoritesGrid');
    if(el) el.innerHTML = '<p style="padding:20px;color:#6b6460;">You have no favorites yet.</p>';
    return;
  }
  const arr = [];
  for(const id of favs){
    const m = await lookupMeal(id);
    if(m) arr.push(m);
  }
  // set results element temporarily to favorites grid
  const oldResults = window.resultsEl;
  const favGrid = document.getElementById('favoritesGrid');
  if(favGrid){
    window.resultsEl = favGrid;
    renderResults(arr);
    window.resultsEl = oldResults;
  }
}
