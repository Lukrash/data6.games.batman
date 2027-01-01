# Batman - Isométrico

## Pausa

Durante la partida, pulsa Enter para detener el juego. El menú de pausa permite continuar o volver al menú principal; el tiempo de partida y la simulación no avanzan mientras está abierto.

Al perder una vida, el jugador reproduce la animación `dead` y después desaparece con humo; al terminar el humo se reinicia el nivel o se muestra Game Over. Si no hay animación `dead` disponible, el humo comienza inmediatamente.

## Menús temporizados

Los menús de tipo `timer` avanzan al finalizar su duración o inmediatamente al hacer clic o pulsar espacio. Ambos métodos ejecutan la acción configurada en `timer.action`.

## Menús durante la partida

Una entidad con colisión puede mostrar un menú al tocarla mediante `showMenu: { menu: 'TutorialInGame', messageType: 'batbag' }` en la instancia del nivel. `messageType` es una cadena no vacía opcional: solo se muestra el primer menú de cada tipo, aunque las entidades estén en niveles distintos o sean PowerUps o checkpoints. La recogida de estos últimos no se ve afectada.

Estos menús se cierran y reanudan la partida al pulsar una tecla o hacer clic.

Los tipos mostrados se conservan en memoria con el mismo ciclo de vida que los menús consumidos; no se guardan en el checkpoint. Sin `messageType`, cada entidad conserva su comportamiento anterior.

## Estadísticas de la partida en los menús

`RunStats` (`src/RunStats.js`, instancia en `game.runStats`) guarda las habitaciones visitadas, el tiempo de juego activo (sin menús, cargas ni muerte), los PowerUps y los easter eggs recogidos. Se reinicia al empezar una partida nueva o al reiniciar tras Game Over sin checkpoint. Los checkpoints guardan las estadísticas y las restauran al continuar.

Los menús `GameOver` y `EndGame` reciben los valores justo antes de mostrarse. Para usarlos en cualquier entidad de texto del JSON del menú, añade `"stat": "<clave>"`; el `text` actúa como plantilla y `{value}` se sustituye por el valor:

```json
{ "id": "statTime", "type": "text", "stat": "time", "text": "Time: {value}",
  "position": { "x": "50%", "y": "37%", "anchorX": 50, "anchorY": 50 } }
```

| Clave | Valor |
|---|---|
| `rooms` | Número de habitaciones visitadas |
| `roomList` | Nombres de las habitaciones, separados por comas |
| `time` | Tiempo en formato mm:ss |
| `seconds` | Tiempo en segundos |
| `powerUps` | Número de PowerUps recogidos |
| `powerUpList` | Nombres de los PowerUps, separados por comas |
| `easterEggs` | Número de easter eggs recogidos |
| `easterEggList` | Nombres de los easter eggs, separados por comas |
| `completion` | Porcentaje de juego completado (0-100, sin el símbolo %) |
| `summary` | Habitaciones, tiempo, PowerUps, easter eggs y porcentaje |

El porcentaje es (habitaciones visitadas + PowerUps recogidos + easter eggs recogidos) / (total de niveles en `window.Levels` + total de PowerUps y easter eggs definidos en ellos); el 100 % se alcanza visitando todos los niveles y recogiendo todos los objetos. Una entidad de tipo `easterEgg` con colisión desaparece con humo al tocarla el jugador, sin otorgar habilidades; su recogida se guarda en los checkpoints como la de los PowerUps.

Ver `Menus/GameOver.json` como ejemplo. Los valores los aplica `Menu.setStats` desde `Game._showRunStats`; para mostrarlos en otro menú, llama a `_showRunStats(menu)` antes de mostrarlo.

## Llamadas del bucle principal

Se muestran las llamadas principales del código del juego, incluidas las condicionales y los callbacks de transición. Las funciones compartidas se desarrollan una sola vez cuando aparecen en el árbol; no se desglosan las funciones de JavaScript, del navegador ni de Three.js.

## Checkpoints

Una entidad puede actuar como checkpoint si su definición incluye `"checkpoint": true` y tiene una colisión configurada. Al tocarla, desaparece y se guardan en una cookie el nivel, el punto de entrada por la puerta, las vidas, los PowerUps activos, las estadísticas y las recogidas de PowerUp consumidas por el jugador. El menú principal muestra «Continuar» cuando existe un checkpoint válido; las recogidas guardadas no reaparecen al cargarlo. El `BatSignal` de P01R010 está configurado como checkpoint.

La característica `CheckpointCharacteristic` gestiona la recogida, la persistencia, la restauración y la conexión con el menú; `Game` delega en ella desde el bucle y el reinicio.

## Conveyors

Una entidad puede transportar a las entidades apoyadas sobre ella si su definición incluye `"conveyor": true` y tiene colisión. La dirección se configura en la instancia del nivel, por ejemplo `conveyor: { direction: 'east', speed: 1.2 }`. Las direcciones válidas son `north`, `northeast`, `east`, `southeast`, `south`, `southwest`, `west` y `northwest`; la velocidad es opcional y por defecto es `1.2`.

## Elevator

Cualquier entidad con colisión puede ser un ascensor mediante `elevator: { speed: 1.5, minY: 0.5, maxY: 4 }` en la instancia del nivel. Los límites son posiciones Y de la entidad y la velocidad se expresa en unidades por segundo. La dirección inicial es ascendente; `direction: -1` inicia el descenso.

El ascensor transporta las entidades apoyadas directa o indirectamente, incluidas las pilas. Es cinemático: otras entidades no pueden empujarlo ni transportarlo. Las colisiones entre miembros del grupo no bloquean su transporte. Si un pasajero encuentra un obstáculo, se desvincula junto con las entidades que dependan de su apoyo; el ascensor continúa hasta encontrar un obstáculo propio. Si el pasajero desvinculado bloquea la plataforma, esta se detiene hasta que se aparte. Las entidades estáticas actúan como obstáculos, no como pasajeros. Una entidad no empujable tampoco se transporta por estar apoyada sobre el jugador.

## DisappearTrap

Cualquier entidad con colisión puede convertirse en una trampa desvanecedora al añadir `disappearTrap: true` a su instancia en un fichero de nivel. Cuando otra entidad la toca, rebota contra su colisión física y la trampa desaparece con humo 0,5 segundos después. Durante ese intervalo conserva su colisión, por lo que sirve de soporte para saltar inmediatamente después de aterrizar. `delay` permite configurar por instancia los segundos de espera, incluido `0` para desaparición inmediata. También se puede definir una caja de activación independiente de la colisión física:

