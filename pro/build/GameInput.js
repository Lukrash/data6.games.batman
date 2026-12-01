// Entrada de teclado y acciones directas del jugador.
(function () {
    const Game = window.Game;
    if (!Game)
        throw new Error('Game no encontrado para GameInput');
    class GameInputExtension {
        _registerInputHandlers() {
            const self = this;
            window.addEventListener('keydown', function (e) {
                if (e.key === 'z' || e.key === 'Z') {
                    if (!e.repeat)
                        self.debugger.toggle();
                    return;
                }
                if (e.key === 'l' || e.key === 'L') {
                    if (!e.repeat)
                        self.lightManager.togglePointLights();
                    return;
                }
                if (!self.started || self.gameOver)
                    return;
                if (e.key === 'Control') {
                    e.preventDefault();
                    if (!e.repeat && !self.dying && !self.levelLoading)
                        self._toggleStoredEntity();
                    return;
                }
                if (e.key === 'p' || e.key === 'P') {
                    self.cameraManager.toggleProjection();
                    return;
                }
                if (e.key === 'w' || e.key === 'W') {
                    e.preventDefault();
                    self.cameraManager.zoom(-1);
                }
                if (e.key === 's' || e.key === 'S') {
                    e.preventDefault();
                    self.cameraManager.zoom(1);
                }
                if (e.key === 'a' || e.key === 'A') {
                    e.preventDefault();
                    self.cameraManager.rotate(1);
                }
                if (e.key === 'd' || e.key === 'D') {
                    e.preventDefault();
                    self.cameraManager.rotate(-1);
                }
                if (e.key === ' ') {
                    e.preventDefault();
                    if (self.controlledEntity)
                        self._jumpControlledEntity();
                }
                if (e.key === 'r' || e.key === 'R')
                    self.cameraManager.reset();
            });
            window.addEventListener('resize', function () { self.onResize(); });
        }
        _jumpControlledEntity() {
            const entity = this.controlledEntity;
            const navigation = entity.getCharacteristic('navigation');
            const direction = this._getCameraRelativeDirection(navigation.getDirection());
            entity.perform('jump', direction, undefined, undefined, this);
        }
        _getCameraRelativeDirection(inputDirection) {
            const cameraForward = this.cameraManager.camera.getWorldDirection(new THREE.Vector3());
            cameraForward.y = 0;
            if (cameraForward.lengthSq() === 0)
                return inputDirection.clone();
            cameraForward.normalize();
            const absX = Math.abs(cameraForward.x);
            const absZ = Math.abs(cameraForward.z);
            const forward = new THREE.Vector3();
            const isDiagonal = Math.abs(absX - absZ) < 1e-4;
            // En la diagonal exacta el ruido numérico no debe decidir el eje: se usa siempre el mismo desempate.
            if (isDiagonal ? cameraForward.x * cameraForward.z < 0 : absX > absZ) {
                forward.x = Math.sign(cameraForward.x);
            }
            else {
                forward.z = Math.sign(cameraForward.z);
            }
            const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
            const direction = right.multiplyScalar(inputDirection.x).add(forward.multiplyScalar(-inputDirection.z));
            if (Math.abs(direction.x) > Math.abs(direction.z))
                return new THREE.Vector3(Math.sign(direction.x), 0, 0);
            return new THREE.Vector3(0, 0, Math.sign(direction.z));
        }
        _toggleStoredEntity() {
            const carrier = this.controlledEntity;
            if (!carrier || !carrier.has('carry') || !carrier.collision)
                return false;
            const position = carrier.getPosition();
            const carrierBounds = carrier.getCollisionBoundsAt(position.x, position.y, position.z);
            const carry = carrier.getCharacteristic('carry');
            if (carry.storedEntities.length)
                return carry.release(this, carrier);
            const supportTolerance = 0.05;
            for (const entity of this.entities) {
                if (entity === carrier || entity.stored || !entity.has('storable') || !entity.collision)
                    continue;
                const itemPosition = entity.getPosition();
                const itemBounds = entity.getCollisionBoundsAt(itemPosition.x, itemPosition.y, itemPosition.z);
                const isOnTop = carrierBounds.some(function (carrierBound) {
                    return itemBounds.some(function (itemBound) {
                        return CollisionCharacteristic.overlaps2d(carrierBound, itemBound)
                            && Math.abs(carrierBound.minY - itemBound.maxY) <= supportTolerance;
                    });
                });
                if (isOnTop && carry.store(this, entity))
                    return true;
            }
            return false;
        }
    }
    Game.extend(GameInputExtension);
})();
