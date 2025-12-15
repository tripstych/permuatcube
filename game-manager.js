// ============================================
// GAME MANAGER - Main Game Logic
// ============================================
class GameManager {
    constructor() {
        this.anagramGroups = [];
        this.levels = [];
        this.currentLevel = 0;
        this.moveCount = 0;
        this.wordState = null;
        this.letterManager = null;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.cubeFaces = [];
        this.cubeGroup = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.isDragging = false;
        this.previousMousePosition = { x: 0, y: 0 };
        this.rotationVelocity = { x: 0, y: 0 };
        this.dampingFactor = 0.95;

        this.init();
    }

    async init() {
        // Load anagram data
        await this.loadAnagramData();
        
        this.setupThreeJS();
        this.setupCube();
        this.startLevel(this.currentLevel);
        this.setupEventListeners();
        this.animate();
    }

    async loadAnagramData() {
        try {
            const response = await fetch('perfects-eng-filtered.json');
            this.anagramGroups = await response.json();
            
            // Generate random levels from anagram groups
            this.generateLevels(50); // Generate 50 random levels
            
            console.log(`Loaded ${this.anagramGroups.length} anagram groups`);
            console.log(`Generated ${this.levels.length} levels`);
        } catch (error) {
            console.error('Error loading anagram data:', error);
            // Fallback to a simple default level
            this.levels = [{ start: 'TEST', target: 'SETT' }];
        }
    }

    generateLevels(count) {
        // Shuffle and pick random anagram groups
        const shuffled = [...this.anagramGroups].sort(() => Math.random() - 0.5);
        
        for (let i = 0; i < Math.min(count, shuffled.length); i++) {
            const group = shuffled[i];
            
            // Randomly pick two different words from the group
            const shuffledGroup = [...group].sort(() => Math.random() - 0.5);
            const start = shuffledGroup[0].toUpperCase();
            const target = shuffledGroup[1 % shuffledGroup.length].toUpperCase();
            
            this.levels.push({ start, target });
        }
    }