```js
disappearTrap: {
  delay: 1.25,
  boundingBox: { width: 2, height: 1, depth: 2, offset: { x: 0, y: 0, z: 0 } }
}
```

La caja usa las mismas dimensiones y `offset` que los volúmenes `boundingBox` de `collision`. Esta opción se declara solo en el nivel; no requiere cambios en `Entities/entities.json`.

## RepulsionTrap

Cualquier entidad con colisión puede convertirse en una trampa de repulsión al añadir `repulsionTrap` a su instancia en un fichero de nivel. La `boundingBox` define la zona de activación: al colisionar con ella, la entidad empieza a ser empujada en la dirección configurada y el empuje continúa hasta que deja de estar apoyada sobre la trampa:

```js
repulsionTrap: {
  direction: 'east',
  boundingBox: { width: 1, height: 1, depth: 1, offset: { x: 0, y: 1, z: 0 } }
}
```

La caja es opcional; si se omite, se usa la colisión física de la entidad. Las direcciones válidas son `north`, `northeast`, `east`, `southeast`, `south`, `southwest`, `west` y `northwest`; `speed` también es opcional y por defecto es `1.2`. Esta opción se declara solo en el nivel; no requiere cambios en `Entities/entities.json`.

## SubsidenceTrap

Cualquier entidad con colisión puede hundirse al añadir `subsidenceTrap` a su instancia en un fichero de nivel. Cada entrada en su `boundingBox` activa un descenso después de `delay` segundos; `amount` indica cuánto baja la entidad en cada activación:

```js
subsidenceTrap: {
  delay: 0.25,
  amount: 0.1,
  boundingBox: { width: 1, height: 0.2, depth: 1, offset: { x: 0, y: 1, z: 0 } }
}
```

Si el descenso proyectado colisiona con otra entidad, la trampa no se mueve. La caja es opcional y, si se omite, se usa la colisión física. Esta opción se declara solo en el nivel; no requiere cambios en `Entities/entities.json`.

