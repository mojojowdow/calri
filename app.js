/* =========================================================
   CALRI — COMPLETE APP.JS
   FULL REPLACEMENT
========================================================= */


/* =========================================================
   CONFIGURATION
========================================================= */

const STORAGE_KEY = "calri-v1";

const API_URL =
  "https://script.google.com/macros/s/AKfycbwL4qNqWTN6Xo2ClnvqWTsLdvieSy2BfGMkMw7Ge657JEYuIFR49qQr9kpXE8XGDmvlFg/exec";


/* =========================================================
   DEFAULT STATE
========================================================= */

const DEFAULT_STATE = {

  profile: {
    name: "",
    age: "",
    sex: "",
    height: "",
    weight: "",
    goalWeight: "",
    activity: "",
    deficit: 500,
    proteinMethod: "current",
    customProtein: ""
  },

  meals: [],

  weights: [],

  settings: {
    theme: "default",
    darkMode: false
  }

};


let state = loadState();


/* =========================================================
   STORAGE
========================================================= */

function loadState() {

  try {

    const saved =
      localStorage.getItem(STORAGE_KEY);

    if (!saved) {

      return structuredClone(
        DEFAULT_STATE
      );

    }

    const parsed =
      JSON.parse(saved);

    return {

      ...structuredClone(
        DEFAULT_STATE
      ),

      ...parsed,

      profile: {
        ...DEFAULT_STATE.profile,
        ...(parsed.profile || {})
      },

      meals:
        Array.isArray(parsed.meals)
          ? parsed.meals
          : [],

      weights:
        Array.isArray(parsed.weights)
          ? parsed.weights
          : [],

      settings: {
        ...DEFAULT_STATE.settings,
        ...(parsed.settings || {})
      }

    };

  } catch (error) {

    console.error(
      "Calri: Could not load saved data.",
      error
    );

    return structuredClone(
      DEFAULT_STATE
    );

  }

}


function saveState() {

  try {

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(state)
    );

  } catch (error) {

    console.error(
      "Calri: Could not save data.",
      error
    );

  }

}


/* =========================================================
   BASIC UTILITIES
========================================================= */

function getToday() {

  const now =
    new Date();

  const year =
    now.getFullYear();

  const month =
    String(
      now.getMonth() + 1
    ).padStart(2, "0");

  const day =
    String(
      now.getDate()
    ).padStart(2, "0");

  return `${year}-${month}-${day}`;

}


function formatDate(date) {

  if (!date) {
    return "";
  }

  const parts =
    String(date).split("-");

  if (parts.length !== 3) {
    return date;
  }

  return `${parts[1]}/${parts[2]}/${parts[0]}`;

}


function formatNumber(value) {

  const number =
    Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return Math.round(number)
    .toLocaleString();

}


function setText(id, value) {

  const element =
    document.getElementById(id);

  if (element) {
    element.textContent =
      value;
  }

}


function setValue(id, value) {

  const element =
    document.getElementById(id);

  if (element) {
    element.value =
      value ?? "";
  }

}


function getValue(id) {

  const element =
    document.getElementById(id);

  return element
    ? element.value
    : "";

}


function updateProgressBar(
  id,
  percentage
) {

  const element =
    document.getElementById(id);

  if (!element) {
    return;
  }

  const value =
    Math.min(
      100,
      Math.max(
        0,
        Number(percentage) || 0
      )
    );

  element.style.width =
    `${value}%`;

  element.setAttribute(
    "aria-valuenow",
    value
  );

}


function escapeHtml(value) {

  return String(
    value ?? ""
  )
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

}


/* =========================================================
   TOAST
========================================================= */

function showToast(message) {

  const toast =
    document.getElementById("toast");

  if (!toast) {
    return;
  }

  toast.textContent =
    message;

  toast.classList.remove(
    "hidden"
  );

  toast.classList.add(
    "show"
  );

  clearTimeout(
    showToast.timer
  );

  showToast.timer =
    setTimeout(
      function () {

        toast.classList.remove(
          "show"
        );

        toast.classList.add(
          "hidden"
        );

      },
      2500
    );

}


/* =========================================================
   GOOGLE SHEETS
========================================================= */

async function postToCloud(
  action,
  data = {}
) {

  if (
    !API_URL ||
    API_URL ===
      "PASTE_YOUR_WEB_APP_URL_HERE"
  ) {

    return null;

  }

  try {

    const response =
      await fetch(
        API_URL,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "text/plain;charset=utf-8"
          },

          body: JSON.stringify({
            action,
            ...data
          })
        }
      );

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status}`
      );
    }

    return await response.json();

  } catch (error) {

    console.error(
      "Calri cloud sync failed:",
      error
    );

    return null;

  }

}


async function getCloudData() {

  if (
    !API_URL ||
    API_URL ===
      "PASTE_YOUR_WEB_APP_URL_HERE"
  ) {

    return null;

  }

  try {

    const response =
      await fetch(API_URL);

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status}`
      );
    }

    const result =
      await response.json();

    if (
      result &&
      result.status === "success"
    ) {

      return result.data;

    }

  } catch (error) {

    console.error(
      "Calri: Could not retrieve cloud data.",
      error
    );

  }

  return null;

}


/* =========================================================
   PROFILE
========================================================= */

async function saveProfile() {

  saveState();

  await postToCloud(
    "saveProfile",
    {
      profile: state.profile
    }
  );

}


function loadProfileIntoForm() {

  const profile =
    state.profile;

  setValue(
    "name",
    profile.name
  );

  setValue(
    "age",
    profile.age
  );

  setValue(
    "sex",
    profile.sex
  );

  setValue(
    "height",
    profile.height
  );

  setValue(
    "weight",
    profile.weight
  );

  setValue(
    "goalWeight",
    profile.goalWeight
  );

  setValue(
    "activity",
    profile.activity
  );

  setValue(
    "deficit",
    profile.deficit
  );

  setValue(
    "proteinMethod",
    profile.proteinMethod
  );

  setValue(
    "customProtein",
    profile.customProtein
  );

}


