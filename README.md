# Batman - Isométrico
## Llamadas del bucle principal

Se muestran las llamadas principales del código del juego, incluidas las condicionales y los callbacks de transición. Las funciones compartidas se desarrollan una sola vez cuando aparecen en el árbol; no se desglosan las funciones de JavaScript, del navegador ni de Three.js.

## Checkpoints

Una entidad puede actuar como checkpoint si su definición incluye `"checkpoint": true` y tiene una colisión configurada. Al tocarla, desaparece y se guardan en una cookie el nivel, el punto de entrada por la puerta, las vidas, los PowerUps activos y las recogidas de PowerUp consumidas por el jugador. El menú principal muestra «Continuar» cuando existe un checkpoint válido; las recogidas guardadas no reaparecen al cargarlo. El `BatSignal` de P01R010 está configurado como checkpoint.

La característica `CheckpointCharacteristic` gestiona la recogida, la persistencia, la restauración y la conexión con el menú; `Game` delega en ella desde el bucle y el reinicio.

## Conveyors

Una entidad puede transportar a las entidades apoyadas sobre ella si su definición incluye `"conveyor": true` y tiene colisión. La dirección se configura en la instancia del nivel, por ejemplo `conveyor: { direction: 'east', speed: 1.2 }`. Las direcciones válidas son `north`, `northeast`, `east`, `southeast`, `south`, `southwest`, `west` y `northwest`; la velocidad es opcional y por defecto es `1.2`.

## Elevator

Una entidad puede desplazarse verticalmente en bucle entre dos alturas al añadir la propiedad `elevator` en su instancia dentro de un fichero de nivel. Esto permite aplicarla a cualquier tipo de entidad sin modificar `Entities/entities.json`:

```js
{
  type: 'Platform',
  x: 0,
  y: 0,
  z: 0,
  elevator: {
    speed: 1.5,
    minY: 0,
    maxY: 4
  }
}
```

La velocidad es positiva y se expresa en unidades por segundo; `minY` y `maxY` son obligatorios y deben definir un intervalo válido. Las entidades apoyadas sobre el ascensor se desplazan con él.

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

