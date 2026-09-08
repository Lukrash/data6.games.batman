// map.js — versión standalone movida a src, expone `GameMap` en window
(function(){
  if(typeof THREE === 'undefined') return console.error('THREE no encontrado para Map');
  function GameMap(mapSize, tileSize, level){
    this.group = new THREE.Group();
    this.mapSize = mapSize || 16;
    this.tileSize = tileSize || 1;
    this.colliders = [];
    this.entities = [];
    const floorMat = new THREE.MeshStandardMaterial({ color:0x2b2b2f });
    for(let x= -this.mapSize/2; x< this.mapSize/2; x++){
      for(let z= -this.mapSize/2; z< this.mapSize/2; z++){
        const geo = new THREE.BoxGeometry(this.tileSize, 0.2, this.tileSize);
        const mesh = new THREE.Mesh(geo, floorMat);
        mesh.position.set(x*this.tileSize + this.tileSize/2, -0.1, z*this.tileSize + this.tileSize/2);
        mesh.receiveShadow = true;
        this.group.add(mesh);
      }
    }
    const buildings = level && Array.isArray(level.entities)
      ? level.entities.filter(function(entity){ return entity.type === 'Building'; })
      : (level && Array.isArray(level.buildings) ? level.buildings : []);
    for(const building of buildings){
      const w = building.width;
      const d = building.depth;
      const h = building.height;
      const baseY = building.y || 0;
      if(building.collision !== false) this.colliders.push({
        minX: building.x - w / 2,
        maxX: building.x + w / 2,
        minZ: building.z - d / 2,
        maxZ: building.z + d / 2,
        minY: baseY,
        maxY: baseY + h,
        topY: baseY + h
      });
    }
  }
  GameMap.prototype.addTo = function(scene){ scene.add(this.group); };
  GameMap.prototype.getColliders = function(){ return this.colliders; };
  window.GameMap = GameMap;
})();
