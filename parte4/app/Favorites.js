/**
 * Favorites.js
 * Lista de favoritos con dos categorías: "Por ver" y "Vistas".
 *
 * - Modelo guardado en localStorage con JSON (Tema 2.2).
 * - Drag & drop con Interact.js (Tema 3.3): draggable + dropzones.
 *   · Soltar sobre otra tarjeta → se coloca en su lugar (reordenar).
 *   · Soltar en el hueco de una lista → se añade al final (cambiar de lista).
 * - Botones ↑ ↓ ⇄ como alternativa al arrastre.
 */

// ===================== MODELO =====================

const FAV_KEY = "mln_favorites_v4";
const LIST_NAMES = { pending: "Por ver", watched: "Vistas" };

const readFavorites = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(FAV_KEY));
        if (saved && Array.isArray(saved.pending) && Array.isArray(saved.watched)) {
            return { pending: saved.pending, watched: saved.watched, movies: saved.movies || {} };
        }
    } catch (error) {
        // Si el JSON está dañado empezamos con las listas vacías
    }
    return { pending: [], watched: [], movies: {} };
};

let favState = readFavorites();

const saveFavorites = () => {
    localStorage.setItem(FAV_KEY, JSON.stringify(favState));
    updateBadge();
};

// Devuelve "pending", "watched" o null
const listOf = (id) => {
    if (favState.pending.includes(id)) return "pending";
    if (favState.watched.includes(id)) return "watched";
    return null;
};

const isFavorite = (id) => listOf(id) !== null;

// Añade la película a "Por ver" o la quita de la lista donde esté.
// Devuelve true si se ha añadido.
const toggleFavorite = (id) => {
    const list = listOf(id);

    if (list) {
        favState[list] = favState[list].filter(item => item !== id);
        delete favState.movies[id];
        saveFavorites();
        return false;
    }

    favState.pending.unshift(id);
    // Las películas de TMDb se guardan enteras para verlas aunque se recargue
    if (!id.startsWith("local-")) favState.movies[id] = getMovie(id);
    saveFavorites();
    return true;
};

// Mueve una película a otra posición (y/o a otra lista)
const moveFavorite = (id, toList, toIndex) => {
    const fromList = listOf(id);
    if (!fromList) return;

    const fromIndex = favState[fromList].indexOf(id);
    favState[fromList].splice(fromIndex, 1);

    // Si baja dentro de la misma lista, al quitarla las demás suben un puesto
    if (fromList === toList && toIndex > fromIndex) toIndex = toIndex - 1;
    if (toIndex < 0) toIndex = 0;
    if (toIndex > favState[toList].length) toIndex = favState[toList].length;

    favState[toList].splice(toIndex, 0, id);
    saveFavorites();
};

const clearFavorites = () => {
    favState = { pending: [], watched: [], movies: {} };
    saveFavorites();
};


// ===================== VISTAS =====================

const favItemView = (id, list, index) => {
    const movie = getMovie(id);
    if (!movie) return "";
    const other = list === "pending" ? "watched" : "pending";
    const last = favState[list].length - 1;

    return `
        <li class="fav-item swiper-no-swiping" data-id="${escapeText(id)}" data-list="${list}">
            <span class="fav-item__grip">⋮⋮</span>
            ${posterView(movie)}
            <div>
                <a class="fav-item__title" href="#details" data-movie="${escapeText(id)}"
                   navigation-type="swipe" animation-type="zoom">${escapeText(movie.title)}</a>
                <span class="fav-item__meta">${escapeText(movie.year)} · ${escapeText(movie.genre)}</span>
            </div>
            <div class="fav-item__tools">
                <button type="button" class="move-up" ${index === 0 ? "disabled" : ""}>↑</button>
                <button type="button" class="move-down" ${index === last ? "disabled" : ""}>↓</button>
                <button type="button" class="move-swap">⇄</button>
                <button type="button" class="remove-fav" data-fav="${escapeText(id)}">×</button>
            </div>
        </li>`;
};

const favListView = (list) => {
    if (favState[list].length === 0) {
        return `<li class="dropzone__empty">Arrastra aquí una película</li>`;
    }
    return favState[list].map((id, index) => favItemView(id, list, index)).join("");
};


// ===================== CONTROLADORES =====================

