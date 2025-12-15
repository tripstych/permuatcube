// ============================================
// CUBE FACE CLASS - Interactive Face Manager
// ============================================
class CubeFace {
    constructor(scene, cubeGroup, position, rotation, color, label, operation) {
        this.scene = scene;
        this.cubeGroup = cubeGroup;
        this.position = position;
        this.rotation = rotation;
        this.color = color;
        this.label = label;
        this.operation = operation;
        this.mesh = null;
        this.labelSprite = null;
        this.labelTexture = null;
        
        this.createFace();
        this.createLabel();
    }

    createFace() {
        const geometry = new THREE.PlaneGeometry(2, 2);
        const material = new THREE.MeshBasicMaterial({
            color: this.color,
            transparent: true,
            opacity: 0.15,
            side: THREE.DoubleSide
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(this.position);
        this.mesh.rotation.x = this.rotation.x;
        this.mesh.rotation.y = this.rotation.y;
        this.mesh.rotation.z = this.rotation.z;
        
        this.mesh.userData.operation = this.operation;
        this.mesh.userData.label = this.label;
        this.mesh.userData.isCubeFace = true;

        this.cubeGroup.add(this.mesh);
    }

    createLabel() {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 64;
        this.labelCanvas = canvas;
        this.labelContext = context;

        context.fillStyle = this.color;
        context.font = 'bold 24px Courier New';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(this.label, 128, 32);

        this.labelTexture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ 
            map: this.labelTexture,
            transparent: true
        });
        this.labelSprite = new THREE.Sprite(spriteMaterial);
        this.labelSprite.scale.set(1.5, 0.375, 1);
        this.labelSprite.position.copy(this.position);
        
        // Offset label slightly outward
        const normal = new THREE.Vector3();
        normal.copy(this.position).normalize().multiplyScalar(0.1);
        this.labelSprite.position.add(normal);

        this.cubeGroup.add(this.labelSprite);
    }

    updateLabel(text) {
        const context = this.labelContext;
        context.clearRect(0, 0, this.labelCanvas.width, this.labelCanvas.height);
        context.fillStyle = this.color;
        context.font = 'bold 24px Courier New';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text, 128, 32);
        this.labelTexture.needsUpdate = true;
    }

    flash() {
        gsap.to(this.mesh.material, {
            opacity: 0.6,
            duration: 0.15,
            yoyo: true,
            repeat: 1
        });

        // Slight rotation twitch
        const axis = new THREE.Vector3(
            Math.random() - 0.5,
            Math.random() - 0.5,
            Math.random() - 0.5
        ).normalize();
        
        const originalRotation = this.mesh.rotation.clone();
        gsap.to(this.mesh.rotation, {
            x: originalRotation.x + axis.x * 0.2,
            y: originalRotation.y + axis.y * 0.2,
            z: originalRotation.z + axis.z * 0.2,
            duration: 0.2,
            yoyo: true,
            repeat: 1
        });
    }
}