- `GameLoop.ts` — `Game._tick`
  - `Debug.ts` — `Debug.update`
    - `Entity.ts` — `Entity.getCollisionBoundsAt`
      - `Collision.ts` — `CollisionCharacteristic.getBoundsAt`
        - `Collision.ts` — `resolveValue`
        - `Collision.ts` — `rotatedBounds`
    - `Debug.ts` — `Debug._updateBoundsHelper`
      - `Debug.ts` — `Debug._toThreeBox`
    - `Debug.ts` — `Debug._countLevelPolys`
    - `Entity.ts` — `Entity.getPosition`
    - `LightManager.ts` — `LightManager.getDebugText`
      - `DirectionalLightController.ts` — `DirectionalLightController.getDebugText`
      - `PointLightController.ts` — `PointLightController.getDebugText`
      - `SpotLightController.ts` — `SpotLightController.getDebugText`
    - `CameraManager.ts` — `CameraManager.getDebugDistance`
  - `GameEffects.ts` — `Game._updateHud`
    - `Hud.ts` — `Hud.setVisible`
    - `Entity.ts` — `Entity.getCharacteristic`
    - `Entity.ts` — `Entity.has`
    - `Hud.ts` — `Hud.setImageState`
    - `Hud.ts` — `Hud.update`
  - `GameLoop.ts` — `Game._continueAfterLevelTransition`
    - `GameLoop.ts` — `Game._scheduleTick`
      - `GameLoop.ts` — `Game._tick`
  - `GameLoop.ts` — `Game._updateAnimations`
    - `Entity.ts` — `Entity.has`
    - `Entity.ts` — `Entity.getCharacteristic`
    - `Animation.ts` — `AnimationCharacteristic.update`
  - `GameEffects.ts` — `Game._updateSmoke`
    - `SmokeEffect.ts` — `SmokeEffect.update`
    - `SmokeEffect.ts` — `SmokeEffect.dispose`
    - `GameEffects.ts` — `Game._finishLifeLoss`
      - `Life.ts` — `LifeCharacteristic.isAlive`
      - `LevelManager.ts` — `LevelManager.unloadAllLevels`
        - `StaticGeometryBatch.ts` — `StaticGeometryBatch.clear`
        - `LevelManager.ts` — `LevelManager.disposeEntity`
          - `Animation.ts` — `AnimationCharacteristic.dispose`
          - `LevelManager.ts` — `LevelManager.disposeObject`
        - `Debug.ts` — `Debug.clearLevel`
      - `GamePhysics.ts` — `Game._setNavigationEnabled`
        - `Entity.ts` — `Entity.getCharacteristic`
        - `Navigation.ts` — `NavigationCharacteristic.setEnabled`
          - `Navigation.ts` — `NavigationCharacteristic.clear`
      - `Menu.ts` — `Menu.hide`
      - `Menu.ts` — `Menu.show`
      - `GameLifecycle.ts` — `Game.resetLevel`
        - `LevelManager.ts` — `LevelManager.resetLevel`
          - `Entity.ts` — `Entity.reset`
            - `Entity.ts` — `Entity.setPosition`
            - `Movement.ts` — `MovementCharacteristic.resetState`
            - `Jump.ts` — `JumpCharacteristic.resetState`
            - `Hurt.ts` — `HurtCharacteristic.resetState`
            - `Chase.ts` — `ChaseCharacteristic.reset`
          - `LevelManager.ts` — `LevelManager.placeAtEntryPoint`
          - `CameraManager.ts` — `CameraManager.reset`
  - `Entity.ts` — `Entity.getCharacteristic`
  - `Navigation.ts` — `NavigationCharacteristic.getDirection`
  - `GameInput.ts` — `Game._getCameraRelativeDirection`
  - `Entity.ts` — `Entity.resolveMovementDirection`
    - `Planning.ts` — `PlanningCharacteristic.resolveMovementDirection`
      - `Entity.ts` — `Entity.getCharacteristic`
      - `Jump.ts` — `JumpCharacteristic.getPhase`
      - `Entity.ts` — `Entity.has`
      - `Movement.ts` — `MovementCharacteristic.getAirDirection`
  - `Entity.ts` — `Entity.getPosition`
  - `GamePhysics.ts` — `Game._respondToDoorEntry`
    - `Entity.ts` — `Entity.getCollisionBoundsAt`
    - `Collision.ts` — `CollisionCharacteristic.overlapsAny`
      - `Collision.ts` — `CollisionCharacteristic.overlaps2d`
      - `Collision.ts` — `CollisionCharacteristic.overlapsY`
  - `GamePhysics.ts` — `Game._entityCollides`
    - `Entity.ts` — `Entity.getCharacteristic`
    - `Collision.ts` — `CollisionCharacteristic.collidesAt`
      - `Collision.ts` — `CollisionCharacteristic.getBoundsAt`
      - `Portal.ts` — `PortalCharacteristic.checkEntry`
        - `Entity.ts` — `Entity.has`
        - `Entity.ts` — `Entity.getCharacteristic`
        - `Portal.ts` — `PortalCharacteristic.getDestination`
        - `Entity.ts` — `Entity.getCollisionBoundsAt`
        - `Collision.ts` — `CollisionCharacteristic.overlapsAny`
        - `GameLifecycle.ts` — `Game.loadLevel`
          - `LevelManager.ts` — `LevelManager.loadLevel`
            - `Entity.ts` — `Entity.getCharacteristic`
            - `StaticGeometryBatch.ts` — `StaticGeometryBatch.clear`
            - `Debug.ts` — `Debug.clearLevel`
            - `CameraManager.ts` — `CameraManager.applyLevelDistances`
            - `LightManager.ts` — `LightManager.applyLevelConfig`
            - `GameLifecycle.ts` — `Game.onResize`
              - `CameraManager.ts` — `CameraManager.onResize`
            - `Entity.ts` — `Entity.reset`
            - `EntityFactory.ts` — `EntityFactory.create`
            - `Entity.ts` — `Entity.has`
            - `Entity.ts` — `Entity.transferPowerUpsTo`
            - `GamePowerUps.ts` — `Game._applyConsumedPowerUps`
              - `Entity.ts` — `Entity.has`
              - `GamePowerUps.ts` — `Game._powerUpKey`
            - `LevelManager.ts` — `LevelManager.placeAtEntryPoint`
            - `Debug.ts` — `Debug.initializeLevel`
            - `GamePhysics.ts` — `Game._setNavigationEnabled`
            - `StaticGeometryBatch.ts` — `StaticGeometryBatch.build`
            - `LevelManager.ts` — `LevelManager.preloadLinkedLevels`
              - `Entity.ts` — `Entity.has`
              - `Entity.ts` — `Entity.getCharacteristic`
              - `Portal.ts` — `PortalCharacteristic.getDestination`
              - `EntityFactory.ts` — `EntityFactory.create`
              - `LevelManager.ts` — `LevelManager.disposeEntity`
      - `Entity.ts` — `Entity.has`
      - `Entity.ts` — `Entity.getCollisionBoundsAt`
      - `Collision.ts` — `CollisionCharacteristic.overlapsAny`
      - `Pushable.ts` — `PushableCharacteristic.allowsPass`
        - `Pushable.ts` — `PushableCharacteristic.push`
          - `GamePhysics.ts` — `Game._entityCollides`
          - `Entity.ts` — `Entity.getCharacteristic`
          - `Movement.ts` — `MovementCharacteristic.turn`
            - `Entity.ts` — `Entity.has`
  - `GameLoop.ts` — `Game._continueAfterLevelTransition`
  - `Gravity.ts` — `GravityCharacteristic.updateAll`
    - `Gravity.ts` — `GravityCharacteristic.applyCeiling`
      - `Entity.ts` — `Entity.has`
      - `Entity.ts` — `Entity.getCharacteristic`
      - `Entity.ts` — `Entity.getCollisionBoundsAt`
      - `Collision.ts` — `CollisionCharacteristic.overlaps2d`
    - `Gravity.ts` — `GravityCharacteristic.getGroundY`
      - `Entity.ts` — `Entity.getCharacteristic`
      - `Gravity.ts` — `GravityCharacteristic.getLandingHeight`
        - `Entity.ts` — `Entity.getCollisionBoundsAt`
        - `Collision.ts` — `CollisionCharacteristic.overlaps2d`
    - `Gravity.ts` — `GravityCharacteristic.update`
  - `Entity.ts` — `Entity.update`
    - `Planning.ts` — `PlanningCharacteristic.resolveFacing`
      - `Entity.ts` — `Entity.has`
    - `Entity.ts` — `Entity.perform`
      - `Entity.ts` — `Entity.can`
        - `Entity.ts` — `Entity.has`
      - `Movement.ts` — `MovementCharacteristic.move`
        - `Movement.ts` — `MovementCharacteristic.turn`
      - `Jump.ts` — `JumpCharacteristic.jump`
        - `Entity.ts` — `Entity.getCharacteristic`
        - `Movement.ts` — `MovementCharacteristic.getAirDirection`
    - `Entity.ts` — `Entity.has`
    - `Jump.ts` — `JumpCharacteristic.updateState`
      - `Jump.ts` — `JumpCharacteristic.resetState`
      - `Jump.ts` — `JumpCharacteristic.getPhase`
    - `Animation.ts` — `AnimationCharacteristic.updateState`
      - `Animation.ts` — `AnimationCharacteristic.setState`
  - `Entity.ts` — `Entity.advancePowerUps`
    - `PowerUp.ts` — `PowerUpCharacteristic.advance`
      - `Jump.ts` — `JumpCharacteristic.canExpire`
        - `Jump.ts` — `JumpCharacteristic.getPhase`
      - `Carry.ts` — `CarryCharacteristic.onExpire`
        - `Entity.ts` — `Entity.reset`
  - `GameLoop.ts` — `Game._updateNavigatedEntities`
    - `Entity.ts` — `Entity.has`
    - `Entity.ts` — `Entity.getPosition`
    - `Entity.ts` — `Entity.getCharacteristic`
    - `Navigation.ts` — `NavigationCharacteristic.update`
      - `Navigation.ts` — `NavigationCharacteristic.getDirection`
      - `Entity.ts` — `Entity.resolveMovementDirection`
      - `Entity.ts` — `Entity.getPosition`
      - `GamePhysics.ts` — `Game._entityCollides`
      - `Entity.ts` — `Entity.update`
    - `Entity.ts` — `Entity.advancePowerUps`
  - `GamePowerUps.ts` — `Game._collectPowerUps`
    - `Entity.ts` — `Entity.has`
    - `Entity.ts` — `Entity.getPosition`
    - `Entity.ts` — `Entity.getCollisionBoundsAt`
    - `Collision.ts` — `CollisionCharacteristic.overlaps2d`
    - `Entity.ts` — `Entity.getCharacteristic`
    - `Entity.ts` — `Entity.addPowerUp`
      - `PowerUp.ts` — `PowerUpCharacteristic.addTo`
        - `Entity.ts` — `Entity.has`
    - `GamePowerUps.ts` — `Game._powerUpKey`
  - `GameLoop.ts` — `Game._updateEntities`
    - `Entity.ts` — `Entity.has`
    - `Entity.ts` — `Entity.getCharacteristic`
    - `Chase.ts` — `ChaseCharacteristic.update`
      - `Chase.ts` — `ChaseCharacteristic.getMove`
        - `Chase.ts` — `ChaseCharacteristic.getDirection`
        - `Entity.ts` — `Entity.resolveMovementDirection`
        - `Planning.ts` — `PlanningCharacteristic.canChangeDirection`
        - `Chase.ts` — `isFree`
          - `Chase.ts` — `nextOf`
          - `GamePhysics.ts` — `Game._entityCollides`
        - `Chase.ts` — `ChaseCharacteristic.changeDirection`
          - `Chase.ts` — `isFree`
        - `Chase.ts` — `nextOf`
        - `GamePhysics.ts` — `Game._entityCollides`
      - `Gravity.ts` — `GravityCharacteristic.getGroundY`
      - `Entity.ts` — `Entity.update`
    - `Damage.ts` — `DamageCharacteristic.update`
      - `Entity.ts` — `Entity.getPosition`
      - `Entity.ts` — `Entity.getCollisionBoundsAt`
      - `Damage.ts` — `overlaps`
        - `Entity.ts` — `Entity.getPosition`
        - `Entity.ts` — `Entity.getCollisionBoundsAt`
        - `Damage.ts` — `expandBounds`
        - `Collision.ts` — `CollisionCharacteristic.overlapsAny`
      - `Damage.ts` — `registerContact`
      - `Entity.ts` — `Entity.has`
      - `Entity.ts` — `Entity.getCharacteristic`
      - `Hurt.ts` — `HurtCharacteristic.takeDamage`
      - `GameEffects.ts` — `Game.onControlledEntityHit`
        - `Entity.ts` — `Entity.getCharacteristic`
        - `Life.ts` — `LifeCharacteristic.lose`
  - `GamePhysics.ts` — `Game._hasNavigationEntityFallen`
    - `Entity.ts` — `Entity.getPosition`
  - `GameEffects.ts` — `Game.onControlledEntityHit`
  - `GameLoop.ts` — `Game._scheduleTick`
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
- Barra espaciadora: saltar cuando se ha obtenido la característica `jump`.
- `Ctrl`: guardar una entidad `Storable` al estar encima de ella, o volver a colocar la entidad guardada debajo del personaje.
- `W`: acercar la cámara.
- `S`: alejar la cámara.
- `A`: girar la cámara 90 grados a la izquierda.
- `D`: girar la cámara 90 grados a la derecha.
- `P`: alternar entre vista isométrica y vista con perspectiva.
- `Z`: activar o desactivar el modo Debug.
- `R`: reiniciar la cámara.