/* =========================================================
   MEALS
========================================================= */

async function addMeal(mealData) {

  const meal = {

    id:
      mealData.id ||
      (
        typeof crypto !== "undefined" &&
        crypto.randomUUID
          ? crypto.randomUUID()
          : String(Date.now())
      ),

    date:
      mealData.date ||
      getToday(),

    created:
      mealData.created ||
      Date.now(),

    name:
      mealData.name ||
      "Meal",

    description:
      mealData.description ||
      "",

    calories:
      Number(
        mealData.calories
      ) || 0,

    protein:
      Number(
        mealData.protein
      ) || 0,

    carbs:
      Number(
        mealData.carbs
      ) || 0

  };


  state.meals.push(
    meal
  );

  saveState();

  await postToCloud(
    "saveMeal",
    {
      meal
    }
  );

  renderAll();

  return meal;

}


function getMealsForDate(
  date = getToday()
) {

  return state.meals.filter(
    meal =>
      String(meal.date) ===
      String(date)
  );

}


function getDailyTotals(
  date = getToday()
) {

  return getMealsForDate(
    date
  ).reduce(

    function (
      totals,
      meal
    ) {

      totals.calories +=
        Number(
          meal.calories
        ) || 0;

      totals.protein +=
        Number(
          meal.protein
        ) || 0;

      totals.carbs +=
        Number(
          meal.carbs
        ) || 0;

      return totals;

    },

    {
      calories: 0,
      protein: 0,
      carbs: 0
    }

  );

}


async function deleteMeal(
  mealId
) {

  state.meals =
    state.meals.filter(
      meal =>
        meal.id !== mealId
    );

  saveState();

  renderAll();

  showToast(
    "Meal deleted."
  );

}


/* =========================================================
   WEIGHT
========================================================= */

async function addWeight(
  weight,
  date = getToday()
) {

  weight =
    Number(weight);

  if (
    !weight ||
    weight <= 0
  ) {

    return;

  }

  const existingIndex =
    state.weights.findIndex(
      entry =>
        String(entry.date) ===
        String(date)
    );

  const entry = {

    date,

    weight,

    created:
      Date.now()

  };


  if (
    existingIndex >= 0
  ) {

    state.weights[
      existingIndex
    ] = entry;

  } else {

    state.weights.push(
      entry
    );

  }


  state.weights.sort(
    (a, b) =>
      String(a.date)
        .localeCompare(
          String(b.date)
        )
  );


  state.profile.weight =
    weight;

  saveState();

  await postToCloud(
    "saveWeight",
    {
      weight: entry
    }
  );

  await postToCloud(
    "saveProfile",
    {
      profile: state.profile
    }
  );

  renderAll();

}


function getLatestWeight() {

  if (
    !state.weights.length
  ) {

    return (
      Number(
        state.profile.weight
      ) || 0
    );

  }

  const sorted =
    [...state.weights].sort(
      (a, b) =>
        String(b.date)
          .localeCompare(
            String(a.date)
          )
    );

  return (
    Number(
      sorted[0].weight
    ) || 0
  );

}


/* =========================================================
   CALORIE CALCULATIONS
========================================================= */

function calculateBMR() {

  const weight =
    Number(
      state.profile.weight
    );

  const height =
    Number(
      state.profile.height
    );

  const age =
    Number(
      state.profile.age
    );

  const sex =
    String(
      state.profile.sex
    ).toLowerCase();

  if (
    !weight ||
    !height ||
    !age
  ) {

    return 0;

  }

  if (
    sex === "male" ||
    sex === "m"
  ) {

    return (
      10 * weight +
      6.25 * height -
      5 * age +
      5
    );

  }

  if (
    sex === "female" ||
    sex === "f"
  ) {

    return (
      10 * weight +
      6.25 * height -
      5 * age -
      161
    );

  }

  return 0;

}


function getActivityMultiplier() {

  const activity =
    String(
      state.profile.activity
    ).toLowerCase();

  const multipliers = {

    sedentary: 1.2,

    lightly_active: 1.375,

    light: 1.375,

    moderately_active: 1.55,

    moderate: 1.55,

    very_active: 1.725,

    very: 1.725,

    extra_active: 1.9

  };

  return (
    multipliers[activity] ||
    1.2
  );

}


function calculateTDEE() {

  const bmr =
    calculateBMR();

  if (!bmr) {
    return 0;
  }

  return Math.round(
    bmr *
    getActivityMultiplier()
  );

}


function calculateCalorieTarget() {

  const tdee =
    calculateTDEE();

  if (!tdee) {
    return 0;
  }

  const deficit =
    Number(
      state.profile.deficit
    ) || 500;

  return Math.max(
    0,
    Math.round(
      tdee - deficit
    )
  );

}


function calculateProteinTarget() {

  const profile =
    state.profile;

  if (
    profile.proteinMethod ===
    "custom"
  ) {

    return Math.round(
      Number(
        profile.customProtein
      ) || 0
    );

  }

  const weight =
    Number(
      profile.weight
    );

  if (!weight) {
    return 0;
  }

  return Math.round(
    weight * 1.6
  );

}


/* =========================================================
   WEIGHT PROGRESS
========================================================= */

