// You only need to touch comments with the todo of this file to complete the assignment!

/*
=== How to build on top of the starter code? ===

Problems have multiple solutions.
We have created a structure to help you on solving this problem.
On top of the structure, we created a flow shaped via the below functions.
We left descriptions, hints, and to-do sections in between.
If you want to use this code, fill in the to-do sections.
However, if you're going to solve this problem yourself in different ways, you can ignore this starter code.
 */

/*
=== Terminology for the API ===

Clue: The name given to the structure that contains the question and the answer together.
Category: The name given to the structure containing clues on the same topic.
 */

/*
=== Data Structure of Request the API Endpoints ===

/categories:
[
  {
    "id": <category ID>,
    "title": <category name>,
    "clues_count": <number of clues in the category where each clue has a question, an answer, and a value>
  },
  ... more categories
]

/category:
{
  "id": <category ID>,
  "title": <category name>,
  "clues_count": <number of clues in the category>,
  "clues": [
    {
      "id": <clue ID>,
      "answer": <answer to the question>,
      "question": <question>,
      "value": <value of the question (be careful not all questions have values) (Hint: you can assign your own value such as 200 or skip)>,
      ... more properties
    },
    ... more clues
  ]
}
 */

const API_URL = "https://rithm-jeopardy.herokuapp.com/api/"; // The URL of the API.
const NUMBER_OF_CATEGORIES = 6; // The number of categories you will be fetching. You can change this number.
const NUMBER_OF_CLUES_PER_CATEGORY = 5; // The number of clues you will be displaying per category. You can change this number.

let categories = []; // The categories with clues fetched from the API.
/*
[
  {
    "id": <category ID>,
    "title": <category name>,
    "clues": [
      {
        "id": <clue ID>,
        "value": <value (e.g. $200)>,
        "question": <question>,
        "answer": <answer>
      },
      ... more categories
    ]
  },
  ... more categories
]
 */

let activeClue = null; // Currently selected clue data.
let activeClueMode = 0; // Controls the flow of #active-clue element while selecting a clue, displaying the question of selected clue, and displaying the answer to the question.
/*
0: Empty. Waiting to be filled. If a clue is clicked, it shows the question (transits to 1).
1: Showing a question. If the question is clicked, it shows the answer (transits to 2).
2: Showing an answer. If the answer is clicked, it empties (transits back to 0).
 */

let isPlayButtonClickable = true; // Only clickable when the game haven't started yet or ended. Prevents the button to be clicked during the game.

$("#play").on("click", handleClickOfPlay);

// Players and turn tracking
let players = []; // e.g. ["Player 1", "Player 2"]
let currentPlayerIndex = 0;
let points = []; // parallel array to `players`
$("#set-players").on("click", handleSetPlayers);

// penalty and grouping options
let penalizeWrong = false;
let groupTeams = false;
let teamSize = 2;

$("#penalize-wrong").on("change", function () {
  penalizeWrong = $(this).is(":checked");
  saveState();
});

$("#group-teams").on("change", function () {
  groupTeams = $(this).is(":checked");
  $("#team-size").toggle(groupTeams);
  saveState();
});

$("#team-size").on("change", function () {
  teamSize = parseInt($(this).val(), 10) || 1;
  saveState();
});

$("#player-names").on("input", ".player-name", function () {
  const idx = parseInt($(this).attr("data-index"), 10);
  if (!Number.isNaN(idx) && players[idx] !== undefined) {
    players[idx] = $(this).val() || `Player ${idx + 1}`;
    updateScoreboard();
    saveState();
  }
});

function handleSetPlayers () {
  const n = parseInt($("#num-players").val(), 10) || 1;
  players = [];
  points = [];

  if (groupTeams) {
    // create teams of size `teamSize`
    const teamCount = Math.max(1, Math.ceil(n / teamSize));
    for (let i = 0; i < teamCount; i++) {
      players.push(`Team ${i + 1}`);
      points.push(0);
    }
  } else {
    for (let i = 0; i < n; i++) {
      players.push(`Player ${i + 1}`);
      points.push(0);
    }
  }

  currentPlayerIndex = 0;
  renderPlayerNames();
  updateTurnDisplay();
  updateScoreboard();
  saveState();
}

function renderPlayerNames () {
  const $container = $("#player-names");
  $container.html("");
  players.forEach((p, i) => {
    const $input = $(`<input class="player-name" data-index="${i}" value="${p}">`);
    if (i === currentPlayerIndex) $input.addClass('current');
    $container.append($input);
  });
}