Al pulsar `Z`, el panel muestra FPS y `Polys`: el total de triángulos de las geometrías de las entidades del nivel cargado, incluidas las ocultas o almacenadas. No incluye contornos ni pasadas de sombras; se actualiza cada 250 ms.

Las entidades con la característica `carry` pueden guardar entidades con `storable` al pulsar `Ctrl` mientras están apoyadas encima. Al volver a pulsar `Ctrl`, si el portador está apoyado en otra entidad, la última entidad guardada aparece en su posición y este queda encima, incluso si hay obstáculos en esa posición. Si el portador tiene `jump`, también salta al reaparecer la entidad. Al salir del nivel, las entidades guardadas se devuelven a su posición inicial y dejan de estar almacenadas. Batman comienza sin `carry` ni `jump`; sus iconos en el HUD permanecen grises hasta adquirirlas.

### PowerUp

Una entidad con `powerUp` y `collision` concede una característica al entrar en contacto con una entidad con `navigation`. Se configura en la instancia del nivel:

```js
{ type: 'BatBag', x: 0, y: 0.5, z: -2,
  powerUp: { characteristic: 'jump', options: { height: 2 }, steps: 10 } }
```

`characteristic` admite `jump`, `carry`, `pushable`, `planning` y `shield`; `options` es opcional y utiliza las opciones habituales de esa característica. `steps` debe ser un entero positivo o `null` para duración indefinida. Un paso equivale a una unidad de distancia horizontal efectivamente recorrida; estar parado, saltar en vertical o intentar atravesar una pared no consume pasos. Si la entidad ya tiene esa característica, mantiene la original. En el caso de `shield`, su duración en segundos también limita el efecto: usa `steps: null` para que solo dependa del tiempo.