function calculateWeightProgress() {

  const current =
    getLatestWeight();

  const goal =
    Number(
      state.profile.goalWeight
    ) || 0;

  const startingWeights =
    state.weights.length
      ? [...state.weights]
          .sort(
            (a, b) =>
              String(a.date)
                .localeCompare(
                  String(b.date)
                )
          )
      : [];

  const starting =
    startingWeights.length
      ? Number(
          startingWeights[0].weight
        )
      : Number(
          state.profile.weight
        ) || 0;

  if (
    !current ||
    !goal ||
    !starting ||
    starting === goal
  ) {

    return {
      percent: 0,
      lost: 0,
      remaining: Math.max(
        0,
        current - goal
      )
    };

  }

  const total =
    Math.abs(
      starting - goal
    );

  const progress =
    Math.abs(
      starting - current
    );

  let percent =
    total
      ? (
          progress /
          total
        ) * 100
      : 0;

  percent =
    Math.min(
      100,
      Math.max(
        0,
        percent
      )
    );

  return {

    percent,

    lost:
      Math.max(
        0,
        starting - current
      ),

    remaining:
      Math.max(
        0,
        current - goal
      )

  };

}


/* =========================================================
   GREETING
========================================================= */

function updateGreeting() {

  const hour =
    new Date().getHours();

  let greeting =
    "Good morning";

  if (hour >= 12 && hour < 18) {

    greeting =
      "Good afternoon";

  } else if (hour >= 18) {

    greeting =
      "Good evening";

  }

  const name =
    String(
      state.profile.name ||
      ""
    ).trim();

  const element =
    document.getElementById(
      "greeting"
    );

  if (!element) {
    return;
  }

  element.textContent =
    name
      ? `${greeting}, ${name}`
      : greeting;

}


/* =========================================================
   DASHBOARD
========================================================= */

function updateDashboard() {

  const totals =
    getDailyTotals();

  const calorieTarget =
    calculateCalorieTarget();

  const proteinTarget =
    calculateProteinTarget();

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


  setText(
    "caloriesConsumed",
    formatNumber(
      totals.calories
    )
  );

  setText(
    "calorieTarget",
    formatNumber(
      calorieTarget
    )
  );

  setText(
    "caloriesRemaining",
    formatNumber(
      calorieRemaining
    )
  );

  setText(
    "calorieTargetSmall",
    calorieTarget
      ? `${formatNumber(calorieTarget)} kcal`
      : "—"
  );


  setText(
    "proteinConsumed",
    `${Math.round(totals.protein)} g`
  );

  setText(
    "proteinRemaining",
    `${Math.round(proteinRemaining)} g`
  );

  setText(
    "proteinTarget",
    `${Math.round(proteinTarget)} g`
  );


  setText(
    "carbsConsumed",
    `${Math.round(totals.carbs)} g`
  );


  updateProgressBar(
    "calorieProgress",
    calorieTarget
      ? (
          totals.calories /
          calorieTarget
        ) * 100
      : 0
  );


  updateProgressBar(
    "proteinProgress",
    proteinTarget
      ? (
          totals.protein /
          proteinTarget
        ) * 100
      : 0
  );


  renderTodaysMeals();

}


/* =========================================================
   TODAY MEALS
========================================================= */

function renderTodaysMeals() {

  const container =
    document.getElementById(
      "todaysMeals"
    );

  if (!container) {
    return;
  }

  const meals =
    getMealsForDate();

  if (!meals.length) {

    container.innerHTML =
      `
        <div class="empty-state">
          No meals logged today yet.
        </div>
      `;

    return;

  }

  const sorted =
    [...meals].sort(
      (a, b) =>
        Number(b.created) -
        Number(a.created)
    );

  container.innerHTML =
    sorted
      .map(
        meal =>
          createMealHTML(
            meal
          )
      )
      .join("");

}


function createMealHTML(
  meal
) {

  return `
    <div class="meal-item">

      <div class="meal-item-main">

        <div class="meal-item-title">
          ${escapeHtml(
            meal.name
          )}
        </div>

        ${
          meal.description
            ? `
              <div class="meal-item-description">
                ${escapeHtml(
                  meal.description
                )}
              </div>
            `
            : ""
        }

        <div class="meal-item-meta">
          ${formatNumber(
            meal.calories
          )} kcal
          ·
          ${Number(
            meal.protein
          ).toFixed(1)} g protein
          ·
          ${Number(
            meal.carbs
          ).toFixed(1)} g carbs
        </div>

      </div>

      <button
        type="button"
        class="text-button"
        data-delete-meal="${escapeHtml(
          meal.id
        )}"
      >
        Delete
      </button>

    </div>
  `;

}


function renderAllMeals() {

  const container =
    document.getElementById(
      "allMeals"
    );

  if (!container) {
    return;
  }

  if (!state.meals.length) {

    container.innerHTML =
      `
        <div class="empty-state">
          No meals logged yet.
        </div>
      `;

    return;

  }

  const sorted =
    [...state.meals].sort(
      (a, b) => {

        const dateCompare =
          String(b.date)
            .localeCompare(
              String(a.date)
            );

        if (
          dateCompare !== 0
        ) {

          return dateCompare;

        }

        return (
          Number(b.created) -
          Number(a.created)
        );

      }
    );


  container.innerHTML =
    sorted
      .map(
        meal => `

          <div class="meal-item">

            <div class="meal-item-main">

              <div class="meal-item-date">
                ${formatDate(
                  meal.date
                )}
              </div>

              <div class="meal-item-title">
                ${escapeHtml(
                  meal.name
                )}
              </div>

              ${
                meal.description
                  ? `
                    <div class="meal-item-description">
                      ${escapeHtml(
                        meal.description
                      )}
                    </div>
                  `
                  : ""
              }

              <div class="meal-item-meta">
                ${formatNumber(
                  meal.calories
                )} kcal
                ·
                ${Number(
                  meal.protein
                ).toFixed(1)} g protein
                ·
                ${Number(
                  meal.carbs
                ).toFixed(1)} g carbs
              </div>

            </div>

            <button
              type="button"
              class="text-button"
              data-delete-meal="${escapeHtml(
                meal.id
              )}"
            >
              Delete
            </button>

          </div>

        `
      )
      .join("");

}


/* =========================================================
   WEIGHT DISPLAY
========================================================= */