    setupThreeJS() {
        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a0a0a);

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 2, 7);
        this.camera.lookAt(0, 0, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        document.getElementById('canvas-container').appendChild(this.renderer.domElement);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0x00ff88, 1, 100);
        pointLight.position.set(5, 5, 5);
        this.scene.add(pointLight);

        // Letter Manager
        this.letterManager = new LetterManager(this.scene);

        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    setupCube() {
        // Create a group for all cube elements to rotate together
        this.cubeGroup = new THREE.Group();
        this.scene.add(this.cubeGroup);

        // Create wireframe cube in center
        const cubeGeometry = new THREE.BoxGeometry(3, 3, 3);
        const cubeEdges = new THREE.EdgesGeometry(cubeGeometry);
        const cubeLine = new THREE.LineSegments(
            cubeEdges,
            new THREE.LineBasicMaterial({ color: 0x00ff88, opacity: 0.3, transparent: true })
        );
        this.cubeGroup.add(cubeLine);

        // Create 6 interactive faces
        this.cubeFaces = [
            new CubeFace(
                this.scene,
                this.cubeGroup,
                new THREE.Vector3(0, 0, 1.51),
                new THREE.Euler(0, 0, 0),
                '#00ff88',
                'SHIFT',
                'shift'
            ),
            new CubeFace(
                this.scene,
                this.cubeGroup,
                new THREE.Vector3(0, 0, -1.51),
                new THREE.Euler(0, Math.PI, 0),
                '#ff0088',
                'SHIFT BACK',
                'shiftBack'
            ),
            new CubeFace(
                this.scene,
                this.cubeGroup,
                new THREE.Vector3(0, 1.51, 0),
                new THREE.Euler(-Math.PI / 2, 0, 0),
                '#ffaa00',
                'REVERSE',
                'reverse'
            ),
            new CubeFace(
                this.scene,
                this.cubeGroup,
                new THREE.Vector3(0, -1.51, 0),
                new THREE.Euler(Math.PI / 2, 0, 0),
                '#0088ff',
                'SWAP FIRST/LAST',
                'swapFirstLast'
            ),
            new CubeFace(
                this.scene,
                this.cubeGroup,
                new THREE.Vector3(-1.51, 0, 0),
                new THREE.Euler(0, -Math.PI / 2, 0),
                '#ff00ff',
                'SWAP EVEN',
                'swapEven'
            ),
            new CubeFace(
                this.scene,
                this.cubeGroup,
                new THREE.Vector3(1.51, 0, 0),
                new THREE.Euler(0, Math.PI / 2, 0),
                '#00ffff',
                'SWAP ODD',
                'swapOdd'
            )
        ];
    }

    startLevel(levelIndex) {
        if (levelIndex >= this.levels.length) {
            this.showVictoryScreen(true);
            document.getElementById('victory-screen').querySelector('h2').textContent = 
                '✧ ALL LEVELS COMPLETE ✧';
            document.getElementById('next-level-btn').style.display = 'none';
            return;
        }

        const level = this.levels[levelIndex];
        this.currentLevel = levelIndex;
        this.moveCount = 0;

        // Initialize word state
        this.wordState = new WordState(level.start);
        
        // Create letters
        this.letterManager.createLetters(level.start);

        // Update UI and cube labels
        this.updateUI();
        this.updateCubeLabels();
    }

    updateCubeLabels() {
        // Create a temporary WordState to preview each operation
        this.cubeFaces.forEach(face => {
            const tempState = new WordState(this.wordState.getWord());
            const previewWord = tempState[face.operation]();
            face.updateLabel(previewWord);
        });
    }

    executeOperation(operation) {
        // Execute the word transformation
        const newWord = this.wordState[operation]();
        
        // Animate letters to new positions
        this.letterManager.animateToNewPositions(newWord);

        // Increment move counter
        this.moveCount++;

        // Update UI and cube labels
        this.updateUI();
        this.updateCubeLabels();

        // Check for victory
        setTimeout(() => {
            this.checkVictory();
        }, 900);
    }

    checkVictory() {
        const currentWord = this.wordState.getWord();
        const targetWord = this.levels[this.currentLevel].target;

        if (currentWord === targetWord) {
            this.letterManager.pulse();
            setTimeout(() => {
                this.showVictoryScreen();
            }, 500);
        }
    }

    showVictoryScreen(gameComplete = false) {
        document.getElementById('final-moves').textContent = this.moveCount;
        document.getElementById('victory-screen').classList.add('show');
    }

    nextLevel() {
        document.getElementById('victory-screen').classList.remove('show');
        this.startLevel(this.currentLevel + 1);
    }

    updateUI() {
        document.getElementById('level-number').textContent = this.currentLevel + 1;
        document.getElementById('move-count').textContent = this.moveCount;
        document.getElementById('current-word').textContent = this.wordState.getWord();
        document.getElementById('target-word').textContent = this.levels[this.currentLevel].target;
    }

    setupEventListeners() {
        // Mouse drag to rotate cube
        let mouseDownPos = null;
        
        this.renderer.domElement.addEventListener('mousedown', (event) => {
            mouseDownPos = { x: event.clientX, y: event.clientY };
            this.previousMousePosition = { x: event.clientX, y: event.clientY };
            this.isDragging = false;
            // Stop momentum when starting new drag
            this.rotationVelocity = { x: 0, y: 0 };
        });

        this.renderer.domElement.addEventListener('mousemove', (event) => {
            if (mouseDownPos && event.buttons === 1) {
                const deltaX = event.clientX - this.previousMousePosition.x;
                const deltaY = event.clientY - this.previousMousePosition.y;
                
                const totalDelta = Math.abs(event.clientX - mouseDownPos.x) + Math.abs(event.clientY - mouseDownPos.y);
                if (totalDelta > 5) {
                    this.isDragging = true;
                }

                const rotationDeltaX = deltaY * 0.01;
                const rotationDeltaY = deltaX * 0.01;

                this.cubeGroup.rotation.x += rotationDeltaX;
                this.cubeGroup.rotation.y += rotationDeltaY;

                // Track velocity for momentum
                this.rotationVelocity.x = rotationDeltaX;
                this.rotationVelocity.y = rotationDeltaY;

                this.previousMousePosition = { x: event.clientX, y: event.clientY };
            }
        });

        document.addEventListener('mouseup', () => {
            mouseDownPos = null;
            setTimeout(() => { this.isDragging = false; }, 100);
        });

        // Mouse click for cube faces
        this.renderer.domElement.addEventListener('click', (event) => {
            // Only trigger if we weren't dragging
            if (!this.isDragging) {
                
                this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
                this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

                this.raycaster.setFromCamera(this.mouse, this.camera);
                const intersects = this.raycaster.intersectObjects(
                    this.cubeGroup.children.filter(obj => obj.userData.isCubeFace)
                );

                if (intersects.length > 0) {
                    const face = this.cubeFaces.find(f => f.mesh === intersects[0].object);
                    if (face) {
                        face.flash();
                        this.executeOperation(face.operation);
                    }
                }
            }
        });

        // Toggle controls panel
        const controlsHeader = document.getElementById('controls-header');
        const controls = document.getElementById('controls');
        
        if (controlsHeader && controls) {
            controlsHeader.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Controls toggle clicked');
                controls.classList.toggle('collapsed');
            });
        } else {
            console.error('Controls elements not found:', { controlsHeader, controls });
        }

        // Keyboard controls
        document.addEventListener('keydown', (event) => {
            const key = event.key.toLowerCase();
            const keyMap = {
                'q': 'reverse',       // Top
                'w': 'shift',         // Front
                'e': 'swapFirstLast', // Bottom
                'a': 'swapEven',      // Left
                's': 'shiftBack',     // Back
                'd': 'swapOdd'        // Right
            };

            if (keyMap[key]) {
                const faceIndex = Object.values(keyMap).indexOf(keyMap[key]);
                if (this.cubeFaces[faceIndex]) {
                    this.cubeFaces[faceIndex].flash();
                }
                this.executeOperation(keyMap[key]);
            }
        });

        // Next level button
        document.getElementById('next-level-btn').addEventListener('click', () => {
            this.nextLevel();
        });

        // AI Solve button
        document.getElementById('ai-solve-btn').addEventListener('click', () => {
            this.aiSolve();
        });
    }

    async aiSolve() {
        const level = this.levels[this.currentLevel];
        const solver = new PuzzleSolver(this.wordState.getWord(), level.target);
        
        // Disable the AI button during solving
        const aiButton = document.getElementById('ai-solve-btn');
        aiButton.disabled = true;
        aiButton.textContent = '🤖 SOLVING...';
        
        try {
            await solver.playSolution(this, 1000); // 1 second between moves
        } finally {
            aiButton.disabled = false;
            aiButton.textContent = '🤖 AI SOLVE';
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Apply momentum when not dragging
        if (!this.isDragging && this.cubeGroup) {
            // Apply velocity
            this.cubeGroup.rotation.x += this.rotationVelocity.x;
            this.cubeGroup.rotation.y += this.rotationVelocity.y;

            // Apply damping (friction)
            this.rotationVelocity.x *= this.dampingFactor;
            this.rotationVelocity.y *= this.dampingFactor;

            // Stop very small velocities to avoid floating point drift
            if (Math.abs(this.rotationVelocity.x) < 0.0001) this.rotationVelocity.x = 0;
            if (Math.abs(this.rotationVelocity.y) < 0.0001) this.rotationVelocity.y = 0;
        }

        this.renderer.render(this.scene, this.camera);
    }
}
