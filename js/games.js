
"use strict";

// ========================================
// SELENITE - GAME LOADER
// Versão corrigida e otimizada
// ========================================

var gamelist = [];
var starredgames = [];
var viewrecommended = 0;

// ========================================
// COOKIES
// ========================================

function getStarredGames() {
    try {
        let saved = typeof Cookies !== "undefined"
            ? Cookies.get("starred")
            : getCookie("starred");

        if (!saved) return [];

        const parsed = JSON.parse(saved);

        return Array.isArray(parsed) ? [...new Set(parsed)] : [];

    } catch (error) {
        console.error("[Selenite] Erro nos favoritos:", error);
        return [];
    }
}

function saveStarredGames() {
    const value = JSON.stringify(starredgames);

    if (typeof Cookies !== "undefined") {
        Cookies.set("starred", value, { expires: 365, path: "/" });
    } else {
        document.cookie =
            "starred=" + encodeURIComponent(value) +
            "; max-age=31536000; path=/; SameSite=Lax";
    }
}

// ========================================
// CARREGAMENTO DO CATÁLOGO
// ========================================

$(function () {

    $("#message").text("Loading games...");

    $.getJSON("/games.json")

        .done(function (data) {

            if (!Array.isArray(data)) {
                throw new Error("games.json não contém uma lista válida.");
            }

            const validGames = data.filter(function (game) {
                return (
                    game &&
                    typeof game.name === "string" &&
                    typeof game.directory === "string" &&
                    typeof game.image === "string"
                );
            });

            if (!validGames.length) {
                throw new Error("Nenhum jogo válido encontrado.");
            }

            loadGames(validGames);

            console.log(
                "[Selenite] " + validGames.length + " jogos carregados."
            );

        })

        .fail(function (xhr, status, error) {

            console.error(
                "[Selenite] Falha ao carregar games.json:",
                status,
                error
            );

            $("#message").text(
                "Não foi possível carregar os jogos. Verifique games.json."
            );

        });

});

// ========================================
// RENDERIZAÇÃO DOS JOGOS
// ========================================

function loadGames(data) {

    starredgames = getStarredGames();

    gamelist = data.slice().sort(dynamicSort("name"));

    const $games = $("#games");
    const $pinned = $("#pinned");

    if (!$games.length) {
        console.error("[Selenite] Elemento #games não encontrado.");
        return;
    }

    $("#gamesearch").prop({
        placeholder:
            "Click here to search through our " +
            gamelist.length +
            " games!"
    });

    $games.find(".game").remove();
    $pinned.empty();

    gamelist.forEach(function (game) {

        const isStarred = starredgames.includes(game.directory);

        const $element = $("<div>")
            .addClass("game")
            .attr({
                id: game.directory,
                recommended: game.recommended || ""
            })
            .data("recommended", game.recommended);

        $("<img>")
            .attr({
                src: "/" + game.directory + "/" + game.image,
                alt: game.name + " logo",
                loading: "lazy",
                decoding: "async"
            })
            .appendTo($element);

        $("<h1>")
            .text(game.name)
            .appendTo($element);

        $("<img>")
            .attr({
                src: isStarred
                    ? "/img/star-fill.svg"
                    : "/img/star.svg",
                alt: "star",
                class: isStarred ? "star is-starred" : "star"
            })
            .appendTo($element);

        $games.append($element);

        if (isStarred) {
            $pinned.append($element.clone());
        }

    });

    $("#games #message").remove();

    $("#pinnedmessage").toggle(
        $pinned.children(".game").length === 0
    );

    // Restaurar pesquisa
    filterGames($("#gamesearch").val() || "");

    // Evitar eventos duplicados
    $(document).off("click.seleniteGames", "#games .game, #pinned .game");

    $(document).on(
        "click.seleniteGames",
        "#games .game, #pinned .game",
        function (event) {

            const directory = $(this).attr("id");

            if ($(event.target).hasClass("star")) {

                toggleStarred(directory);

            } else {

                redirectGame(directory);

            }

        }
    );

}

// ========================================
// FAVORITOS / PINNED GAMES
// ========================================

function toggleStarred(directory) {

    const index = starredgames.indexOf(directory);

    if (index === -1) {
        starredgames.push(directory);
    } else {
        starredgames.splice(index, 1);
    }

    saveStarredGames();

    // Atualizar ícones
    const isStarred = starredgames.includes(directory);

    $("#" + CSS.escape(directory) + " img.star").each(function () {

        $(this)
            .attr(
                "src",
                isStarred
                    ? "/img/star-fill.svg"
                    : "/img/star.svg"
            )
            .toggleClass("is-starred", isStarred);

    });

    // Reconstruir lista de fixados
    renderPinnedGames();

}

function renderPinnedGames() {

    const $pinned = $("#pinned");

    $pinned.empty();

    starredgames.forEach(function (directory) {

        const $game = $("#" + CSS.escape(directory)).first();

        if ($game.length) {
            $pinned.append($game.clone());
        }

    });

    $("#pinnedmessage").toggle(
        $pinned.children(".game").length === 0
    );

}

// ========================================
// PESQUISA
// ========================================

function filterGames(query) {

    const txt = String(query || "").trim().toUpperCase();

    $("#games .suggest").toggle(!txt);

    $("#games .game").each(function () {

        const name = $(this).text().toUpperCase();
        const directory = String($(this).attr("id") || "").toUpperCase();

        $(this).toggle(
            name.includes(txt) || directory.includes(txt)
        );

    });

}

// ========================================
// REDIRECIONAMENTO
// ========================================

function redirectGame(directory) {

    if (!directory) return;

    const game = gamelist.find(function (item) {
        return item.directory === directory;
    });

    if (!game) {
        console.error("[Selenite] Jogo não encontrado:", directory);
        return;
    }

    window.location.href =
        window.location.origin +
        "/" +
        encodeURIComponent(directory) +
        "/index.html";

}

// ========================================
// ORDENAÇÃO
// ========================================

function dynamicSort(property) {

    return function (a, b) {

        return String(a[property] || "").localeCompare(
            String(b[property] || "")
        );

    };

}

// ========================================
// JOGO ALEATÓRIO
// ========================================

function selectRandomGame() {

    if (!gamelist.length) {
        console.warn("[Selenite] Nenhum jogo disponível.");
        return;
    }

    const index = Math.floor(Math.random() * gamelist.length);

    redirectGame(gamelist[index].directory);

}

// ========================================
// JOGOS RECOMENDADOS
// ========================================

function recommendedGames() {

    if (!gamelist.length) return;

    if (viewrecommended === 0) {

        $("#games .game").each(function () {

            const recommended =
                $(this).attr("recommended");

            $(this).toggle(
                recommended === "1" ||
                recommended === "true"
            );

        });

        $("#recommend").text(
            "Click to view all games again!"
        );

        viewrecommended = 1;

    } else {

        filterGames($("#gamesearch").val() || "");

        $("#recommend").text(
            "Click to view recommended games!"
        );

        viewrecommended = 0;

    }

					   }
			