Para quitar una característica adquirida mediante PowerUp, configura `action: 'remove'` sin `steps` ni `options`:

```js
{ type: 'BatPowerUp', x: 0, y: 0.5, z: -2,
  powerUp: { action: 'remove', characteristic: 'shield' } }
```

La pérdida dura hasta adquirirla de nuevo; no elimina características originales. Si se elimina `carry`, los objetos almacenados vuelven a su posición inicial. Tanto al conceder como al quitar la característica, la recogida desaparece y aparece humo, incluso si la entidad ya tenía o no tenía la característica.

El PowerUp desaparece al recogerlo y permanece recogido durante la partida, incluso al perder una vida o volver al nivel. El efecto y los pasos restantes se conservan al perder una vida y atravesar portales; para `shield` también se conservan los segundos restantes y se guardan en los checkpoints. La BatBag de P01R004 concede `carry` indefinidamente, las BatBoots de P01R012 conceden `jump` indefinidamente y el BatPowerUp de P01R011 concede `shield` durante 99 segundos.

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

## Generar el build y ejecutar

Requisitos:

- Node.js y npm.
- PowerShell, desde Windows.

Ejecuta los siguientes comandos desde la raíz del proyecto y en este orden:

1. Compila primero los ficheros TypeScript de `src/`:

```powershell
$src = Get-ChildItem .\src -Recurse -Filter *.ts | ForEach-Object FullName
npx --yes -p typescript@5.9.3 tsc --target ES2022 --module ES2020 --moduleResolution node --lib ES2022,DOM,DOM.Iterable --skipLibCheck --rootDir src --outDir build $src
```

2. Compila después los niveles TypeScript en `Levels/`:

```powershell
$levels = Get-ChildItem .\Levels -Filter *.ts | ForEach-Object FullName
npx --yes -p typescript@5.9.3 tsc --target ES2022 --module ES2020 --moduleResolution node --lib ES2022,DOM,DOM.Iterable --skipLibCheck --rootDir Levels --outDir build\Levels $levels
```

3. Levanta un servidor local:

- Recomendado: usa la extensión **Live Server** de VS Code. Abre la carpeta del proyecto y haz clic derecho en `index.html` → **Open with Live Server**.
- Alternativa con Python:

```powershell
python -m http.server 8000
```

4. Abre `http://localhost:8000` o la URL indicada por Live Server.

Los comandos de compilación deben repetirse después de modificar ficheros en `src/` o `Levels/`. `index.html` carga los JavaScript generados desde `build/`, por lo que no se puede iniciar directamente desde el sistema de archivos ni omitir la compilación.

