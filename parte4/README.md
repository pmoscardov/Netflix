# My Little Netflix · Cuarta parte

Práctica «Arreglando un Netflix» de Tecnologías Móviles y Web. Parte del `Netflix_Project.zip` facilitado (SPA con `index.html`, `app/Navigation.js` y `styles/style.css`) y lo amplía con Swiper, AnimeJS, Interact.js y SASS.

## Cómo abrirlo

Abre `index.html` con Live Server en VS Code. Las bibliotecas están descargadas en `libs/` y se enlazan antes de nuestros scripts, como se explica en el tema 3.3, así que la app funciona sin conexión. Solo la búsqueda en TMDb necesita Internet.

## Estructura

```
index.html              SPA: 4 secciones (diapositivas de Swiper) y 3 ventanas modales
app/Movies.js           Modelo, vistas y controladores de las películas (MVC) y TMDb
app/Favorites.js        Listas «Por ver» / «Vistas», localStorage y drag & drop con Interact.js
app/Navigation.js       Swiper, navegación por atributos, animaciones con AnimeJS y modales
styles/sass/            Código SASS (style.scss y parciales _*.scss)
styles/style.css        CSS compilado (es el que carga index.html)
libs/                   Swiper, AnimeJS e Interact.js
files/                  Pósteres de las partes anteriores
```

## Navegación por atributos

| Atributo | Valores | Efecto |
|---|---|---|
| `href` | `#home`, `#movies`, `#details`, `#profile`, `#modal-…` | Destino |
| `navigation-type` | `swipe`, `modal` | Desliza Swiper o abre una ventana modal |
| `animation-type` | `fade`, `slide`, `zoom`, `rotate`, `none` | Animación de entrada con AnimeJS |

## Compilar SASS

Con la extensión **Live Sass Compiler** de VS Code: abre la carpeta del proyecto y pulsa *Watch Sass*. El archivo `.vscode/settings.json` hace que `styles/sass/style.scss` se compile en `styles/style.css`.

## TMDb (opcional)

En **Buscar → Conectar TMDb** puedes introducir tu *API Read Access Token*, igual que en las partes 2 y 3. Se guarda solo en memoria. Sin token se usa el catálogo de demostración.
