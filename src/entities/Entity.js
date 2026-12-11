// Entidad generica construida a partir de una definicion JSON.
(function(){
  const characteristicTypes = {
    movement: MovementCharacteristic,
    gravity: GravityCharacteristic,
    collision: CollisionCharacteristic,
    jump: JumpCharacteristic,
    chase: ChaseCharacteristic,
    patrol: PatrolCharacteristic,
    pushable: PushableCharacteristic,
    animation: AnimationCharacteristic,
    fxSound: window.FXSoundCharacteristic,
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
    showMenu: window.ShowMenuCharacteristic,
    boost: window.BoostCharacteristic,
    conveyor: window.ConveyorCharacteristic,
    disappearTraps: window.DisappearTrapsCharacteristic,
    throwable: window.ThrowableCharacteristic,
    planning: PlanningCharacteristic,
    elevator: window.ElevatorCharacteristic
  };
  function Entity(definition, instance){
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
    for(const characteristic of Object.values(this.characteristics)){
      if(characteristic.validateEntity) characteristic.validateEntity(this);
    }
    this.radius = this.collision ? this.characteristics.collision.radius : 0;
    this._createVisual();
    if(this.has('portal')) this.group.visible = false;
    this.loadFailed = false;
    const entity = this;
    this.ready = this.has('view3d')
      ? this.characteristics.view3d.load(this).catch(function(error){ entity.loadFailed = true; console.error(error); })
      : Promise.resolve();
    this.setPosition(this.instance.x || 0, this.instance.z || 0, this.instance.y || 0);
  }

  Entity.prototype._addCharacteristics = function(){
    const definitions = this.definition.characteristics || {};
    for(const name of Object.keys(definitions)){
      const Characteristic = characteristicTypes[name];
      if(!Characteristic) throw new Error('Caracteristica no definida: ' + name);
      if(Characteristic.isEnabled && !Characteristic.isEnabled(definitions[name])) continue;
      let options = definitions[name] === true ? {} : definitions[name];
      if(Characteristic.getOptions) options = Characteristic.getOptions(options, this.instance);
      this.characteristics[name] = new Characteristic(options || {});
      if(options && options.active === false) this.characteristics[name].active = false;
    }
    const Conveyor = characteristicTypes.conveyor;
    if(Conveyor && !this.characteristics.conveyor && Conveyor.isEnabled(this.instance.conveyor)){
      const options = Conveyor.getOptions({}, this.instance);
      this.characteristics.conveyor = new Conveyor(options);
    }
    const Boost = characteristicTypes.boost;
    if(Boost && !this.characteristics.boost && Boost.isEnabled(this.instance.boost)){
      const options = Boost.getOptions({}, this.instance);
      this.characteristics.boost = new Boost(options);
    }
    const RepulsionTrap = window.RepulsionTrapCharacteristic;
    if(RepulsionTrap && !this.characteristics.repulsionTrap && RepulsionTrap.isEnabled(this.instance.repulsionTrap)){
      const options = RepulsionTrap.getOptions({}, this.instance);
      this.characteristics.repulsionTrap = new RepulsionTrap(options);
    }
    const SubsidenceTrap = window.SubsidenceTrapCharacteristic;
    if(SubsidenceTrap && !this.characteristics.subsidenceTrap && SubsidenceTrap.isEnabled(this.instance.subsidenceTrap)){
      const options = SubsidenceTrap.getOptions({}, this.instance);
      this.characteristics.subsidenceTrap = new SubsidenceTrap(options);
    }
    const DisappearTraps = characteristicTypes.disappearTraps;
    if(DisappearTraps && !this.characteristics.disappearTraps && DisappearTraps.isEnabled(this.instance.disappearTrap)){
      const options = this.instance.disappearTrap === true ? {} : this.instance.disappearTrap;
      this.characteristics.disappearTraps = new DisappearTraps(options);
    }
    const ShowMenu = characteristicTypes.showMenu;
    if(ShowMenu && !this.characteristics.showMenu && ShowMenu.isEnabled(this.instance.showMenu)){
      const options = ShowMenu.getOptions({}, this.instance);
      this.characteristics.showMenu = new ShowMenu(options);
    }
    const Elevator = characteristicTypes.elevator;
    if(Elevator && !this.characteristics.elevator && Elevator.isEnabled(this.instance.elevator)){
      const options = Elevator.getOptions({}, this.instance);
      this.characteristics.elevator = new Elevator(options);
    }
  };
  
  // Material y contorno cartoon para las formas primitivas, igual que en los modelos 3D.
  Entity.prototype._toonMaterial = function(color){
    return new THREE.MeshToonMaterial({ color: color, gradientMap: View3dCharacteristic.getToonGradient() });
  };

  Entity.prototype._createVisual = function(){
    const visual = this.definition.visual || {};
    const color = visual.color || 0xffffff;
    let mesh;
    const toonMeshes = [];
    if(visual.shape === 'player'){
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.4), this._toonMaterial(color));
      body.position.y = 0.5;
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.05), this._toonMaterial(0x050521));
      cape.position.set(0, 0.45, -0.25);
      this.group.add(body); this.group.add(cape);
      toonMeshes.push(body);
    } else if(visual.shape === 'enemy'){
      mesh = new THREE.Mesh(new THREE.SphereGeometry(this.radius, 12, 12), this._toonMaterial(color));
      mesh.position.y = this.radius; this.group.add(mesh);
      toonMeshes.push(mesh);
    } else if(visual.shape === 'portal'){
      mesh = new THREE.Mesh(new THREE.BoxGeometry(this.instance.width, this.instance.height, this.instance.depth), new THREE.MeshStandardMaterial({color:color, emissive:color, emissiveIntensity:0.35}));
      mesh.position.y = this.instance.height / 2; this.group.add(mesh);
      const rotation = this.instance.rotation || {};
      mesh.rotation.set(
        THREE.MathUtils.degToRad(Number(rotation.x) || 0),
        THREE.MathUtils.degToRad(Number(rotation.y) || 0),
        THREE.MathUtils.degToRad(Number(rotation.z) || 0)
      );
    }
    this.group.castShadow = true;
    this.group.traverse(function(object){ object.castShadow = true; object.receiveShadow = true; });
    for(const toonMesh of toonMeshes){
      const outline = View3dCharacteristic.createOutline(toonMesh, View3dCharacteristic.DEFAULT_OUTLINE, 0x000000, 1);
      toonMesh.parent.add(outline);
    }
  };
  Entity.prototype.setPosition = function(x, z, y){ this.group.position.set(x, y || 0, z); };
  Entity.prototype.getPosition = function(){ return this.group.position; };
  Entity.prototype.getCharacteristic = function(name){ return this.characteristics[name]; };
  // Devuelve los efectos creados (uno por caracteristica del PowerUp).
  Entity.prototype.addPowerUp = function(powerUp, game, equipmentKey){
    return PowerUpCharacteristic.addTo(this, powerUp, characteristicTypes, game, equipmentKey);
  };
  Entity.prototype.removePowerUpEffect = function(effect, game){
    PowerUpCharacteristic.removeEffect(this, effect, characteristicTypes, game);
  };
  Entity.prototype.getPowerUpSnapshot = function(exclude){
    return PowerUpCharacteristic.getSnapshot(this, exclude);
  };
  Entity.prototype.restorePowerUps = function(powerUps){
    for(const powerUp of powerUps){
      if(!powerUp || typeof powerUp.fixed !== 'boolean' || !powerUp.options || typeof powerUp.options !== 'object'
        || !powerUp.fixed && !Number.isFinite(powerUp.remaining)){
        throw new Error('Checkpoint contiene un PowerUp no valido');
      }
    }
    PowerUpCharacteristic.restore(this, powerUps, characteristicTypes);
  };
  Entity.prototype.transferPowerUpsTo = function(target){
    PowerUpCharacteristic.transfer(this, target, characteristicTypes);
  };
  Entity.prototype.advancePowerUps = function(distance, game){
    PowerUpCharacteristic.consume(this, 'steps', distance, game, characteristicTypes);
    PowerUpCharacteristic.expireDue(this, game, characteristicTypes);
  };
  Entity.prototype.expireTimedPowerUps = function(game, dt){
    PowerUpCharacteristic.consume(this, 'segs', dt, game, characteristicTypes);
  };
  Entity.prototype.getCollisionBoundsAt = function(x, y, z){
    if(!this.collision) return null;
    return this.characteristics.collision.getBoundsAt(this, x, y, z);
  };
  Entity.prototype.reset = function(){
    this.setPosition(this.instance.x || 0, this.instance.z || 0, this.instance.y || 0);
    this.velocityY = 0;
    this.isGrounded = true;
    for(const [name, characteristic] of Object.entries(this.characteristics)){
      if(characteristic.preservePowerUpStateOnReset && PowerUpCharacteristic.hasEffect(this, name)) continue;
      if(characteristic.resetState) characteristic.resetState();
    }
    this.alive = true;
    if(this.has('chase')) this.getCharacteristic('chase').reset();
  };
  Entity.prototype.resetLife = function(){ if(this.has('life')) this.getCharacteristic('life').reset(); };
  Entity.prototype.has = function(name){
    const characteristic = this.characteristics[name];
    return !!characteristic && characteristic.active !== false;
  };
  Entity.prototype.resolveMovementDirection = function(direction){ return PlanningCharacteristic.resolveMovementDirection(this, direction); };
  Entity.prototype.can = function(action){ return action === 'move' ? this.has('movement') : action === 'jump' ? this.has('jump') : false; };
  Entity.prototype.perform = function(action, value, dt, facing, game){
    if(this.has('elevator') && (action === 'move' || action === 'jump')) return;
    if(action === 'move' && this.can(action)) this.characteristics.movement.move(this, value, dt, facing);
    if(action === 'jump' && this.can(action) && this.isGrounded){
      this.characteristics.jump.jump(this, value, game || this.game);
      PowerUpCharacteristic.consume(this, 'jumps', 1, game || this.game, characteristicTypes);
    }
  };
  Entity.prototype.update = function(move, dt, groundY, facing){
    const resolvedFacing = PlanningCharacteristic.resolveFacing(this, move, facing);
    this.perform('move', move, dt, resolvedFacing);
    if(this.has('jump')) this.characteristics.jump.updateState(this);
    if(this.has('animation')) this.characteristics.animation.updateState(this, resolvedFacing);
  };
  window.Entity = Entity;
})();
