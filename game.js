class TempleRunGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = 'start'; // 'start', 'playing', 'gameOver'
        
        // Audio context for sound effects
        this.audioContext = null;
        this.initAudio();
        
        // Game settings
        this.lanes = 3;
        this.laneWidth = this.canvas.width / this.lanes;
        this.gameSpeed = 5;
        this.gravity = 0.8;
        this.jumpPower = -15;
        
        // Player properties
        this.player = {
            x: this.laneWidth + this.laneWidth / 2 - 15, // Center lane
            y: this.canvas.height - 100,
            width: 30,
            height: 40,
            lane: 1, // 0, 1, 2 (left, center, right)
            velocityY: 0,
            isJumping: false,
            isSliding: false,
            slideTimer: 0,
            color: '#FF6B6B',
            animationFrame: 0,
            runCycle: 0
        };
        
        // Game state
        this.obstacles = [];
        this.score = 0;
        this.distance = 0;
        this.obstacleSpawnTimer = 0;
        this.obstacleSpawnRate = 120; // frames between obstacles
        
        // Particle effects
        this.particles = [];
        this.dustParticles = [];
        
        // Background elements
        this.backgroundElements = [];
        this.clouds = [];
        this.trees = [];
        this.groundPattern = [];
        this.initBackground();
        
        // Event listeners
        this.setupEventListeners();
        
        // Start game loop
        this.gameLoop();
    }
    
    adjustBrightness(color, amount) {
        // Helper function to adjust color brightness
        if (color.startsWith('hsl')) {
            const hslMatch = color.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
            if (hslMatch) {
                const h = parseInt(hslMatch[1]);
                const s = parseInt(hslMatch[2]);
                const l = Math.max(0, Math.min(100, parseInt(hslMatch[3]) + amount));
                return `hsl(${h}, ${s}%, ${l}%)`;
            }
        }
        // Fallback for other color formats
        return color;
    }
    
    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }
    
    playSound(frequency, duration, type = 'sine') {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }
    
    initBackground() {
        // Create clouds
        for (let i = 0; i < 8; i++) {
            this.clouds.push({
                x: Math.random() * this.canvas.width,
                y: 50 + Math.random() * 150,
                size: 40 + Math.random() * 60,
                speed: 0.5 + Math.random() * 1
            });
        }
        
        // Create background trees
        for (let i = 0; i < 15; i++) {
            this.trees.push({
                x: Math.random() * this.canvas.width,
                y: this.canvas.height - 80 - Math.random() * 120,
                height: 60 + Math.random() * 80,
                width: 15 + Math.random() * 25
            });
        }
        
        // Create ground pattern
        for (let i = 0; i < 50; i++) {
            this.groundPattern.push({
                x: Math.random() * this.canvas.width,
                y: this.canvas.height - 40 + Math.random() * 30,
                size: 3 + Math.random() * 8,
                type: Math.random() > 0.7 ? 'stone' : 'grass'
            });
        }
    }
    
    setupEventListeners() {
        // Start button
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        // Restart button
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restartGame();
        });
        
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            if (this.gameState === 'playing') {
                this.handleInput(e.key);
            }
        });
        
        // Touch controls for mobile
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing') {
                const touch = e.touches[0];
                const rect = this.canvas.getBoundingClientRect();
                const x = touch.clientX - rect.left;
                const y = touch.clientY - rect.top;
                
                if (y < this.canvas.height / 2) {
                    this.jump();
                } else if (x < this.canvas.width / 3) {
                    this.moveLeft();
                } else if (x > (this.canvas.width * 2) / 3) {
                    this.moveRight();
                } else {
                    this.slide();
                }
            }
        });
    }
    
    handleInput(key) {
        switch(key.toLowerCase()) {
            case 'a':
            case 'arrowleft':
                this.moveLeft();
                break;
            case 'd':
            case 'arrowright':
                this.moveRight();
                break;
            case 'w':
            case ' ':
            case 'arrowup':
                this.jump();
                break;
            case 's':
            case 'arrowdown':
                this.slide();
                break;
        }
    }
    
    moveLeft() {
        if (this.player.lane > 0) {
            this.player.lane--;
            this.player.x = this.player.lane * this.laneWidth + this.laneWidth / 2 - this.player.width / 2;
        }
    }
    
    moveRight() {
        if (this.player.lane < this.lanes - 1) {
            this.player.lane++;
            this.player.x = this.player.lane * this.laneWidth + this.laneWidth / 2 - this.player.width / 2;
        }
    }
    
    jump() {
        if (!this.player.isJumping && !this.player.isSliding) {
            this.player.isJumping = true;
            this.player.velocityY = this.jumpPower;
            this.playSound(400, 0.2, 'square'); // Jump sound
            this.createJumpParticles();
        }
    }
    
    slide() {
        if (!this.player.isJumping && !this.player.isSliding) {
            this.player.isSliding = true;
            this.player.slideTimer = 30; // frames
            this.playSound(200, 0.3, 'sawtooth'); // Slide sound
            this.createSlideParticles();
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        document.getElementById('startScreen').style.display = 'none';
        
        // Resume audio context on user interaction
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }
    
    restartGame() {
        this.gameState = 'playing';
        document.getElementById('gameOverScreen').style.display = 'none';
        
        // Reset game state
        this.player.lane = 1;
        this.player.x = this.laneWidth + this.laneWidth / 2 - 15;
        this.player.y = this.canvas.height - 100;
        this.player.velocityY = 0;
        this.player.isJumping = false;
        this.player.isSliding = false;
        this.player.slideTimer = 0;
        
        this.obstacles = [];
        this.score = 0;
        this.distance = 0;
        this.obstacleSpawnTimer = 0;
        this.gameSpeed = 5;
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        document.getElementById('gameOverScreen').style.display = 'block';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalDistance').textContent = this.distance;
        this.playSound(150, 1.0, 'triangle'); // Game over sound
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        // Update player physics
        this.updatePlayer();
        
        // Spawn obstacles
        this.spawnObstacles();
        
        // Update obstacles
        this.updateObstacles();
        
        // Check collisions
        this.checkCollisions();
        
        // Update score and distance
        this.distance += this.gameSpeed / 10;
        this.score = Math.floor(this.distance);
        
        // Increase game speed gradually
        if (this.distance > 0 && this.distance % 100 === 0) {
            this.gameSpeed += 0.1;
        }
        
        // Update particles
        this.updateParticles();
        
        // Create dust particles while running
        if (Math.random() < 0.3) {
            this.createDustParticle();
        }
        
        // Update UI
        document.getElementById('score').textContent = this.score;
        document.getElementById('distance').textContent = Math.floor(this.distance);
    }
    
    updatePlayer() {
        // Handle jumping
        if (this.player.isJumping) {
            this.player.velocityY += this.gravity;
            this.player.y += this.player.velocityY;
            
            // Land
            if (this.player.y >= this.canvas.height - 100) {
                this.player.y = this.canvas.height - 100;
                this.player.isJumping = false;
                this.player.velocityY = 0;
            }
        }
        
        // Handle sliding
        if (this.player.isSliding) {
            this.player.slideTimer--;
            if (this.player.slideTimer <= 0) {
                this.player.isSliding = false;
            }
        }
    }
    
    spawnObstacles() {
        this.obstacleSpawnTimer++;
        if (this.obstacleSpawnTimer >= this.obstacleSpawnRate) {
            this.obstacleSpawnTimer = 0;
            
            // Randomly choose a lane for the obstacle
            const lane = Math.floor(Math.random() * this.lanes);
            const obstacleType = Math.random() > 0.7 ? 'high' : 'low'; // 30% high obstacles, 70% low
            
            this.obstacles.push({
                x: lane * this.laneWidth + this.laneWidth / 2 - 15,
                y: obstacleType === 'high' ? this.canvas.height - 140 : this.canvas.height - 80,
                width: 30,
                height: obstacleType === 'high' ? 80 : 40,
                lane: lane,
                type: obstacleType,
                color: obstacleType === 'high' ? '#8B4513' : '#654321'
            });
        }
    }
    
    updateObstacles() {
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            this.obstacles[i].y += this.gameSpeed;
            
            // Remove obstacles that are off screen
            if (this.obstacles[i].y > this.canvas.height) {
                this.obstacles.splice(i, 1);
            }
        }
    }
    
    checkCollisions() {
        const playerRect = {
            x: this.player.x,
            y: this.player.isSliding ? this.player.y + 20 : this.player.y,
            width: this.player.width,
            height: this.player.isSliding ? this.player.height - 20 : this.player.height
        };
        
        for (let obstacle of this.obstacles) {
            if (this.isColliding(playerRect, obstacle)) {
                // Check if player can avoid obstacle
                if (obstacle.type === 'high' && this.player.isSliding) {
                    continue; // Player slides under high obstacle
                }
                if (obstacle.type === 'low' && this.player.isJumping && this.player.y < obstacle.y) {
                    continue; // Player jumps over low obstacle
                }
                
                this.gameOver();
                return;
            }
        }
    }
    
    isColliding(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    render() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw background
        this.drawBackground();
        
        if (this.gameState === 'playing') {
            // Draw speed lines for motion effect
            this.drawSpeedLines();
            
            // Draw lane dividers
            this.drawLanes();
            
            // Draw obstacles
            this.drawObstacles();
            
            // Draw particles
            this.drawParticles();
            
            // Draw player
            this.drawPlayer();
            
            // Draw screen effects
            this.drawScreenEffects();
        }
    }
    
    drawBackground() {
        // Enhanced sky gradient with time-of-day effect
        const timeEffect = Math.sin(Date.now() * 0.0001) * 0.1 + 0.9;
        const skyGradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height * 0.6);
        
        if (this.gameSpeed > 10) {
            // Sunset/danger mode
            skyGradient.addColorStop(0, `rgba(255, 140, 0, ${timeEffect})`);
            skyGradient.addColorStop(0.3, `rgba(255, 69, 0, ${timeEffect})`);
            skyGradient.addColorStop(1, `rgba(139, 69, 19, ${timeEffect})`);
        } else {
            // Normal day mode
            skyGradient.addColorStop(0, `rgba(135, 206, 235, ${timeEffect})`);
            skyGradient.addColorStop(0.3, `rgba(176, 224, 230, ${timeEffect})`);
            skyGradient.addColorStop(1, `rgba(152, 251, 152, ${timeEffect})`);
        }
        
        this.ctx.fillStyle = skyGradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height * 0.6);
        
        // Enhanced ground gradient
        const groundGradient = this.ctx.createLinearGradient(0, this.canvas.height * 0.6, 0, this.canvas.height);
        groundGradient.addColorStop(0, '#8FBC8F');
        groundGradient.addColorStop(0.5, '#6B8E23');
        groundGradient.addColorStop(1, '#8B4513');
        
        this.ctx.fillStyle = groundGradient;
        this.ctx.fillRect(0, this.canvas.height * 0.6, this.canvas.width, this.canvas.height * 0.4);
        
        // Distant mountains
        this.ctx.fillStyle = 'rgba(105, 105, 105, 0.6)';
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.canvas.height * 0.4);
        for (let i = 0; i <= this.canvas.width; i += 50) {
            const height = Math.sin((i + Date.now() * 0.01) * 0.01) * 50 + this.canvas.height * 0.4;
            this.ctx.lineTo(i, height);
        }
        this.ctx.lineTo(this.canvas.width, this.canvas.height);
        this.ctx.lineTo(0, this.canvas.height);
        this.ctx.fill();
        
        // Draw clouds with enhanced depth
        for (let cloud of this.clouds) {
            cloud.x -= cloud.speed;
            if (cloud.x < -cloud.size) {
                cloud.x = this.canvas.width + cloud.size;
                cloud.y = 50 + Math.random() * 150;
            }
            
            // Cloud shadow
            this.ctx.globalAlpha = 0.3;
            this.drawCloud(cloud.x + 5, cloud.y + 5, cloud.size);
            this.ctx.globalAlpha = 1;
            
            // Main cloud
            this.drawCloud(cloud.x, cloud.y, cloud.size);
        }
        
        // Draw background trees with parallax
        for (let tree of this.trees) {
            tree.y += this.gameSpeed * 0.2;
            if (tree.y > this.canvas.height) {
                tree.y = -tree.height;
                tree.x = Math.random() * this.canvas.width;
            }
            
            // Tree shadow
            this.ctx.globalAlpha = 0.4;
            this.drawTree(tree.x + 8, tree.y + 8, tree.width, tree.height);
            this.ctx.globalAlpha = 1;
            
            // Main tree
            this.drawTree(tree.x, tree.y, tree.width, tree.height);
        }
        
        // Enhanced ground pattern with 3D effect
        for (let pattern of this.groundPattern) {
            pattern.y += this.gameSpeed * 0.8;
            if (pattern.y > this.canvas.height) {
                pattern.y = this.canvas.height - 40;
                pattern.x = Math.random() * this.canvas.width;
            }
            
            // Ground shadow
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            this.ctx.beginPath();
            this.ctx.arc(pattern.x + 2, pattern.y + 2, pattern.size, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Main ground element with gradient
            const elementGradient = this.ctx.createRadialGradient(
                pattern.x - pattern.size * 0.3, pattern.y - pattern.size * 0.3, 0,
                pattern.x, pattern.y, pattern.size
            );
            const baseColor = pattern.type === 'stone' ? '#A0A0A0' : '#228B22';
            const darkColor = pattern.type === 'stone' ? '#808080' : '#006400';
            elementGradient.addColorStop(0, baseColor);
            elementGradient.addColorStop(1, darkColor);
            this.ctx.fillStyle = elementGradient;
            this.ctx.beginPath();
            this.ctx.arc(pattern.x, pattern.y, pattern.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    drawCloud(x, y, size) {
        // Cloud gradient for more realistic look
        const cloudGradient = this.ctx.createRadialGradient(x, y - size * 0.3, 0, x, y, size * 1.5);
        cloudGradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        cloudGradient.addColorStop(0.7, 'rgba(240, 240, 240, 0.7)');
        cloudGradient.addColorStop(1, 'rgba(200, 200, 200, 0.4)');
        this.ctx.fillStyle = cloudGradient;
        
        // Multiple cloud puffs for realistic shape
        this.ctx.beginPath();
        this.ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.3, y, size * 0.4, 0, Math.PI * 2);
        this.ctx.arc(x - size * 0.3, y, size * 0.4, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.1, y - size * 0.3, size * 0.3, 0, Math.PI * 2);
        this.ctx.arc(x - size * 0.1, y - size * 0.3, size * 0.3, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.4, y - size * 0.2, size * 0.25, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Cloud highlights
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.beginPath();
        this.ctx.arc(x - size * 0.2, y - size * 0.2, size * 0.15, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.2, y - size * 0.3, size * 0.1, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawTree(x, y, width, height) {
        // Tree trunk with gradient and texture
        const trunkGradient = this.ctx.createLinearGradient(
            x - width * 0.2, y,
            x + width * 0.2, y + height * 0.6
        );
        trunkGradient.addColorStop(0, '#A0522D');
        trunkGradient.addColorStop(0.5, '#8B4513');
        trunkGradient.addColorStop(1, '#654321');
        this.ctx.fillStyle = trunkGradient;
        this.ctx.fillRect(x - width * 0.2, y, width * 0.4, height * 0.6);
        
        // Trunk texture
        this.ctx.strokeStyle = '#654321';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x - width * 0.15, y + height * 0.15 + i * height * 0.15);
            this.ctx.lineTo(x + width * 0.15, y + height * 0.15 + i * height * 0.15);
            this.ctx.stroke();
        }
        
        // Main foliage with gradient
        const foliageGradient = this.ctx.createRadialGradient(
            x - width * 0.3, y - height * 0.4, 0,
            x, y - height * 0.2, width * 0.9
        );
        foliageGradient.addColorStop(0, '#90EE90');
        foliageGradient.addColorStop(0.6, '#32CD32');
        foliageGradient.addColorStop(1, '#228B22');
        this.ctx.fillStyle = foliageGradient;
        this.ctx.beginPath();
        this.ctx.arc(x, y - height * 0.2, width * 0.8, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Secondary foliage layers
        this.ctx.fillStyle = '#32CD32';
        this.ctx.beginPath();
        this.ctx.arc(x - width * 0.4, y - height * 0.1, width * 0.3, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#228B22';
        this.ctx.beginPath();
        this.ctx.arc(x + width * 0.4, y - height * 0.1, width * 0.3, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Foliage highlights
        this.ctx.fillStyle = '#ADFF2F';
        this.ctx.beginPath();
        this.ctx.arc(x - width * 0.3, y - height * 0.3, width * 0.15, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(x + width * 0.2, y - height * 0.25, width * 0.1, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Tree shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + height * 0.6, width * 0.6, width * 0.2, 0, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawLanes() {
        // Enhanced road surface
        this.ctx.fillStyle = '#696969';
        this.ctx.fillRect(0, this.canvas.height - 120, this.canvas.width, 120);
        
        // Road edges
        this.ctx.fillStyle = '#2F4F4F';
        this.ctx.fillRect(0, this.canvas.height - 125, this.canvas.width, 5);
        this.ctx.fillRect(0, this.canvas.height - 5, this.canvas.width, 5);
        
        // Lane dividers with animation
        this.ctx.strokeStyle = '#FFFF00';
        this.ctx.lineWidth = 4;
        this.ctx.setLineDash([15, 15]);
        this.ctx.lineDashOffset = (Date.now() * 0.1) % 30;
        
        for (let i = 1; i < this.lanes; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.laneWidth, this.canvas.height - 120);
            this.ctx.lineTo(i * this.laneWidth, this.canvas.height);
            this.ctx.stroke();
        }
        
        this.ctx.setLineDash([]);
    }
    
    drawSpeedLines() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 2;
        
        for (let i = 0; i < 15; i++) {
            const x = Math.random() * this.canvas.width;
            const speed = this.gameSpeed + Math.random() * 5;
            const y = (Date.now() * speed * 0.01 + i * 50) % (this.canvas.height + 100);
            
            this.ctx.beginPath();
            this.ctx.moveTo(x, y);
            this.ctx.lineTo(x, y + 20);
            this.ctx.stroke();
        }
    }
    
    drawScreenEffects() {
        // Vignette effect
        const gradient = this.ctx.createRadialGradient(
            this.canvas.width / 2, this.canvas.height / 2, 0,
            this.canvas.width / 2, this.canvas.height / 2, this.canvas.width * 0.8
        );
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Speed intensity overlay
        if (this.gameSpeed > 8) {
            const intensity = Math.min((this.gameSpeed - 8) / 10, 0.2);
            this.ctx.fillStyle = `rgba(255, 255, 0, ${intensity})`;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }
    
    createJumpParticles() {
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x: this.player.x + this.player.width / 2 + (Math.random() - 0.5) * 20,
                y: this.canvas.height - 60,
                vx: (Math.random() - 0.5) * 4,
                vy: -Math.random() * 3 - 2,
                life: 30,
                maxLife: 30,
                color: '#FFD700',
                size: 2 + Math.random() * 3
            });
        }
    }
    
    createSlideParticles() {
        for (let i = 0; i < 12; i++) {
            this.particles.push({
                x: this.player.x + this.player.width / 2 + (Math.random() - 0.5) * 30,
                y: this.canvas.height - 50 + Math.random() * 10,
                vx: -Math.random() * 3 - 1,
                vy: (Math.random() - 0.5) * 2,
                life: 25,
                maxLife: 25,
                color: '#8B4513',
                size: 1 + Math.random() * 2
            });
        }
    }
    
    createDustParticle() {
        this.dustParticles.push({
            x: this.player.x + this.player.width / 2 + (Math.random() - 0.5) * 15,
            y: this.canvas.height - 55,
            vx: (Math.random() - 0.5) * 2,
            vy: -Math.random() * 1,
            life: 20,
            maxLife: 20,
            size: 1 + Math.random()
        });
    }
    
    updateParticles() {
        // Update regular particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += 0.1; // gravity
            particle.life--;
            
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
        
        // Update dust particles
        for (let i = this.dustParticles.length - 1; i >= 0; i--) {
            const dust = this.dustParticles[i];
            dust.x += dust.vx;
            dust.y += dust.vy;
            dust.life--;
            
            if (dust.life <= 0) {
                this.dustParticles.splice(i, 1);
            }
        }
    }
    
    drawParticles() {
        // Draw regular particles
        for (let particle of this.particles) {
            const alpha = particle.life / particle.maxLife;
            this.ctx.fillStyle = particle.color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        // Draw dust particles
        for (let dust of this.dustParticles) {
            const alpha = dust.life / dust.maxLife;
            this.ctx.fillStyle = `rgba(139, 69, 19, ${alpha * 0.6})`;
            this.ctx.beginPath();
            this.ctx.arc(dust.x, dust.y, dust.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    drawPlayer() {
        const centerX = this.player.x + this.player.width / 2;
        const centerY = this.player.y + this.player.height / 2;
        
        // Player shadow with dynamic size
        const shadowSize = this.player.isJumping ? 15 : 25;
        const shadowOpacity = this.player.isJumping ? 0.2 : 0.4;
        this.ctx.fillStyle = `rgba(0, 0, 0, ${shadowOpacity})`;
        this.ctx.beginPath();
        this.ctx.ellipse(centerX, this.canvas.height - 60, shadowSize, 8, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Motion blur effect when moving fast
        if (this.gameSpeed > 6) {
            this.ctx.fillStyle = 'rgba(255, 107, 107, 0.2)';
            this.ctx.fillRect(centerX - 25, centerY - 25, 50, 50);
        }
        
        // Animation frame update
        this.player.animationFrame++;
        this.player.runCycle = Math.floor(this.player.animationFrame / 8) % 4;
        
        if (this.player.isSliding) {
            this.drawSlidingPlayer(centerX, centerY);
        } else {
            this.drawRunningPlayer(centerX, centerY);
        }
    }
    
    drawRunningPlayer(centerX, centerY) {
        const bobOffset = Math.sin(this.player.runCycle * Math.PI / 2) * 3;
        const tilt = this.player.isJumping ? Math.sin(this.player.runCycle) * 5 : 0;
        
        this.ctx.save();
        this.ctx.translate(centerX, centerY);
        this.ctx.rotate(tilt * Math.PI / 180);
        
        // Body with gradient
        const bodyGradient = this.ctx.createLinearGradient(-8, -15, 8, 10);
        bodyGradient.addColorStop(0, '#FF8E8E');
        bodyGradient.addColorStop(1, '#FF6B6B');
        this.ctx.fillStyle = bodyGradient;
        this.ctx.fillRect(-8, -15 + bobOffset, 16, 25);
        
        // Body outline
        this.ctx.strokeStyle = '#E55555';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(-8, -15 + bobOffset, 16, 25);
        
        // Head with gradient
        const headGradient = this.ctx.createRadialGradient(-3, -28, 0, 0, -25, 12);
        headGradient.addColorStop(0, '#FFD1DC');
        headGradient.addColorStop(1, '#FFB6C1');
        this.ctx.fillStyle = headGradient;
        this.ctx.beginPath();
        this.ctx.arc(0, -25, 12, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Head outline
        this.ctx.strokeStyle = '#FF9FAD';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Eyes with better detail
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(-4, -28, 2.5, 0, Math.PI * 2);
        this.ctx.arc(4, -28, 2.5, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#000000';
        this.ctx.beginPath();
        this.ctx.arc(-4, -28, 1.5, 0, Math.PI * 2);
        this.ctx.arc(4, -28, 1.5, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Eye highlights
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(-3.5, -28.5, 0.5, 0, Math.PI * 2);
        this.ctx.arc(4.5, -28.5, 0.5, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Mouth
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.arc(0, -22, 3, 0, Math.PI);
        this.ctx.stroke();
        
        // Arms with enhanced running animation
        this.ctx.strokeStyle = '#FF6B6B';
        this.ctx.lineWidth = 5;
        this.ctx.lineCap = 'round';
        const armSwing = Math.sin(this.player.runCycle * Math.PI / 2) * 15;
        
        // Left arm
        this.ctx.save();
        this.ctx.translate(-8, -10 + bobOffset);
        this.ctx.rotate((armSwing) * Math.PI / 180);
        this.ctx.beginPath();
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(-12, 8);
        this.ctx.stroke();
        this.ctx.restore();
        
        // Right arm
        this.ctx.save();
        this.ctx.translate(8, -10 + bobOffset);
        this.ctx.rotate((-armSwing) * Math.PI / 180);
        this.ctx.beginPath();
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(12, 8);
        this.ctx.stroke();
        this.ctx.restore();
        
        // Legs with enhanced running animation
        const legSwing = Math.sin(this.player.runCycle * Math.PI / 2) * 12;
        
        // Left leg
        this.ctx.save();
        this.ctx.translate(-4, 10 + bobOffset);
        this.ctx.rotate((legSwing) * Math.PI / 180);
        this.ctx.beginPath();
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(-6, 15);
        this.ctx.stroke();
        this.ctx.restore();
        
        // Right leg
        this.ctx.save();
        this.ctx.translate(4, 10 + bobOffset);
        this.ctx.rotate((-legSwing) * Math.PI / 180);
        this.ctx.beginPath();
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(6, 15);
        this.ctx.stroke();
        this.ctx.restore();
        
        this.ctx.restore();
    }
    
    drawSlidingPlayer(centerX, centerY) {
        // Sliding trail effect with gradient
        const gradient = this.ctx.createLinearGradient(centerX - 25, 0, centerX + 15, 0);
        gradient.addColorStop(0, 'rgba(255, 107, 107, 0)');
        gradient.addColorStop(1, 'rgba(255, 107, 107, 0.4)');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(centerX - 25, centerY + 8, 40, 10);
        
        // Sliding body (horizontal) with gradient
        const bodyGradient = this.ctx.createLinearGradient(centerX - 15, 0, centerX + 15, 0);
        bodyGradient.addColorStop(0, '#FF8E8E');
        bodyGradient.addColorStop(1, '#FF6B6B');
        this.ctx.fillStyle = bodyGradient;
        this.ctx.fillRect(centerX - 15, centerY + 5, 30, 12);
        
        // Body outline
        this.ctx.strokeStyle = '#E55555';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(centerX - 15, centerY + 5, 30, 12);
        
        // Head with gradient
        const headGradient = this.ctx.createRadialGradient(centerX - 15, centerY - 2, 0, centerX - 12, centerY, 10);
        headGradient.addColorStop(0, '#FFD1DC');
        headGradient.addColorStop(1, '#FFB6C1');
        this.ctx.fillStyle = headGradient;
        this.ctx.beginPath();
        this.ctx.arc(centerX - 12, centerY, 10, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Head outline
        this.ctx.strokeStyle = '#FF9FAD';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Eyes with better detail
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(centerX - 16, centerY - 2, 2, 0, Math.PI * 2);
        this.ctx.arc(centerX - 8, centerY - 2, 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#000000';
        this.ctx.beginPath();
        this.ctx.arc(centerX - 16, centerY - 2, 1.2, 0, Math.PI * 2);
        this.ctx.arc(centerX - 8, centerY - 2, 1.2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Sliding sparks
        for (let i = 0; i < 4; i++) {
            this.ctx.fillStyle = '#FFD700';
            this.ctx.beginPath();
            this.ctx.arc(
                centerX - 10 + Math.random() * 15,
                centerY + 15 + Math.random() * 5,
                1 + Math.random(), 0, Math.PI * 2
            );
            this.ctx.fill();
        }
    }
    
    drawObstacles() {
        for (let obstacle of this.obstacles) {
            if (obstacle.type === 'high') {
                this.drawHighObstacle(obstacle);
            } else {
                this.drawLowObstacle(obstacle);
            }
            
            // Add warning glow effect for all obstacles
            this.ctx.shadowColor = obstacle.type === 'high' ? '#FF0000' : '#8E44AD';
            this.ctx.shadowBlur = 8;
            this.ctx.strokeStyle = obstacle.type === 'high' ? '#FF0000' : '#8E44AD';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(obstacle.x - 2, obstacle.y - 2, obstacle.width + 4, obstacle.height + 4);
            this.ctx.shadowBlur = 0;
        }
    }
    
    drawHighObstacle(obstacle) {
        const centerX = obstacle.x + obstacle.width / 2;
        const bottomY = obstacle.y + obstacle.height;
        
        // 3D shadow effect
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(centerX - 6, bottomY - 58, 16, 60);
        
        // Tree trunk with gradient
        const trunkGradient = this.ctx.createLinearGradient(centerX - 8, 0, centerX + 8, 0);
        trunkGradient.addColorStop(0, '#A0522D');
        trunkGradient.addColorStop(0.5, '#8B4513');
        trunkGradient.addColorStop(1, '#654321');
        this.ctx.fillStyle = trunkGradient;
        this.ctx.fillRect(centerX - 8, bottomY - 60, 16, 60);
        
        // Trunk texture lines
        this.ctx.strokeStyle = '#654321';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(centerX - 6, bottomY - 50 + i * 12);
            this.ctx.lineTo(centerX + 6, bottomY - 50 + i * 12);
            this.ctx.stroke();
        }
        
        // Tree foliage shadow
        this.ctx.fillStyle = 'rgba(0, 100, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.arc(centerX + 3, bottomY - 67, 25, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Main foliage with gradient
        const foliageGradient = this.ctx.createRadialGradient(
            centerX - 8, bottomY - 75, 0,
            centerX, bottomY - 70, 30
        );
        foliageGradient.addColorStop(0, '#90EE90');
        foliageGradient.addColorStop(0.6, '#32CD32');
        foliageGradient.addColorStop(1, '#228B22');
        this.ctx.fillStyle = foliageGradient;
        this.ctx.beginPath();
        this.ctx.arc(centerX, bottomY - 70, 25, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Secondary foliage clusters
        this.ctx.fillStyle = '#32CD32';
        this.ctx.beginPath();
        this.ctx.arc(centerX - 12, bottomY - 65, 15, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(centerX + 12, bottomY - 65, 15, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Bright highlights
        this.ctx.fillStyle = '#ADFF2F';
        this.ctx.beginPath();
        this.ctx.arc(centerX - 8, bottomY - 78, 6, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(centerX + 5, bottomY - 75, 4, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Danger spikes on foliage
        this.ctx.fillStyle = '#FF4500';
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const spikeX = centerX + Math.cos(angle) * 20;
            const spikeY = bottomY - 70 + Math.sin(angle) * 20;
            
            this.ctx.beginPath();
            this.ctx.moveTo(spikeX, spikeY);
            this.ctx.lineTo(spikeX + Math.cos(angle) * 8, spikeY + Math.sin(angle) * 8);
            this.ctx.lineTo(spikeX + Math.cos(angle + 0.3) * 6, spikeY + Math.sin(angle + 0.3) * 6);
            this.ctx.fill();
        }
    }
    
    drawLowObstacle(obstacle) {
        const centerX = obstacle.x + obstacle.width / 2;
        const bottomY = obstacle.y + obstacle.height;
        
        // 3D shadow effect
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        this.ctx.beginPath();
        this.ctx.ellipse(centerX + 3, bottomY - 12, 20, 15, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Main rock base with gradient
        const rockGradient = this.ctx.createRadialGradient(
            centerX - 8, bottomY - 25, 0,
            centerX, bottomY - 15, 25
        );
        rockGradient.addColorStop(0, '#A9A9A9');
        rockGradient.addColorStop(0.6, '#696969');
        rockGradient.addColorStop(1, '#2F4F4F');
        this.ctx.fillStyle = rockGradient;
        this.ctx.beginPath();
        this.ctx.ellipse(centerX, bottomY - 15, 20, 15, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Rock texture details
        this.ctx.fillStyle = '#808080';
        this.ctx.beginPath();
        this.ctx.ellipse(centerX - 8, bottomY - 22, 8, 6, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.ellipse(centerX + 6, bottomY - 18, 6, 4, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Rock highlights
        this.ctx.fillStyle = '#C0C0C0';
        this.ctx.beginPath();
        this.ctx.ellipse(centerX - 10, bottomY - 25, 4, 3, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.ellipse(centerX + 8, bottomY - 20, 3, 2, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Hanging chains and weights
        this.ctx.strokeStyle = '#4A4A4A';
        this.ctx.lineWidth = 3;
        
        for (let i = -1; i <= 1; i++) {
            const chainX = centerX + i * 15;
            
            // Chain links
            for (let j = 0; j < 25; j += 4) {
                this.ctx.beginPath();
                this.ctx.arc(chainX, obstacle.y + j, 2, 0, Math.PI * 2);
                this.ctx.stroke();
            }
            
            // Hanging weight with gradient
            const weightGradient = this.ctx.createLinearGradient(
                chainX - 6, obstacle.y + 20,
                chainX + 6, obstacle.y + 35
            );
            weightGradient.addColorStop(0, '#9B59B6');
            weightGradient.addColorStop(0.5, '#8E44AD');
            weightGradient.addColorStop(1, '#6C3483');
            this.ctx.fillStyle = weightGradient;
            
            // Weight body
            this.ctx.fillRect(chainX - 6, obstacle.y + 20, 12, 15);
            
            // Weight spikes
            this.ctx.fillStyle = '#E74C3C';
            for (let k = 0; k < 3; k++) {
                this.ctx.beginPath();
                this.ctx.moveTo(chainX - 4 + k * 4, obstacle.y + 35);
                this.ctx.lineTo(chainX - 2 + k * 4, obstacle.y + 42);
                this.ctx.lineTo(chainX + k * 4, obstacle.y + 35);
                this.ctx.fill();
            }
            
            // Weight highlight
            this.ctx.fillStyle = '#BB8FCE';
            this.ctx.fillRect(chainX - 5, obstacle.y + 21, 2, 13);
        }
        
        this.ctx.beginPath();
        this.ctx.ellipse(centerX + 8, bottomY - 18, 10, 8, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Highlight
        this.ctx.fillStyle = '#A9A9A9';
        this.ctx.beginPath();
        this.ctx.ellipse(centerX - 8, bottomY - 22, 6, 5, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.ellipse(centerX + 2, bottomY, 18, 6, 0, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Start the game when page loads
window.addEventListener('load', () => {
    new TempleRunGame();
});