function saveState () {
  const state = {
    players,
    points,
    currentPlayerIndex,
    penalizeWrong,
    groupTeams,
    teamSize
  };
  try {
    localStorage.setItem('jeopardyState', JSON.stringify(state));
  } catch (e) {
    console.warn('Could not save state', e);
  }
}

function loadState () {
  try {
    const raw = localStorage.getItem('jeopardyState');
    if (!raw) return;
    const state = JSON.parse(raw);
    if (state.players && Array.isArray(state.players) && state.players.length > 0) {
      players = state.players;
      points = state.points || players.map(() => 0);
      currentPlayerIndex = state.currentPlayerIndex || 0;
      penalizeWrong = !!state.penalizeWrong;
      groupTeams = !!state.groupTeams;
      teamSize = state.teamSize || 2;

      // update UI
      $("#num-players").val(players.length);
      $("#penalize-wrong").prop('checked', penalizeWrong);
      $("#group-teams").prop('checked', groupTeams);
      $("#team-size").val(teamSize).toggle(groupTeams);

      renderPlayerNames();
      updateTurnDisplay();
      updateScoreboard();
    }
  } catch (e) {
    console.warn('Could not load state', e);
  }
}

function updateTurnDisplay () {
  if (players.length === 0) {
    $("#turn-display").text("Current turn: —");
  } else {
    $("#turn-display").text(`Current turn: ${players[currentPlayerIndex]}`);
    // highlight current player input if present
    $(".player-name").removeClass("current");
    $(`.player-name[data-index="${currentPlayerIndex}"]`).addClass("current");
    // highlight scoreboard entry
    $(".score-entry").removeClass("current");
    $(`.score-entry[data-index="${currentPlayerIndex}"]`).addClass("current");
  }
}

function updateScoreboard () {
  if (players.length === 0) {
    $("#scoreboard-list").text("—");
    return;
  }

  const $list = $("#scoreboard-list");
  $list.html("");
  players.forEach((p, i) => {
    const score = points[i] || 0;
    const $entry = $(`<div class="score-entry" data-index="${i}">${p}: ${score}</div>`);
    if (i === currentPlayerIndex) $entry.addClass('current');
    if (score < 0) $entry.addClass('negative');
    $list.append($entry);
  });
}

/**
 * Manages the behavior of the play button (start or restart) when clicked.
 * Sets up the game.
 *
 * Hints:
 * - Sets up the game when the play button is clickable.
 */
function handleClickOfPlay ()
{
  if (!isPlayButtonClickable) {
    return;
  }

  setupTheGame();
}

/**
 * Sets up the game.
 *
 * 1. Cleans the game since the user can be restarting the game.
 * 2. Get category IDs
 * 3. For each category ID, get the category with clues.
 * 4. Fill the HTML table with the game data.
 *
 * Hints:
 * - The game play is managed via events.
 */
async function setupTheGame ()
{
  $("#spinner").removeClass("disabled");
  isPlayButtonClickable = false;
  activeClue = null;
  activeClueMode = 0;
  categories = [];
  $("#active-clue").html(null);
  $("#categories").html(null);
  $("#clues").html(null);
  $("#play").text("Game in Progress...");
  // reset turn to first player when a new game starts
  currentPlayerIndex = 0;
  if (players.length === 0) {
    // default to single player if none set
    players = ["Player 1"];
  }
  // initialize/reset points
  points = players.map(() => 0);
  updateTurnDisplay();
  updateScoreboard();

  try {
    const categoryIds = await getCategoryIds();
    const categoriesData = await Promise.all(categoryIds.map(id => getCategoryData(id)));
    categories = categoriesData;
    fillTable(categories);
  } catch (error) {
    console.error(error);
    $("#active-clue").html("Unable to load the game. Please try again.");
    isPlayButtonClickable = true;
    $("#play").text("Start the Game!");
  } finally {
    $("#spinner").addClass("disabled");
  }
}

/**
 * Gets as many category IDs as in the `NUMBER_OF_CATEGORIES` constant.
 * Returns an array of numbers where each number is a category ID.
 *
 * Hints:
 * - Use /categories endpoint of the API.
 * - Request as many categories as possible, such as 100. Randomly pick as many categories as given in the `NUMBER_OF_CATEGORIES` constant, if the number of clues in the category is enough (<= `NUMBER_OF_CLUES` constant).
 */