function updateWeightDisplay() {

  const current =
    getLatestWeight();

  const goal =
    Number(
      state.profile.goalWeight
    ) || 0;

  const progress =
    calculateWeightProgress();


  setText(
    "currentWeight",
    current
      ? current.toFixed(1)
      : "—"
  );

  setText(
    "goalWeightDisplay",
    goal
      ? goal.toFixed(1)
      : "—"
  );

  setText(
    "weightLost",
    progress.lost
      ? progress.lost.toFixed(1)
      : "0"
  );

  setText(
    "weightRemaining",
    progress.remaining
      ? progress.remaining.toFixed(1)
      : "0"
  );

  setText(
    "weightProgressPercent",
    `${Math.round(
      progress.percent
    )}%`
  );

  updateProgressBar(
    "weightProgress",
    progress.percent
  );

  renderWeightHistory();

}


function renderWeightHistory() {

  const container =
    document.getElementById(
      "weightHistory"
    );

  if (!container) {
    return;
  }

  if (!state.weights.length) {

    container.innerHTML =
      `
        <div class="empty-state">
          No weight entries yet.
        </div>
      `;

    return;

  }

  const sorted =
    [...state.weights].sort(
      (a, b) =>
        String(b.date)
          .localeCompare(
            String(a.date)
          )
    );


  container.innerHTML =
    sorted
      .map(
        entry => `

          <div class="weight-history-item">

            <span>
              ${formatDate(
                entry.date
              )}
            </span>

            <strong>
              ${Number(
                entry.weight
              ).toFixed(1)} kg
            </strong>

          </div>

        `
      )
      .join("");

}


/* =========================================================
   SETTINGS DISPLAY
========================================================= */

function updateSettingsDisplay() {

  const bmr =
    calculateBMR();

  const tdee =
    calculateTDEE();

  const calories =
    calculateCalorieTarget();

  const protein =
    calculateProteinTarget();


  setText(
    "bmrValue",
    bmr
      ? `${Math.round(bmr)} kcal`
      : "—"
  );

  setText(
    "tdeeValue",
    tdee
      ? `${Math.round(tdee)} kcal`
      : "—"
  );

  setText(
    "calorieTargetValue",
    calories
      ? `${Math.round(calories)} kcal`
      : "—"
  );

  setText(
    "proteinTargetValue",
    protein
      ? `${Math.round(protein)} g`
      : "—"
  );


  const theme =
    document.getElementById(
      "theme"
    );

  if (theme) {

    theme.value =
      state.settings.theme ||
      "default";

  }

}


/* =========================================================
   THEME
========================================================= */

function applyTheme() {

  const theme =
    state.settings.theme ||
    "default";

  document.body.dataset.theme =
    theme;

  document.documentElement.dataset.theme =
    theme;


  document.body.classList.toggle(
    "dark-mode",
    Boolean(
      state.settings.darkMode
    )
  );

}


function setTheme(theme) {

  state.settings.theme =
    theme || "default";

  saveState();

  applyTheme();

}


/* =========================================================
   MODALS
========================================================= */

function openModal(id) {

  const modal =
    document.getElementById(
      id
    );

  if (!modal) {

    console.error(
      "Calri: Cannot open modal:",
      id
    );

    return;

  }


  /*
    IMPORTANT:
    Support both versions of the
    modal CSS used by Calri.
  */

  modal.classList.remove(
    "hidden"
  );

  modal.classList.add(
    "open"
  );

  modal.classList.add(
    "active"
  );

  modal.setAttribute(
    "aria-hidden",
    "false"
  );


  if (
    id === "mealModal"
  ) {

    const date =
      document.getElementById(
        "mealDate"
      );

    if (
      date &&
      !date.value
    ) {

      date.value =
        getToday();

    }

  }


  if (
    id === "weightModal"
  ) {

    const date =
      document.getElementById(
        "weightDate"
      );

    if (
      date &&
      !date.value
    ) {

      date.value =
        getToday();

    }

  }

}


function closeModal(id) {

  const modal =
    document.getElementById(
      id
    );

  if (!modal) {
    return;
  }

  modal.classList.remove(
    "open"
  );

  modal.classList.remove(
    "active"
  );

  modal.classList.add(
    "hidden"
  );

  modal.setAttribute(
    "aria-hidden",
    "true"
  );

}


function closePossibleModal(id) {

  closeModal(id);

}


/* =========================================================
   MEAL MODAL
========================================================= */

function resetMealForm() {

  const form =
    document.getElementById(
      "mealForm"
    );

  if (!form) {
    return;
  }

  form.reset();

  setValue(
    "mealId",
    ""
  );

  setValue(
    "mealDate",
    getToday()
  );

}


async function handleMealSave(
  event
) {

  event.preventDefault();

  const name =
    getValue(
      "mealName"
    ).trim();

  const description =
    getValue(
      "mealDescription"
    ).trim();

  const calories =
    Number(
      getValue(
        "mealCalories"
      )
    );

  const protein =
    Number(
      getValue(
        "mealProtein"
      )
    ) || 0;

  const carbs =
    Number(
      getValue(
        "mealCarbs"
      )
    ) || 0;

  const date =
    getValue(
      "mealDate"
    ) ||
    getToday();


  if (!name) {

    showToast(
      "Please enter a meal name."
    );

    return;

  }


  if (
    !Number.isFinite(
      calories
    ) ||
    calories < 0
  ) {

    showToast(
      "Please enter valid calories."
    );

    return;

  }


  await addMeal({

    id:
      getValue(
        "mealId"
      ) || undefined,

    name,

    description,

    calories,

    protein,

    carbs,

    date

  });


  resetMealForm();

  closeModal(
    "mealModal"
  );

  showToast(
    "Meal saved."
  );

}


/* =========================================================
   WEIGHT MODAL
========================================================= */

