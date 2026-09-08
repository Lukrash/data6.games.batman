// Entidad generica construida a partir de una definicion JSON.
(function(){
  const characteristicTypes = {
    movement: MovementCharacteristic,
    gravity: GravityCharacteristic,
    collision: CollisionCharacteristic,
    jump: JumpCharacteristic,
    chase: ChaseCharacteristic,
    view3d: View3dCharacteristic,
    navigation: NavigationCharacteristic,
    portal: PortalCharacteristic,
    life: LifeCharacteristic
  };
  function Entity(definition, instance){
    this.definition = definition || {};
    this.instance = instance || {};
    this.type = this.instance.type || 'Entity';
    this.characteristics = {};
    this.group = new THREE.Group();
    this.velocityY = 0;
    this.isGrounded = true;
    this._addCharacteristics();
    this.collision = this.has('collision') && this.characteristics.collision.isEnabled();
    this.radius = this.collision ? this.characteristics.collision.radius : 0;
    this._createVisual();
    if(this.has('portal')) this.group.visible = false;
    this.ready = this.has('view3d')
      ? this.characteristics.view3d.load(this).catch(function(error){ console.error(error); })
      : Promise.resolve();
    this.setPosition(this.instance.x || 0, this.instance.z || 0, this.instance.y || 0);
  }
  Entity.prototype._addCharacteristics = function(){
    const definitions = this.definition.characteristics || {};
    for(const name of Object.keys(definitions)){
      const Characteristic = characteristicTypes[name];
      if(!Characteristic) throw new Error('Caracteristica no definida: ' + name);
      let options = definitions[name] === true ? {} : definitions[name];
      if(name === 'portal' && this.instance.portal) options = Object.assign({}, options, this.instance.portal);
      this.characteristics[name] = new Characteristic(options || {});
    }
  };
  Entity.prototype._createVisual = function(){
    const visual = this.definition.visual || {};
    const color = visual.color || 0xffffff;
    let mesh;
    if(visual.shape === 'player'){
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.4), new THREE.MeshStandardMaterial({color:color}));
      body.position.y = 0.5;
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.05), new THREE.MeshStandardMaterial({color:0x050521}));
      cape.position.set(0, 0.45, -0.25);
      this.group.add(body); this.group.add(cape);
    } else if(visual.shape === 'enemy'){
      mesh = new THREE.Mesh(new THREE.SphereGeometry(this.radius, 12, 12), new THREE.MeshStandardMaterial({color:color}));
      mesh.position.y = this.radius; this.group.add(mesh);
    } else if(visual.shape === 'building'){
      mesh = new THREE.Mesh(new THREE.BoxGeometry(this.instance.width, this.instance.height, this.instance.depth), new THREE.MeshStandardMaterial({color:color}));
      mesh.position.y = this.instance.height / 2; this.group.add(mesh);
    } else if(visual.shape === 'portal'){
      mesh = new THREE.Mesh(new THREE.BoxGeometry(this.instance.width, this.instance.height, this.instance.depth), new THREE.MeshStandardMaterial({color:color, emissive:color, emissiveIntensity:0.35}));
      mesh.position.y = this.instance.height / 2; this.group.add(mesh);
    }
    this.group.castShadow = true;
    this.group.traverse(function(object){ object.castShadow = true; object.receiveShadow = true; });
  };
  Entity.prototype.setPosition = function(x, z, y){ this.group.position.set(x, y || 0, z); };
  Entity.prototype.getPosition = function(){ return this.group.position; };
  Entity.prototype.getCharacteristic = function(name){ return this.characteristics[name]; };
  Entity.prototype.getCollisionBoundsAt = function(x, y, z){
    if(!this.collision) return null;
    return this.characteristics.collision.getBoundsAt(this, x, y, z);
  };
  Entity.prototype.reset = function(){ this.setPosition(this.instance.x || 0, this.instance.z || 0, this.instance.y || 0); this.velocityY = 0; this.isGrounded = true; this.alive = true; };
  Entity.prototype.resetLife = function(){ if(this.has('life')) this.getCharacteristic('life').reset(); };
  Entity.prototype.has = function(name){ return !!this.characteristics[name]; };
  Entity.prototype.can = function(action){ return action === 'move' ? this.has('movement') : action === 'jump' ? this.has('jump') : false; };
  Entity.prototype.perform = function(action, value, dt){
    if(action === 'move' && this.can(action)) this.characteristics.movement.move(this, value, dt);
    if(action === 'jump' && this.can(action) && this.isGrounded) this.characteristics.jump.jump(this);
  };
  Entity.prototype.update = function(move, dt, groundY){
    this.perform('move', move, dt);
    if(this.has('gravity')) this.characteristics.gravity.update(this, dt, groundY);
  };
  Entity.prototype.getCollider = function(){
    if(this.type !== 'Building' && this.type !== 'building') return null;
    return { minX:this.group.position.x - this.instance.width / 2, maxX:this.group.position.x + this.instance.width / 2, minZ:this.group.position.z - this.instance.depth / 2, maxZ:this.group.position.z + this.instance.depth / 2, topY:this.group.position.y + this.instance.height };
  };
  window.Entity = Entity;
})();