async function getCategoryIds ()
{
  const response = await axios.get(API_URL + "categories", {
    params: {
      count: 100
    }
  });

  const availableCategories = response.data.filter(category => category.clues_count >= NUMBER_OF_CLUES_PER_CATEGORY);
  const selectedCategories = _.sampleSize(availableCategories, Math.min(NUMBER_OF_CATEGORIES, availableCategories.length));
  const ids = selectedCategories.map(category => category.id);

  return ids;
}

/**
 * Gets category with as many clues as given in the `NUMBER_OF_CLUES` constant.
 * Returns the below data structure:
 *  {
 *    "id": <category ID>
 *    "title": <category name>
 *    "clues": [
 *      {
 *        "id": <clue ID>,
 *        "value": <value of the question>,
 *        "question": <question>,
 *        "answer": <answer to the question>
 *      },
 *      ... more clues
 *    ]
 *  }
 *
 * Hints:
 * - You need to call this function for each category ID returned from the `getCategoryIds` function.
 * - Use /category endpoint of the API.
 * - In the API, not all clues have a value. You can assign your own value or skip that clue.
 */
async function getCategoryData (categoryId)
{
  const response = await axios.get(API_URL + "category", {
    params: {
      id: categoryId
    }
  });

  const category = response.data;
  const validClues = category.clues
    .filter(clue => clue.question && clue.answer)
    .map((clue, index) => ({
      id: clue.id,
      question: clue.question,
      answer: clue.answer,
      // normalize value; if missing assign tiered default; convert 1000 -> 500
      value: (function() {
        const raw = clue.value || ((index + 1) * 200);
        const num = Number(raw) || 0;
        return (num === 1000) ? 500 : num;
      })()
    }));

  const selectedClues = _.sampleSize(validClues, Math.min(NUMBER_OF_CLUES_PER_CATEGORY, validClues.length));

  // Show lower dollar values at the top by sorting the selected clues ascending
  const orderedClues = selectedClues.sort((a, b) => (Number(a.value) || 0) - (Number(b.value) || 0));

  return {
    id: category.id,
    title: category.title,
    clues: orderedClues
  };
}

/**
 * Fills the HTML table using category data.
 *
 * Hints:
 * - You need to call this function using an array of categories where each element comes from the `getCategoryData` function.
 * - Table head (thead) has a row (#categories).
 *   For each category, you should create a cell element (th) and append that to it.
 * - Table body (tbody) has a row (#clues).
 *   For each category, you should create a cell element (td) and append that to it.
 *   Besides, for each clue in a category, you should create a row element (tr) and append it to the corresponding previously created and appended cell element (td).
 * - To this row elements (tr) should add an event listener (handled by the `handleClickOfClue` function) and set their IDs with category and clue IDs. This will enable you to detect which clue is clicked.
 */
function fillTable (categories)
{
  const $categoriesRow = $("#categories");
  const $cluesBody = $("#clues");

  $categoriesRow.html(null);
  $cluesBody.html(null);

  categories.forEach(category => {
    const $categoryHeader = $("<th>").text(category.title);
    $categoriesRow.append($categoryHeader);
  });

  // always render the same number of rows so empty boxes remain after clues are removed
  const maxRows = NUMBER_OF_CLUES_PER_CATEGORY;

  for (let rowIndex = 0; rowIndex < maxRows; rowIndex += 1) {
    const $row = $("<tr>");

    categories.forEach(category => {
      const clue = (Array.isArray(category.clues) && category.clues[rowIndex] !== undefined)
        ? category.clues[rowIndex]
        : null;
      const $cell = $("<td>");

      if (clue) {
        const $clueButton = $("<button>")
          .addClass("clue clue-button")
          .attr("id", `${category.id}-${clue.id}`)
          .text(`$${clue.value}`);

        $cell.append($clueButton);
      }

      $row.append($cell);
    });

    $cluesBody.append($row);
  }
}

$("table").on("click", ".clue", handleClickOfClue);
$("#active-clue").on("submit", "#answer-form", handleSubmitAnswer);
$("#active-clue").on("click", "#continue-button", handleContinueAfterAnswer);

