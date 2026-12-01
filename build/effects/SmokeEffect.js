// Efecto de humo temporal formado por sprites que suben, crecen y se desvanecen.
(function () {
    let sharedTexture = null;
    function getTexture() {
        if (sharedTexture)
            return sharedTexture;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 64;
        const context = canvas.getContext('2d');
        const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 64, 64);
        sharedTexture = new THREE.CanvasTexture(canvas);
        return sharedTexture;
    }
    class SmokeEffect {
        duration;
        elapsed;
        group;
        puffs;
        constructor(position, options) {
            options = options || {};
            this.duration = options.duration || 1;
            this.elapsed = 0;
            this.group = new THREE.Group();
            this.group.position.copy(position);
            this.puffs = [];
            const count = options.count || 18;
            for (let index = 0; index < count; index += 1) {
                const material = new THREE.SpriteMaterial({ map: getTexture(), color: 0xb8b8b8, transparent: true, opacity: 0, depthWrite: false });
                const sprite = new THREE.Sprite(material);
                const angle = Math.random() * Math.PI * 2;
                const radius = Math.random() * 0.4;
                sprite.position.set(Math.cos(angle) * radius, 0.2 + Math.random() * 0.5, Math.sin(angle) * radius);
                this.puffs.push({
                    sprite: sprite,
                    riseSpeed: 0.4 + Math.random() * 0.6,
                    driftX: (Math.random() - 0.5) * 0.4,
                    driftZ: (Math.random() - 0.5) * 0.4,
                    startSize: 0.5 + Math.random() * 0.4,
                    growth: 0.8 + Math.random() * 0.8,
                    delay: Math.random() * this.duration * 0.3
                });
                this.group.add(sprite);
            }
        }
        update(dt) {
            this.elapsed += dt;
            for (const puff of this.puffs) {
                const age = Math.max(0, this.elapsed - puff.delay);
                const life = Math.min(age / (this.duration - puff.delay), 1);
                puff.sprite.position.y += puff.riseSpeed * dt;
                puff.sprite.position.x += puff.driftX * dt;
                puff.sprite.position.z += puff.driftZ * dt;
                puff.sprite.scale.setScalar(puff.startSize + puff.growth * life);
                puff.sprite.material.opacity = age === 0 ? 0 : 0.7 * Math.sin(Math.PI * life);
            }
            return this.elapsed < this.duration;
        }
        dispose() {
            if (this.group.parent)
                this.group.parent.remove(this.group);
            for (const puff of this.puffs)
                puff.sprite.material.dispose();
        }
    }
    // Devuelve true mientras el efecto siga activo.
    window.SmokeEffect = SmokeEffect;
})();