- `GameLoop.js` — `Game._tick`
  - `Debug.js` — `Debug.update`
    - `Entity.js` — `Entity.getCollisionBoundsAt`
      - `Collision.js` — `CollisionCharacteristic.getBoundsAt`
        - `Collision.js` — `resolveValue`
        - `Collision.js` — `rotatedBounds`
    - `Debug.js` — `Debug._updateBoundsHelper`
      - `Debug.js` — `Debug._toThreeBox`
    - `Debug.js` — `Debug._countLevelPolys`
    - `Entity.js` — `Entity.getPosition`
    - `LightManager.js` — `LightManager.getDebugText`
      - `DirectionalLightController.js` — `DirectionalLightController.getDebugText`
      - `PointLightController.js` — `PointLightController.getDebugText`
      - `SpotLightController.js` — `SpotLightController.getDebugText`
    - `CameraManager.js` — `CameraManager.getDebugDistance`
  - `GameEffects.js` — `Game._updateHud`
    - `Hud.js` — `Hud.setVisible`
    - `Entity.js` — `Entity.getCharacteristic`
    - `Entity.js` — `Entity.has`
    - `Hud.js` — `Hud.setImageState`
    - `Hud.js` — `Hud.update`
  - `GameLoop.js` — `Game._continueAfterLevelTransition`
    - `GameLoop.js` — `Game._scheduleTick`
      - `GameLoop.js` — `Game._tick`
  - `GameLoop.js` — `Game._updateAnimations`
    - `Entity.js` — `Entity.has`
    - `Entity.js` — `Entity.getCharacteristic`
    - `Animation.js` — `AnimationCharacteristic.update`
  - `GameEffects.js` — `Game._updateSmoke`
    - `SmokeEffect.js` — `SmokeEffect.update`
    - `SmokeEffect.js` — `SmokeEffect.dispose`
    - `GameEffects.js` — `Game._finishLifeLoss`
      - `Life.js` — `LifeCharacteristic.isAlive`
      - `LevelManager.js` — `LevelManager.unloadAllLevels`
        - `StaticGeometryBatch.js` — `StaticGeometryBatch.clear`
        - `LevelManager.js` — `LevelManager.disposeEntity`
          - `Animation.js` — `AnimationCharacteristic.dispose`
          - `LevelManager.js` — `LevelManager.disposeObject`
        - `Debug.js` — `Debug.clearLevel`
      - `GamePhysics.js` — `Game._setNavigationEnabled`
        - `Entity.js` — `Entity.getCharacteristic`
        - `Navigation.js` — `NavigationCharacteristic.setEnabled`
          - `Navigation.js` — `NavigationCharacteristic.clear`
      - `Menu.js` — `Menu.hide`
      - `Menu.js` — `Menu.show`
      - `GameLifecycle.js` — `Game.resetLevel`
        - `LevelManager.js` — `LevelManager.resetLevel`
          - `Entity.js` — `Entity.reset`
            - `Entity.js` — `Entity.setPosition`
            - `Movement.js` — `MovementCharacteristic.resetState`
            - `Jump.js` — `JumpCharacteristic.resetState`
            - `Hurt.js` — `HurtCharacteristic.resetState`
            - `Chase.js` — `ChaseCharacteristic.reset`
          - `LevelManager.js` — `LevelManager.placeAtEntryPoint`
          - `CameraManager.js` — `CameraManager.reset`
  - `Entity.js` — `Entity.getCharacteristic`
  - `Navigation.js` — `NavigationCharacteristic.getDirection`
  - `GameInput.js` — `Game._getCameraRelativeDirection`
  - `Entity.js` — `Entity.resolveMovementDirection`
    - `Planning.js` — `PlanningCharacteristic.resolveMovementDirection`
      - `Entity.js` — `Entity.getCharacteristic`
      - `Jump.js` — `JumpCharacteristic.getPhase`
      - `Entity.js` — `Entity.has`
      - `Movement.js` — `MovementCharacteristic.getAirDirection`
  - `Entity.js` — `Entity.getPosition`
  - `GamePhysics.js` — `Game._respondToDoorEntry`
    - `Entity.js` — `Entity.getCollisionBoundsAt`
    - `Collision.js` — `CollisionCharacteristic.overlapsAny`
      - `Collision.js` — `CollisionCharacteristic.overlaps2d`
      - `Collision.js` — `CollisionCharacteristic.overlapsY`
  - `GamePhysics.js` — `Game._entityCollides`
    - `Entity.js` — `Entity.getCharacteristic`
    - `Collision.js` — `CollisionCharacteristic.collidesAt`
      - `Collision.js` — `CollisionCharacteristic.getBoundsAt`
      - `Portal.js` — `PortalCharacteristic.checkEntry`
        - `Entity.js` — `Entity.has`
        - `Entity.js` — `Entity.getCharacteristic`
        - `Portal.js` — `PortalCharacteristic.getDestination`
        - `Entity.js` — `Entity.getCollisionBoundsAt`
        - `Collision.js` — `CollisionCharacteristic.overlapsAny`
        - `GameLifecycle.js` — `Game.loadLevel`
          - `LevelManager.js` — `LevelManager.loadLevel`
            - `Entity.js` — `Entity.getCharacteristic`
            - `StaticGeometryBatch.js` — `StaticGeometryBatch.clear`
            - `Debug.js` — `Debug.clearLevel`
            - `CameraManager.js` — `CameraManager.applyLevelDistances`
            - `LightManager.js` — `LightManager.applyLevelConfig`
            - `GameLifecycle.js` — `Game.onResize`
              - `CameraManager.js` — `CameraManager.onResize`
            - `Entity.js` — `Entity.reset`
            - `EntityFactory.js` — `EntityFactory.create`
            - `Entity.js` — `Entity.has`
            - `Entity.js` — `Entity.transferPowerUpsTo`
            - `GamePowerUps.js` — `Game._applyConsumedPowerUps`
              - `Entity.js` — `Entity.has`
              - `GamePowerUps.js` — `Game._powerUpKey`
            - `LevelManager.js` — `LevelManager.placeAtEntryPoint`
            - `Debug.js` — `Debug.initializeLevel`
            - `GamePhysics.js` — `Game._setNavigationEnabled`
            - `StaticGeometryBatch.js` — `StaticGeometryBatch.build`
            - `LevelManager.js` — `LevelManager.preloadLinkedLevels`
              - `Entity.js` — `Entity.has`
              - `Entity.js` — `Entity.getCharacteristic`
              - `Portal.js` — `PortalCharacteristic.getDestination`
              - `EntityFactory.js` — `EntityFactory.create`
              - `LevelManager.js` — `LevelManager.disposeEntity`
      - `Entity.js` — `Entity.has`
      - `Entity.js` — `Entity.getCollisionBoundsAt`
      - `Collision.js` — `CollisionCharacteristic.overlapsAny`
      - `Pushable.js` — `PushableCharacteristic.allowsPass`
        - `Pushable.js` — `PushableCharacteristic.push`
          - `GamePhysics.js` — `Game._entityCollides`
          - `Entity.js` — `Entity.getCharacteristic`
          - `Movement.js` — `MovementCharacteristic.turn`
            - `Entity.js` — `Entity.has`
  - `GameLoop.js` — `Game._continueAfterLevelTransition`
  - `Gravity.js` — `GravityCharacteristic.applyCeiling`
    - `Entity.js` — `Entity.getCharacteristic`
    - `Entity.js` — `Entity.getCollisionBoundsAt`
    - `Entity.js` — `Entity.has`
    - `Collision.js` — `CollisionCharacteristic.overlaps2d`
  - `Gravity.js` — `GravityCharacteristic.getGroundY`
    - `Entity.js` — `Entity.getCharacteristic`
    - `Gravity.js` — `GravityCharacteristic.getLandingHeight`
      - `Entity.js` — `Entity.has`
      - `Entity.js` — `Entity.getCollisionBoundsAt`
      - `Collision.js` — `CollisionCharacteristic.overlaps2d`
  - `Entity.js` — `Entity.update`
    - `Planning.js` — `PlanningCharacteristic.resolveFacing`
      - `Entity.js` — `Entity.has`
    - `Entity.js` — `Entity.perform`
      - `Entity.js` — `Entity.can`
        - `Entity.js` — `Entity.has`
      - `Movement.js` — `MovementCharacteristic.move`
        - `Movement.js` — `MovementCharacteristic.turn`
      - `Jump.js` — `JumpCharacteristic.jump`
        - `Entity.js` — `Entity.getCharacteristic`
        - `Movement.js` — `MovementCharacteristic.getAirDirection`
    - `Entity.js` — `Entity.has`
    - `Gravity.js` — `GravityCharacteristic.update`
    - `Jump.js` — `JumpCharacteristic.updateState`
      - `Jump.js` — `JumpCharacteristic.resetState`
      - `Jump.js` — `JumpCharacteristic.getPhase`
    - `Animation.js` — `AnimationCharacteristic.updateState`
      - `Animation.js` — `AnimationCharacteristic.setState`
  - `Entity.js` — `Entity.advancePowerUps`
    - `PowerUp.js` — `PowerUpCharacteristic.consume`
      - `Jump.js` — `JumpCharacteristic.canExpire`
        - `Jump.js` — `JumpCharacteristic.getPhase`
      - `Carry.js` — `CarryCharacteristic.onExpire`
        - `Entity.js` — `Entity.reset`
  - `GameLoop.js` — `Game._updateNavigatedEntities`
    - `Entity.js` — `Entity.has`
    - `Entity.js` — `Entity.getPosition`
    - `Entity.js` — `Entity.getCharacteristic`
    - `Navigation.js` — `NavigationCharacteristic.update`
      - `Navigation.js` — `NavigationCharacteristic.getDirection`
      - `Entity.js` — `Entity.resolveMovementDirection`
      - `Entity.js` — `Entity.getPosition`
      - `GamePhysics.js` — `Game._entityCollides`
      - `Gravity.js` — `GravityCharacteristic.getGroundY`
      - `Entity.js` — `Entity.update`
    - `Entity.js` — `Entity.advancePowerUps`
  - `GamePowerUps.js` — `Game._collectPowerUps`
    - `Entity.js` — `Entity.has`
    - `Entity.js` — `Entity.getPosition`
    - `Entity.js` — `Entity.getCollisionBoundsAt`
    - `Collision.js` — `CollisionCharacteristic.overlaps2d`
    - `Entity.js` — `Entity.getCharacteristic`
    - `Entity.js` — `Entity.addPowerUp`
      - `PowerUp.js` — `PowerUpCharacteristic.addTo`
        - `Entity.js` — `Entity.has`
    - `GamePowerUps.js` — `Game._powerUpKey`
  - `GameLoop.js` — `Game._updateEntities`
    - `Entity.js` — `Entity.has`
    - `Entity.js` — `Entity.getCharacteristic`
    - `Chase.js` — `ChaseCharacteristic.update`
      - `Chase.js` — `ChaseCharacteristic.getMove`
        - `Chase.js` — `ChaseCharacteristic.getDirection`
        - `Entity.js` — `Entity.resolveMovementDirection`
        - `Planning.js` — `PlanningCharacteristic.canChangeDirection`
        - `Chase.js` — `isFree`
          - `Chase.js` — `nextOf`
          - `GamePhysics.js` — `Game._entityCollides`
        - `Chase.js` — `ChaseCharacteristic.changeDirection`
          - `Chase.js` — `isFree`
        - `Chase.js` — `nextOf`
        - `GamePhysics.js` — `Game._entityCollides`
      - `Gravity.js` — `GravityCharacteristic.getGroundY`
      - `Entity.js` — `Entity.update`
    - `Damage.js` — `DamageCharacteristic.update`
      - `Entity.js` — `Entity.getPosition`
      - `Entity.js` — `Entity.getCollisionBoundsAt`
      - `Damage.js` — `overlaps`
        - `Entity.js` — `Entity.getPosition`
        - `Entity.js` — `Entity.getCollisionBoundsAt`
        - `Damage.js` — `expandBounds`
        - `Collision.js` — `CollisionCharacteristic.overlapsAny`
      - `Damage.js` — `registerContact`
      - `Entity.js` — `Entity.has`
      - `Entity.js` — `Entity.getCharacteristic`
      - `Hurt.js` — `HurtCharacteristic.takeDamage`
      - `GameEffects.js` — `Game.onControlledEntityHit`
        - `Entity.js` — `Entity.getCharacteristic`
        - `Life.js` — `LifeCharacteristic.lose`
  - `GamePhysics.js` — `Game._hasNavigationEntityFallen`
    - `Entity.js` — `Entity.getPosition`
  - `GameEffects.js` — `Game.onControlledEntityHit`
  - `GameLoop.js` — `Game._scheduleTick`
