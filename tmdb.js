
let tmdbResults = [];
let tmdbToken = "";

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

const searchContr = (query) => {

    query = query.trim();

    if (query === "") {
        document.getElementById('main').innerHTML =
            searchView("Escribe el título de una película.");
        return;
    }

    if (tmdbToken === "") {
        tmdbToken = prompt(
            "Introduce tu token de TMDb:"
        ) || "";
    }

    if (tmdbToken === "") {
        document.getElementById('main').innerHTML =
            searchView("Necesitas un token de TMDb.");
        return;
    }

    document.getElementById('main').innerHTML =
        "<p>Buscando películas...</p>";

    const options = {
        method: 'GET',
        headers: {
            accept: 'application/json',
            Authorization: 'Bearer ' + tmdbToken
        }
    };

    fetch(
        'https://api.themoviedb.org/3/search/movie?language=es-ES&query='
        + encodeURIComponent(query),
        options
    )
    .then(response => {
        if (!response.ok) {
            throw new Error("Error: " + response.status);
        }
        return response.json();
    })
    .then(data => {
        tmdbResults = data.results || [];

        document.getElementById('main').innerHTML =
            resultsView(tmdbResults);
    })
    .catch(error => {
        tmdbToken = "";

        document.getElementById('main').innerHTML =
            searchView("Error al buscar. Comprueba tu conexión o token.");
    });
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

    else if (ev.target.matches('.search')) {
        searchContr(
            document.getElementById('tmdb-query').value
        );
    }

    else if (ev.target.matches('.add-from-api')) {
        ev.target.disabled = true;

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