async function handleWeightSave(
  event
) {

  event.preventDefault();

  const weight =
    Number(
      getValue(
        "weightInput"
      )
    );

  const date =
    getValue(
      "weightDate"
    ) ||
    getToday();


  if (
    !Number.isFinite(
      weight
    ) ||
    weight <= 0
  ) {

    showToast(
      "Please enter a valid weight."
    );

    return;

  }


  await addWeight(
    weight,
    date
  );


  const form =
    document.getElementById(
      "weightForm"
    );

  if (form) {
    form.reset();
  }

  closeModal(
    "weightModal"
  );

  showToast(
    "Weight saved."
  );

}


/* =========================================================
   SETTINGS SAVE
========================================================= */

async function handleSettingsSave(
  event
) {

  event.preventDefault();


  state.profile.name =
    getValue("name").trim();

  state.profile.age =
    getValue("age");

  state.profile.sex =
    getValue("sex");

  state.profile.height =
    getValue("height");

  state.profile.weight =
    getValue("weight");

  state.profile.goalWeight =
    getValue("goalWeight");

  state.profile.activity =
    getValue("activity");

  state.profile.deficit =
    Number(
      getValue("deficit")
    ) || 500;

  state.profile.proteinMethod =
    getValue(
      "proteinMethod"
    ) || "current";

  state.profile.customProtein =
    getValue(
      "customProtein"
    );


  const theme =
    getValue(
      "theme"
    );

  if (theme) {

    state.settings.theme =
      theme;

  }


  saveState();

  await postToCloud(
    "saveProfile",
    {
      profile:
        state.profile
    }
  );


  applyTheme();

  renderAll();

  showToast(
    "Settings saved."
  );

}


/* =========================================================
   NAVIGATION
========================================================= */

function setupNavigation() {

  const navItems =
    document.querySelectorAll(
      ".nav-item"
    );

  const pages =
    document.querySelectorAll(
      ".page"
    );


  navItems.forEach(
    function (button) {

      button.addEventListener(
        "click",
        function () {

          const target =
            button.dataset.page;

          if (!target) {
            return;
          }


          navItems.forEach(
            function (item) {

              item.classList.remove(
                "active"
              );

            }
          );


          pages.forEach(
            function (page) {

              page.classList.remove(
                "active"
              );

            }
          );


          button.classList.add(
            "active"
          );


          const page =
            document.getElementById(
              target
            );

          if (page) {

            page.classList.add(
              "active"
            );

          }

        }
      );

    }
  );

}


/* =========================================================
   MEAL BUTTONS
========================================================= */

function setupMealButtons() {

  /*
    Support EVERY Add Meal ID that has
    existed in the Calri versions.
  */

  const ids = [

    "quickAddMeal",

    "todayAddMeal",

    "addMealFromToday",

    "mealsAddButton",

    "addMealPageButton",

    "mealsAddButton"

  ];


  ids.forEach(
    function (id) {

      const button =
        document.getElementById(
          id
        );

      if (!button) {
        return;
      }


      /*
        Prevent duplicate listeners
        if the HTML's inline script
        also attaches one.
      */

      if (
        button.dataset.calriMealButton ===
        "true"
      ) {

        return;

      }

      button.dataset.calriMealButton =
        "true";


      button.addEventListener(
        "click",
        function (event) {

          event.preventDefault();

          openModal(
            "mealModal"
          );

        }
      );

    }
  );

}


/* =========================================================
   WEIGHT BUTTON
========================================================= */

function setupWeightButton() {

  const button =
    document.getElementById(
      "addWeightButton"
    );

  if (!button) {
    return;
  }


  if (
    button.dataset.calriWeightButton ===
    "true"
  ) {

    return;

  }


  button.dataset.calriWeightButton =
    "true";


  button.addEventListener(
    "click",
    function (event) {

      event.preventDefault();

      openModal(
        "weightModal"
      );

    }
  );

}


/* =========================================================
   CLOSE BUTTONS
========================================================= */

function setupCloseButtons() {

  document
    .querySelectorAll(
      "[data-close-modal]"
    )
    .forEach(
      function (button) {

        if (
          button.dataset.calriCloseButton ===
          "true"
        ) {

          return;

        }


        button.dataset.calriCloseButton =
          "true";


        button.addEventListener(
          "click",
          function (event) {

            event.preventDefault();

            closeModal(
              button.dataset.closeModal
            );

          }
        );

      }
    );

}


/* =========================================================
   BACKDROP
========================================================= */

function setupModalBackdrops() {

  document
    .querySelectorAll(
      ".modal"
    )
    .forEach(
      function (modal) {

        if (
          modal.dataset.calriBackdrop ===
          "true"
        ) {

          return;

        }


        modal.dataset.calriBackdrop =
          "true";


        modal.addEventListener(
          "click",
          function (event) {

            if (
              event.target ===
                modal ||
              event.target.classList.contains(
                "modal-backdrop"
              )
            ) {

              closeModal(
                modal.id
              );

            }

          }
        );

      }
    );

}


/* =========================================================
   ESCAPE
========================================================= */

function setupEscapeKey() {

  if (
    document.body.dataset.calriEscape ===
    "true"
  ) {

    return;

  }


  document.body.dataset.calriEscape =
    "true";


  document.addEventListener(
    "keydown",
    function (event) {

      if (
        event.key !==
        "Escape"
      ) {

        return;

      }


      document
        .querySelectorAll(
          ".modal.open, .modal.active"
        )
        .forEach(
          function (modal) {

            closeModal(
              modal.id
            );

          }
        );

    }
  );

}


/* =========================================================
   DELETE MEAL CLICK HANDLING
========================================================= */

function setupMealDeleteHandling() {

  document.addEventListener(
    "click",
    function (event) {

      const button =
        event.target.closest(
          "[data-delete-meal]"
        );

      if (!button) {
        return;
      }


      const id =
        button.dataset.deleteMeal;

      if (!id) {
        return;
      }


      deleteMeal(id);

    }
  );

}


/* =========================================================
   DARK MODE
========================================================= */

