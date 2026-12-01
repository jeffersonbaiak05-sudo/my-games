
"use strict";

// ==========================================
// SELENITE - GAME LOADER OPTIMIZED V2
// ==========================================

var gamelist = [];
var starredgames = [];
var viewrecommended = false;

const LOADER_CONFIG = {
    database: "/games.json",
    timeout: 15000,
    retries: 3,
    retryDelay: 1500,
    batchSize: 40
};

let isLoading = false;
let renderVersion = 0;

// ==========================================
// COOKIE SYSTEM
// ==========================================

function getStarredGames() {
    try {
        const cookie = document.cookie
            .split("; ")
            .find(item => item.startsWith("starred="));

        if (!cookie) return [];

        const saved = decodeURIComponent(
            cookie.substring("starred=".length)
        );

        const parsed = JSON.parse(saved);

        return Array.isArray(parsed) ? parsed : [];

    } catch (error) {
        console.warn("Unable to load favorites:", error);
        return [];
    }
}

function saveStarredGames() {
    try {
        document.cookie =
            "starred=" +
            encodeURIComponent(JSON.stringify(starredgames)) +
            "; max-age=31536000; path=/; SameSite=Lax";

    } catch (error) {
        console.warn("Unable to save favorites:", error);
    }
}

// ==========================================
// NETWORK REQUEST
// ==========================================

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchGames() {

    let lastError;

    for (
        let attempt = 1;
        attempt <= LOADER_CONFIG.retries;
        attempt++
    ) {

        const controller = new AbortController();

        const timer = setTimeout(
            () => controller.abort(),
            LOADER_CONFIG.timeout
        );

        try {

            showLoading(
                attempt === 1
                    ? "games loading.."
                    : "Retrying connection (" +
                      attempt + "/" +
                      LOADER_CONFIG.retries + ")..."
            );

            const response = await fetch(
                LOADER_CONFIG.database,
                {
                    method: "GET",
                    cache: "default",
                    signal: controller.signal
                }
            );

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const data = await response.json();

            if (!Array.isArray(data)) {
                throw new Error("Invalid games database.");
            }

            return data;

        } catch (error) {

            lastError = error;

            console.warn(
                "Game loader attempt " + attempt,
                error
            );

        } finally {

            clearTimeout(timer);

        }

        if (attempt < LOADER_CONFIG.retries) {
            await delay(LOADER_CONFIG.retryDelay);
        }

    }

    throw lastError;
}

// ==========================================
// LOADING MESSAGE
// ==========================================

function showLoading(message) {

    const container = document.getElementById("games");

    if (!container) return;

    let element = container.querySelector("#message");

    if (!element) {
        element = document.createElement("p");
        element.id = "message";
        container.prepend(element);
    }

    element.textContent = message;

}

// ==========================================
// ERROR HANDLING
// ==========================================

function showGameError(message) {

    showLoading(message);

    const element = document.querySelector("#games #message");

    if (!element) return;

    const button = document.createElement("button");

    button.textContent = "Try again";
    button.type = "button";
    button.style.marginLeft = "10px";

    button.addEventListener("click", initializeGames);

    element.appendChild(button);

}

// ==========================================
// INITIALIZE GAMES
// ==========================================

async function initializeGames() {

    if (isLoading) return;

    if (!document.getElementById("games")) return;

    isLoading = true;

    try {

        const data = await fetchGames();

        await loadGames(data);

    } catch (error) {

        console.error("Selenite game loader:", error);

        showGameError(
            "Unable to load games. Check your connection."
        );

    } finally {

        isLoading = false;

    }

}

// ==========================================
// CREATE GAME ELEMENT
// ==========================================

function createGameElement(game, pinned = false) {

    const isStarred = starredgames.includes(game.directory);

    const element = document.createElement("div");

    element.className = "game";

    element.id = pinned
        ? "pinned-" + game.directory
        : game.directory;

    element.dataset.directory = game.directory;

    element.setAttribute(
        "recommended",
        String(game.recommended || "")
    );

    const image = document.createElement("img");

    image.className = "gameicon";

    image.src =
        "/" + game.directory + "/" + game.image;

    image.alt = game.name + " logo";
    image.loading = "lazy";
    image.decoding = "async";

    const title = document.createElement("h1");

    title.textContent = game.name;

    const star = document.createElement("img");

    star.className = isStarred
        ? "star starred"
        : "star";

    star.src = isStarred
        ? "/img/star-fill.svg"
        : "/img/star.svg";

    star.alt = isStarred ? "Unpin game" : "Pin game";
    star.title = star.alt;

    element.append(image, title, star);

    return element;

}

// ==========================================
// PINNED GAMES
// ==========================================

function renderPinnedGames() {

    const pinned = document.getElementById("pinned");

    if (!pinned) return;

    pinned.querySelectorAll(".game").forEach(
        element => element.remove()
    );

    const fragment = document.createDocumentFragment();

    let count = 0;

    starredgames.forEach(directory => {

        const game = gamelist.find(
            item => item.directory === directory
        );

        if (game) {
            fragment.appendChild(
                createGameElement(game, true)
            );

            count++;
        }

    });

    pinned.appendChild(fragment);

    const message = document.getElementById("pinnedmessage");

    if (message) {
        message.style.display = count === 0 ? "" : "none";
    }

}

