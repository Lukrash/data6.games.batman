# Batman - Isométrico

Proyecto de ejemplo de un juego isométrico minimal con Three.js.

## Estado del desarrollo

- Escena 3D isométrica con jugador, mapa, edificios y enemigos.
- Three.js y `OrbitControls` se cargan desde la carpeta local `thirdParty/three.js`.
- Iluminación ambiental, hemisférica y direccional para mejorar la visibilidad.
- Colisiones contra los edificios y los límites del mapa.
- Los edificios funcionan como plataformas: el jugador puede saltar sobre ellos y caminar por sus techos.
- Salto con gravedad mediante la barra espaciadora.
- Zoom de cámara con `Q` y `A`.
- Pantalla inicial configurable con botón para comenzar el juego.
- Al tocar al jugador, un enemigo resta una vida y reinicia el nivel.
- Cuando las vidas llegan a cero, aparece la pantalla de Game Over con el botón `Volver a jugar`.
- La pantalla de Game Over también permite volver al menú principal.

## Controles

- Flechas arriba/abajo: mover hacia delante o atrás.
- Flecha izquierda: mover hacia la izquierda.
- Barra espaciadora: saltar.
- `Q`: acercar la cámara.
- `A`: alejar la cámara.
- `R`: reiniciar la cámara.

Cómo ejecutar

 - Recomendado: usar la extensión **Live Server** de VS Code (más sencillo).
     - Abre la carpeta del proyecto en VS Code, haz clic derecho en `index.html` → "Open with Live Server".
 - Alternativa: usar un servidor local (desde la carpeta del proyecto):

```bash
python -m http.server 8000
# luego abrir http://localhost:8000
```

### Live Server

- Live Server sirve los archivos desde `http://127.0.0.1:5500/` (puerto por defecto).
- Es necesario ejecutar el juego mediante un servidor local porque usa módulos ES e import map.
- Las referencias principales están en `index.html`:
    - `thirdParty/three.js/three.module.js`
    - `thirdParty/three.js/controls/OrbitControls.js`

## Estructura funcional

- `src/Game.js`: inicialización, entrada de teclado, cámara, iluminación, colisiones y ciclo principal.
- `Entities/entities.json`: catálogo de entidades disponibles y sus características.
- `src/entities/Entity.js`: entidad genérica que interpreta las características y acciones.
- `src/entities/EntityFactory.js`: crea entidades a partir del catálogo JSON.
- `src/entities/characteristics/`: implementación independiente de cada característica (`Movement.js`, `Gravity.js`, `Collision.js`, `Jump.js` y `Chase.js`).
- `src/Map.js`: suelo, edificios y cajas de colisión con altura.
- `src/Game.js`: actualización de entidades, colisiones y reglas del juego.
- `Levels/Level1.js`: definición de la pantalla inicial, las posiciones de inicio, su tamaño y sus edificios.
- `Menus/GameOver.json`: configuración del título, botones y acciones del menú Game Over.
- `Menus/MainMenu.json`: configuración de la pantalla inicial y su botón para empezar.
- `Menus/menus.json`: manifiesto de los ficheros JSON de menú que debe cargar el juego.
- `src/menus/Menu.js`: renderer genérico de menús configurados mediante JSON.
- `src/menus/MenuManager.js`: carga y registro de todos los menús declarados en el manifiesto.
- `Assets/`: carpeta para imágenes utilizadas por los menús.
- `index.html` y `styles.css`: interfaz de controles, vidas y pantalla de Game Over.

Los menús se definen mediante un JSON por menú. Para añadir otro menú, crea su fichero dentro de `Menus` y añade su `id` y su fichero al manifiesto `Menus/menus.json`. Todos los elementos se declaran en `entities` y su `type` determina cómo se visualizan y qué acciones realizan:

```json
{
    "id": "start",
    "type": "button",
    "label": "Empezar juego",
    "action": "startGame",
    "position": { "x": "50%", "y": "65%", "anchorX": 50, "anchorY": 50 }
}
```

La posición de los elementos también se configura en JSON. `position` mueve el contenedor del menú, `titlePosition` mueve el título y cada acción puede tener su propia `position`. `x` y `y` aceptan valores CSS como `"50%"` o `"120px"`; `anchorX` y `anchorY` indican el punto de anclaje en porcentaje.

Los menús pueden mostrar imágenes declaradas en `elements`. La ruta se resuelve desde el fichero JSON del menú, por lo que una imagen situada en `Assets` se referencia como `"../Assets/nombre.png"`.

```json
{
    "elements": [
        {
            "id": "logo",
            "type": "image",
            "src": "../Assets/logo.png",
            "alt": "Logo del juego",
            "width": "240px",
            "position": { "x": "50%", "y": "18%", "anchorX": 50 }
        }
    ]
}
```

```json
{
    "position": { "x": "50%", "y": "50%", "anchorX": 50, "anchorY": 50 },
    "titlePosition": { "x": "50%", "y": "30%", "anchorX": 50, "anchorY": 50 },
    "entities": [
        {
            "id": "title",
            "type": "text",
            "text": "Batman",
            "position": { "x": "50%", "y": "65%", "anchorX": 50, "anchorY": 50 }
        },
        {
            "id": "start",
            "type": "button",
            "label": "Empezar juego",
            "action": "startGame",
            "position": { "x": "50%", "y": "65%", "anchorX": 50, "anchorY": 50 }
        }
    ]
}
```

Para crear o ajustar una pantalla, modifica su fichero de nivel:

```js
const Level1 = {
    entities: [
        { type: 'Player', x: 0.5, y: 0, z: 0.5 },
        { type: 'Enemy', x: 6, y: 0, z: 6 },
        { type: 'Building', x: 0, y: 0, z: -5, width: 3, depth: 2, height: 3 }
    ]
};
```

Cada entrada de `entities` representa un elemento de la pantalla. `type` debe coincidir con una entidad del catálogo (`Player`, `Enemy` o `Building`); `x`, `y` y `z` definen su posición. Las características se declaran una sola vez en `Entities/entities.json` y se aplican a todas las instancias de ese tipo. Por ejemplo, `movement` permite `move`, `gravity` permite caer, `collision` activa colisiones y `jump` permite saltar. La característica `collision` acepta `boundingBox` con `width`, `height`, `depth` y un `offset` opcional. Los edificios necesitan además `width`, `depth` y `height`.

Para añadir una entidad disponible, añade una nueva clave al JSON con sus `characteristics` y su `visual`, y después úsala en `Levels/Level1.js`. Cada característica debe tener su implementación en un fichero propio dentro de `src/entities/characteristics/`; `Entity.js` solo la instancia y delega sus acciones. La característica `view3d` carga modelos OBJ mediante `OBJLoader` de Three.js.

## Próximos pasos

- Añadir colisiones y navegación de los enemigos con los edificios.
- Mejorar las animaciones del jugador y los enemigos.
- Añadir sprites, efectos de sonido y una condición de victoria.
