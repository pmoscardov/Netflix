
let tmdbResults = [];
let tmdbToken = "";

const requestTMDb = async (path) => {
    if (!tmdbToken) {
        tmdbToken = (prompt("Introduce tu token de TMDb:") || "").trim();
    }

    if (!tmdbToken) {
        throw new Error("Necesitas un token de TMDb.");
    }

    const response = await fetch("https://api.themoviedb.org/3" + path, {
        headers: {
            accept: "application/json",
            Authorization: "Bearer " + tmdbToken
        }
    });

    if (response.status === 401 || response.status === 403) {
        tmdbToken = "";
    }
    if (!response.ok) {
        throw new Error("TMDb ha devuelto un error (" + response.status + ").");
    }

    return response.json();
};

const escapeText = (value) => String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");


// VIEWS

const searchView = (message = "") => {
    return `
        <h2>Buscar películas en TMDb</h2>

        <input id="tmdb-query" type="text"
               placeholder="Título de la película">

        <button class="search">Buscar</button>
        <button class="index">Back</button>

        <p>${escapeText(message)}</p>
    `;
};


const resultsView = (results) => {
    if (results.length === 0) {
        return searchView("No se encontraron películas.");
    }

    let view = `
        <h2>Resultados de búsqueda</h2>
        <button class="tmdb-open">Otra búsqueda</button>
        <button class="index">Back</button>
    `;

    let i = 0;

    while (i < results.length) {
        let movie = results[i];

        let poster = movie.poster_path
            ? "https://image.tmdb.org/t/p/w342" + movie.poster_path
            : "files/noimage.png";

        view += `
            <div class="movie">
                <div class="movie-img">
                    <img src="${escapeText(poster)}"
                         onerror="this.src='files/noimage.png'">
                </div>

                <div class="title">
                    ${escapeText(movie.title)}
                </div>

                <p>Estreno:
                    ${escapeText(movie.release_date || "Sin fecha")}
                </p>

                <p>
                    ${escapeText(movie.overview || "Sin sinopsis")}
                </p>

                <button class="keywords" data-id="${Number(movie.id)}" data-return="results">Palabras clave</button>
                <button class="add-from-api" data-index="${i}">
                    Añadir
                </button>
            </div>
        `;

        i = i + 1;
    }

    return view;
};


// CONTROLLERS

const searchContr = async (query) => {
    query = query.trim();
    const main = document.getElementById("main");

    if (!query) {
        main.innerHTML = searchView("Escribe el título de una película.");
        return;
    }

    main.innerHTML = '<p role="status">Buscando películas...</p><button class="tmdb-open">Volver</button>';
    const loading = main.firstElementChild;

    try {
        const data = await requestTMDb("/search/movie?language=es-ES&query=" + encodeURIComponent(query));
        if (main.firstElementChild === loading) {
            tmdbResults = data.results || [];
            main.innerHTML = resultsView(tmdbResults);
        }
    } catch {
        if (main.firstElementChild === loading) {
            main.innerHTML = searchView("Error al buscar. Comprueba tu conexión o token.");
        }
    }
};


const addFromAPIContr = (movie) => {

    if (!movie || !movie.title) {
        return;
    }

    let my_movies = JSON.parse(localStorage.my_movies);

    let exists = my_movies.some(item =>
        item.tmdbId === movie.id ||
        item.title.toLowerCase() === movie.title.toLowerCase()
    );

    if (exists) {
        alert("Esta película ya está añadida.");
        return;
    }

    let newMovie = {
        title: movie.title,
        director: "No disponible en TMDb",
        thumbnail: movie.poster_path
            ? "https://image.tmdb.org/t/p/w342" + movie.poster_path
            : "files/noimage.png",
        tmdbId: movie.id,
        release_date: movie.release_date,
        overview: movie.overview
    };

    my_movies.push(newMovie);

    localStorage.my_movies = JSON.stringify(my_movies);

    alert("Película añadida correctamente.");

    indexContr();
};


// EVENT ROUTER

document.addEventListener('click', ev => {

    if (ev.target.matches('.tmdb-open')) {
        document.getElementById('main').innerHTML =
            searchView();
    }

    else if (ev.target.matches('.tmdb-results')) {
        document.getElementById('main').innerHTML = resultsView(tmdbResults);
    }

    else if (ev.target.matches('.keywords')) {
        const back = ev.target.dataset.return === "results" ? "tmdb-results" : "index";
        keywordsContr(ev.target.dataset.id, back);
    }

    else if (ev.target.matches('.my-keywords')) {
        myKeywordsContr();
    }

    else if (ev.target.matches('.save-keyword')) {
        addKeywordToList(ev.target.dataset.keyword);
        ev.target.disabled = true;
        ev.target.textContent = "Guardada";
    }

    else if (ev.target.matches('.remove-keyword')) {
        const words = readMyKeywords().filter(word => word !== ev.target.dataset.keyword);
        localStorage.setItem("my_keywords", JSON.stringify(words));
        myKeywordsContr();
    }

    else if (ev.target.matches('.search')) {
        searchContr(
            document.getElementById('tmdb-query').value
        );
    }

    else if (ev.target.matches('.add-from-api')) {
        let i = Number(ev.target.dataset.index);

        addFromAPIContr(tmdbResults[i]);
    }

});

