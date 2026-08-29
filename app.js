/* =========================================================
   CALRI — APP.JS
   Frontend application
========================================================= */


/* =========================================================
   GOOGLE APPS SCRIPT
========================================================= */

const API_URL =
  "https://script.google.com/macros/s/AKfycbwL4qNqWTN6Xo2ClnvqWTsLdvieSy2BfGMkMw7Ge657JEYuIFR49qQr9kpXE8XGDmvlFg/exec";


/* =========================================================
   APP STATE
========================================================= */

const state = {

  profile: null,

  meals: [],

  weights: [],

  settings: {},

  currentPage: "todayPage",

  editingMealId: null,

  estimatedMeal: null

};


/* =========================================================
   DOM HELPERS
========================================================= */

function $(id) {
  return document.getElementById(id);
}


function show(element) {

  if (element) {
    element.classList.remove("hidden");
  }

}


function hide(element) {

  if (element) {
    element.classList.add("hidden");
  }

}


function todayString() {

  const now = new Date();

  const year = now.getFullYear();

  const month = String(
    now.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    now.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;

}


function formatDate(dateString) {

  if (!dateString) {
    return "";
  }

  const date = new Date(
    `${dateString}T00:00:00`
  );

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return date.toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric",
      year: "numeric"
    }
  );

}


function number(value, fallback = 0) {

  const n = Number(value);

  return Number.isFinite(n)
    ? n
    : fallback;

}


function round(value, decimals = 1) {

  const multiplier =
    Math.pow(10, decimals);

  return Math.round(
    number(value) * multiplier
  ) / multiplier;

}


/* =========================================================
   LOCAL STORAGE
========================================================= */

const LOCAL_KEY =
  "calri_state_v1";


function saveLocalState() {

  try {

    localStorage.setItem(
      LOCAL_KEY,
      JSON.stringify(state)
    );

  } catch (error) {

    console.warn(
      "Could not save local state.",
      error
    );

  }

}


function loadLocalState() {

  try {

    const saved =
      localStorage.getItem(
        LOCAL_KEY
      );

    if (!saved) {
      return;
    }

    const parsed =
      JSON.parse(saved);

    if (
      parsed &&
      typeof parsed === "object"
    ) {

      if (parsed.profile) {
        state.profile =
          parsed.profile;
      }

      if (Array.isArray(parsed.meals)) {
        state.meals =
          parsed.meals;
      }

      if (Array.isArray(parsed.weights)) {
        state.weights =
          parsed.weights;
      }

      if (
        parsed.settings &&
        typeof parsed.settings === "object"
      ) {

        state.settings =
          parsed.settings;

      }

    }

  } catch (error) {

    console.warn(
      "Could not load local state.",
      error
    );

  }

}


/* =========================================================
   GOOGLE SHEETS API
========================================================= */

async function apiRequest(
  action,
  data = {}
) {

  const params =
    new URLSearchParams();

  params.set(
    "action",
    action
  );

  Object.keys(data).forEach(
    key => {

      const value =
        data[key];

      if (
        value !== undefined &&
        value !== null
      ) {

        params.set(
          key,
          typeof value === "object"
            ? JSON.stringify(value)
            : String(value)
        );

      }

    }
  );


  const url =
    `${API_URL}?${params.toString()}`;


  const response =
    await fetch(url, {
      method: "GET",
      redirect: "follow"
    });


  if (!response.ok) {

    throw new Error(
      `Request failed: ${response.status}`
    );

  }


  const text =
    await response.text();


  let result;

  try {

    result =
      JSON.parse(text);

  } catch {

    throw new Error(
      "The Apps Script returned an invalid response."
    );

  }


  if (
    result &&
    result.success === false
  ) {

    throw new Error(
      result.error ||
      "The server returned an error."
    );

  }


  return result;

}


/* =========================================================
   TOAST
========================================================= */

let toastTimer = null;


function toast(message) {

  const element =
    $("toast");

  if (!element) {
    return;
  }

  element.textContent =
    message;

  show(element);


  clearTimeout(toastTimer);


  toastTimer =
    setTimeout(
      () => {
        hide(element);
      },
      2800
    );

}


/* =========================================================
   NAVIGATION
========================================================= */