function setupDarkMode() {

  const button =
    document.getElementById(
      "darkModeButton"
    );

  if (!button) {
    return;
  }


  button.addEventListener(
    "click",
    function () {

      state.settings.darkMode =
        !state.settings.darkMode;

      saveState();

      applyTheme();

    }
  );

}


/* =========================================================
   THEME SELECT
========================================================= */

function setupThemeSelect() {

  const select =
    document.getElementById(
      "theme"
    );

  if (!select) {
    return;
  }


  select.addEventListener(
    "change",
    function () {

      setTheme(
        select.value
      );

    }
  );

}


/* =========================================================
   PROTEIN SELECT
========================================================= */

function setupProteinSelect() {

  const select =
    document.getElementById(
      "proteinMethod"
    );

  const custom =
    document.getElementById(
      "customProtein"
    );

  if (!select) {
    return;
  }


  function updateCustomState() {

    if (!custom) {
      return;
    }

    const wrapper =
      custom.closest(
        "label"
      );

    if (!wrapper) {
      return;
    }

    wrapper.classList.toggle(
      "hidden",
      select.value !== "custom"
    );

  }


  select.addEventListener(
    "change",
    updateCustomState
  );


  updateCustomState();

}


/* =========================================================
   FORMS
========================================================= */

function setupForms() {

  const settingsForm =
    document.getElementById(
      "settingsForm"
    );

  if (settingsForm) {

    settingsForm.addEventListener(
      "submit",
      handleSettingsSave
    );

  }


  const mealForm =
    document.getElementById(
      "mealForm"
    );

  if (mealForm) {

    mealForm.addEventListener(
      "submit",
      handleMealSave
    );

  }


  const weightForm =
    document.getElementById(
      "weightForm"
    );

  if (weightForm) {

    weightForm.addEventListener(
      "submit",
      handleWeightSave
    );

  }

}


/* =========================================================
   MEAL ORGANIZER
========================================================= */

/*
  The organizer is intentionally created dynamically.

  That means it will work whether the current HTML
  already contains the organizer or not.
*/


function setupMealOrganizer() {

  const modal =
    document.getElementById(
      "mealModal"
    );

  if (!modal) {
    return;
  }


  if (
    document.getElementById(
      "mealPasteText"
    )
  ) {

    return;

  }


  const form =
    document.getElementById(
      "mealForm"
    );

  if (!form) {
    return;
  }


  const organizer =
    document.createElement(
      "div"
    );

  organizer.id =
    "calriMealOrganizer";

  organizer.innerHTML = `

    <div class="calri-organizer">

      <div class="eyebrow">
        CHATGPT MEAL ORGANIZER
      </div>

      <h3>
        Paste your meal breakdown
      </h3>

      <p>
        Paste the nutrition breakdown from ChatGPT
        and Calri will automatically organize the
        meals and add them to your log.
      </p>

      <textarea
        id="mealPasteText"
        rows="8"
        placeholder="Example:

Breakfast
100g rice — 130 kcal — 2.7g protein — 28g carbs
2 eggs — 144 kcal — 12.6g protein — 0.7g carbs
Breakfast Total — 274 kcal — 15.3g protein — 28.7g carbs

Lunch
150g chicken — 248 kcal — 46g protein — 0g carbs
100g rice — 130 kcal — 2.7g protein — 28g carbs
Lunch Total — 378 kcal — 48.7g protein — 28g carbs
      "
      ></textarea>

      <button
        type="button"
        class="secondary-button"
        id="parseMealPaste"
      >
        Organize & Add Meals
      </button>

      <div
        id="mealPasteStatus"
        class="calri-import-status"
      ></div>

    </div>

  `;


  const style =
    document.createElement(
      "style"
    );

  style.textContent = `

    .calri-organizer {
      margin-top: 20px;
      padding-top: 20px;
      border-top: 1px solid rgba(0,0,0,.08);
    }

    .calri-organizer h3 {
      margin: 8px 0;
    }

    .calri-organizer p {
      margin-bottom: 14px;
      line-height: 1.5;
    }

    .calri-organizer textarea {
      width: 100%;
      min-height: 150px;
      resize: vertical;
      box-sizing: border-box;
      margin-bottom: 12px;
    }

    .calri-import-status {
      margin-top: 10px;
      font-size: 14px;
    }

    .calri-import-status.error {
      color: #b24b4b;
    }

  `;


  document.head.appendChild(
    style
  );


  /*
    Put organizer immediately
    before the form's action buttons.
  */

  const actions =
    form.querySelector(
      ".modal-actions"
    );

  if (actions) {

    form.insertBefore(
      organizer,
      actions
    );

  } else {

    form.appendChild(
      organizer
    );

  }


  const button =
    document.getElementById(
      "parseMealPaste"
    );

  if (button) {

    button.addEventListener(
      "click",
      handleMealPasteImport
    );

  }

}


/* =========================================================
   PARSE CHATGPT MEAL BREAKDOWN
========================================================= */

function handleMealPasteImport() {

  const textarea =
    document.getElementById(
      "mealPasteText"
    );

  if (!textarea) {
    return;
  }


  const text =
    textarea.value.trim();


  if (!text) {

    setImportStatus(
      "Paste your ChatGPT meal breakdown first.",
      true
    );

    return;

  }


  const meals =
    parseMealImport(
      text
    );


  if (!meals.length) {

    setImportStatus(
      "I couldn't find any meals with calorie totals. Please include meal names and calories.",
      true
    );

    return;

  }


  importParsedMeals(
    meals
  );

}