function renderActiveClueQuestion ()
{
  if (!activeClue) {
    return;
  }

  $("#active-clue").html(
    `<div class="question">${activeClue.question}</div>
    <form id="answer-form">
      <input id="answer-input" type="text" placeholder="Type your answer here" autocomplete="off" />
      <button type="submit">Submit Answer</button>
    </form>
    <div id="answer-feedback"></div>`
  );

  $("#answer-input").focus();
}

/**
 * Manages the behavior when a clue is clicked.
 * Displays the question if there is no active input.
 *
 * Hints:
 * - Control the behavior using the `activeClueMode` variable.
 * - Identify the category and clue IDs using the clicked element's ID.
 * - Remove the clicked clue from categories since each clue should be clickable only once. Don't forget to remove the category if all the clues are removed.
 * - Don't forget to update the `activeClueMode` variable.
 *
 */
function handleClickOfClue (event)
{
  if (activeClueMode !== 0) {
    return;
  }

  const clueId = event.currentTarget.id;
  const [categoryId, clueUniqueId] = clueId.split("-");
  const categoryIndex = categories.findIndex(category => String(category.id) === String(categoryId));

  if (categoryIndex === -1) {
    return;
  }

  const category = categories[categoryIndex];
  const clueIndex = category.clues.findIndex(clue => String(clue.id) === String(clueUniqueId));

  if (clueIndex === -1) {
    return;
  }

  activeClue = category.clues[clueIndex];
  activeClueMode = 1;

  // animate a flip on the clicked button so the user sees a cross-through effect
  const $button = $(event.currentTarget);
  $button.addClass("flipped viewed");

  // render the question immediately
  renderActiveClueQuestion();

  // mark the clue as removed (preserve spot) and re-render the table after the flip animation
  setTimeout(() => {
    // keep the category column so empty boxes remain; mark this row as null
    category.clues[clueIndex] = null;
    fillTable(categories);
  }, 600);
}

/**
 * Manages the behavior when a displayed question or answer is clicked.
 * Displays the answer if currently displaying a question.
 * Clears if currently displaying an answer.
 *
 * Hints:
 * - Control the behavior using the `activeClueMode` variable.
 * - After clearing, check the categories array to see if it is empty to decide to end the game.
 * - Don't forget to update the `activeClueMode` variable.
 */
function handleSubmitAnswer (event)
{
  event.preventDefault();

  if (activeClueMode !== 1 || !activeClue) {
    return;
  }

  const answerText = $("#answer-input").val().trim();
  const normalizedAnswer = answerText.replace(/[^\w]/g, "").toLowerCase();
  const normalizedCorrect = activeClue.answer.replace(/[^\w]/g, "").toLowerCase();
  const isCorrect = normalizedAnswer.length > 0 && normalizedCorrect.includes(normalizedAnswer);

  const val = Number(activeClue.value) || 0;
  let feedbackText;
  if (isCorrect) {
    feedbackText = `Correct! You earned ${val} points. The answer is: ${activeClue.answer}`;
  } else {
    if (penalizeWrong && val > 0) {
      feedbackText = `Not quite. You lose ${val} points. The correct answer is: ${activeClue.answer}`;
    } else {
      feedbackText = `Not quite. The correct answer is: ${activeClue.answer}`;
    }
  }

  $("#answer-feedback").text(feedbackText);
  $("#answer-input").prop("disabled", true);
  $("#answer-form button").prop("disabled", true);

  // award or deduct points for the current player
  if (players.length > 0) {
    if (isCorrect) {
      points[currentPlayerIndex] = (points[currentPlayerIndex] || 0) + val;
    } else if (penalizeWrong) {
      points[currentPlayerIndex] = (points[currentPlayerIndex] || 0) - val;
    }
    updateScoreboard();
    saveState();
  }

  activeClueMode = 2;

  if (categories.length === 0) {
    isPlayButtonClickable = true;
    $("#play").text("Restart the Game!");
    $("#active-clue").append("<div class='game-over'>Game over! Click the button to play again.</div>");
  } else {
    $("#active-clue").append("<button id='continue-button' type='button'>Continue</button>");
  }
}

function handleContinueAfterAnswer (event)
{
  if (activeClueMode !== 2) {
    return;
  }

  // advance to next player
  if (players.length > 0) {
    currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
  }
  updateTurnDisplay();
  saveState();

  activeClueMode = 0;
  activeClue = null;
  $("#active-clue").html(null);
}

// Load persisted state on startup
loadState();