function showPage(pageId) {

  const pages =
    document.querySelectorAll(
      ".page"
    );

  pages.forEach(page => {

    page.classList.toggle(
      "active",
      page.id === pageId
    );

  });


  const navItems =
    document.querySelectorAll(
      ".nav-item"
    );

  navItems.forEach(item => {

    item.classList.toggle(
      "active",
      item.dataset.page === pageId
    );

  });


  state.currentPage =
    pageId;


  if (pageId === "todayPage") {
    renderToday();
  }

  if (pageId === "mealsPage") {
    renderMeals();
  }

  if (pageId === "progressPage") {
    renderProgress();
  }

  if (pageId === "settingsPage") {
    renderSettings();
  }

}


function setupNavigation() {

  document
    .querySelectorAll(".nav-item")
    .forEach(button => {

      button.addEventListener(
        "click",
        () => {

          const page =
            button.dataset.page;

          if (page) {
            showPage(page);
          }

        }
      );

    });


  $("viewAllMeals")
    ?.addEventListener(
      "click",
      () => {
        showPage("mealsPage");
      }
    );

}


/* =========================================================
   MODALS
========================================================= */

function openModal(id) {

  const modal =
    $(id);

  if (!modal) {
    return;
  }

  show(modal);

  modal.setAttribute(
    "aria-hidden",
    "false"
  );

}


function closeModal(id) {

  const modal =
    $(id);

  if (!modal) {
    return;
  }

  hide(modal);

  modal.setAttribute(
    "aria-hidden",
    "true"
  );

}


function setupModals() {

  document
    .querySelectorAll(
      "[data-close-modal]"
    )
    .forEach(button => {

      button.addEventListener(
        "click",
        () => {

          closeModal(
            button.dataset.closeModal
          );

        }
      );

    });


  document
    .querySelectorAll(".modal")
    .forEach(modal => {

      modal.addEventListener(
        "click",
        event => {

          if (
            event.target === modal
          ) {

            closeModal(
              modal.id
            );

          }

        }
      );

    });


  document.addEventListener(
    "keydown",
    event => {

      if (event.key !== "Escape") {
        return;
      }

      document
        .querySelectorAll(".modal:not(.hidden)")
        .forEach(modal => {

          closeModal(
            modal.id
          );

        });

    }
  );

}


/* =========================================================
   PROFILE
========================================================= */

function getProfile() {

  if (
    state.profile &&
    typeof state.profile === "object"
  ) {

    return state.profile;

  }

  return {

    id: "default",

    name: "",

    age: "",

    sex: "",

    height: "",

    weight: "",

    goalWeight: "",

    activity: "sedentary",

    deficit: 500,

    proteinMethod: "current",

    customProtein: ""

  };

}


/* =========================================================
   CALCULATIONS
========================================================= */

function calculateBMR(profile) {

  const age =
    number(profile.age);

  const weight =
    number(profile.weight);

  const height =
    number(profile.height);


  if (
    age <= 0 ||
    weight <= 0 ||
    height <= 0
  ) {

    return 0;

  }


  let bmr;


  if (
    String(profile.sex).toLowerCase() ===
    "male"
  ) {

    bmr =
      10 * weight +
      6.25 * height -
      5 * age +
      5;

  } else {

    bmr =
      10 * weight +
      6.25 * height -
      5 * age -
      161;

  }


  return Math.max(
    0,
    Math.round(bmr)
  );

}


function activityMultiplier(activity) {

  const values = {

    sedentary: 1.2,

    light: 1.375,

    moderate: 1.55,

    very: 1.725,

    extra_active: 1.9

  };


  return (
    values[activity] ||
    1.2
  );

}


function calculateTDEE(profile) {

  const bmr =
    calculateBMR(profile);

  if (!bmr) {
    return 0;
  }

  return Math.round(
    bmr *
    activityMultiplier(
      profile.activity
    )
  );

}


function calculateCalorieTarget(profile) {

  const tdee =
    calculateTDEE(profile);

  const deficit =
    number(
      profile.deficit,
      500
    );


  if (!tdee) {
    return 0;
  }


  return Math.max(
    0,
    Math.round(
      tdee - deficit
    )
  );

}


