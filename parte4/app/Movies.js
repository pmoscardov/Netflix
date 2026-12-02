/**
 * Movies.js
 * MODELO y VISTAS de las películas (patrón MVC, Tema 2.2).
 *
 * - Catálogo local de demostración: la app funciona sin conexión.
 * - Búsqueda opcional en TMDb reutilizando la lógica de las partes 2 y 3
 *   (fetch + async/await + try/catch, Temas 3.1 y 3.1.2).
 */

// ===================== MODELO =====================

const catalogue = [
    { id: "local-1", title: "Interstellar", year: 2014, genre: "Ciencia ficción", runtime: 169, rating: 8.7,
      poster: "./files/interstellar.png", director: "Christopher Nolan",
      overview: "Un grupo de exploradores atraviesa un agujero de gusano en busca de un nuevo hogar para la humanidad." },
    { id: "local-2", title: "Jurassic Park", year: 1993, genre: "Aventura", runtime: 127, rating: 8.2,
      poster: "./files/jurassicpark.png", director: "Steven Spielberg",
      overview: "Un parque temático con dinosaurios clonados se descontrola durante la visita de un grupo de expertos." },
    { id: "local-3", title: "Superlópez", year: 2018, genre: "Comedia", runtime: 108, rating: 6.0,
      poster: "./files/superlopez.png", director: "Javier Ruiz Caldera",
      overview: "Un oficinista de Lleida con superpoderes intenta llevar una vida normal mientras salva el mundo." },
    { id: "local-4", title: "Origen", year: 2010, genre: "Ciencia ficción", runtime: 148, rating: 8.8,
      poster: "", director: "Christopher Nolan",
      overview: "Un ladrón que roba secretos a través de los sueños recibe el encargo de implantar una idea." },
    { id: "local-5", title: "Coco", year: 2017, genre: "Animación", runtime: 105, rating: 8.4,
      poster: "", director: "Lee Unkrich",
      overview: "Miguel sueña con ser músico y acaba en la Tierra de los Muertos buscando a su tatarabuelo." },
    { id: "local-6", title: "El viaje de Chihiro", year: 2001, genre: "Animación", runtime: 125, rating: 8.6,
      poster: "", director: "Hayao Miyazaki",
      overview: "Una niña queda atrapada en un mundo de espíritus y debe trabajar para liberar a sus padres." },
    { id: "local-7", title: "Parásitos", year: 2019, genre: "Drama", runtime: 132, rating: 8.5,
      poster: "", director: "Bong Joon-ho",
      overview: "Una familia sin recursos se infiltra poco a poco en la vida de una familia adinerada." },
    { id: "local-8", title: "Regreso al futuro", year: 1985, genre: "Aventura", runtime: 116, rating: 8.5,
      poster: "", director: "Robert Zemeckis",
      overview: "Marty McFly viaja accidentalmente a 1955 en un DeLorean y pone en peligro su propia existencia." }
];

let tmdbToken = "";        // solo en memoria, como en la parte 2
let tmdbMovies = {};       // películas de TMDb ya cargadas, por id
let searchResults = [];    // resultados que se están mostrando

const escapeText = (value) => String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Busca una película en el catálogo, en TMDb o en los favoritos guardados
const getMovie = (id) => {
    const local = catalogue.find(movie => movie.id === id);
    if (local) return local;
    if (tmdbMovies[id]) return tmdbMovies[id];
    return favState.movies[id];
};

const requestTMDb = async (path) => {
    const response = await fetch("https://api.themoviedb.org/3" + path, {
        headers: {
            accept: "application/json",
            Authorization: "Bearer " + tmdbToken
        }
    });

    if (response.status === 401 || response.status === 403) {
        tmdbToken = "";
        throw new Error("El token de TMDb no es válido.");
    }
    if (!response.ok) {
        throw new Error("TMDb ha devuelto un error (" + response.status + ").");
    }
    return response.json();
};

// Convierte una película de TMDb al formato de la app
const fromTMDb = (item) => {
    const movie = {
        id: "tmdb-" + item.id,
        tmdbId: item.id,
        title: item.title || "Sin título",
        year: item.release_date ? item.release_date.slice(0, 4) : "—",
        genre: item.genres && item.genres.length > 0 ? item.genres[0].name : "TMDb",
        runtime: item.runtime || "",
        rating: item.vote_average ? Math.round(item.vote_average * 10) / 10 : "",
        poster: item.poster_path ? "https://image.tmdb.org/t/p/w342" + item.poster_path : "",
        director: "",
        overview: item.overview || "Sin sinopsis disponible."
    };
    tmdbMovies[movie.id] = movie;
    return movie;
};

// Devuelve las películas que coinciden con la búsqueda
const searchMovies = async (query) => {
    const text = query.trim().toLowerCase();

    if (tmdbToken && text) {
        const data = await requestTMDb("/search/movie?language=es-ES&query=" + encodeURIComponent(text));
        return (data.results || []).slice(0, 20).map(fromTMDb);
    }

    return catalogue.filter(movie =>
        (movie.title + " " + movie.genre + " " + movie.year).toLowerCase().includes(text));
};

