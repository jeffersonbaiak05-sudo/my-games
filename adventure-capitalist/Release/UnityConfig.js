
"use strict";

function CompatibilityCheck() {
    try {
        const canvas = document.createElement("canvas");

        const gl =
            canvas.getContext("webgl") ||
            canvas.getContext("experimental-webgl");

        if (!gl) {
            alert("Seu navegador não oferece suporte ao WebGL.");
            return false;
        }

        console.info("[Recreio Digital] WebGL disponível.");
        return true;

    } catch (error) {
        console.error("[Recreio Digital]", error);
        return false;
    }
}

CompatibilityCheck();

var didShowErrorMessage = false;

if (typeof window.onerror !== "function") {
    window.onerror = function UnityErrorHandler(err, url, line) {
        const message = String(err);

        console.error("[Unity]", message, url, line);

        if (didShowErrorMessage) return;
        if (message.includes("UnknownError")) return;

        didShowErrorMessage = true;

        if (
            message.includes("Invalid array buffer length") ||
            message.includes("Runtime.dynamicAlloc") ||
            message.includes("Out of memory")
        ) {
            alert("Memória insuficiente para executar o jogo.");
            return;
        }

        if (message.includes("DISABLE_EXCEPTION_CATCHING")) {
            alert("Ocorreu um erro interno no jogo.");
            return;
        }

        alert("Não foi possível executar o jogo.\n\n" + message);
    };
}

function SetFullscreen(fullscreen) {
    if (typeof JSEvents === "undefined") {
        console.log("O jogo ainda está carregando.");
        return;
    }

    var original = JSEvents.canPerformEventHandlerRequests;

    try {
        JSEvents.canPerformEventHandlerRequests = function () {
            return 1;
        };

        Module.cwrap(
            "SetFullscreen",
            "void",
            ["number"]
        )(fullscreen);

    } finally {
        JSEvents.canPerformEventHandlerRequests = original;
    }
}