function calculateProteinTarget(profile) {

  const method =
    profile.proteinMethod ||
    "current";


  if (method === "custom") {

    return Math.max(
      0,
      round(
        number(
          profile.customProtein
        ),
        1
      )
    );

  }


  let weight;


  if (method === "goal") {

    weight =
      number(
        profile.goalWeight
      );

  } else {

    weight =
      number(
        profile.weight
      );

  }


  if (!weight) {
    return 0;
  }


  return round(
    weight * 1.6,
    1
  );

}


/* =========================================================
   TODAY'S DATA
========================================================= */

function getTodaysMeals() {

  const today =
    todayString();


  return state.meals.filter(
    meal => {

      return String(
        meal.date || ""
      ).slice(0, 10) === today;

    }
  );

}


function calculateTodayTotals() {

  const meals =
    getTodaysMeals();


  return meals.reduce(
    (totals, meal) => {

      totals.calories +=
        number(
          meal.calories
        );

      totals.protein +=
        number(
          meal.protein
        );

      totals.carbs +=
        number(
          meal.carbs
        );

      return totals;

    },
    {
      calories: 0,
      protein: 0,
      carbs: 0
    }
  );

}


/* =========================================================
   TODAY RENDER
========================================================= */

function renderToday() {

  const profile =
    getProfile();


  const totals =
    calculateTodayTotals();


  const calorieTarget =
    calculateCalorieTarget(
      profile
    );


  const proteinTarget =
    calculateProteinTarget(
      profile
    );


  const calorieRemaining =
    Math.max(
      0,
      calorieTarget -
      totals.calories
    );


  const proteinRemaining =
    Math.max(
      0,
      proteinTarget -
      totals.protein
    );


  const caloriePercent =
    calorieTarget > 0
      ? Math.min(
          100,
          (totals.calories /
            calorieTarget) *
            100
        )
      : 0;


  const proteinPercent =
    proteinTarget > 0
      ? Math.min(
          100,
          (totals.protein /
            proteinTarget) *
            100
        )
      : 0;


  $("caloriesConsumed").textContent =
    Math.round(
      totals.calories
    );


  $("calorieTarget").textContent =
    calorieTarget ||
    "—";


  $("caloriesRemaining").textContent =
    Math.round(
      calorieRemaining
    );


  $("proteinConsumed").textContent =
    `${round(totals.protein)} g`;


  $("proteinRemaining").textContent =
    `${round(proteinRemaining)} g`;


  $("proteinTarget").textContent =
    proteinTarget ||
    "—";


  $("carbsConsumed").textContent =
    `${round(totals.carbs)} g`;


  $("calorieProgress").style.width =
    `${caloriePercent}%`;


  $("proteinProgress").style.width =
    `${proteinPercent}%`;


  renderTodaysMeals();


  const name =
    String(
      profile.name || ""
    ).trim();


  const greeting =
    getGreeting();


  $("greeting").textContent =
    name
      ? `${greeting}, ${name}`
      : greeting;


  $("todayDate").textContent =
    new Date().toLocaleDateString(
      undefined,
      {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
      }
    );

}


function getGreeting() {

  const hour =
    new Date().getHours();


  if (hour < 12) {
    return "Good morning";
  }

  if (hour < 18) {
    return "Good afternoon";
  }

  return "Good evening";

}


/* =========================================================
   MEAL RENDERING
========================================================= */

function mealMarkup(meal) {

  const calories =
    Math.round(
      number(
        meal.calories
      )
    );


  const protein =
    round(
      number(
        meal.protein
      )
    );


  const carbs =
    round(
      number(
        meal.carbs
      )
    );


  return `

    <div
      class="meal-item"
      data-meal-id="${escapeHtml(
        meal.id || ""
      )}"
    >

      <div class="meal-main">

        <div class="meal-name">
          ${escapeHtml(
            meal.name ||
            "Meal"
          )}
        </div>

        ${
          meal.description
            ? `
              <div class="meal-description">
                ${escapeHtml(
                  meal.description
                )}
              </div>
            `
            : ""
        }

        <div class="meal-meta">
          ${protein} g protein
          ·
          ${carbs} g carbs
          ${
            meal.date
              ? ` · ${formatDate(
                  String(
                    meal.date
                  ).slice(0, 10)
                )}`
              : ""
          }
        </div>

      </div>


      <div class="meal-calories">
        ${calories} kcal
      </div>

    </div>

  `;

}