Proyecto de ejemplo de un juego isométrico minimal con Three.js.

## Estado del desarrollo

- Escena 3D isométrica con jugador, modelos y enemigos.
- Three.js y `OrbitControls` se cargan desde la carpeta local `thirdParty/three.js`.
- Iluminación ambiental, hemisférica y direccional para mejorar la visibilidad.
- Colisiones contra los modelos declarados en cada nivel y sus límites.
- Salto con gravedad mediante la barra espaciadora.
- Zoom de cámara con `W` y `S`.
- Giro de cámara de 90 grados con `A` y `D`.
- Pantalla inicial configurable con botón para comenzar el juego.
- Al tocar al jugador, las entidades con la característica `damage` restan una vida.
- Al perder una vida, el jugador reaparece en la puerta (portal) por la que entró al nivel; si aún no ha cambiado de nivel, en su posición inicial. Las vidas se conservan al cambiar de nivel.
- Cuando las vidas llegan a cero, aparece la pantalla de Game Over con el botón `Volver a jugar`, que reinicia la partida desde el primer nivel.
- Los modelos giran hacia la dirección en la que avanzan; la velocidad de giro es configurable.
- Los enemigos con `chase` avanzan en línea recta y cambian de dirección al azar cuando colisionan.
- La pantalla de Game Over también permite volver al menú principal.

## Controles

- Flechas arriba/abajo: mover hacia delante o atrás.
- Flecha izquierda: mover hacia la izquierda.
- Barra espaciadora: saltar cuando se ha obtenido la característica `jump`. Si se mantiene pulsada, el jugador vuelve a saltar al aterrizar. Al entrar en un portal desde arriba, hay que soltarla y volver a pulsarla para reanudar los saltos.
- `Ctrl`: guardar una entidad `Storable` al estar encima de ella, o volver a colocar la entidad guardada debajo del personaje.
- `W`: acercar la cámara.
- `S`: alejar la cámara.
- `A`: girar la cámara 90 grados a la izquierda.
- `D`: girar la cámara 90 grados a la derecha.
- `P`: alternar entre vista isométrica y vista con perspectiva.
- `Z`: activar o desactivar el modo Debug.
- `R`: reiniciar la cámara.

Al pulsar `Z`, el panel muestra FPS y `Polys`: el total de triángulos de las geometrías de las entidades del nivel cargado, incluidas las ocultas o almacenadas. No incluye contornos ni pasadas de sombras; se actualiza cada 250 ms. Al pulsar `Z` de nuevo, el Debug completo también muestra los niveles precargados y su estado: `loading...`, `OK` o `KO`.

La preparación gráfica de niveles enlazados se reparte entre momentos libres del navegador. Se cancela al entrar en la sala o descartarla; según el dispositivo, alguna operación de GPU puede superar el tiempo libre disponible. Sin `requestIdleCallback` se omite esta preparación y sin `KHR_parallel_shader_compile` se omite la precompilación de shaders.

Las entidades con la característica `carry` pueden guardar entidades con `storable` al pulsar `Ctrl` mientras están apoyadas encima. Al volver a pulsar `Ctrl`, si el portador está apoyado en otra entidad, la última entidad guardada aparece en su posición y este queda encima, incluso si hay obstáculos en esa posición. Si el portador tiene `jump`, también salta al reaparecer la entidad. Al salir del nivel, las entidades guardadas se devuelven a su posición inicial y dejan de estar almacenadas. Batman comienza sin `carry` ni `jump`; sus iconos en el HUD permanecen grises hasta adquirirlas.

### PowerUp

Una entidad con `powerUp` y `collision` bloquea y permite apoyarse o rebotar sobre ella. Tras el primer contacto de una entidad con `navigation`, permanece sólida durante 0,5 segundos y después desaparece con humo y modifica las características de quien la tocó, aunque este se haya alejado. Se configura en la instancia del nivel:

```js
{ type: 'BatThruster', x: 0, y: 0.5, z: -2,
  powerUp: { hudId: 'hud-batthruster', fixed: true, characteristics: [
    { name: 'planning', active: true },
    { name: 'jump', active: true, height: 1.2, distance: 1 }
  ] } }
```

- `hudId`: identificador de la imagen del HUD para un efecto fijo o del texto del contador para uno temporal.
- `fixed`: `true` mantiene los cambios hasta el final de la partida e ignora la duración; `false` los mantiene mientras dure el efecto y después restaura los valores anteriores.
- Si `fixed` es `false`, indica una duración positiva con exactamente una de estas propiedades: `segs` (segundos de simulación), `steps` (cada 0.5 unidades de distancia horizontal recorrida) o `jumps` (saltos realizados). El contador muestra la cantidad restante redondeada hacia arriba. Un efecto de `jump` espera a que la entidad aterrice antes de expirar.
- `characteristics` contiene los cambios que comparten esa duración. Cada objeto identifica con `name` una característica registrada, como `jump`, `carry`, `planning`, `shield`, `movement` o `gravity`. `active` la activa (`true`, por defecto) o desactiva (`false`); las demás propiedades (por ejemplo `height`, `distance`, `speed`, `accelerationDown`, `jumpAngle`) actualizan sus campos homónimos. Las propiedades omitidas no se modifican.

