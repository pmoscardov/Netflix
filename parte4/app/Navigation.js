/**
 * Navigation.js
 * Este archivo gestiona la navegación entre las secciones de la aplicación.
 *
 * La app es una SPA: todas las secciones (<section>) están ya en el HTML y
 * cada una es una diapositiva (swiper-slide) de Swiper. La navegación se
 * hace con etiquetas <a> y tres atributos:
 *
 *   href             → destino: "#home", "#movies", "#details", "#profile"
 *                      o el id de una ventana modal ("#modal-help", ...).
 *   navigation-type  → "swipe": desliza Swiper hasta la sección.
 *                      "modal": abre la ventana modal indicada en href.
 *   animation-type   → animación de entrada con AnimeJS:
 *                      "fade", "slide", "zoom", "rotate" o "none".
 *
 * También se navega deslizando (dedo o ratón), con los puntos de
 * paginación y con los botones atrás/adelante del navegador (location.hash).
 */

const SECTIONS = ["home", "movies", "details", "profile"];

// Animación que se usa al llegar a cada sección deslizando con el dedo
const DEFAULT_ANIMATION = { home: "fade", movies: "slide", details: "zoom", profile: "rotate" };

let swiper = null;
let nextAnimation = "";     // animación pedida por el enlace pulsado
let openModalId = "";       // ventana modal abierta ("" si no hay ninguna)
let toastTimer = null;


// ===================== ANIMACIONES (AnimeJS) =====================

// Entrada escalonada de los elementos [data-animate] de un contenedor.
// Se usa una línea de tiempo (timeline): cada elemento empieza 420 ms
// antes de que acabe el anterior (offset "-=420").
const animateEntrance = (container, type, direction = 1) => {
    const elements = container.querySelectorAll("[data-animate]");
    if (elements.length === 0 || type === "none") return;

    let from;
    switch (type) {
        case "slide":
            from = { opacity: [0, 1], translateX: [60 * direction, 0] };
            break;
        case "zoom":
            from = { opacity: [0, 1], scale: [0.85, 1] };
            break;
        case "rotate":
            from = { opacity: [0, 1], rotate: [-6, 0], translateY: [40, 0] };
            break;
        default: // "fade"
            from = { opacity: [0, 1], translateY: [20, 0] };
    }

    const timeline = anime.timeline({ easing: "easeOutCubic", duration: 500 });
    elements.forEach((element, i) => {
        timeline.add({ targets: element, ...from }, i === 0 ? 0 : "-=420");
    });
};

// Corazón SVG: late y lanza partículas al guardar un favorito
const heartAnimation = (button, saved) => {
    const heart = button.querySelector(".heart");
    anime({
        targets: heart,
        scale: saved ? [1, 1.45, 1] : [1, 0.7, 1],
        duration: 520,
        easing: "easeOutElastic(1, .5)"
    });
    if (!saved) return;

    // Las partículas se crean dentro del propio botón y salen desde su centro
    for (let i = 0; i < 8; i++) {
        const dot = document.createElement("span");
        dot.className = "particle";
        button.appendChild(dot);

        const angle = (Math.PI * 2 * i) / 8;
        anime({
            targets: dot,
            translateX: Math.cos(angle) * 34,
            translateY: Math.sin(angle) * 34,
            scale: [1, 0],
            opacity: [1, 0],
            duration: 650,
            easing: "easeOutExpo",
            complete: () => dot.remove()      // callback al terminar
        });
    }
};

// Contador del menú: rebota cuando cambia
const updateBadge = () => {
    const badge = document.getElementById("favCount");
    const total = favState.pending.length + favState.watched.length;
    if (badge.textContent !== String(total)) {
        badge.textContent = total;
        anime({ targets: badge, scale: [1, 1.5, 1], duration: 450, easing: "easeOutQuad" });
    }
    badge.style.visibility = total === 0 ? "hidden" : "visible";
};

const showToast = (message) => {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
};


// ===================== VENTANAS MODALES =====================

const openModal = (id, type) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    if (openModalId) closeModal(true);

    openModalId = id;
    modal.classList.add("is-open");      // el fondo aparece con una transición CSS

    const dialog = modal.querySelector(".modal__dialog");
    dialog.dataset.animation = type;
    if (type === "slide") {
        anime({ targets: dialog, translateY: ["100%", "0%"], opacity: [0, 1], duration: 480, easing: "easeOutBack" });
    } else {
        anime({ targets: dialog, scale: [0.7, 1], opacity: [0, 1], duration: 480, easing: "easeOutBack" });
    }

    const input = dialog.querySelector("input");
    if (input) input.focus();
};

const closeModal = (instant) => {
    if (!openModalId) return;
    const modal = document.getElementById(openModalId);
    const dialog = modal.querySelector(".modal__dialog");
    openModalId = "";

    if (instant) {
        modal.classList.remove("is-open");
        return;
    }

    // Animación de salida y, al terminar (callback complete), se oculta
    const to = dialog.dataset.animation === "slide"
        ? { translateY: "100%", opacity: 0 }
        : { scale: 0.8, opacity: 0 };

    anime({
        targets: dialog,
        ...to,
        duration: 260,
        easing: "easeInQuad",
        complete: () => modal.classList.remove("is-open")
    });
};


// ===================== NAVEGACIÓN ENTRE SECCIONES =====================

const goTo = (id, animationType) => {
    const index = SECTIONS.indexOf(id);
    if (index < 0) return;

    if (swiper.activeIndex === index) {
        sectionShown(id, animationType, 1);      // ya estamos: solo reanimar
    } else {
        nextAnimation = animationType;
        swiper.slideTo(index);                   // dispara el evento slideChange
    }
};

