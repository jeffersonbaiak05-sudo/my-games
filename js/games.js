
"use strict";

// ==========================================
// SELENITE - GAME LOADER OPTIMIZED
// ==========================================

var gamelist = [];
var starredgames = [];
var viewrecommended = false;

// ==========================================
// COOKIE SYSTEM
// ==========================================

function getStarredGames() {
    try {
        let saved = Cookies.get("starred");

        if (!saved) return [];

        let parsed = JSON.parse(saved);

        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("Error loading pinned games:", error);
        return [];
    }
}

function saveStarredGames() {
    Cookies.set("starred", JSON.stringify(starredgames), {
        expires: 365,
        path: "/"
    });
}

// ==========================================
// LOAD GAMES
// ==========================================

function initializeGames() {

    const gamesContainer = $("#games");

    if (!gamesContainer.length) return;

    gamesContainer.find("#message").text("games loading..");

    $.ajax({
        url: "/games.json",
        method: "GET",
        dataType: "json",
        cache: true,

        success: function (data) {

            if (!Array.isArray(data)) {
                showGameError("Invalid games database.");
                return;
            }

            loadGames(data);

        },

        error: function (xhr, status, error) {

            console.error("Selenite game loader:", error);

            showGameError(
                "Unable to load games. Please refresh the page."
            );

        }
    });
}

// ==========================================
// ERROR HANDLING
// ==========================================

function showGameError(message) {

    $("#games #message").remove();

    $("#games").append(
        $("<p>")
            .attr("id", "message")
            .text(message)
    );

}

// ==========================================
// GAME ELEMENT
// ==========================================

function createGameElement(game, pinned = false) {

    const isStarred = starredgames.includes(game.directory);

    const element = $("<div>")
        .addClass("game")
        .attr({
            id: game.directory,
            recommended: game.recommended || ""
        })
        .data("recommended", game.recommended);

    $("<img>")
        .addClass("gameicon")
        .attr({
            src: "/" + game.directory + "/" + game.image,
            alt: game.name + " logo",
            loading: "lazy",
            decoding: "async"
        })
        .appendTo(element);

    $("<h1>")
        .text(game.name)
        .appendTo(element);

    $("<img>")
        .addClass("star")
        .attr({
            src: isStarred
                ? "/img/star-fill.svg"
                : "/img/star.svg",
            alt: isStarred ? "Unpin game" : "Pin game",
            title: isStarred ? "Unpin game" : "Pin game"
        })
        .toggleClass("starred", isStarred)
        .appendTo(element);

    return element;
}

// ==========================================
// RENDER PINNED GAMES
// ==========================================

function renderPinnedGames() {

    const pinned = $("#pinned");

    pinned.empty();

    starredgames.forEach(function (directory) {

        const game = gamelist.find(function (item) {
            return item.directory === directory;
        });

        if (game) {
            pinned.append(createGameElement(game, true));
        }

    });

    $("#pinnedmessage").toggle(starredgames.length === 0);

}

// ==========================================
// LOAD GAME LIST
// ==========================================

function loadGames(data) {

    const gamesContainer = $("#games");

    if (!gamesContainer.length) return;

    // Load favorites
    starredgames = getStarredGames();

    // Sort games alphabetically
    data.sort(dynamicSort("name"));

    gamelist = data;

    // Update search placeholder
    $("#gamesearch").prop(
        "placeholder",
        "Click here to search through our " + data.length + " games!"
    );

    // Remove previous game elements
    gamesContainer.find(".game").remove();

    // Create game elements
    const fragment = $(document.createDocumentFragment());

    data.forEach(function (game) {

        if (!game.name || !game.directory || !game.image) {
            console.warn("Invalid game entry:", game);
            return;
        }

        fragment.append(createGameElement(game));

    });

    gamesContainer.append(fragment);

    // Remove loading message
    gamesContainer.find("#message").remove();

    // Render pinned games
    renderPinnedGames();

    // Apply initial filters
    filterGames();

}

// ==========================================
// SEARCH AND FILTER
// ==========================================

function filterGames() {

    const search = ($("#gamesearch").val() || "")
        .toString()
        .toLowerCase()
        .trim();

    $("#games .game").each(function () {

        const element = $(this);

        const name = element.find("h1").text().toLowerCase();

        const directory = element.attr("id").toLowerCase();

        const matchesSearch =
            name.includes(search) ||
            directory.includes(search);

        const matchesRecommended =
            !viewrecommended ||
            element.attr("recommended") === "1";

        element.toggle(matchesSearch && matchesRecommended);

    });

    // Keep suggestion button behavior
    $("#games .suggest").toggle(search === "");

}

// ==========================================
// SEARCH EVENT
// ==========================================

$(document).on("input", "#gamesearch", function () {

    filterGames();

});

// ==========================================
// PINNED GAMES
// ==========================================

$(document).on("click", ".game", function (event) {

    const directory = $(this).attr("id");

    if (!directory) return;

    // Star clicked
    if ($(event.target).hasClass("star")) {

        event.preventDefault();
        event.stopPropagation();

        const index = starredgames.indexOf(directory);

        if (index === -1) {

            starredgames.push(directory);

        } else {

            starredgames.splice(index, 1);

        }

        saveStarredGames();

        // Update both game lists
        updateStar(directory);

        renderPinnedGames();

        return;
    }

    // Open game
    redirectGame(directory);

});

// ==========================================
// UPDATE STAR ICONS
// ==========================================

function updateStar(directory) {

    const isStarred = starredgames.includes(directory);

    const game = $("#" + CSS.escape(directory));

    game.each(function () {

        const star = $(this).find("img.star");

        star.attr({
            src: isStarred
                ? "/img/star-fill.svg"
                : "/img/star.svg",
            alt: isStarred ? "Unpin game" : "Pin game",
            title: isStarred ? "Unpin game" : "Pin game"
        });

        star.toggleClass("starred", isStarred);

    });

}

// ==========================================
// REDIRECT TO GAME
// ==========================================

function redirectGame(dir) {

    if (!dir) return;

    window.location.href =
        window.location.origin +
        "/" + encodeURIComponent(dir) +
        "/index.html";

}

// ==========================================
// SORTING
// ==========================================

function dynamicSort(property) {

    let sortOrder = 1;

    if (property[0] === "-") {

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

    const randomIndex = Math.floor(
        Math.random() * gamelist.length
    );

    redirectGame(gamelist[randomIndex].directory);

}

// ==========================================
// RECOMMENDED GAMES
// ==========================================

function recommendedGames() {

    viewrecommended = !viewrecommended;

    $("#recommend").text(
        viewrecommended
            ? "Click to view all games again!"
            : "Click to view recommended games!"
    );

    filterGames();

}

// ==========================================
// INITIALIZATION
// ==========================================

// No waiting for document.readyState === "complete".
// Start as soon as the DOM is ready.

$(function () {

    initializeGames();

});
						   
