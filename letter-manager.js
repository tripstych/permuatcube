// ============================================
// LETTER MANAGER CLASS - 3D Letter Orchestrator
// ============================================
class LetterManager {
    constructor(scene) {
        this.scene = scene;
        this.letterMeshes = [];
        this.letterSpacing = 1.2;
        this.letterHeight = 0;
    }

    createLetters(word) {
        // Clear existing letters
        this.clearLetters();

        const letters = word.split('');
        const totalWidth = (letters.length - 1) * this.letterSpacing;
        const startX = -totalWidth / 2;

        letters.forEach((letter, index) => {
            const mesh = this.createLetterMesh(letter);
            mesh.position.x = startX + (index * this.letterSpacing);
            mesh.position.y = this.letterHeight;
            mesh.position.z = 0;
            
            // Store metadata
            mesh.userData.letter = letter;
            mesh.userData.index = index;
            
            this.scene.add(mesh);
            this.letterMeshes.push(mesh);
        });

        return this.letterMeshes;
    }

    createLetterMesh(letter) {
        // Create 3D text geometry
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 128;
        canvas.height = 128;

        // Draw letter on canvas
        context.fillStyle = '#ffaa00';
        context.font = 'bold 100px Courier New';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(letter, 64, 64);

        // Create texture from canvas
        const texture = new THREE.CanvasTexture(canvas);
        
        // Create sprite
        const spriteMaterial = new THREE.SpriteMaterial({ 
            map: texture,
            transparent: true,
            depthTest: false
        });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(1, 1, 1);
        sprite.renderOrder = 999; // Render letters last/on top

        return sprite;
    }

    animateToNewPositions(newWord) {
        const oldWord = this.letterMeshes.map(m => m.userData.letter).join('');
        const newLetters = newWord.split('');
        
        // Safety check - if word length doesn't match mesh count, recreate
        if (newLetters.length !== this.letterMeshes.length) {
            console.warn(`Word length mismatch: ${newLetters.length} letters vs ${this.letterMeshes.length} meshes. Recreating.`);
            this.createLetters(newWord);
            return;
        }
        
        // Calculate where each letter needs to go
        const totalWidth = (newLetters.length - 1) * this.letterSpacing;
        const startX = -totalWidth / 2;

        // Create a mapping of which old mesh should go to which new position
        const oldLetters = oldWord.split('');
        const usedIndices = new Set();
        const meshMapping = []; // meshMapping[newIndex] = oldIndex
        
        // For each position in the new word, find which mesh should go there
        newLetters.forEach((newLetter, newIndex) => {
            // Find an unused mesh with this letter
            for (let oldIndex = 0; oldIndex < oldLetters.length; oldIndex++) {
                if (!usedIndices.has(oldIndex) && oldLetters[oldIndex] === newLetter) {
                    meshMapping[newIndex] = oldIndex;
                    usedIndices.add(oldIndex);
                    break;
                }
            }
        });

        // Create a new mesh array in the correct order
        const newMeshArray = [];
        
        // Animate each mesh to its new position
        meshMapping.forEach((oldIndex, newIndex) => {
            const mesh = this.letterMeshes[oldIndex];
            const targetX = startX + (newIndex * this.letterSpacing);
            
            // Animate the mesh to new position
            gsap.to(mesh.position, {
                x: targetX,
                duration: 0.8,
                ease: "elastic.out(1, 0.5)"
            });

            // Update metadata
            mesh.userData.index = newIndex;
            
            // Temporary rotation for visual feedback
            gsap.to(mesh.rotation, {
                y: mesh.rotation.y + Math.PI * 2,
                duration: 0.8,
                ease: "power2.inOut"
            });
            
            newMeshArray[newIndex] = mesh;
        });

        // Update the mesh array to reflect new order
        this.letterMeshes = newMeshArray;
    }

    updateLetterTexture(mesh, letter) {
        // Create new texture with updated letter
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 128;
        canvas.height = 128;

        // Draw letter on canvas
        context.fillStyle = '#ffaa00';
        context.font = 'bold 100px Courier New';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(letter, 64, 64);

        // Update texture
        if (mesh.material.map) {
            mesh.material.map.dispose();
        }
        mesh.material.map = new THREE.CanvasTexture(canvas);
        mesh.material.needsUpdate = true;
    }

    clearLetters() {
        this.letterMeshes.forEach(mesh => {
            this.scene.remove(mesh);
            if (mesh.material.map) mesh.material.map.dispose();
            mesh.material.dispose();
        });
        this.letterMeshes = [];
    }

    pulse() {
        this.letterMeshes.forEach((mesh, index) => {
            gsap.to(mesh.scale, {
                x: 1.3,
                y: 1.3,
                z: 1.3,
                duration: 0.2,
                delay: index * 0.05,
                yoyo: true,
                repeat: 1,
                ease: "power2.inOut"
            });
        });
    }
}