function renderTodaysMeals() {

  const container =
    $("todaysMeals");


  if (!container) {
    return;
  }


  const meals =
    getTodaysMeals();


  if (!meals.length) {

    container.innerHTML = `
      <div class="empty-state">
        No meals logged today yet.
      </div>
    `;

    return;

  }


  container.innerHTML =
    meals
      .slice()
      .sort(
        (a, b) =>
          String(
            a.created || ""
          ).localeCompare(
            String(
              b.created || ""
            )
          )
      )
      .map(mealMarkup)
      .join("");

}


function renderMeals() {

  const container =
    $("allMeals");


  if (!container) {
    return;
  }


  const meals =
    state.meals
      .slice()
      .sort(
        (a, b) =>
          String(
            b.date || ""
          ).localeCompare(
            String(
              a.date || ""
            )
          )
      );


  if (!meals.length) {

    container.innerHTML = `
      <div class="empty-state">
        No meals logged yet.
      </div>
    `;

    return;

  }


  container.innerHTML =
    meals
      .map(mealMarkup)
      .join("");

}


/* =========================================================
   MEAL MODAL
========================================================= */

function resetMealForm() {

  const form =
    $("mealForm");


  if (form) {
    form.reset();
  }


  state.editingMealId =
    null;


  $("mealId").value = "";

  $("mealDate").value =
    todayString();


  $("mealCalories").value =
    "";

  $("mealProtein").value =
    "";

  $("mealCarbs").value =
    "";

}


function openMealModal() {

  resetMealForm();

  openModal(
    "mealModal"
  );

}


function setupMealButtons() {

  $("quickAddMeal")
    ?.addEventListener(
      "click",
      openMealModal
    );


  $("todayAddMeal")
    ?.addEventListener(
      "click",
      openMealModal
    );


  $("mealsAddButton")
    ?.addEventListener(
      "click",
      openMealModal
    );

}


async function saveMealFromForm(
  event
) {

  event.preventDefault();


  const meal = {

    id:
      $("mealId").value ||
      generateId("meal"),

    date:
      $("mealDate").value ||
      todayString(),

    created:
      new Date().toISOString(),

    name:
      $("mealName").value.trim(),

    description:
      $("mealDescription").value.trim(),

    calories:
      number(
        $("mealCalories").value
      ),

    protein:
      number(
        $("mealProtein").value
      ),

    carbs:
      number(
        $("mealCarbs").value
      )

  };


  if (!meal.name) {

    toast(
      "Please enter a meal name."
    );

    return;

  }


  try {

    await apiRequest(
      "saveMeal",
      meal
    );

  } catch (error) {

    console.error(error);

    toast(
      "Could not save to Google Sheets. Saving locally for now."
    );

  }


  state.meals.push(
    meal
  );


  saveLocalState();


  closeModal(
    "mealModal"
  );


  renderToday();

  renderMeals();


  toast(
    "Meal saved."
  );

}


function setupMealForm() {

  $("mealForm")
    ?.addEventListener(
      "submit",
      saveMealFromForm
    );

}


/* =========================================================
   WEIGHT
========================================================= */

function latestWeight() {

  if (!state.weights.length) {

    return number(
      getProfile().weight
    );

  }


  const sorted =
    state.weights
      .slice()
      .sort(
        (a, b) =>
          String(
            b.date || ""
          ).localeCompare(
            String(
              a.date || ""
            )
          )
      );


  return number(
    sorted[0].weight
  );

}