// Completa los datos de una película de TMDb (duración, género y director)
const loadMovieDetails = async (id) => {
    const movie = getMovie(id);
    if (!movie || !movie.tmdbId || !tmdbToken || movie.complete) return movie;

    const data = await requestTMDb("/movie/" + movie.tmdbId + "?language=es-ES&append_to_response=credits");
    const full = fromTMDb(data);
    const crew = data.credits ? data.credits.crew : [];
    const director = crew.find(person => person.job === "Director");
    full.director = director ? director.name : "";
    full.complete = true;
    return full;
};


// ===================== VISTAS =====================

// Póster: imagen o, si no tiene, un póster de color con el título
const posterView = (movie) => {
    if (movie.poster) {
        return `<img class="poster" src="${escapeText(movie.poster)}" alt="Póster de ${escapeText(movie.title)}"
                     onerror="this.src='./files/noimage.png'">`;
    }
    // Elegimos uno de los 6 colores definidos en SASS (.poster--color-1 ... -6)
    let sum = 0;
    for (let i = 0; i < movie.title.length; i++) {
        sum += movie.title.charCodeAt(i);
    }
    const color = (sum % 6) + 1;
    return `<div class="poster poster--generated poster--color-${color}">${escapeText(movie.title)}</div>`;
};

const heartIcon = `
    <svg class="heart" viewBox="0 0 24 24">
        <path d="M12 21s-7.5-4.6-9.3-9.4C1.5 8.3 3.6 5 7 5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.5 3.3 4.3 6.6C19.5 16.4 12 21 12 21z"/>
    </svg>`;

const favButtonView = (movie, withText) => {
    const saved = isFavorite(movie.id);
    const text = saved ? "En favoritos" : "Añadir a favoritos";
    return `
        <button class="fav-btn ${saved ? "is-saved" : ""}" type="button" data-fav="${escapeText(movie.id)}">
            ${heartIcon}${withText ? `<span>${text}</span>` : ""}
        </button>`;
};

const cardView = (movie) => `
    <article class="card" data-animate>
        <a class="card__link" href="#details" data-movie="${escapeText(movie.id)}"
           navigation-type="swipe" animation-type="zoom">
            ${posterView(movie)}
        </a>
        <div class="card__body">
            <h3 class="card__title">${escapeText(movie.title)}</h3>
            <p class="card__meta">${escapeText(movie.year)} · ${escapeText(movie.genre)}</p>
        </div>
        ${favButtonView(movie, false)}
    </article>`;

const resultsView = (movies) => movies.map(cardView).join("");

const detailView = (movie) => `
    <a class="link detail__back" href="#movies" navigation-type="swipe" animation-type="slide">← Volver a la búsqueda</a>
    <div class="detail__layout">
        <div class="detail__poster" data-animate>${posterView(movie)}</div>
        <div class="detail__info" data-animate>
            <p class="eyebrow">${escapeText(movie.genre)}</p>
            <h2>${escapeText(movie.title)}</h2>
            <ul class="facts">
                <li>${escapeText(movie.year)}</li>
                ${movie.runtime ? `<li>${escapeText(movie.runtime)} min</li>` : ""}
                ${movie.rating ? `<li class="facts__rating">★ ${escapeText(movie.rating)}</li>` : ""}
                ${movie.director ? `<li>Dirección: ${escapeText(movie.director)}</li>` : ""}
            </ul>
            <p class="detail__overview">${escapeText(movie.overview)}</p>
            <div class="detail__actions">
                ${favButtonView(movie, true)}
                <a class="btn btn--ghost" href="#profile" navigation-type="swipe" animation-type="rotate">Ver mis favoritos</a>
            </div>
        </div>
    </div>`;


// ===================== CONTROLADORES =====================

const searchContr = async (query) => {
    const grid = document.getElementById("movieGrid");
    const status = document.getElementById("searchStatus");
    status.textContent = tmdbToken ? "Buscando en TMDb..." : "";

    try {
        searchResults = await searchMovies(query);
        status.textContent = searchResults.length > 0
            ? searchResults.length + " películas"
            : "No se encontraron películas.";
    } catch (error) {
        searchResults = [];
        status.textContent = error.message;
        updateSourceLabel();
    }

    grid.innerHTML = resultsView(searchResults);
    animateEntrance(grid, "fade");
};

const detailContr = async (id) => {
    const view = document.getElementById("detailView");
    const movie = getMovie(id);
    if (!movie) return;

    view.innerHTML = detailView(movie);

    try {
        const full = await loadMovieDetails(id);
        if (full !== movie) view.innerHTML = detailView(full);
    } catch (error) {
        // Si falla TMDb nos quedamos con los datos básicos
    }
};

const updateSourceLabel = () => {
    document.getElementById("sourceLabel").textContent = tmdbToken
        ? "Conectado a TMDb"
        : "Catálogo de demostración";
};
