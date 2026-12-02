# My Little Netflix

Práctica de Tecnologías Móviles y Web. [Web en GitHub Pages](https://pmoscardov.github.io/Netflix/).

Sirve la carpeta con `python3 -m http.server 8000` y abre http://localhost:8000.

- Busca una película en TMDb y abre **Palabras clave** en el resultado. También puedes consultar por ID en **Mis palabras clave**.
- Guarda palabras de TMDb o añade las tuyas. Los espacios y signos consecutivos se reducen a un espacio, y se conservan las letras acentuadas. Las palabras duplicadas se guardan una sola vez.
- La colección de películas y la lista de palabras se guardan por separado en el navegador. Puedes eliminar palabras desde **Mis palabras clave**.

Para consultar TMDb, introduce tu propio **API Read Access Token** cuando la app lo pida. Se mantiene en memoria hasta recargar la página y se envía a TMDb en la cabecera Authorization. GitHub Pages sirve archivos estáticos y no distribuye ningún token compartido.

## Cuarta parte: Arreglando un Netflix

Está en la carpeta [`parte4/`](parte4/) ([ver la web](https://pmoscardov.github.io/Netflix/parte4/)). Usa Swiper, AnimeJS, Interact.js y SASS, y las instrucciones están en su propio README.