const renderFavorites = (movedId) => {
    document.getElementById("list-pending").innerHTML = favListView("pending");
    document.getElementById("list-watched").innerHTML = favListView("watched");
    document.getElementById("countPending").textContent = favState.pending.length;
    document.getElementById("countWatched").textContent = favState.watched.length;

    // Pequeña animación de la tarjeta que acaba de moverse (AnimeJS)
    if (movedId) {
        const moved = document.querySelector('.fav-item[data-id="' + movedId + '"]');
        if (moved) {
            anime({
                targets: moved,
                scale: [0.9, 1],
                backgroundColor: ["#5a1d24", "#20253a"],
                duration: 700,
                easing: "easeOutElastic(1, .6)"
            });
        }
    }
};

// Botones ↑ ↓ ⇄ (se llama desde el controlador de clics de Navigation.js)
const favToolContr = (button) => {
    const item = button.parentElement.parentElement;   // <li class="fav-item">
    const id = item.dataset.id;
    const list = item.dataset.list;
    const index = favState[list].indexOf(id);

    if (button.matches(".move-up")) {
        moveFavorite(id, list, index - 1);
    } else if (button.matches(".move-down")) {
        moveFavorite(id, list, index + 2);
    } else if (button.matches(".move-swap")) {
        const other = list === "pending" ? "watched" : "pending";
        moveFavorite(id, other, 0);
        showToast("«" + getMovie(id).title + "» movida a " + LIST_NAMES[other]);
    }
    renderFavorites(id);
};


// ===================== DRAG & DROP (Interact.js) =====================

// Tema 3.3: para arrastrar varios elementos, cada uno guarda su propia
// posición acumulada en un objeto de una clase con atributos.
class DragPosition {
    constructor() {
        this.x = 0;
        this.y = 0;
    }

    move(dx, dy) {
        this.x = this.x + dx;
        this.y = this.y + dy;
    }
}

let dragPositions = {};   // una DragPosition por cada tarjeta, por id

const initDragAndDrop = () => {

    // 1) Las tarjetas de favoritos se pueden arrastrar
    interact(".fav-item").draggable({
        listeners: {
            start(ev) {
                ev.target.classList.add("is-dragging");
                dragPositions[ev.target.dataset.id] = new DragPosition();
            },
            move(ev) {
                const pos = dragPositions[ev.target.dataset.id];
                pos.move(ev.dx, ev.dy);     // sumamos los deltas al acumulado
                ev.target.style.transform = "translate(" + pos.x + "px, " + pos.y + "px)";
            },
            end(ev) {
                ev.target.classList.remove("is-dragging");
                // Si no se ha soltado en ninguna zona, vuelve a su sitio con animación
                if (!ev.dropzone) {
                    anime({
                        targets: ev.target,
                        translateX: 0,
                        translateY: 0,
                        duration: 450,
                        easing: "easeOutElastic(1, .7)"
                    });
                }
            }
        }
    });

    // 2) Cada tarjeta es también una zona de destino: soltar encima = ponerse en su lugar
    interact(".fav-item").dropzone({
        accept: ".fav-item",
        ondragenter(ev) {
            ev.target.classList.add("drop-target");
        },
        ondragleave(ev) {
            ev.target.classList.remove("drop-target");
        },
        ondrop(ev) {
            const draggedId = ev.relatedTarget.dataset.id;
            const targetId = ev.target.dataset.id;
            const toList = ev.target.dataset.list;
            if (draggedId === targetId) return;

            const fromList = listOf(draggedId);
            moveFavorite(draggedId, toList, favState[toList].indexOf(targetId));
            renderFavorites(draggedId);
            if (fromList !== toList) showToast("«" + getMovie(draggedId).title + "» movida a " + LIST_NAMES[toList]);
        }
    });

    // 3) Las dos listas son zonas de destino: soltar en el hueco = al final de la lista
    interact(".dropzone").dropzone({
        accept: ".fav-item",
        ondragenter(ev) {
            ev.target.classList.add("is-over");
        },
        ondragleave(ev) {
            ev.target.classList.remove("is-over");
        },
        ondrop(ev) {
            ev.target.classList.remove("is-over");
            const draggedId = ev.relatedTarget.dataset.id;
            const toList = ev.target.dataset.list;
            const fromList = listOf(draggedId);

            moveFavorite(draggedId, toList, favState[toList].length);
            renderFavorites(draggedId);
            if (fromList !== toList) showToast("«" + getMovie(draggedId).title + "» movida a " + LIST_NAMES[toList]);
        }
    });
};