function renderProgress() {

  const profile =
    getProfile();


  const current =
    latestWeight();


  const goal =
    number(
      profile.goalWeight
    );


  const starting =
    state.weights.length
      ? number(
          state.weights
            .slice()
            .sort(
              (a, b) =>
                String(
                  a.date || ""
                ).localeCompare(
                  String(
                    b.date || ""
                  )
                )
            )[0].weight
        )
      : number(
          profile.weight
        );


  const lost =
    starting > 0 &&
    current > 0
      ? Math.max(
          0,
          starting - current
        )
      : 0;


  const totalToLose =
    starting > 0 &&
    goal > 0 &&
    starting > goal
      ? starting - goal
      : 0;


  const remaining =
    goal > 0 &&
    current > 0
      ? Math.max(
          0,
          current - goal
        )
      : 0;


  let percent = 0;


  if (
    totalToLose > 0 &&
    starting >= current
  ) {

    percent =
      Math.min(
        100,
        Math.max(
          0,
          (lost /
            totalToLose) *
            100
        )
      );

  }


  $("currentWeight").textContent =
    current
      ? round(current)
      : "—";


  $("goalWeightDisplay").textContent =
    goal
      ? round(goal)
      : "—";


  $("weightLost").textContent =
    round(lost);


  $("weightRemaining").textContent =
    round(remaining);


  $("weightProgressPercent").textContent =
    `${Math.round(percent)}%`;


  $("weightProgress").style.width =
    `${percent}%`;


  renderWeightHistory();

}


function renderWeightHistory() {

  const container =
    $("weightHistory");


  if (!container) {
    return;
  }


  const weights =
    state.weights
      .slice()
      .sort(
        (a, b) =>
          String(
            b.date || ""
          ).localeCompare(
            String(
              a.date || ""
            )
          )
      );


  if (!weights.length) {

    container.innerHTML = `
      <div class="empty-state">
        No weight entries yet.
      </div>
    `;

    return;

  }


  container.innerHTML =
    weights
      .map(
        entry => `

          <div class="weight-row">

            <span class="weight-row-date">
              ${escapeHtml(
                formatDate(
                  String(
                    entry.date ||
                    ""
                  ).slice(0, 10)
                )
              )}
            </span>

            <strong class="weight-row-value">
              ${round(
                entry.weight
              )} kg
            </strong>

          </div>

        `
      )
      .join("");

}


function openWeightModal() {

  $("weightForm")
    ?.reset();


  $("weightDate").value =
    todayString();


  const current =
    latestWeight();


  if (current) {

    $("weightInput").value =
      current;

  }


  openModal(
    "weightModal"
  );

}


async function saveWeightFromForm(
  event
) {

  event.preventDefault();


  const date =
    $("weightDate").value ||
    todayString();


  const weight =
    number(
      $("weightInput").value
    );


  if (!weight) {

    toast(
      "Please enter your weight."
    );

    return;

  }


  const entry = {

    date,

    weight,

    created:
      new Date().toISOString()

  };


  try {

    await apiRequest(
      "saveWeight",
      entry
    );

  } catch (error) {

    console.error(error);

    toast(
      "Could not save to Google Sheets. Saving locally for now."
    );

  }


  state.weights.push(
    entry
  );


  state.profile =
    {
      ...getProfile(),
      weight
    };


  saveLocalState();


  closeModal(
    "weightModal"
  );


  renderProgress();

  renderToday();


  toast(
    "Weight saved."
  );

}


function setupWeight() {

  $("addWeightButton")
    ?.addEventListener(
      "click",
      openWeightModal
    );


  $("weightForm")
    ?.addEventListener(
      "submit",
      saveWeightFromForm
    );

}


/* =========================================================
   SETTINGS
========================================================= */

function renderSettings() {

  const profile =
    getProfile();


  $("name").value =
    profile.name || "";


  $("age").value =
    profile.age || "";


  $("sex").value =
    profile.sex || "";


  $("height").value =
    profile.height || "";


  $("weight").value =
    profile.weight || "";


  $("goalWeight").value =
    profile.goalWeight || "";


  $("activity").value =
    profile.activity ||
    "sedentary";


  $("deficit").value =
    profile.deficit ??
    500;


  $("proteinMethod").value =
    profile.proteinMethod ||
    "current";


  $("customProtein").value =
    profile.customProtein ||
    "";


  updateCustomProteinVisibility();


  const bmr =
    calculateBMR(
      profile
    );


  const tdee =
    calculateTDEE(
      profile
    );


  const calorieTarget =
    calculateCalorieTarget(
      profile
    );


  const proteinTarget =
    calculateProteinTarget(
      profile
    );


  $("bmrValue").textContent =
    bmr
      ? `${bmr} kcal`
      : "—";


  $("tdeeValue").textContent =
    tdee
      ? `${tdee} kcal`
      : "—";


  $("calorieTargetValue").textContent =
    calorieTarget
      ? `${calorieTarget} kcal`
      : "—";


  $("proteinTargetValue").textContent =
    proteinTarget
      ? `${proteinTarget} g`
      : "—";


  const theme =
    state.settings.theme ||
    "default";


  $("theme").value =
    theme;

}