async function importParsedMeals(
  parsedMeals
) {

  const button =
    document.getElementById(
      "parseMealPaste"
    );

  const textarea =
    document.getElementById(
      "mealPasteText"
    );


  if (button) {

    button.disabled =
      true;

    button.textContent =
      "Adding meals...";

  }


  try {

    const date =
      getValue(
        "mealDate"
      ) ||
      getToday();


    for (
      const meal
      of parsedMeals
    ) {

      await addMeal({

        date,

        name:
          meal.name,

        description:
          meal.description,

        calories:
          meal.calories,

        protein:
          meal.protein,

        carbs:
          meal.carbs

      });

    }


    setImportStatus(
      `${parsedMeals.length} meal${parsedMeals.length === 1 ? "" : "s"} added successfully.`
    );


    if (textarea) {
      textarea.value =
        "";
    }


    setTimeout(
      function () {

        closeModal(
          "mealModal"
        );

      },
      700
    );


  } catch (error) {

    console.error(
      "Calri meal import failed:",
      error
    );

    setImportStatus(
      "The meals could not be added. Please try again.",
      true
    );

  } finally {

    if (button) {

      button.disabled =
        false;

      button.textContent =
        "Organize & Add Meals";

    }

  }

}


function setImportStatus(
  message,
  isError = false
) {

  const status =
    document.getElementById(
      "mealPasteStatus"
    );

  if (!status) {
    return;
  }

  status.textContent =
    message;

  status.classList.toggle(
    "error",
    isError
  );

}


/* =========================================================
   MEAL PARSER
========================================================= */

function parseMealImport(
  text
) {

  const lines =
    text
      .replace(/\r/g, "")
      .split("\n")
      .map(
        line =>
          line
            .trim()
      )
      .filter(Boolean);


  const sections = [];

  let current =
    null;


  for (
    const rawLine
    of lines
  ) {

    const line =
      rawLine
        .replace(
          /^[-*•]+\s*/,
          ""
        )
        .trim();


    const nutrition =
      extractNutrition(
        line
      );


    const header =
      detectMealHeader(
        line,
        nutrition
      );


    if (header) {

      if (current) {

        sections.push(
          current
        );

      }


      current = {

        name:
          header,

        lines: [],

        total:
          null

      };


      if (
        nutrition &&
        looksLikeStandaloneNutritionLine(
          line
        )
      ) {

        current.total =
          nutrition;

      }


      continue;

    }


    if (!current) {

      const inline =
        parseInlineMealLine(
          line
        );

      if (inline) {

        sections.push(
          inline
        );

      }

      continue;

    }


    if (
      isDailyTotalLine(
        line
      )
    ) {

      continue;

    }


    if (
      nutrition &&
      looksLikeTotalLine(
        line
      )
    ) {

      current.total =
        nutrition;

    }


    current.lines.push(
      line
    );

  }


  if (current) {

    sections.push(
      current
    );

  }


  return sections
    .map(
      finalizeMealSection
    )
    .filter(Boolean);

}


function detectMealHeader(
  line,
  nutrition
) {

  let value =
    line
      .replace(
        /^#+\s*/,
        ""
      )
      .replace(
        /^[*_]+|[*_]+$/g,
        ""
      )
      .trim();


  const knownMeals = [

    "breakfast",

    "lunch",

    "dinner",

    "snack",

    "morning snack",

    "afternoon snack",

    "evening snack",

    "late night snack",

    "brunch",

    "pre-workout",

    "post-workout"

  ];


  const normalized =
    value
      .replace(
        /:$/,
        ""
      )
      .trim()
      .toLowerCase();


  if (
    knownMeals.includes(
      normalized
    )
  ) {

    return value
      .replace(
        /:$/,
        ""
      )
      .trim();

  }


  if (
    /^meal\s*[1-9]\d*$/i.test(
      normalized
    )
  ) {

    return value
      .replace(
        /:$/,
        ""
      )
      .trim();

  }


  const prefixMatch =
    line.match(
      /^(breakfast|lunch|dinner|snack|brunch)\s*[:\-–—]/i
    );


  if (prefixMatch) {

    return prefixMatch[1];

  }


  /*
    Support headings such as:

    Breakfast — 450 kcal
    Lunch: 600 kcal
  */

  if (nutrition) {

    const mealPrefix =
      line.match(
        /^(.+?)\s*[:\-–—]\s*\d+(?:\.\d+)?\s*(?:kcal|calories|cal)\b/i
      );

    if (
      mealPrefix &&
      mealPrefix[1] &&
      mealPrefix[1].length < 50
    ) {

      return mealPrefix[1].trim();

    }

  }


  return null;

}


function finalizeMealSection(
  section
) {

  if (
    !section ||
    !section.name
  ) {

    return null;

  }


  const itemNutrition =
    section.lines
      .map(
        line => ({

          line,

          nutrition:
            extractNutrition(
              line
            )

        })
      )
      .filter(
        item =>
          item.nutrition &&
          !looksLikeTotalLine(
            item.line
          )
      );


  let calories = 0;

  let protein = 0;

  let carbs = 0;


  if (section.total) {

    calories =
      section.total.calories;

    protein =
      section.total.protein;

    carbs =
      section.total.carbs;

  } else {

    itemNutrition.forEach(
      item => {

        calories +=
          item.nutrition.calories;

        protein +=
          item.nutrition.protein;

        carbs +=
          item.nutrition.carbs;

      }
    );

  }


  if (!calories) {

    const combined =
      extractNutrition(
        section.lines.join(
          " "
        )
      );


    if (combined) {

      calories =
        combined.calories;

      protein =
        combined.protein;

      carbs =
        combined.carbs;

    }

  }


  if (!calories) {
    return null;
  }


  return {

    name:
      section.name,

    description:
      section.lines
        .filter(
          line =>
            !looksLikeTotalLine(
              line
            )
        )
        .join("\n")
        .trim(),

    calories:
      roundImportNumber(
        calories
      ),

    protein:
      roundImportNumber(
        protein
      ),

    carbs:
      roundImportNumber(
        carbs
      )

  };

}