### Live Server

- Live Server sirve los archivos desde `http://127.0.0.1:5500/` (puerto por defecto).
- Es necesario ejecutar el juego mediante un servidor local porque usa módulos ES e import map.
- Las referencias principales están en `index.html`:
    - `thirdParty/three.js/three.module.js`
    - `thirdParty/three.js/controls/OrbitControls.js`

## Estructura funcional

- `src/Game.ts` y `src/GameBootstrap.ts`: definición, configuración e inicio de la instancia.
- `src/GameLifecycle.ts`: inicio, reinicio y navegación entre menús y niveles.
- `src/GameInput.ts`: entrada de teclado y acciones directas del jugador.
- `src/GameEffects.ts`: daño, HUD y efectos visuales temporales.
- `src/GamePowerUps.ts`: recogida y persistencia de PowerUps.
- `src/GamePhysics.ts`: colisiones, soportes y movimiento inducido por el mundo.
- `src/GameLoop.ts`: ciclo principal y actualización de sistemas por frame.
- `Entities/entities.json`: catálogo de entidades disponibles y sus características.
- `src/entities/Entity.ts`: entidad genérica que interpreta las características y acciones.
- `src/entities/EntityFactory.ts`: crea entidades a partir del catálogo JSON.
- `src/entities/characteristics/`: implementación independiente de cada característica (`Movement.ts`, `Gravity.ts`, `Collision.ts`, `Jump.ts`, `Chase.ts`, `Navigation.ts`, `Life.ts`, `Hurt.ts` y `View3d.ts`).
- `Levels/P01R001.js`: definición de la pantalla inicial, sus modelos y las posiciones de inicio.
- `Levels/P01R002.js`: nivel básico de prueba conectado mediante portales.
- `Menus/GameOver.json`: configuración del título, botones y acciones del menú Game Over.
- `Menus/MainMenu.json`: configuración de la pantalla inicial y su botón para empezar.
- `Menus/Controls.json`: controles disponibles durante la partida.
- `Menus/IntroP0101.json` a `Menus/IntroP0104.json`: páginas navegables de introducción.
- `Menus/Credits.json`: pantalla de créditos.
- `Menus/menus.json`: manifiesto de los ficheros JSON de menú que debe cargar el juego.
- `src/menus/Menu.ts`: renderer genérico de menús configurados mediante JSON.
- `src/menus/MenuManager.ts`: carga y registro de todos los menús declarados en el manifiesto.
- `Assets/`: carpeta para imágenes utilizadas por los menús.
- `index.html` y `styles.css`: interfaz de controles, vidas y pantalla de Game Over.