function updateCustomProteinVisibility() {

  const method =
    $("proteinMethod")?.value;


  const wrapper =
    $("customProteinWrapper");


  if (!wrapper) {
    return;
  }


  if (method === "custom") {

    show(wrapper);

  } else {

    hide(wrapper);

  }

}


function readProfileForm() {

  return {

    id:
      getProfile().id ||
      "default",

    name:
      $("name").value.trim(),

    age:
      number(
        $("age").value
      ),

    sex:
      $("sex").value,

    height:
      number(
        $("height").value
      ),

    weight:
      number(
        $("weight").value
      ),

    goalWeight:
      number(
        $("goalWeight").value
      ),

    activity:
      $("activity").value,

    deficit:
      number(
        $("deficit").value,
        500
      ),

    proteinMethod:
      $("proteinMethod").value,

    customProtein:
      number(
        $("customProtein").value
      ),

    updatedAt:
      new Date().toISOString()

  };

}


async function saveProfile(
  event
) {

  event.preventDefault();


  const profile =
    readProfileForm();


  if (!profile.name) {

    toast(
      "Please enter your name."
    );

    return;

  }


  if (
    !profile.age ||
    !profile.height ||
    !profile.weight ||
    !profile.goalWeight
  ) {

    toast(
      "Please complete your profile."
    );

    return;

  }


  state.profile =
    profile;


  saveLocalState();


  try {

    await apiRequest(
      "saveProfile",
      profile
    );

  } catch (error) {

    console.error(error);

    toast(
      "Profile saved locally, but Google Sheets could not be updated."
    );

    renderToday();

    renderSettings();

    return;

  }


  renderToday();

  renderSettings();


  toast(
    `Profile saved. Good to see you, ${profile.name}.`
  );

}


function setupSettings() {

  $("settingsForm")
    ?.addEventListener(
      "submit",
      saveProfile
    );


  $("proteinMethod")
    ?.addEventListener(
      "change",
      updateCustomProteinVisibility
    );


  [
    "age",
    "height",
    "weight",
    "goalWeight",
    "activity",
    "deficit",
    "proteinMethod",
    "customProtein"
  ].forEach(id => {

    $(id)?.addEventListener(
      "input",
      updateLiveTargets
    );

    $(id)?.addEventListener(
      "change",
      updateLiveTargets
    );

  });


  $("theme")
    ?.addEventListener(
      "change",
      event => {

        applyTheme(
          event.target.value
        );

        state.settings.theme =
          event.target.value;

        saveLocalState();

      }
    );


  $("darkModeButton")
    ?.addEventListener(
      "click",
      toggleDarkMode
    );


  $("syncButton")
    ?.addEventListener(
      "click",
      syncFromGoogleSheets
    );

}


function updateLiveTargets() {

  const profile =
    readProfileForm();


  const bmr =
    calculateBMR(
      profile
    );


  const tdee =
    calculateTDEE(
      profile
    );


  const calories =
    calculateCalorieTarget(
      profile
    );


  const protein =
    calculateProteinTarget(
      profile
    );


  $("bmrValue").textContent =
    bmr
      ? `${bmr} kcal`
      : "—";


  $("tdeeValue").textContent =
    tdee
      ? `${tdee} kcal`
      : "—";


  $("calorieTargetValue").textContent =
    calories
      ? `${calories} kcal`
      : "—";


  $("proteinTargetValue").textContent =
    protein
      ? `${protein} g`
      : "—";

}


/* =========================================================
   THEME
========================================================= */

function applyTheme(theme) {

  document.body.classList.remove(
    "theme-blue",
    "theme-purple",
    "theme-rose",
    "theme-orange"
  );


  if (
    theme &&
    theme !== "default"
  ) {

    document.body.classList.add(
      `theme-${theme}`
    );

  }

}


function toggleDarkMode() {

  document.body.classList.toggle(
    "dark"
  );


  const dark =
    document.body.classList.contains(
      "dark"
    );


  state.settings.darkMode =
    dark;


  saveLocalState();

}


