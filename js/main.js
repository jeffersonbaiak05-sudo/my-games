
"use strict";

// ==========================================
// RECREIO DIGITAL - MAIN.JS
// Baseado no projeto Selenite
// ==========================================

var interval;

// ==========================================
// VERIFICAÇÃO DE LINKS
// ==========================================

function check() {

  const panicMode = document.getElementById("panicmode");

  if (panicMode && typeof panicurl !== "undefined") {
    panicMode.href = panicurl;
  }

  const mini = document.querySelector(".seleniteminified");

  if (mini && typeof $ !== "undefined") {

    $.get(
      "https://raw.githubusercontent.com/skysthelimitt/selenite-optimized/main/build/bookmark.txt",
      function (data) {
        mini.href = data;
      }
    );

    const carAxle = document.querySelector(".caraxle");

    if (carAxle) {

      $.get(
        "https://raw.githubusercontent.com/car-axle-client/car-axle-client/main/dist/build.js",
        function (data) {
          carAxle.href = "javascript:" + encodeURI(data);
        }
      );

    }

  }

}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

  // Configuração de anúncios antigos

  document.querySelectorAll("#adcontainer").forEach(function (ad) {

    if (
      Math.random() < 0.5 ||
      localStorage.getItem("selenite.adblock") === "true"
    ) {
      ad.innerHTML = "";
    }

  });

  // Migração de temas antigos

  if (localStorage.getItem("theme")) {

    localStorage.setItem(
      "selenite.theme",
      localStorage.getItem("theme")
    );

    localStorage.removeItem("theme");

  }

  // Aplicar tema

  document.body.setAttribute(
    "theme",
    localStorage.getItem("selenite.theme") || "main"
  );

  // Configurações

  const iconSetting = document.querySelector("input#discordIcon");
  const blockClose = document.querySelector("input#blockClose");
  const tabDisguise = document.querySelector("input#tabDisguise");

  // Configuração do WidgetBot

  if (iconSetting) {

    iconSetting.checked =
      localStorage.getItem("selenite.discordIcon") === "true";

    iconSetting.addEventListener("change", function () {

      localStorage.setItem(
        "selenite.discordIcon",
        iconSetting.checked
      );

      const widget = document.querySelector("widgetbot-crate");

      if (widget) {

        widget.style.display =
          iconSetting.checked ? "none" : "";

      }

    });

  }

  // Configuração de fechamento

  if (blockClose) {

    blockClose.checked =
      localStorage.getItem("selenite.blockClose") === "true";

    blockClose.addEventListener("change", function () {

      localStorage.setItem(
        "selenite.blockClose",
        blockClose.checked
      );

    });

  }

  // Compatibilidade com configurações antigas

  if (tabDisguise) {

    tabDisguise.checked =
      localStorage.getItem("selenite.tabDisguise") === "true";

    tabDisguise.addEventListener("change", function () {

      localStorage.setItem(
        "selenite.tabDisguise",
        tabDisguise.checked
      );

    });

  }

  // Visibilidade do WidgetBot

  const widget = document.querySelector("widgetbot-crate");

  if (
    widget &&
    localStorage.getItem("selenite.discordIcon") === "true"
  ) {
    widget.style.display = "none";
  }

  // Abrir página em uma nova aba

  const openBlank = document.getElementById("blank");

  if (openBlank) {

    openBlank.addEventListener("click", function (event) {

      event.preventDefault();

      window.open(
        "/index.html",
        "_blank",
        "noopener,noreferrer"
      );

    });

  }

  // Inicializar janela de boas-vindas

  checkAlert();

  // Verificar links

  check();

});

// ==========================================
// JANELA DE BOAS-VINDAS
// ==========================================

async function checkAlert() {

  const dialog = document.querySelector(".dialog-width");

  if (!dialog || getCookie("supportalert")) return;

  if (!window.customElements) return;

  let timer;

  try {

    await Promise.race([

      customElements.whenDefined("sl-dialog"),

      new Promise((_, reject) => {

        timer = setTimeout(
          () => reject(new Error("Timeout")),
          5000
        );

      })

    ]);

    if (typeof dialog.show !== "function") return;

    const closeButton = dialog.querySelector(
      'sl-button[slot="footer"]'
    );

    if (closeButton) {

      closeButton.addEventListener("click", function () {

        dialog.hide();

      }, { once: true });

    }

    dialog.show();

    setCookie("supportalert", "true", 60);

  } catch (error) {

    console.warn(
      "[Recreio Digital] Janela de boas-vindas indisponível.",
      error
    );

  } finally {

    clearTimeout(timer);

  }

}

// ==========================================
// SISTEMA DE COOKIES
// ==========================================

function getCookie(name) {

  try {

    const cookie = document.cookie
      .split("; ")
      .find(item => item.startsWith(name + "="));

    if (!cookie) return null;

    return decodeURIComponent(
      cookie.substring(name.length + 1)
    );

  } catch (error) {

    console.warn(
      "[Recreio Digital] Erro ao ler cookie:",
      error
    );

    return null;

  }

}

function setCookie(name, value, days) {

  try {

    const date = new Date();

    date.setTime(
      date.getTime() + days * 24 * 60 * 60 * 1000
    );

    document.cookie =
      name + "=" + encodeURIComponent(value) +
      "; expires=" + date.toUTCString() +
      "; path=/; SameSite=Lax";

  } catch (error) {

    console.warn(
      "[Recreio Digital] Erro ao salvar cookie:",
      error
    );

  }

}

// ==========================================
// CONFIGURAÇÃO DE URL
// ==========================================

function setPanicMode() {

  const panicInput = document.getElementById("panic");

  if (!panicInput) return;

  let url = panicInput.value.trim();

  if (!url) return;

  if (!/^https?:\/\//i.test(url)) {
    url = "https://" + url;
  }

  try {

    const parsedURL = new URL(url);

    if (
      parsedURL.protocol !== "https:" &&
      parsedURL.protocol !== "http:"
    ) {
      throw new Error("Protocolo inválido");
    }

    document.cookie =
      "panicurl=" + encodeURIComponent(parsedURL.href) +
      "; path=/; SameSite=Lax";

  } catch (error) {

    alert("Digite um endereço válido.");

  }

}

// ==========================================
// ÁREA DE TRANSFERÊNCIA
// ==========================================

async function copyToClipboard(text) {

  try {

    await navigator.clipboard.writeText(text);

    alert("Texto copiado com sucesso!");

  } catch (error) {

    console.warn(
      "[Recreio Digital] Erro ao copiar:",
      error
    );

    alert("Não foi possível copiar o texto.");

  }

}

// ==========================================
// SISTEMA DE TEMAS
// ==========================================

function setTheme(theme) {

  if (!theme) return;

  localStorage.setItem("selenite.theme", theme);

  document.body.setAttribute("theme", theme);

  if (theme !== "custom") {

    const customMenu = document.getElementById("customMenu");

    if (customMenu) {
      customMenu.style.display = "none";
    }

    document.body.style.cssText = "";

  }

}

// ==========================================
// SISTEMA DE SENHA
// ==========================================

function setPassword() {

  const pass = document.getElementById("pass");

  if (!pass || typeof enc === "undefined") return;

  localStorage.setItem(
    "selenite.password",
    enc.encode(pass.value)
  );

}

// ==========================================
// REMOVER SENHA
// ==========================================

function delPassword() {

  location.hash = "";

  localStorage.removeItem("selenite.passwordAtt");
  localStorage.removeItem("selenite.password");

}