// ==========================================
// LOAD GAME LIST
// ==========================================

async function loadGames(data) {

    const container = document.getElementById("games");

    if (!container) return;

    const version = ++renderVersion;

    starredgames = getStarredGames();

    gamelist = data.filter(game =>
        game &&
        typeof game.name === "string" &&
        typeof game.directory === "string" &&
        typeof game.image === "string"
    );

    gamelist.sort(dynamicSort("name"));

    const search = document.getElementById("gamesearch");

    if (search) {
        search.placeholder =
            "Click here to search through our " +
            gamelist.length + " games!";
    }

    container.querySelectorAll(".game").forEach(
        element => element.remove()
    );

    const message = container.querySelector("#message");

    if (message) message.remove();

    // Render games progressively

    for (
        let i = 0;
        i < gamelist.length;
        i += LOADER_CONFIG.batchSize
    ) {

        if (version !== renderVersion) return;

        const fragment = document.createDocumentFragment();

        const batch = gamelist.slice(
            i,
            i + LOADER_CONFIG.batchSize
        );

        batch.forEach(game => {

            const element = createGameElement(game);

            applyGameFilter(element);

            fragment.appendChild(element);

        });

        container.appendChild(fragment);

        if (i + LOADER_CONFIG.batchSize < gamelist.length) {
            await delay(0);
        }

    }

    renderPinnedGames();
    filterGames();

}

// ==========================================
// SEARCH AND FILTER
// ==========================================

function applyGameFilter(element) {

    const searchInput = document.getElementById("gamesearch");

    const search = (searchInput?.value || "")
        .toLowerCase()
        .trim();

    const name = (
        element.querySelector("h1")?.textContent || ""
    ).toLowerCase();

    const directory = (
        element.dataset.directory || ""
    ).toLowerCase();

    const matchesSearch =
        name.includes(search) ||
        directory.includes(search);

    const matchesRecommended =
        !viewrecommended ||
        element.getAttribute("recommended") === "1";

    element.style.display =
        matchesSearch && matchesRecommended
            ? ""
            : "none";

}

function filterGames() {

    document.querySelectorAll("#games .game")
        .forEach(applyGameFilter);

    const search = (
        document.getElementById("gamesearch")?.value || ""
    ).trim();

    document.querySelectorAll("#games .suggest")
        .forEach(element => {
            element.style.display = search ? "none" : "";
        });

}

let searchTimer;

document.addEventListener("input", event => {

    if (event.target.id !== "gamesearch") return;

    clearTimeout(searchTimer);

    searchTimer = setTimeout(filterGames, 80);

});

// ==========================================
// GAME CLICK AND FAVORITES
// ==========================================

document.addEventListener("click", event => {

    const game = event.target.closest(
        "#games .game, #pinned .game"
    );

    if (!game) return;

    const directory = game.dataset.directory;

    if (!directory) return;

    if (event.target.closest(".star")) {

        event.preventDefault();
        event.stopPropagation();

        const index = starredgames.indexOf(directory);

        if (index === -1) {
            starredgames.push(directory);
        } else {
            starredgames.splice(index, 1);
        }

        saveStarredGames();
        updateStar(directory);
        renderPinnedGames();

        return;

    }

    redirectGame(directory);

});

// ==========================================
// UPDATE STAR ICONS
// ==========================================

function updateStar(directory) {

    const isStarred = starredgames.includes(directory);

    document.querySelectorAll(".game[data-directory]")
        .forEach(game => {

            if (game.dataset.directory !== directory) return;

            const star = game.querySelector(".star");

            if (!star) return;

            star.src = isStarred
                ? "/img/star-fill.svg"
                : "/img/star.svg";

            star.alt = isStarred
                ? "Unpin game"
                : "Pin game";

            star.title = star.alt;

            star.classList.toggle("starred", isStarred);

        });

}

// ==========================================
// REDIRECT TO GAME
// ==========================================

function redirectGame(dir) {

    if (!dir) return;

    window.location.href =
        "/" +
        dir.split("/").map(encodeURIComponent).join("/") +
        "/index.html";

}

// ==========================================
// SORTING
// ==========================================

function dynamicSort(property) {

    let sortOrder = 1;

    if (property.startsWith("-")) {
        sortOrder = -1;
        property = property.substring(1);
    }

    return function (a, b) {

        const valueA = String(a[property] || "");
        const valueB = String(b[property] || "");

        return sortOrder * valueA.localeCompare(
            valueB,
            undefined,
            { sensitivity: "base" }
        );

    };

}

// ==========================================
// RANDOM GAME
// ==========================================

function selectRandomGame() {

    if (!gamelist.length) return;

    const index = Math.floor(
        Math.random() * gamelist.length
    );

    redirectGame(gamelist[index].directory);

}

// ==========================================
// RECOMMENDED GAMES
// ==========================================

function recommendedGames() {

    viewrecommended = !viewrecommended;

    const button = document.getElementById("recommend");

    if (button) {

        button.textContent = viewrecommended
            ? "Click to view all games again!"
            : "Click to view recommended games!";

    }

    filterGames();

}

// ==========================================
// INITIALIZATION
// ==========================================

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeGames,
        { once: true }
    );

} else {

    initializeGames();

}