/* =========================================================
   GOOGLE SHEETS SYNC
========================================================= */

async function syncFromGoogleSheets() {

  toast(
    "Syncing with Google Sheets..."
  );


  try {

    const result =
      await apiRequest(
        "getAll"
      );


    if (
      result &&
      result.profile
    ) {

      state.profile =
        normalizeProfile(
          result.profile
        );

    }


    if (
      result &&
      Array.isArray(
        result.meals
      )
    ) {

      state.meals =
        result.meals;

    }


    if (
      result &&
      Array.isArray(
        result.weights
      )
    ) {

      state.weights =
        result.weights;

    }


    if (
      result &&
      result.settings
    ) {

      state.settings =
        result.settings;

    }


    saveLocalState();


    applyTheme(
      state.settings.theme ||
      "default"
    );


    if (
      state.settings.darkMode
    ) {

      document.body.classList.add(
        "dark"
      );

    }


    renderToday();

    renderMeals();

    renderProgress();

    renderSettings();


    toast(
      "Synced successfully."
    );

  } catch (error) {

    console.error(
      "Sync error:",
      error
    );


    toast(
      "Could not connect to Google Sheets."
    );

  }

}


/* =========================================================
   ID GENERATOR
========================================================= */

function generateId(prefix) {

  return (
    prefix +
    "_" +
    Date.now() +
    "_" +
    Math.random()
      .toString(36)
      .slice(2, 8)
  );

}


/* =========================================================
   HTML ESCAPING
========================================================= */

function escapeHtml(value) {

  return String(
    value ?? ""
  )

    .replaceAll(
      "&",
      "&amp;"
    )

    .replaceAll(
      "<",
      "&lt;"
    )

    .replaceAll(
      ">",
      "&gt;"
    )

    .replaceAll(
      '"',
      "&quot;"
    )

    .replaceAll(
      "'",
      "&#039;"
    );

}


/* =========================================================
   NORMALIZATION
========================================================= */

function normalizeProfile(profile) {

  return {

    id:
      profile.id ||
      "default",

    name:
      profile.name ||
      "",

    age:
      profile.age ||
      "",

    sex:
      profile.sex ||
      "",

    height:
      profile.height ||
      "",

    weight:
      profile.weight ||
      "",

    goalWeight:
      profile.goalWeight ||
      "",

    activity:
      profile.activity ||
      "sedentary",

    deficit:
      profile.deficit ??
      500,

    proteinMethod:
      profile.proteinMethod ||
      "current",

    customProtein:
      profile.customProtein ||
      "",

    updatedAt:
      profile.updatedAt ||
      ""

  };

}


/* =========================================================
   CHATGPT MEAL ORGANIZER
========================================================= */