```js
{ type: 'BatPowerUp', powerUp: { hudId: 'hud-shield-count', fixed: false, segs: 99, characteristics: [{ name: 'shield', active: true }] } }
{ type: 'BatPowerUp', powerUp: { hudId: 'hud-thunder-count', fixed: false, steps: 99, characteristics: [{ name: 'movement', speed: 2.4 }] } }
{ type: 'BatPowerUp', powerUp: { hudId: 'hud-spring-count', fixed: false, jumps: 10, characteristics: [{ name: 'jump', height: 1.2, distance: 0.5 }] } }
```

Los efectos de distintos equipos se conservan aunque modifiquen la misma característica; sus propiedades se aplican en orden de recogida. Un efecto temporal puede superponerse a los fijos y, al terminar, se vuelve a sus valores. Recoger otro efecto temporal de la misma característica sustituye al anterior. Si se desactiva `carry`, los objetos almacenados vuelven a su posición inicial.

El PowerUp desaparece al recogerlo y permanece recogido durante la partida, incluso al perder una vida o volver al nivel. Los efectos y lo que les queda de duración se conservan al perder una vida, atravesar portales y en los checkpoints.

El HUD activa el elemento indicado por `hudId` para los efectos fijos y escribe el contador en el elemento de texto indicado para los temporales. Las definiciones antiguas como array siguen siendo compatibles: sus `steps` cuentan unidades completas de distancia y su HUD se determina por característica.
### Damage

Una entidad con `"damage": true` causa daño al jugador al tocarlo y le resta una vida. Al tocar una entidad con `hurt`, le resta una unidad de aguante. Para configurar cuánto aguante quita por contacto, indica `stamina` en `damage`:

```json
"damage": { "stamina": 2 }
```

`"damage": true` conserva el daño predeterminado de una unidad de aguante. El daño no altera el movimiento ni el estado de la entidad; cada contacto solo se aplica una vez hasta que las entidades se separan. La característica se configura en la definición de la entidad, dentro de `characteristics`.

### Hurt

Una entidad con `hurt` puede recibir daño de entidades con `damage`. Configura su aguante con `stamina`; cada contacto resta la cantidad especificada por `damage.stamina` (o 1 por defecto). Al llegar a cero, una entidad normal queda inactiva; si es el jugador, pierde una vida y recupera su aguante al reiniciar el nivel:

```json
"hurt": { "stamina": 3 }
```

Si no se indica `stamina` (o se configura `hurt: true`), el aguante inicial es 1.

### Shield

Una entidad con `shield` no recibe daño por contacto mientras dure la protección. Se configura dentro de `characteristics` con su duración en segundos:

```json
"shield": { "seconds": 5 }
```

`seconds` debe ser un número no negativo; si se omite (o se configura `"shield": true`), la duración predeterminada es de 99 segundos. `-1` mantiene la protección indefinidamente, por ejemplo para pruebas. El tiempo solo avanza durante la simulación activa. Al agotarse, la entidad puede recibir daño incluso si sigue en contacto con el atacante. El Shield original de una entidad se restablece al reiniciarla; el adquirido mediante PowerUp conserva el tiempo restante. La protección no evita la pérdida de vida por caer fuera del nivel.

Al recoger un PowerUp de Shield, el HUD muestra los segundos restantes redondeados hacia arriba. Muestra `0` sin protección y `∞` si es indefinida. La cuenta empieza al recogerlo y se detiene durante las cargas y mientras la partida no está activa.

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
- En dispositivos táctiles se bloquean los gestos y desplazamientos del navegador y se intenta activar la pantalla completa con el primer toque. Si el navegador la rechaza o no admite la API (como Safari en iPhone), el juego continúa sin ella. Algunos navegadores pueden ignorar la restricción de zoom por motivos de accesibilidad.
- El juego no utiliza campos editables, por lo que sus controles no deberían abrir el teclado virtual; el teclado físico sigue disponible.
- Los colores de los círculos del HUD se configuran para ordenador y móvil en `Hud/hud.json`: `backgroundColor` define el fondo normal, `activeBackgroundColor` el fondo de los iconos de equipo activos y `borderColor` el borde. Por defecto son gris semitransparente, amarillo semitransparente y negro, respectivamente.
- Las pistas se configuran en `GameSettings.json`, dentro de `music`; cada clave contiene `file` (ruta relativa a `index.html`), `volume` (entre 0 y 1) y `loop` (`true` para repetirla o `false` para reproducirla una vez; si se omite, se repite). Cada menú puede indicar la clave que quiere reproducir mediante su propiedad `music`, por ejemplo `menu`, `game` o `gameOver`. Si la propiedad falta o está vacía, se detiene la música activa; no se aplica una pista por defecto. El menú Audio aparece tras CompanyMenu y permite elegir si se reproduce música; empieza al aceptar y permanece desactivada al rechazar. El botón de sonido del HUD activa o desactiva las pistas sin cambiar sus volúmenes; el estado se mantiene al cambiar de menú o partida. Los navegadores pueden bloquear el audio hasta el primer clic, toque o pulsación.
- Las referencias principales están en `index.html`:
    - `thirdParty/three.js/three.module.js`
    - `thirdParty/three.js/controls/OrbitControls.js`

## Estructura funcional