// Se ejecuta cada vez que cambia la sección visible
const sectionShown = (id, animationType, direction) => {
    const section = document.getElementById(id);
    section.scrollTop = 0;

    document.querySelectorAll(".tabs__link").forEach(link => {
        link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
    });

    if (location.hash !== "#" + id) location.hash = id;
    resetAnchorScroll();
    animateEntrance(section, animationType, direction);
};


// Al cambiar location.hash el navegador salta al ancla (#details...) y
// desplaza el contenedor de Swiper. Lo dejamos siempre en 0, porque el
// movimiento entre secciones ya lo hace Swiper con transform.
const resetAnchorScroll = () => {
    document.getElementById("app").scrollLeft = 0;
    document.getElementById("app").scrollTop = 0;
};


// ===================== EVENTOS (delegación, Tema 2.2) =====================

document.addEventListener("click", ev => {
    const target = ev.target;

    // Enlaces con navigation-type
    if (target.matches("a[navigation-type]")) {
        ev.preventDefault();
        const destination = target.getAttribute("href").slice(1);
        const navigationType = target.getAttribute("navigation-type");
        const animationType = target.getAttribute("animation-type") || "fade";

        if (target.dataset.movie) detailContr(target.dataset.movie);
        if (target.matches(".close-modal")) closeModal(true);

        if (navigationType === "modal") {
            openModal(destination, animationType);
        } else {
            goTo(destination, animationType);
        }
    }
    // Cerrar ventana modal (botón × o clic en el fondo oscuro)
    else if (target.matches(".close-modal") || target.matches(".modal__backdrop")) {
        closeModal(false);
    }
    // Botones ↑ ↓ ⇄ de la lista de favoritos
    else if (target.matches(".move-up, .move-down, .move-swap")) {
        favToolContr(target);
    }
    // Añadir / quitar de favoritos
    else if (target.matches("[data-fav]")) {
        const id = target.dataset.fav;
        const saved = toggleFavorite(id);
        const title = getMovie(id) ? getMovie(id).title : "";
        showToast(saved ? "«" + title + "» añadida a Por ver" : "«" + title + "» quitada de favoritos");

        if (!target.matches(".remove-fav")) heartAnimation(target, saved);
        refreshFavButtons();
        renderFavorites();
    }
    // Vaciar las dos listas (botón de la ventana de confirmación)
    else if (target.matches("#confirmClear")) {
        clearFavorites();
        renderFavorites();
        refreshFavButtons();
        closeModal(false);
        showToast("Listas vaciadas");
    }
    // Volver al catálogo local
    else if (target.matches("#tmdbOff")) {
        tmdbToken = "";
        updateSourceLabel();
        closeModal(false);
        searchContr(document.getElementById("searchInput").value);
    }
});

// Actualiza los corazones de las tarjetas y de la ficha de detalles
const refreshFavButtons = () => {
    document.querySelectorAll(".fav-btn").forEach(button => {
        const saved = isFavorite(button.dataset.fav);
        button.classList.toggle("is-saved", saved);
        const text = button.querySelector("span");
        if (text) text.textContent = saved ? "En favoritos" : "Añadir a favoritos";
    });
};

document.addEventListener("submit", ev => {
    ev.preventDefault();

    if (ev.target.matches("#searchForm")) {
        searchContr(document.getElementById("searchInput").value);
    } else if (ev.target.matches("#tmdbForm")) {
        const input = document.getElementById("tmdbToken");
        tmdbToken = input.value.trim();
        input.value = "";
        updateSourceLabel();
        closeModal(false);
        showToast(tmdbToken ? "Token guardado. Busca un título." : "Usando el catálogo local");
    }
});

// Con el catálogo local se filtra mientras se escribe
document.addEventListener("input", ev => {
    if (ev.target.matches("#searchInput") && !tmdbToken) {
        searchContr(ev.target.value);
    }
});

document.addEventListener("keydown", ev => {
    if (ev.key === "Escape") closeModal(false);
});

// Botones atrás / adelante del navegador
window.addEventListener("hashchange", () => {
    resetAnchorScroll();
    const id = location.hash.slice(1);
    if (SECTIONS.includes(id) && SECTIONS.indexOf(id) !== swiper.activeIndex) {
        goTo(id, DEFAULT_ANIMATION[id]);
    }
});


// ===================== INICIALIZACIÓN =====================

document.addEventListener("DOMContentLoaded", () => {

    // Swiper (Tema 3.3): contenedor .swiper, .swiper-wrapper y .swiper-slide
    swiper = new Swiper(".swiper", {
        speed: 550,
        grabCursor: true,
        pagination: {
            el: ".swiper-pagination",
            clickable: true
        },
        on: {
            slideChange: function () {
                const id = SECTIONS[this.activeIndex];
                const direction = this.activeIndex > this.previousIndex ? 1 : -1;
                const animation = nextAnimation || DEFAULT_ANIMATION[id];
                nextAnimation = "";
                sectionShown(id, animation, direction);
            }
        }
    });

    renderFavorites();
    initDragAndDrop();
    updateBadge();
    searchContr("");

    // Si la URL trae una sección (#profile, ...), empezamos en ella
    resetAnchorScroll();
    const start = location.hash.slice(1);
    if (SECTIONS.includes(start) && start !== "home") {
        swiper.slideTo(SECTIONS.indexOf(start), 0);
    } else {
        sectionShown("home", "fade", 1);
    }
});