function organizeChatGPTMeals() {

  const input =
    $("chatGPTMealText");


  if (!input) {

    toast(
      "Meal organizer is not available."
    );

    return;

  }


  const text =
    input.value.trim();


  if (!text) {

    toast(
      "Please paste your ChatGPT meal breakdown first."
    );

    return;

  }


  const date =
    $("mealDate")?.value ||
    todayString();


  const lines =
    text
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);


  const meals = [];

  let currentMeal = null;


  lines.forEach(line => {

    /*
     * Ignore total/summary lines.
     */

    if (/^total\b/i.test(line)) {
      return;
    }


    /*
     * Look for a nutrition line containing calories.
     *
     * Supports formats such as:
     *
     * Food — 400 kcal — 30 g protein — 40 g carbs
     *
     * Food - 400 kcal - 30 g protein - 40 g carbs
     */

    const nutritionMatch =
      line.match(
        /(.+?)\s*[—–-]\s*([\d.]+)\s*kcal\s*[—–-]\s*([\d.]+)\s*g\s*protein(?:\s*[—–-]\s*([\d.]+)\s*g\s*carbs?)?/i
      );


    if (
      nutritionMatch &&
      currentMeal
    ) {

      const description =
        nutritionMatch[1].trim();


      currentMeal.description =
        currentMeal.description
          ? `${currentMeal.description}\n${description}`
          : description;


      currentMeal.calories +=
        number(
          nutritionMatch[2]
        );


      currentMeal.protein +=
        number(
          nutritionMatch[3]
        );


      currentMeal.carbs +=
        number(
          nutritionMatch[4]
        );


      return;

    }


    /*
     * More flexible calorie parser.
     */

    const flexibleMatch =
      line.match(
        /(.+?)\s*[—–-]\s*([\d.]+)\s*kcal/i
      );


    if (
      flexibleMatch &&
      currentMeal
    ) {

      const description =
        flexibleMatch[1].trim();


      currentMeal.description =
        currentMeal.description
          ? `${currentMeal.description}\n${description}`
          : description;


      currentMeal.calories +=
        number(
          flexibleMatch[2]
        );


      const proteinMatch =
        line.match(
          /([\d.]+)\s*g\s*protein/i
        );


      const carbsMatch =
        line.match(
          /([\d.]+)\s*g\s*carbs?/i
        );


      if (proteinMatch) {

        currentMeal.protein +=
          number(
            proteinMatch[1]
          );

      }


      if (carbsMatch) {

        currentMeal.carbs +=
          number(
            carbsMatch[1]
          );

      }


      return;

    }


    /*
     * A line without nutrition information
     * is treated as a meal heading.
     */

    if (
      !/^\d/.test(line) &&
      !/kcal/i.test(line) &&
      !/protein/i.test(line) &&
      !/carbs?/i.test(line)
    ) {

      currentMeal = {

        id:
          generateId("meal"),

        date,

        created:
          new Date().toISOString(),

        name:
          line,

        description:
          "",

        calories:
          0,

        protein:
          0,

        carbs:
          0

      };


      meals.push(
        currentMeal
      );

    }

  });


  /*
   * Remove empty meal headings.
   */

  const validMeals =
    meals.filter(
      meal =>
        meal.calories > 0
    );


  if (!validMeals.length) {

    toast(
      "I couldn't find any meals. Check the format and try again."
    );

    return;

  }


  /*
   * Prepare detected meals.
   */

  validMeals.forEach(
    meal => {

      meal.calories =
        Math.round(
          meal.calories
        );

      meal.protein =
        round(
          meal.protein
        );

      meal.carbs =
        round(
          meal.carbs
        );

    }
  );


  /*
   * Add to local state immediately.
   */

  validMeals.forEach(
    meal => {

      state.meals.push(
        meal
      );

    }
  );


  saveLocalState();


  /*
   * Save every detected meal
   * to Google Sheets.
   */

  Promise.all(
    validMeals.map(
      meal =>
        apiRequest(
          "saveMeal",
          meal
        )
    )
  )
    .then(() => {

      renderToday();

      renderMeals();

      input.value = "";

      closeModal(
        "mealModal"
      );

      toast(
        `${validMeals.length} meal${validMeals.length === 1 ? "" : "s"} added.`
      );

    })
    .catch(error => {

      console.error(
        "Could not save organized meals:",
        error
      );


      renderToday();

      renderMeals();

      input.value = "";

      closeModal(
        "mealModal"
      );


      toast(
        `${validMeals.length} meal${validMeals.length === 1 ? "" : "s"} added locally.`
      );

    });

}


/* =========================================================
   CHATGPT MEAL ORGANIZER BUTTON
========================================================= */

function setupChatGPTMealOrganizer() {

  $("organizeChatGPTMeals")
    ?.addEventListener(
      "click",
      organizeChatGPTMeals
    );

}


/* =========================================================
   EVENT SETUP
========================================================= */

function setupApp() {

  loadLocalState();


  setupNavigation();

  setupModals();

  setupMealButtons();

  setupMealForm();

  setupChatGPTMealOrganizer();

  setupWeight();

  setupSettings();


  applyTheme(
    state.settings.theme ||
    "default"
  );


  if (
    state.settings.darkMode
  ) {

    document.body.classList.add(
      "dark"
    );

  }


  renderToday();

  renderMeals();

  renderProgress();

  renderSettings();


  /*
   * Try to get the latest data from
   * Google Sheets after the local UI
   * has loaded.
   */

  syncFromGoogleSheets();

}


/* =========================================================
   START
========================================================= */

if (
  document.readyState ===
  "loading"
) {

  document.addEventListener(
    "DOMContentLoaded",
    setupApp
  );

} else {

  setupApp();

}