- `src/Game.js` y `src/GameBootstrap.js`: definición, configuración e inicio de la instancia.
- `src/GameLifecycle.js`: inicio, reinicio y navegación entre menús y niveles.
- `src/MusicManager.js` y `GameSettings.json`: reproducción y rutas de la música de menús y partida.
- `src/GameInput.js`: entrada de teclado y acciones directas del jugador.
- `src/GameEffects.js`: daño, HUD y efectos visuales temporales.
- `src/GamePowerUps.js`: recogida y persistencia de PowerUps.
- `src/GamePhysics.js`: colisiones, soportes y movimiento inducido por el mundo.
- `src/GameLoop.js`: ciclo principal y actualización de sistemas por frame.
- `Entities/entities.json`: catálogo de entidades disponibles y sus características.
- `src/entities/Entity.js`: entidad genérica que interpreta las características y acciones.
- `src/entities/EntityFactory.js`: crea entidades a partir del catálogo JSON.
- `src/entities/characteristics/`: implementación independiente de cada característica (`Movement.js`, `Gravity.js`, `Collision.js`, `Jump.js`, `Chase.js`, `Navigation.js`, `Life.js`, `Hurt.js` y `View3d.js`).
- `Levels/Level1.js`: definición de la pantalla inicial, sus modelos y las posiciones de inicio.
- `Levels/Level2.js`: nivel básico de prueba conectado mediante portales.
- `Menus/GameOver.json`: configuración del título, botones y acciones del menú Game Over.
- `Menus/MainMenu.json`: configuración de la pantalla inicial y su botón para empezar.
- `Menus/Controls.json`: controles disponibles durante la partida.
- `Menus/IntroP0101.json` a `Menus/IntroP0104.json`: páginas navegables de introducción.
- `Menus/Credits.json`: pantalla de créditos.
- `Menus/menus.json`: manifiesto de los ficheros JSON de menú que debe cargar el juego.
- `src/menus/Menu.js`: renderer genérico de menús configurados mediante JSON.
- `src/menus/MenuManager.js`: carga y registro de todos los menús declarados en el manifiesto.
- `Assets/`: carpeta para imágenes utilizadas por los menús.
- `index.html` y `styles.css`: interfaz de controles, vidas y pantalla de Game Over.

Los menús se definen mediante un JSON por menú. Para añadir otro menú, crea su fichero dentro de `Menus` y añade su `id` y su fichero al manifiesto `Menus/menus.json`. La propiedad opcional `music` selecciona una clave de `GameSettings.json` (`music`); si se omite o se deja como cadena vacía, el menú no reproduce música y detiene cualquier pista activa. Por ejemplo:

```json
{
    "id": "MainMenu",
    "music": "menu"
}
```

Todos los elementos se declaran en `entities` y su `type` determina cómo se visualizan y qué acciones realizan:

```json
{
    "id": "start",
    "type": "button",
    "label": "Empezar juego",
    "action": { "name": "startGame", "level": "Level1" },
    "position": { "x": "50%", "y": "65%", "anchorX": 50, "anchorY": 50 }
}
```

La posición de los elementos también se configura en JSON. `position` mueve el contenedor del menú, `titlePosition` mueve el título y cada acción puede tener su propia `position`. `x` y `y` aceptan valores CSS como `"50%"` o `"120px"`; `anchorX` y `anchorY` indican el punto de anclaje en porcentaje.

Los menús pueden tener una imagen de fondo mediante `background`. La ruta se resuelve desde el fichero JSON del menú. `fit` acepta los valores de `object-fit` y `objectPosition` controla el encuadre:

```json
{
    "background": {
        "src": "../Assets/Menus/BatmanBackground.jpg",
        "fit": "cover",
        "objectPosition": "center",
        "opacity": 0.8
    }
}
```

Las imágenes que deben aparecer por delante se declaran como entidades de tipo `image`. Pueden posicionarse, dimensionarse y ordenarse con `zIndex`; las rutas también se resuelven desde el fichero JSON del menú.

Las acciones de los botones pueden recibir parámetros. Para iniciar la partida en un nivel concreto, configura `startGame` así:

```json
{
    "action": { "name": "startGame", "level": "Level2" }
}
```

Para navegar a otro menú, usa `goToMenu` e indica el identificador del menú sin la extensión `.json`:

```json
{
    "action": { "name": "goToMenu", "menu": "main-menu" }
}
```

```json
{
    "entities": [
        {
            "id": "logo",
            "type": "image",
            "src": "../Assets/logo.png",
            "alt": "Logo del juego",
            "action": { "name": "startGame", "level": "Level1" },
            "width": "240px",
            "objectFit": "contain",
            "zIndex": 2,
            "position": { "x": "50%", "y": "18%", "anchorX": 50 }
        }
    ]
}
```

También se puede añadir `action` a una entidad de tipo `text`. Tanto las imágenes como los textos
interactivos se pueden activar con el ratón, con `Enter` o con la barra espaciadora, igual que un
botón:

```json
{
    "id": "skip",
    "type": "text",
    "text": "Continuar",
    "action": { "name": "goToMenu", "menu": "main-menu" }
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
            "action": { "name": "startGame", "level": "Level1" },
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
        { type: 'CaveTile', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1 }
    ]
};
```

Cada entrada de `entities` representa un elemento de la pantalla. `type` debe coincidir con una entidad del catálogo; `x`, `y` y `z` definen su posición. Las características se declaran una sola vez en `Entities/entities.json` y se aplican a todas las instancias de ese tipo. Los parámetros geométricos como `width`, `depth` y `height` se escriben en la instancia del nivel cuando dependen de cada objeto.

La cámara se configura en cada nivel mediante el objeto `cameras`. `orthographicDistance` define el tamaño de la vista isométrica, `perspectiveDistance` la distancia de la vista con perspectiva y `target` el punto al que miran ambas cámaras, expresado como coordenadas `{ x, y, z }`. El objetivo es opcional y por defecto es `{ x: 0, y: 0, z: 0 }`. Si se omiten las distancias, se usa `cameras.distance` como valor común; si tampoco existe, se utiliza `12`.

```js
const Level1 = {
    name: 'Room01',
    cameras: {
        orthographicDistance: 5,
        perspectiveDistance: 8,
        target: { x: 0, y: 0, z: 0 }
    },
    entities: []
};
```

Las luces de la escena se configuran en cada nivel mediante el array `lights`. Cada entrada elige un tipo con `type` (`ambient`, `hemisphere`, `directional`, `spot` o `point`) y sus propios parámetros. Si un nivel no declara `lights`, se aplica un set por defecto (`ambient` + `hemisphere` + `directional` en blanco).

```js
const Level1 = {
    lights: [
        { type: 'ambient', color: { r: 255, g: 255, b: 255 }, intensity: 0.7 },
        { type: 'hemisphere', skyColor: { r: 255, g: 255, b: 255 }, groundColor: { r: 102, g: 112, b: 133 }, intensity: 0.45 },
        { type: 'directional', position: { x: 10, y: 20, z: 10 }, color: { r: 255, g: 220, b: 180 }, intensity: 1.3 }
    ],
    entities: []
};
```

Cada tipo de luz admite sus propios parámetros:

- `ambient`: `color` (RGB `0`-`255`) e `intensity`.
- `hemisphere`: `skyColor`, `groundColor` (ambos RGB `0`-`255`) e `intensity`.
- `directional`: `position` (`x`, `y`, `z`), `color` (RGB `0`-`255`) e `intensity`. Es la única luz visible en el modo Debug (cubo de color en su posición).
- `spot`: `position`, `target` (`x`, `y`, `z` del punto al que apunta el cono), `color`, `intensity`, `angle` (grados), `penumbra`, `distance`, `decay` y `blinking`. Visible en el modo Debug.
- `point`: `position`, `color`, `intensity`, `distance` y `decay`. Visible en el modo Debug.

