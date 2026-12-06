const question = document.getElementById("question");
const problem = document.getElementById("problem");
const blocks = document.getElementById("blocks");
const toolbox = document.getElementById("toolbox");
const feedback = document.getElementById("feedback");
const instructions = document.getElementById("instructions");

// GAME SETTINGS

let stage = 0;
let level = 0;

let current = {};
let locked = false;

let dragData = null;
let dragGhost = null;

let celebrationTimer = null;

const colors = [
    "#FF7777",
    "#FFB84D",
    "#FFE066",
    "#78DCA0",
    "#58C7E8",
    "#7898F5",
    "#B18AE8",
    "#F28CCB"
];

const stageInstructions = [
    "What number is shown?",
    "Build the number.",
    "Add the numbers together."
];

const ranges = [
    [[5, 15], [10, 25], [10, 50]],
    [[5, 15], [5, 25], [10, 30]]
];

// RANDOM NUMBER

function random(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// CREATE BLOCK HTML

function blockHTML(type) {

    if (type === "ten") {
        return `
            <div class="ten-rod">
                ${'<div class="rod-unit"></div>'.repeat(10)}
            </div>
        `;
    }

    return `<div class="one-unit"></div>`;
}

// DISPLAY A NUMBER AS BLOCKS

function numberHTML(number) {

    let tens = Math.floor(number / 10);
    let ones = number % 10;

    let html = "";

    // Group all ten rods together
    if (tens > 0) {
        html += `<div class="tens-group">`;

        for (let i = 0; i < tens; i++) {
            html += blockHTML("ten");
        }

        html += `</div>`;
    }

    // Group ones into rows of five
    if (ones > 0) {
        html += `<div class="ones-group">`;

        for (let i = 0; i < ones; i++) {
            html += blockHTML("one");
        }

        html += `</div>`;
    }

    return html;
}



// STAGE 3 QUESTION GENERATOR

function additionQuestion() {

    let a, b;

    // LEVEL 1: NO CARRYING, SUM LESS THAN 10

    if (level === 0) {

        a = random(1, 8);
        b = random(1, 9 - a);
    }

    // LEVEL 2: NO CARRYING OR SINGLE-DIGIT CARRYING

    if (level === 1) {

        if (Math.random() < 0.5) {

            // No carrying, sum less than 15

            do {
                a = random(1, 13);
                b = random(1, 13);
            } while (
                a + b >= 15 ||
                (a % 10) + (b % 10) >= 10
            );

        } else {

            // Single digit carrying

            a = random(5, 9);
            b = random(1, 9);

            while (
                a + b >= 15 ||
                a + b < 10
            ) {
                a = random(5, 9);
                b = random(1, 9);
            }
        }
    }

    // LEVEL 3: CARRYING, SUM LESS THAN 20

    if (level === 2) {

        do {
            a = random(6, 15);
            b = random(1, 19 - a);
        } while (
            (a % 10) + (b % 10) < 10
        );
    }

    return {
        a: a,
        b: b,
        answer: a + b,
        built: []
    };
}

// NEW ROUND

function newRound() {

    clearTimeout(celebrationTimer);
    document.getElementById("success").classList.remove("show");

    locked = false;

    feedback.textContent = "";
    feedback.className = "";

    instructions.textContent = stageInstructions[stage];

    toolbox.innerHTML = "";
    problem.innerHTML = "";
    blocks.innerHTML = "";

    // STAGE 1: IDENTIFY

    if (stage === 0) {

        let number = random(...ranges[0][level]);

        current = {
            answer: number
        };

        question.textContent = "What number is shown?";

        blocks.innerHTML = numberHTML(number);

        toolbox.innerHTML = `
            <form id="answerForm">
                <input
                    type="number"
                    id="answerInput"
                    class="answer-input"
                    placeholder="?"
                    enterkeyhint="done"
                >

                <button type="submit">
                    Check
                </button>
            </form>
        `;

        return;
    }

    // STAGE 2: BUILD

    if (stage === 1) {

        let number = random(...ranges[1][level]);

        current = {
            answer: number,
            built: []
        };

        question.textContent = "Build the number.";

        problem.innerHTML = `
            <div class="problem-number">${number}</div>
        `;

        setupWorkspace();

        return;
    }

    // STAGE 3: ADD

    if (stage === 2) {

        current = additionQuestion();

        question.textContent = "Add the numbers together.";

        problem.innerHTML = `
            <div class="problem-number">${current.a}</div>
            <div class="operator">+</div>
            <div class="problem-number">${current.b}</div>
            <div class="operator">=</div>
            <div class="problem-number">?</div>
        `;

        // Level 3 shows only the written numbers.
        // Levels 1 and 2 also show the base-ten blocks.

        if (level !== 2) {

            problem.innerHTML = `
                <div class="addition-number">
                    <div class="problem-number">${current.a}</div>
                    ${numberHTML(current.a)}
                </div>

                <div class="operator">+</div>

                <div class="addition-number">
                    <div class="problem-number">${current.b}</div>
                    ${numberHTML(current.b)}
                </div>

                <div class="operator">=</div>

                <div class="problem-number">?</div>
            `;
        }

        setupWorkspace();

    }
}

// STAGE 1: CHECK USING IPAD KEYBOARD

document.addEventListener("submit", event => {

    if (event.target.id === "answerForm") {
        event.preventDefault();
        checkAnswer();
    }

});

// CREATE WORKSPACE AND TOOLBOX

function setupWorkspace() {

    blocks.innerHTML = "";

    blocks.id = "blocks";
    blocks.classList.remove("drag-over");

    blocks.dataset.zone = "workspace";

    toolbox.innerHTML = `
        <div class="toolbox-group">

            <div class="toolbox-label">Tens</div>

            <div class="toolbox-items" data-zone="toolbox">
                <div class="toolbox-item"
                     data-type="ten"
                     data-source="toolbox">
                    ${blockHTML("ten")}
                </div>
            </div>

        </div>

        <div class="toolbox-group">

            <div class="toolbox-label">Ones</div>

            <div class="toolbox-items" data-zone="toolbox">
                <div class="toolbox-item"
                     data-type="one"
                     data-source="toolbox">
                    ${blockHTML("one")}
                </div>
            </div>

        </div>

        <button onclick="checkAnswer()">
            Check
        </button>
    `;

    renderWorkspace();
}

// RENDER BLOCKS IN WORKSPACE


function renderWorkspace() {

    blocks.innerHTML = "";

    const tensGroup = document.createElement("div");
    tensGroup.className = "tens-group";

    const onesGroup = document.createElement("div");
    onesGroup.className = "ones-group";

    current.built.forEach((type, index) => {

        let item = document.createElement("div");

        item.className = "block-item";
        item.dataset.type = type;
        item.dataset.index = index;
        item.dataset.source = "workspace";

        item.innerHTML = blockHTML(type);

        if (type === "ten") {
            tensGroup.appendChild(item);
        } else {
            onesGroup.appendChild(item);
        }
    });

    if (tensGroup.children.length > 0) {
        blocks.appendChild(tensGroup);
    }

    if (onesGroup.children.length > 0) {
        blocks.appendChild(onesGroup);
    }
}


// COUNT THE VALUE OF THE BLOCKS

function builtValue() {

    return current.built.reduce((total, type) => {
        return total + (type === "ten" ? 10 : 1);
    }, 0);
}

// DRAG AND DROP

function createGhost(type, x, y) {

    dragGhost = document.createElement("div");

    dragGhost.id = "drag-ghost";
    dragGhost.innerHTML = blockHTML(type);

    document.body.appendChild(dragGhost);

    moveGhost(x, y);
    dragGhost.style.display = "block";
}

function moveGhost(x, y) {

    if (!dragGhost) return;

    dragGhost.style.left = x + "px";
    dragGhost.style.top = y + "px";

    dragGhost.style.transform =
        "translate(-50%, -50%)";
}

// START DRAGGING

document.addEventListener("pointerdown", event => {

    if (locked || stage === 0) return;

    const source = event.target.closest(
        ".toolbox-item, .block-item"
    );

    if (!source) return;

    event.preventDefault();

    let type = source.dataset.type;
    let origin = source.dataset.source;

    if (!type || !origin) return;

    dragData = {
        type: type,
        origin: origin,
        index: Number(source.dataset.index),
        source: source
    };

    createGhost(type, event.clientX, event.clientY);

});


/* TAP TO ADD OR REMOVE BLOCKS */

let tapStart = null;

document.addEventListener("pointerdown", event => {

    if (locked || stage === 0) return;

    const source = event.target.closest(
        ".toolbox-item, .block-item"
    );

    if (!source) return;

    tapStart = {
        element: source,
        x: event.clientX,
        y: event.clientY,
        moved: false
    };

});

document.addEventListener("pointermove", event => {

    if (!tapStart) return;

    const dx = event.clientX - tapStart.x;
    const dy = event.clientY - tapStart.y;

    if (Math.sqrt(dx * dx + dy * dy) > 10) {
        tapStart.moved = true;
    }

});

document.addEventListener("pointerup", event => {

    if (!tapStart) return;

    const wasTap = !tapStart.moved;
    const source = tapStart.element;

    tapStart = null;

    if (!wasTap || locked || stage === 0) return;

    const type = source.dataset.type;
    const origin = source.dataset.source;

    if (origin === "toolbox") {

        current.built.push(type);

    } else if (origin === "workspace") {

        const index = Number(source.dataset.index);

        if (Number.isInteger(index)) {
            current.built.splice(index, 1);
        }

    } else {
        return;
    }

    renderWorkspace();

});

document.addEventListener("pointercancel", () => {
    tapStart = null;
});


// MOVE BLOCK

document.addEventListener("pointermove", event => {

    if (!dragData) return;

    event.preventDefault();

    moveGhost(event.clientX, event.clientY);

    blocks.classList.remove("drag-over");

    let target = document.elementFromPoint(
        event.clientX,
        event.clientY
    );

    if (
        target &&
        target.closest("#blocks") &&
        dragData.origin === "toolbox"
    ) {
        blocks.classList.add("drag-over");
    }
});

// DROP BLOCK

document.addEventListener("pointerup", event => {

    if (!dragData) return;

    let target = document.elementFromPoint(
        event.clientX,
        event.clientY
    );

    let droppedInWorkspace =
        target && target.closest("#blocks");

    // Only count the actual block trays as the toolbox
    let droppedInToolbox =
        target && target.closest(".toolbox-items");

    let changed = false;

    // Add a block to the workspace
    if (
        dragData.origin === "toolbox" &&
        droppedInWorkspace
    ) {

        current.built.push(dragData.type);
        changed = true;
    }

    // Return a block to the toolbox
    else if (
        dragData.origin === "workspace" &&
        droppedInToolbox
    ) {

        current.built.splice(dragData.index, 1);
        changed = true;
    }

    cleanupDrag();

    if (changed) {
        renderWorkspace();
    }

});


// CANCEL DRAG

document.addEventListener("pointercancel", () => {
    cleanupDrag();
});

// CLEAN UP

function cleanupDrag() {

    if (dragGhost) {
        dragGhost.remove();
        dragGhost = null;
    }

    dragData = null;

    blocks.classList.remove("drag-over");
}

// CHECK ANSWER

function checkAnswer() {

    if (locked) return;

    let answer;

    if (stage === 0) {

        const input = document.getElementById("answerInput");

        if (!input || input.value.trim() === "") return;

        answer = Number(input.value);

    } else {

        answer = builtValue();
    }

    if (answer === current.answer) {

        locked = true;

        feedback.className = "correct";
        feedback.textContent = "";

        celebrate();

        celebrationTimer = setTimeout(() => {
            newRound();
        }, 2200);

    } else {

        feedback.className = "incorrect";
        feedback.textContent = "Try again.";
    }
}

// PRESS ENTER TO CHECK ANSWER IN STAGE 1

document.addEventListener("keydown", event => {

    if (
        stage === 0 &&
        event.key === "Enter" &&
        event.target.id === "answerInput"
    ) {
        event.preventDefault();
        checkAnswer();
    }

});

// CELEBRATION

function celebrate() {

    const success = document.getElementById("success");

    success.classList.add("show");

    for (let i = 0; i < 100; i++) {

        const piece = document.createElement("div");

        piece.className = "confetti";

        piece.style.left = Math.random() * 100 + "vw";

        piece.style.background =
            colors[Math.floor(Math.random() * colors.length)];

        piece.style.animationDelay =
            Math.random() * 0.8 + "s";

        piece.style.animationDuration =
            (1.5 + Math.random() * 2) + "s";

        document.body.appendChild(piece);

        setTimeout(() => piece.remove(), 4500);
    }

    setTimeout(() => {
        success.classList.remove("show");
    }, 2200);
}


// CHANGE STAGE

function setStage(newStage, button) {

    stage = newStage;

    document.querySelectorAll(".stage-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    button.classList.add("active");

    newRound();
}

// CHANGE LEVEL

function setLevel(newLevel, button) {

    level = newLevel;

    document.querySelectorAll(".level-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    button.classList.add("active");

    newRound();
}

// START GAME

newRound();