function parseInlineMealLine(
  line
) {

  const match =
    line.match(
      /^(.+?)\s*(?:[:|–—-]+)\s*(\d+(?:\.\d+)?)\s*(?:kcal|calories|cal)\b/i
    );


  const nutrition =
    extractNutrition(
      line
    );


  if (
    !match ||
    !nutrition
  ) {

    return null;

  }


  return {

    name:
      match[1].trim(),

    description:
      line,

    calories:
      roundImportNumber(
        nutrition.calories
      ),

    protein:
      roundImportNumber(
        nutrition.protein
      ),

    carbs:
      roundImportNumber(
        nutrition.carbs
      )

  };

}


function extractNutrition(
  text
) {

  if (!text) {
    return null;
  }


  const caloriesMatch =
    text.match(
      /(\d+(?:\.\d+)?)\s*(?:kcal|calories|cal)\b/i
    );


  const proteinMatch =
    text.match(
      /(\d+(?:\.\d+)?)\s*g\s*(?:protein|prot)\b/i
    );


  const carbsMatch =
    text.match(
      /(\d+(?:\.\d+)?)\s*g\s*(?:carbs?|carbohydrates?)\b/i
    );


  if (
    !caloriesMatch &&
    !proteinMatch &&
    !carbsMatch
  ) {

    return null;

  }


  return {

    calories:
      caloriesMatch
        ? Number(
            caloriesMatch[1]
          )
        : 0,

    protein:
      proteinMatch
        ? Number(
            proteinMatch[1]
          )
        : 0,

    carbs:
      carbsMatch
        ? Number(
            carbsMatch[1]
          )
        : 0

  };

}


function looksLikeStandaloneNutritionLine(
  line
) {

  const cleaned =
    line
      .replace(
        /^#+\s*/,
        ""
      )
      .replace(
        /[|,:;–—-]/g,
        " "
      )
      .replace(
        /\d+(?:\.\d+)?\s*(?:kcal|calories|cal|g|grams?)\b/ig,
        ""
      )
      .replace(
        /\b(?:protein|prot|carbs?|carbohydrates?)\b/ig,
        ""
      )
      .trim();


  return !cleaned;

}


function looksLikeTotalLine(
  line
) {

  return /\b(total|meal total|subtotal)\b/i.test(
    line
  );

}


function isDailyTotalLine(
  line
) {

  return /\b(daily total|day total|grand total|total for the day)\b/i.test(
    line
  );

}


function roundImportNumber(
  value
) {

  return Math.round(
    (
      Number(value) ||
      0
    ) * 10
  ) / 10;

}


/* =========================================================
   CLOUD MERGE
========================================================= */

function mergeMeals(
  cloudMeals
) {

  if (
    !Array.isArray(
      cloudMeals
    )
  ) {

    return;

  }


  const map =
    new Map();


  state.meals.forEach(
    meal =>
      map.set(
        String(meal.id),
        meal
      )
  );


  cloudMeals.forEach(
    meal => {

      if (!meal) {
        return;
      }


      const id =
        String(
          meal.id ||
          `${meal.date}-${meal.name}-${meal.created}`
        );


      map.set(
        id,
        {
          ...meal,
          id
        }
      );

    }
  );


  state.meals =
    Array.from(
      map.values()
    );

}


function mergeWeights(
  cloudWeights
) {

  if (
    !Array.isArray(
      cloudWeights
    )
  ) {

    return;

  }


  const map =
    new Map();


  state.weights.forEach(
    entry =>
      map.set(
        String(entry.date),
        entry
      )
  );


  cloudWeights.forEach(
    entry => {

      if (!entry) {
        return;
      }


      map.set(
        String(entry.date),
        entry
      );

    }
  );


  state.weights =
    Array.from(
      map.values()
    ).sort(
      (a, b) =>
        String(a.date)
          .localeCompare(
            String(b.date)
          )
    );

}


/* =========================================================
   CLOUD SYNC
========================================================= */

async function syncFromCloud() {

  const data =
    await getCloudData();

  if (!data) {
    return;
  }


  if (
    data.profile
  ) {

    state.profile = {

      ...state.profile,

      ...data.profile

    };

  }


  if (
    Array.isArray(
      data.meals
    )
  ) {

    mergeMeals(
      data.meals
    );

  }


  if (
    Array.isArray(
      data.weights
    )
  ) {

    mergeWeights(
      data.weights
    );

  }


  saveState();

  loadProfileIntoForm();

  renderAll();

}


/* =========================================================
   SYNC BUTTON
========================================================= */

function setupSyncButton() {

  const button =
    document.getElementById(
      "syncButton"
    );

  if (!button) {
    return;
  }


  button.addEventListener(
    "click",
    async function () {

      button.disabled =
        true;

      const original =
        button.textContent;

      button.textContent =
        "Syncing...";


      try {

        await syncFromCloud();

        showToast(
          "Synced with Google Sheets."
        );

      } catch (error) {

        console.error(
          error
        );

        showToast(
          "Sync failed."
        );

      } finally {

        button.disabled =
          false;

        button.textContent =
          original;

      }

    }
  );

}


/* =========================================================
   RENDER EVERYTHING
========================================================= */

function renderAll() {

  updateGreeting();

  updateDashboard();

  updateWeightDisplay();

  updateSettingsDisplay();

  renderAllMeals();

  applyTheme();

}


/* =========================================================
   INITIALIZATION
========================================================= */

function setupEventListeners() {

  setupNavigation();

  setupMealButtons();

  setupWeightButton();

  setupCloseButtons();

  setupModalBackdrops();

  setupEscapeKey();

  setupMealDeleteHandling();

  setupDarkMode();

  setupThemeSelect();

  setupProteinSelect();

  setupForms();

  setupSyncButton();

  setupMealOrganizer();

}


async function initializeCalri() {

  /*
    Everything is initialized locally first.
    Google Sheets never blocks the interface.
  */

  setupEventListeners();

  loadProfileIntoForm();

  renderAll();


  /*
    Cloud sync happens after the app is already usable.
  */

  await syncFromCloud();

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
    initializeCalri
  );

} else {

  initializeCalri();

}