Para que una luz `spot` balancee su objetivo, define conjuntamente `targetFrom`, `targetTo` (coordenadas `x`, `y`, `z`) y `targetSpeed` (unidades por segundo, no negativa). El objetivo empieza en `targetFrom`, se desplaza a velocidad constante hasta `targetTo` y vuelve en bucle; si también se indica `target`, prevalece `targetFrom`. Una velocidad de `0` lo deja parado.

Con `blinking: { minSeg: 1, maxSeg: 4 }`, la luz se apaga brevemente a intervalos aleatorios de entre 1 y 4 segundos y recupera su intensidad. Ambos valores deben ser números finitos no negativos, con `minSeg` menor o igual que `maxSeg`; si son iguales, el intervalo es fijo. Si se omite `blinking`, está desactivado. Puede combinarse con el balanceo del objetivo.

```js
{ type: 'spot', position: { x: 0, y: 5, z: 0 },
  targetFrom: { x: -2, y: 0, z: 0 }, targetTo: { x: 2, y: 0, z: 0 },
  targetSpeed: 1 }
```

### Características de las entidades

Las características se escriben dentro de `characteristics`. Una característica con valor `true` se activa sin parámetros; una característica con un objeto permite configurar sus valores:

```json
{
    "Player": {
        "characteristics": {
            "navigation": true,
            "movement": { "speed": 3 },
            "gravity": { "acceleration": 18 },
            "jump": { "height": 1.2 },
            "life": { "lives": 3 },
            "collision": {
                "boundingBox": {
                    "width": 0.8,
                    "height": 1,
                    "depth": 0.5,
                    "offset": { "x": 0, "y": 0, "z": 0 }
                }
            }
        }
    }
}
```

- `navigation`: permite controlar la entidad con las flechas `ArrowUp`, `ArrowDown`, `ArrowLeft` y `ArrowRight`. No tiene parámetros. Debe combinarse con `movement` para que la entidad se desplace.
ejemplo:
```json
    "navigation": true
```

- `movement`: permite mover la entidad. `speed` indica la velocidad en unidades por segundo. `turnSpeed` (radianes por segundo, por defecto `12`) controla la velocidad a la que el modelo gira hacia la dirección de avance; `0` hace el giro instantáneo.
ejemplo:
```json
    "movement": { 
        "speed": 3,  -->  velocidad con la que se va a mover la entidad 
        "turnSpeed": 12  -->  velocidad de giro (0 = instantáneo)
    }
```
- `gravity`: aplica gravedad vertical. `accelerationUp` controla la subida y `accelerationDown` la caída. Como alternativa, `acceleration` establece ambas; si se omite, se usa `18`. Los valores deben ser números positivos.
ejemplo:
```json
    "gravity": { 
        "accelerationUp": 15,
        "accelerationDown": 15
    }
```
- `jump`: permite saltar con la barra espaciadora cuando la entidad está controlada. `height` indica la altura sobre el punto de despegue y `distance` la distancia horizontal prevista para un aterrizaje a la misma altura. Ambas se calculan con las aceleraciones de subida y caída de `gravity` (por defecto, `18`). La simulación por fotogramas aproxima la altura y el alcance calculados. Con `distance`, se avanza automáticamente en la dirección del despegue durante la subida y la caída; `planning` permite cambiar esa dirección y mantiene la velocidad horizontal si la caída continúa por debajo del punto de despegue. Sin `planning`, el desplazamiento propio está limitado a `distance`, sin contar el causado por elementos externos. Obstáculos, superficies a otra altura o variaciones de gravedad pueden alterar el alcance. `boost` aumenta la altura y se tiene en cuenta al calcular la velocidad horizontal. Si se configura `distance`, esta prevalece sobre `angle` y `planning.jumpAngle`. Sin `distance`, se conserva el comportamiento anterior: sin `planning`, durante la subida solo se avanza mientras se pulsa una dirección, sin cambiar el rumbo del despegue; al soltarla se sube verticalmente y al caer no hay movimiento horizontal. Con `planning`, se puede cambiar de dirección tanto al subir como al caer.
ejemplo:
```json
    "jump": { 
        "height": 1.2,
        "distance": 3
    }
```
- `boost`: añade altura al salto de una entidad que está apoyada encima. `height` usa las mismas unidades que `jump`; al saltar se suman ambas alturas antes de calcular la velocidad inicial. Solo se aplica desde encima de la entidad.
ejemplo:
```json
    "boost": {
        "height": 2
    }
```
- `planning`: permite cambiar de dirección durante la subida y la caída de un salto iniciado con `jump`. También permite cambiar de dirección durante el salto y la caída en vuelos que no proceden de `jump`. Sin `planning`, los saltos con `distance` mantienen el rumbo de despegue; los demás avanzan durante la subida solo mientras se pulsa una dirección y descienden verticalmente. Los vuelos que no proceden de `jump` conservan en el aire la dirección del despegue. `jumpAngle`, opcional, sustituye al ángulo de `jump`, salvo que este configure `distance`.
ejemplo:
```json
    "planning": true
```
- `life`: asigna vidas a la entidad. `lives` indica el número inicial y máximo de vidas. También se acepta `maxLives` como nombre alternativo.
ejemplo:
```json
    "life": { 
        "lives": 3 
    },
```
- `collision`: activa las colisiones únicamente cuando contiene algún volumen. Puede ser un objeto o un array de volúmenes. Cada volumen es un `boundingBox` (caja con `width`, `height` y `depth`) o un `cylinder` (cilindro vertical con `radius` y `height`). `offset` es opcional y desplaza el volumen con `x`, `y` y `z`; en el cilindro solo le afecta el giro en Y de la instancia. Si una entidad no tiene ningún volumen, no colisiona.
```json
    "collision": [
        { "cylinder": { "radius": 0.4, "height": 1.5, "offset": { "x": 0, "y": 0, "z": 0 } } }
    ]
```
ejemplo:
```json
    "collision": { 
        "radius": 0.6, 
        "boundingBox": { 
            "width": 0.8, 
            "height": 1, 
            "depth": 0.5 
        } 
    }
```
- `fxSound`: asocia sonidos de `GameSettings.json` a estados de `animation` o al contacto con el jugador. `collision` reproduce el FX una vez por contacto, tanto lateral como vertical, y requiere la característica `collision`, pero no `animation`. `speed` es la velocidad de reproducción, positiva y opcional (por defecto `1`). También puede sobrescribirse en la instancia del nivel.
```json
    "fxSound": {
        "collision": { "id": "playerJump", "speed": 1 }
    }
```
- `chase`: la entidad avanza en línea recta en una dirección hasta colisionar y entonces elige al azar otra dirección libre. Necesita `movement`.
  - `directions`: `4` (norte, sur, este, oeste; por defecto), `8` (añade noreste, noroeste, sureste y suroeste) o `2` (solo la dirección inicial y su opuesta: con `north` alterna entre norte y sur, con `east` entre este y oeste).
  - `direction`: dirección inicial (`north`, `south`, `east`, `west`, y con 8 también `northeast`, `northwest`, `southeast`, `southwest`). Por defecto `north`.
  - Si la instancia del nivel define `rotation.y`, la dirección inicial se toma de la orientación de la entidad (la más cercana entre las disponibles) y `direction` se ignora.