Los menús se definen mediante un JSON por menú. Para añadir otro menú, crea su fichero dentro de `Menus` y añade su `id` y su fichero al manifiesto `Menus/menus.json`. Todos los elementos se declaran en `entities` y su `type` determina cómo se visualizan y qué acciones realizan:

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
            "width": "240px",
            "objectFit": "contain",
            "zIndex": 2,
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
- `spot`: `position`, `target` (`x`, `y`, `z` del punto al que apunta el cono), `color`, `intensity`, `angle` (grados), `penumbra`, `distance` y `decay`. Visible en el modo Debug.
- `point`: `position`, `color`, `intensity`, `distance` y `decay`. Visible en el modo Debug.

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
- `gravity`: aplica caída vertical. `acceleration` indica la aceleración de la gravedad; si se omite, se usa `18`.
ejemplo:
```json
    "gravity": { 
        "acceleration": 18  --> velocidad con la que cae
    }
```
- `jump`: permite saltar con la barra espaciadora cuando la entidad está controlada. `height` indica la altura que debe alcanzar el salto sobre el punto de despegue; la velocidad inicial se calcula a partir de la gravedad de la entidad. Sin `planning`, durante la subida solo se avanza mientras se pulsa una dirección, sin cambiar el rumbo del despegue; al soltarla se sube verticalmente y al caer no hay movimiento horizontal. Si se salta sin pulsar ninguna dirección, se avanza hacia donde mira la entidad. Con `planning`, se puede cambiar de dirección tanto al subir como al caer.
ejemplo:
```json
    "jump": { 
        "height": 1.2
    }
```
- `boost`: añade altura al salto de una entidad que está apoyada encima. `height` usa las mismas unidades que `jump`; al saltar se suman ambas alturas antes de calcular la velocidad inicial. Solo se aplica desde encima de la entidad.
ejemplo:
```json
    "boost": {
        "height": 2
    }
```
- `planning`: permite cambiar de dirección durante la subida y la caída de un salto iniciado con `jump`. También permite cambiar de dirección durante el salto y la caída en vuelos que no proceden de `jump`. Sin `planning`, los saltos avanzan durante la subida solo mientras se pulsa una dirección, sin cambiar de rumbo, y descienden verticalmente; los demás vuelos conservan en el aire la dirección del despegue. No tiene parámetros.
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
- `chase`: la entidad avanza en línea recta en una dirección hasta colisionar y entonces elige al azar otra dirección libre. Necesita `movement`.
  - `directions`: `4` (norte, sur, este, oeste; por defecto), `8` (añade noreste, noroeste, sureste y suroeste) o `2` (solo la dirección inicial y su opuesta: con `north` alterna entre norte y sur, con `east` entre este y oeste).
  - `direction`: dirección inicial (`north`, `south`, `east`, `west`, y con 8 también `northeast`, `northwest`, `southeast`, `southwest`). Por defecto `north`.
  - Si la instancia del nivel define `rotation.y`, la dirección inicial se toma de la orientación de la entidad (la más cercana entre las disponibles) y `direction` se ignora.

ejemplo:
```json
    "chase": { "direction": "north", "directions": 8 },
```
- `patrol`: la entidad avanza en línea recta y, al colisionar, gira 45° siempre hacia el mismo lado hasta tener paso libre. Necesita `movement`. Toda la lógica está en `Patrol.ts`.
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

ejemplo:
```js
{ type: 'Portal', x: 3, y: 0, z: 0, width: 1, depth: 1, height: 2,
    portal: { level: 'Level2', door: 'Portal_Oeste_X-3.25_Z0.5' } }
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

La implementación de cada característica está en su propio fichero dentro de `src/entities/characteristics/`. `Entity.ts` instancia las características declaradas y los módulos `Game*.ts` coordinan sus acciones durante el juego.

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

Para añadir una entidad disponible, añade una nueva clave al JSON con sus `characteristics` y su `visual`, y después úsala en `Levels/P01R001.js`. La entidad del nivel puede añadir parámetros propios de esa instancia, como las dimensiones de un edificio:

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


      
