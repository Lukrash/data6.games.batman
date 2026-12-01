// Entidad generica construida a partir de una definicion JSON.
(function () {
    const characteristicTypes = {
        movement: MovementCharacteristic,
        gravity: GravityCharacteristic,
        collision: CollisionCharacteristic,
        jump: JumpCharacteristic,
        chase: ChaseCharacteristic,
        patrol: PatrolCharacteristic,
        elevator: ElevatorCharacteristic,
        pushable: PushableCharacteristic,
        animation: AnimationCharacteristic,
        view3d: View3dCharacteristic,
        navigation: NavigationCharacteristic,
        portal: PortalCharacteristic,
        life: LifeCharacteristic,
        damage: DamageCharacteristic,
        hurt: HurtCharacteristic,
        shield: ShieldCharacteristic,
        speed: window.SpeedCharacteristic,
        carry: CarryCharacteristic,
        storable: StorableCharacteristic,
        powerUp: PowerUpCharacteristic,
        checkpoint: CheckpointCharacteristic,
        boost: window.BoostCharacteristic,
        conveyor: window.ConveyorCharacteristic,
        disappearTraps: window.DisappearTrapsCharacteristic,
        throwable: window.ThrowableCharacteristic,
        planning: PlanningCharacteristic
    };
    class Entity {
        characteristics;
        collision;
        definition;
        group;
        instance;
        isGrounded;
        powerUpEffects;
        radius;
        ready;
        stored;
        type;
        velocityY;
        alive;
        game;
        constructor(definition, instance) {
            this.definition = definition || {};
            this.instance = instance || {};
            this.type = this.instance.type || 'Entity';
            this.characteristics = {};
            this.powerUpEffects = new Map();
            this.stored = false;
            this.group = new THREE.Group();
            this.velocityY = 0;
            this.isGrounded = true;
            this._addCharacteristics();
            this.collision = this.has('collision') && this.characteristics.collision.isEnabled();
            for (const characteristic of Object.values(this.characteristics)) {
                if (characteristic.validateEntity)
                    characteristic.validateEntity(this);
            }
            this.radius = this.collision ? this.characteristics.collision.radius : 0;
            this._createVisual();
            if (this.has('portal'))
                this.group.visible = false;
            this.ready = this.has('view3d')
                ? this.characteristics.view3d.load(this).catch(function (error) { console.error(error); })
                : Promise.resolve();
            this.setPosition(this.instance.x || 0, this.instance.z || 0, this.instance.y || 0);
        }
        _addCharacteristics() {
            const definitions = this.definition.characteristics || {};
            for (const name of Object.keys(definitions)) {
                const Characteristic = characteristicTypes[name];
                if (!Characteristic)
                    throw new Error('Caracteristica no definida: ' + name);
                if (Characteristic.isEnabled && !Characteristic.isEnabled(definitions[name]))
                    continue;
                let options = definitions[name] === true ? {} : definitions[name];
                if (Characteristic.getOptions)
                    options = Characteristic.getOptions(options, this.instance);
                this.characteristics[name] = new Characteristic(options || {});
            }
            const Conveyor = characteristicTypes.conveyor;
            if (Conveyor && !this.characteristics.conveyor && Conveyor.isEnabled(this.instance.conveyor)) {
                const options = Conveyor.getOptions({}, this.instance);
                this.characteristics.conveyor = new Conveyor(options);
            }
            const Boost = characteristicTypes.boost;
            if (Boost && !this.characteristics.boost && Boost.isEnabled(this.instance.boost)) {
                const options = Boost.getOptions({}, this.instance);
                this.characteristics.boost = new Boost(options);
            }
            const Elevator = characteristicTypes.elevator;
            if (Elevator && !this.characteristics.elevator && Elevator.isEnabled(this.instance.elevator)) {
                const options = Elevator.getOptions({}, this.instance);
                this.characteristics.elevator = new Elevator(options);
            }
            const RepulsionTrap = window.RepulsionTrapCharacteristic;
            if (RepulsionTrap && !this.characteristics.repulsionTrap && RepulsionTrap.isEnabled(this.instance.repulsionTrap)) {
                const options = RepulsionTrap.getOptions({}, this.instance);
                this.characteristics.repulsionTrap = new RepulsionTrap(options);
            }
            const SubsidenceTrap = window.SubsidenceTrapCharacteristic;
            if (SubsidenceTrap && !this.characteristics.subsidenceTrap && SubsidenceTrap.isEnabled(this.instance.subsidenceTrap)) {
                const options = SubsidenceTrap.getOptions({}, this.instance);
                this.characteristics.subsidenceTrap = new SubsidenceTrap(options);
            }
            const DisappearTraps = characteristicTypes.disappearTraps;
            if (DisappearTraps && !this.characteristics.disappearTraps && DisappearTraps.isEnabled(this.instance.disappearTrap)) {
                const options = this.instance.disappearTrap === true ? {} : this.instance.disappearTrap;
                this.characteristics.disappearTraps = new DisappearTraps(options);
            }
        }
        _toonMaterial(color) {
            return new THREE.MeshToonMaterial({ color: color, gradientMap: View3dCharacteristic.getToonGradient() });
        }
        _createVisual() {
            const visual = this.definition.visual || {};
            const color = visual.color || 0xffffff;
            let mesh;
            const toonMeshes = [];
            if (visual.shape === 'player') {
                const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.4), this._toonMaterial(color));
                body.position.y = 0.5;
                const cape = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.05), this._toonMaterial(0x050521));
                cape.position.set(0, 0.45, -0.25);
                this.group.add(body);
                this.group.add(cape);
                toonMeshes.push(body);
            }
            else if (visual.shape === 'enemy') {
                mesh = new THREE.Mesh(new THREE.SphereGeometry(this.radius, 12, 12), this._toonMaterial(color));
                mesh.position.y = this.radius;
                this.group.add(mesh);
                toonMeshes.push(mesh);
            }
            else if (visual.shape === 'portal') {
                mesh = new THREE.Mesh(new THREE.BoxGeometry(this.instance.width, this.instance.height, this.instance.depth), new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: 0.35 }));
                mesh.position.y = this.instance.height / 2;
                this.group.add(mesh);
                const rotation = this.instance.rotation || {};
                mesh.rotation.set(THREE.MathUtils.degToRad(Number(rotation.x) || 0), THREE.MathUtils.degToRad(Number(rotation.y) || 0), THREE.MathUtils.degToRad(Number(rotation.z) || 0));
            }
            this.group.castShadow = true;
            this.group.traverse(function (object) { object.castShadow = true; object.receiveShadow = true; });
            for (const toonMesh of toonMeshes) {
                const outline = View3dCharacteristic.createOutline(toonMesh, View3dCharacteristic.DEFAULT_OUTLINE, 0x000000, 1);
                toonMesh.parent.add(outline);
            }
        }
        setPosition(x, z, y) { this.group.position.set(x, y || 0, z); }
        getPosition() { return this.group.position; }
        getCharacteristic(name) { return this.characteristics[name]; }
        addPowerUp(powerUp, game) {
            PowerUpCharacteristic.addTo(this, powerUp, characteristicTypes, game);
        }
        getPowerUpSnapshot() {
            return Array.from(this.powerUpEffects, function (entry) {
                return {
                    characteristic: entry[0],
                    options: entry[1].characteristic.getPowerUpOptions
                        ? entry[1].characteristic.getPowerUpOptions()
                        : Object.assign({}, entry[1].options),
                    remaining: entry[1].remaining
                };
            });
        }
        restorePowerUps(powerUps) {
            for (const [name, effect] of this.powerUpEffects) {
                if (this.characteristics[name] === effect.characteristic)
                    delete this.characteristics[name];
            }
            this.powerUpEffects.clear();
            for (const powerUp of powerUps) {
                if (!powerUp || !Number.isFinite(powerUp.remaining) && powerUp.remaining !== null) {
                    throw new Error('Checkpoint contiene un PowerUp no valido');
                }
                PowerUpCharacteristic.addTo(this, {
                    characteristic: powerUp.characteristic,
                    options: powerUp.options,
                    steps: powerUp.remaining
                }, characteristicTypes);
            }
        }
        transferPowerUpsTo(target) {
            for (const [name, effect] of this.powerUpEffects) {
                if (this.characteristics[name] === effect.characteristic)
                    delete this.characteristics[name];
                if (!target)
                    continue;
                if (!target.has(name))
                    target.characteristics[name] = effect.characteristic;
                target.powerUpEffects.set(name, effect);
            }
            this.powerUpEffects.clear();
        }
        advancePowerUps(distance, game) {
            PowerUpCharacteristic.advance(this, distance, game);
        }
        expireTimedPowerUps(game) {
            PowerUpCharacteristic.expireTimed(this, game);
        }
        getCollisionBoundsAt(x, y, z) {
            if (!this.collision)
                return null;
            return this.characteristics.collision.getBoundsAt(this, x, y, z);
        }
        reset() {
            this.setPosition(this.instance.x || 0, this.instance.z || 0, this.instance.y || 0);
            this.velocityY = 0;
            this.isGrounded = true;
            for (const [name, characteristic] of Object.entries(this.characteristics)) {
                if (characteristic.preservePowerUpStateOnReset && this.powerUpEffects.has(name))
                    continue;
                if (characteristic.resetState)
                    characteristic.resetState();
            }
            this.alive = true;
            if (this.has('chase'))
                this.getCharacteristic('chase').reset();
        }
        resetLife() { if (this.has('life'))
            this.getCharacteristic('life').reset(); }
        has(name) { return !!this.characteristics[name]; }
        resolveMovementDirection(direction) { return PlanningCharacteristic.resolveMovementDirection(this, direction); }
        can(action) { return action === 'move' ? this.has('movement') : action === 'jump' ? this.has('jump') : false; }
        perform(action, value, dt, facing, game) {
            if (action === 'move' && this.can(action))
                this.characteristics.movement.move(this, value, dt, facing);
            if (action === 'jump' && this.can(action) && this.isGrounded)
                this.characteristics.jump.jump(this, value, game || this.game);
        }
        update(move, dt, facing) {
            const resolvedFacing = PlanningCharacteristic.resolveFacing(this, move, facing);
            this.perform('move', move, dt, resolvedFacing);
            if (this.has('jump'))
                this.characteristics.jump.updateState(this);
            if (this.has('animation'))
                this.characteristics.animation.updateState(this, resolvedFacing);
        }
    }
    // Material y contorno cartoon para las formas primitivas, igual que en los modelos 3D.
    window.Entity = Entity;
})();