ejemplo:
```json
    "chase": { "direction": "north", "directions": 8 },
```
- `patrol`: la entidad avanza en línea recta y, al colisionar, gira 45° siempre hacia el mismo lado hasta tener paso libre. Necesita `movement`. Toda la lógica está en `Patrol.js`.
  - `direction`: dirección inicial (`north`, `northeast`, `east`, `southeast`, `south`, `southwest`, `west`, `northwest`). Por defecto `north`.
  - `turn`: `right` (sentido horario, por defecto) o `left`.
  - Ambas opciones se pueden definir o sobrescribir en la instancia del nivel con `"patrol": { "direction": "east", "turn": "left" }`.
```json
    "patrol": { "direction": "north", "turn": "right" },
```
- `pushable`: la entidad se desplaza en la dirección en que la empuja otra entidad con movimiento (el jugador, entidades con `navigation` o enemigos con `chase`) al colisionar con ella. Si detrás hay un obstáculo, no se mueve y bloquea como cualquier otra colisión; necesita `collision`. `resistance` (`0` a `1`, por defecto `0`) frena al empujador: se mueve ese porcentaje menos que él (`0` = sin resistencia, `1` = inamovible); se aplica a la entidad empujada directamente, no a las encadenadas.
```json
    "pushable": { "resistance": 0.5 }
```
- `portal`: carga otro nivel cuando una entidad con `navigation` colisiona con él. Configura `level` y el nombre de la instancia `Portal_*` de destino en `door`; el jugador aparece delante de ese portal, hacia el interior del nivel y mirando en esa dirección.
  Para abrir un menú al colisionar con el jugador, usa `menu` en lugar de `level` y especifica su identificador del manifiesto. Con `type: 'endgame'` (valor predeterminado) termina la partida y descarga las entidades y los recursos de los niveles activos y precargados.

ejemplo:
```js
{ type: 'Portal', x: 3, y: 0, z: 0, width: 1, depth: 1, height: 2,
    portal: { level: 'Level2', door: 'Portal_Oeste_X-3.25_Z0.5' } }
{ type: 'Portal', x: 0, y: 0, z: 0, width: 1, depth: 1, height: 2,
    portal: { menu: 'Credits', type: 'endgame' } }
```
- `view3d`: carga un modelo 3D mediante los loaders locales de Three.js. `path` es la ruta al fichero `.obj`, `.glb` o `.gltf`; `texture` permite sustituir dinámicamente la textura y `scale` es opcional y por defecto vale `1`. La orientación se configura en cada instancia del nivel con `rotation` en grados sobre los ejes `x`, `y` y `z`.
ejemplo:
```json
    "view3d": { 
        "path": "./Models/tile.glb", 
        "scale": 1 
    },
```

Ejemplo de una entidad con modelo, navegación y colisión:

```json
{
    "Tile": {
        "characteristics": {
            "navigation": true,
            "movement": { "speed": 2 },
            "view3d": { "path": "./Models/tile.glb", "scale": 1 },
            "collision": {
                "boundingBox": {
                    "width": 1,
                    "height": 0.5,
                    "depth": 1
                }
            }
        }
    }
}
```

La implementación de cada característica está en su propio fichero dentro de `src/entities/characteristics/`. `Entity.js` instancia las características declaradas y los módulos `Game*.js` coordinan sus acciones durante el juego.

`collision` también puede ser un array para definir varios volúmenes de colisión. Cada elemento puede contener un `boundingBox` o un `radius`; la entidad colisiona si cualquiera de ellos se solapa:

```json
{
    "Enemy": {
        "characteristics": {
            "collision": [
                { "boundingBox": { "width": 0.8, "height": 1.2, "depth": 0.8, "offset": { "y": 0 } } },
                { "radius": 0.35, "offset": { "y": 1.2 } }
            ]
        }
    }
}
```

En este ejemplo, la primera caja cubre la base de la entidad y la segunda crea un volumen circular aproximado en forma de caja a `1.2` unidades de altura. `radius` define la mitad del ancho, profundidad y altura de ese volumen; `offset` permite desplazar cada volumen respecto al origen de la entidad. La configuración antigua con un único objeto `boundingBox` sigue siendo válida.

Para añadir una entidad disponible, añade una nueva clave al JSON con sus `characteristics` y su `visual`, y después úsala en `Levels/Level1.js`. La entidad del nivel puede añadir parámetros propios de esa instancia, como las dimensiones de un edificio:

```js
{ type: 'CaveTile', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1 }
```

## Próximos pasos

- Cambiar la caracteristica chase por dos:
    - pursuer (entidad que buscará a otra entidad target)
    ejemplo:
```js
    { "pursuer": true }
```

    - target (entidad que es buscada por otra entidad pursuer)
    ejemplo:
```js
    { "target": true }
```

- Modificar la entidad movement para agregar que tipo de movimiento
    - type : "free" --> movimiento libre (se usa para el player o para una entidad pursuer), Valor por defecto, sino se pone nada en la entidad en el fichero de nivel.
    - type : "fixedPath" --> movimiento fijo siguiendo un path. Los puntos y si hace recorrido en bucle se define en el nivel en la entidad especñifica
    - type : "bounce"  --> movimiento en una direccion hasta colisionar y rebota en el angulo indicado. La direccion y el angulo de rebote se define en el nivel en la entidad específica.
 
    En el fichero Level hay que indicar los puntos por los que debe moverse la entidad, cuando
    el tipo de movement es fixedPath.
        points : [ --> array con las coordenadas de los puntos del path
            { x: 1 , y: 1 , z : 1} 
        ],


      