document.addEventListener('keydown', ev => {

    if (ev.key === "Enter" &&
        ev.target.matches('#tmdb-query')) {

        searchContr(ev.target.value);
    }

});

// KEYWORDS

const normalizeKeyword = (word) => word.normalize("NFC").trim().toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

const processKeywords = (keywords) => [...new Set(
    keywords.filter(word => typeof word === "string").map(normalizeKeyword).filter(Boolean)
)];

const readMyKeywords = () => {
    try {
        const saved = JSON.parse(localStorage.getItem("my_keywords") || "[]");
        return Array.isArray(saved) ? processKeywords(saved) : [];
    } catch {
        return [];
    }
};

const addKeywordToList = (word) => {
    const words = processKeywords([...readMyKeywords(), word]);
    localStorage.setItem("my_keywords", JSON.stringify(words));
};

const keywordsView = (id, words, back, message = "") => {
    const saved = readMyKeywords();
    const items = words.map(word => `
        <li>${escapeText(word)}
            <button type="button" class="save-keyword" data-keyword="${escapeText(word)}"
                ${saved.includes(word) ? "disabled" : ""}>Añadir</button>
        </li>`).join("");

    return `
        <h2>Palabras clave de TMDb</h2>
        <form id="keywords-form" data-return="${back}">
            <label for="tmdb-movie-id">ID de la película en TMDb</label>
            <input id="tmdb-movie-id" name="movieId" type="text" inputmode="numeric"
                value="${escapeText(id)}" required>
            <button type="submit">Consultar</button>
        </form>
        ${message ? `<p role="status">${escapeText(message)}</p>` : ""}
        ${items ? `<ul>${items}</ul>` : ""}
        <button class="my-keywords">Mis palabras clave</button>
        <button class="${back}">Volver</button>
    `;
};

const myKeywordsView = (words = readMyKeywords()) => `
    <h2>Mis palabras clave</h2>
    <form id="my-keywords-form">
        <label for="my-keyword">Palabra clave</label>
        <input id="my-keyword" name="keyword" required>
        <button type="submit">Añadir</button>
    </form>
    <p id="my-keywords-message" role="status"></p>
    ${words.length ? `<ul>${words.map(word => `
        <li>${escapeText(word)}
            <button class="remove-keyword" data-keyword="${escapeText(word)}">Eliminar</button>
        </li>`).join("")}</ul>` : "<p>Todavía no has guardado palabras clave.</p>"}
    <button class="keywords">Consultar TMDb por ID</button>
    <button class="index">Volver</button>
`;

const myKeywordsContr = () => {
    document.getElementById("main").innerHTML = myKeywordsView();
};

const keywordsContr = async (id = "", back = "index") => {
    const main = document.getElementById("main");
    id = String(id).trim();

    if (!/^[1-9]\d*$/.test(id)) {
        main.innerHTML = keywordsView(id, [], back, id ? "Introduce un ID numérico positivo." : "");
        return;
    }

    main.innerHTML = keywordsView(id, [], back, "Consultando palabras clave...");
    const loading = main.firstElementChild;

    try {
        const data = await requestTMDb("/movie/" + id + "/keywords");
        const words = processKeywords(data.keywords.map(keyword => keyword.name));
        if (main.firstElementChild === loading) {
            main.innerHTML = keywordsView(id, words, back, words.length ? "" : "Esta película no tiene palabras clave.");
        }
    } catch (error) {
        if (main.firstElementChild === loading) {
            main.innerHTML = keywordsView(id, [], back, error.message);
        }
    }
};

document.addEventListener("submit", ev => {
    if (ev.target.matches("#keywords-form")) {
        ev.preventDefault();
        keywordsContr(ev.target.elements.movieId.value, ev.target.dataset.return);
    } else if (ev.target.matches("#my-keywords-form")) {
        ev.preventDefault();
        const word = normalizeKeyword(ev.target.elements.keyword.value);
        const message = document.getElementById("my-keywords-message");

        if (!word || readMyKeywords().includes(word)) {
            message.textContent = word ? "Esa palabra clave ya está guardada." : "Escribe una palabra clave válida.";
            return;
        }

        addKeywordToList(word);
        myKeywordsContr();
        document.getElementById("my-keyword").focus();
    }
});
