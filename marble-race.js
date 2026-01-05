class Vector2 {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    add(other) {
        return new Vector2(this.x + other.x, this.y + other.y);
    }

    subtract(other) {
        return new Vector2(this.x - other.x, this.y - other.y);
    }

    multiply(scalar) {
        return new Vector2(this.x * scalar, this.y * scalar);
    }

    length() {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    normalize() {
        const len = this.length();
        if (len === 0) return new Vector2(0, 0);
        return new Vector2(this.x / len, this.y / len);
    }

    dot(other) {
        return this.x * other.x + this.y * other.y;
    }
}

class Marble {
    constructor(x, y, color, id) {
        this.position = new Vector2(x, y);
        this.velocity = new Vector2(0, 0);
        this.color = color;
        this.id = id;
        this.radius = 18;
        this.mass = 1;
        this.friction = 0.995;
        this.qualified = false;
        this.eliminated = false;
        this.touchedGreen = false;
    }

    update() {
        // Handle chute mechanics
        if (this.inChute) {
            if (Date.now() >= this.releaseTime) {
                // Release marble from chute
                this.inChute = false;
                this.velocity = new Vector2(
                    (Math.random() - 0.5) * 0.5, // Small horizontal variation
                    1.5 + Math.random() * 0.5 // Gentle downward push
                );
            } else {
                // Stay in chute position
                return;
            }
        }

        // Apply minimal friction - almost frictionless space environment
        this.velocity = this.velocity.multiply(0.9995);

        // Store old position for collision correction
        const oldPosition = new Vector2(this.position.x, this.position.y);

        // Update position
        this.position = this.position.add(this.velocity);

        // Proper wall collision detection and response
        let collided = false;

        // Left wall
        if (this.position.x - this.radius < 0) {
            this.position.x = this.radius;
            this.velocity.x = Math.abs(this.velocity.x) * 0.8; // Bounce to the right
            collided = true;
        }

        // Right wall
        if (this.position.x + this.radius > 800) {
            this.position.x = 800 - this.radius;
            this.velocity.x = -Math.abs(this.velocity.x) * 0.8; // Bounce to the left
            collided = true;
        }

        // Top wall
        if (this.position.y - this.radius < 0) {
            this.position.y = this.radius;
            this.velocity.y = Math.abs(this.velocity.y) * 0.8; // Bounce downward
            collided = true;
        }

        // Bottom wall
        if (this.position.y + this.radius > 600) {
            this.position.y = 600 - this.radius;
            this.velocity.y = -Math.abs(this.velocity.y) * 0.8; // Bounce upward
            collided = true;
        }

        // No random movement - marbles should only change direction from actual physics

        // Limit maximum speed to prevent chaos
        const speed = this.velocity.length();
        const maxSpeed = 6;
        if (speed > maxSpeed) {
            this.velocity = this.velocity.normalize().multiply(maxSpeed);
        }
    }

    draw(ctx) {
        if (this.eliminated || this.qualified) return; // Hide marble when qualified or eliminated

        ctx.save();
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);

        let currentColor = this.color;

        // Handle special marble types
        if (this.color === 'flash') {
            // Flash between black and white
            currentColor = Math.floor(Date.now() / 200) % 2 === 0 ? '#000000' : '#ffffff';
        } else if (this.color === 'rainbow') {
            // Cycle through rainbow colors more quickly
            const hue = (Date.now() / 5) % 360;
            currentColor = `hsl(${hue}, 100%, 50%)`;
        }

        const gradient = ctx.createRadialGradient(
            this.position.x - 3, this.position.y - 3, 0,
            this.position.x, this.position.y, this.radius
        );
        gradient.addColorStop(0, this.lightenColor(currentColor, 40));
        gradient.addColorStop(1, currentColor);

        ctx.fillStyle = gradient;
        ctx.fill();

        ctx.strokeStyle = this.darkenColor(currentColor, 20);
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
    }

    lightenColor(color, percent) {
        if (color.startsWith('hsl')) {
            // For HSL colors, increase lightness
            const hslMatch = color.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
            if (hslMatch) {
                const h = hslMatch[1];
                const s = hslMatch[2];
                const l = Math.min(100, parseInt(hslMatch[3]) + percent);
                return `hsl(${h}, ${s}%, ${l}%)`;
            }
            return color;
        }

        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }

    darkenColor(color, percent) {
        if (color.startsWith('hsl')) {
            // For HSL colors, decrease lightness
            const hslMatch = color.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
            if (hslMatch) {
                const h = hslMatch[1];
                const s = hslMatch[2];
                const l = Math.max(0, parseInt(hslMatch[3]) - percent);
                return `hsl(${h}, ${s}%, ${l}%)`;
            }
            return color;
        }

        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) - amt;
        const G = (num >> 8 & 0x00FF) - amt;
        const B = (num & 0x0000FF) - amt;
        return "#" + (0x1000000 + (R > 255 ? 255 : R < 0 ? 0 : R) * 0x10000 +
            (G > 255 ? 255 : G < 0 ? 0 : G) * 0x100 +
            (B > 255 ? 255 : B < 0 ? 0 : B)).toString(16).slice(1);
    }

    applyForce(force) {
        this.velocity = this.velocity.add(force.multiply(1 / this.mass));
    }
}

class Obstacle {
    constructor(x, y, type) {
        this.position = new Vector2(x, y);
        this.type = type;
        this.angle = 0;
        this.speed = 0;

        switch (type) {
            case 'spinner':
                this.radius = 30;
                this.speed = 0.05;
                break;
            case 'blower':
                this.width = 40;
                this.height = 20;
                this.force = 3;
                this.direction = Math.random() * Math.PI * 2; // Random direction 0-360 degrees
                break;
            case 'platform':
                this.width = 100;
                this.height = 10;
                break;
            case 'bumper':
                this.radius = 20;
                break;
        }
    }

    update() {
        if (this.type === 'spinner') {
            this.angle += this.speed;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.position.x, this.position.y);

        switch (this.type) {
            case 'spinner':
                ctx.rotate(this.angle);
                ctx.fillStyle = '#666';
                ctx.fillRect(-this.radius, -5, this.radius * 2, 10);
                ctx.fillRect(-5, -this.radius, 10, this.radius * 2);
                break;

            case 'blower':
                ctx.rotate(this.direction);
                ctx.fillStyle = '#444';
                ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
                ctx.fillStyle = '#00aaff';
                for (let i = 0; i < 5; i++) {
                    const x = this.width/2 + i * 10;
                    const y = Math.sin(Date.now() * 0.01 + i) * 5;
                    ctx.fillRect(x, y - 2, 8, 4);
                }
                break;

            case 'platform':
                ctx.fillStyle = '#888';
                ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
                break;

            case 'bumper':
                ctx.fillStyle = '#ff4444';
                ctx.beginPath();
                ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
                ctx.fill();
                break;
        }

        ctx.restore();
    }

    checkCollision(marble) {
        const dx = marble.position.x - this.position.x;
        const dy = marble.position.y - this.position.y;

        switch (this.type) {
            case 'spinner':
            case 'bumper':
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < this.radius + marble.radius) {
                    const normal = new Vector2(dx, dy).normalize();
                    marble.position = this.position.add(normal.multiply(this.radius + marble.radius));

                    if (this.type === 'spinner') {
                        const tangent = new Vector2(-normal.y, normal.x);
                        marble.applyForce(tangent.multiply(2));
                    } else {
                        marble.velocity = marble.velocity.add(normal.multiply(6));
                    }
                }
                break;

            case 'platform':
                if (Math.abs(dx) < this.width/2 + marble.radius &&
                    Math.abs(dy) < this.height/2 + marble.radius) {
                    // Determine which side of the platform was hit
                    const overlapX = (this.width/2 + marble.radius) - Math.abs(dx);
                    const overlapY = (this.height/2 + marble.radius) - Math.abs(dy);

                    if (overlapX < overlapY) {
                        // Hit from left or right side
                        if (dx > 0) {
                            // Hit from left
                            marble.position.x = this.position.x + this.width/2 + marble.radius;
                            marble.velocity.x = Math.abs(marble.velocity.x) * 0.8;
                        } else {
                            // Hit from right
                            marble.position.x = this.position.x - this.width/2 - marble.radius;
                            marble.velocity.x = -Math.abs(marble.velocity.x) * 0.8;
                        }
                    } else {
                        // Hit from top or bottom
                        if (dy > 0) {
                            // Hit from top
                            marble.position.y = this.position.y + this.height/2 + marble.radius;
                            marble.velocity.y = Math.abs(marble.velocity.y) * 0.8;
                        } else {
                            // Hit from bottom
                            marble.position.y = this.position.y - this.height/2 - marble.radius;
                            marble.velocity.y = -Math.abs(marble.velocity.y) * 0.8;
                        }
                    }
                }
                break;

            case 'blower':
                if (Math.abs(dx) < 100 && Math.abs(dy) < 50) {
                    const forceX = Math.cos(this.direction) * this.force * 1.5;
                    const forceY = Math.sin(this.direction) * this.force * 1.5;
                    const force = new Vector2(forceX, forceY);
                    marble.applyForce(force);
                }
                break;
        }
    }
}

class QualificationZone {
    constructor(x, y) {
        this.position = new Vector2(x, y);
        this.shape = this.generateRandomShape();
    }

    generateRandomShape() {
        const shapes = ['rectangle', 'circle', 'triangle', 'star', 'diamond', 'hexagon'];
        const shapeType = shapes[Math.floor(Math.random() * shapes.length)];

        switch (shapeType) {
            case 'rectangle':
                return {
                    type: 'rectangle',
                    width: 40 + Math.random() * 40,
                    height: 40 + Math.random() * 40
                };
            case 'circle':
                return {
                    type: 'circle',
                    radius: 25 + Math.random() * 25
                };
            case 'triangle':
                return {
                    type: 'triangle',
                    size: 30 + Math.random() * 30
                };
            case 'star':
                return {
                    type: 'star',
                    outerRadius: 30 + Math.random() * 20,
                    innerRadius: 15 + Math.random() * 10
                };
            case 'diamond':
                return {
                    type: 'diamond',
                    size: 35 + Math.random() * 25
                };
            case 'hexagon':
                return {
                    type: 'hexagon',
                    radius: 25 + Math.random() * 20
                };
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 2;

        switch (this.shape.type) {
            case 'rectangle':
                ctx.fillRect(this.position.x - this.shape.width/2, this.position.y - this.shape.height/2,
                           this.shape.width, this.shape.height);
                ctx.strokeRect(this.position.x - this.shape.width/2, this.position.y - this.shape.height/2,
                             this.shape.width, this.shape.height);
                break;

            case 'circle':
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, this.shape.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                break;

            case 'triangle':
                ctx.beginPath();
                ctx.moveTo(this.position.x, this.position.y - this.shape.size);
                ctx.lineTo(this.position.x - this.shape.size * 0.866, this.position.y + this.shape.size * 0.5);
                ctx.lineTo(this.position.x + this.shape.size * 0.866, this.position.y + this.shape.size * 0.5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;

            case 'star':
                ctx.beginPath();
                for (let i = 0; i < 10; i++) {
                    const radius = i % 2 === 0 ? this.shape.outerRadius : this.shape.innerRadius;
                    const angle = (i * Math.PI) / 5;
                    const x = this.position.x + Math.cos(angle) * radius;
                    const y = this.position.y + Math.sin(angle) * radius;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;

            case 'diamond':
                ctx.beginPath();
                ctx.moveTo(this.position.x, this.position.y - this.shape.size);
                ctx.lineTo(this.position.x + this.shape.size, this.position.y);
                ctx.lineTo(this.position.x, this.position.y + this.shape.size);
                ctx.lineTo(this.position.x - this.shape.size, this.position.y);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;

            case 'hexagon':
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const angle = (i * Math.PI) / 3;
                    const x = this.position.x + Math.cos(angle) * this.shape.radius;
                    const y = this.position.y + Math.sin(angle) * this.shape.radius;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;
        }

        // Draw QUALIFY text
        ctx.fillStyle = '#00ff00';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('QUALIFY', this.position.x, this.position.y + 4);

        ctx.restore();
    }

    checkCollision(marble, game) {
        let isInside = false;

        switch (this.shape.type) {
            case 'rectangle':
                const dx = Math.abs(marble.position.x - this.position.x);
                const dy = Math.abs(marble.position.y - this.position.y);
                isInside = dx < this.shape.width/2 + marble.radius && dy < this.shape.height/2 + marble.radius;
                break;

            case 'circle':
                const distance = Math.sqrt(
                    Math.pow(marble.position.x - this.position.x, 2) +
                    Math.pow(marble.position.y - this.position.y, 2)
                );
                isInside = distance < this.shape.radius + marble.radius;
                break;

            case 'triangle':
            case 'star':
            case 'diamond':
            case 'hexagon':
                // Use bounding circle for complex shapes (simpler collision detection)
                const boundingRadius = this.shape.size || this.shape.outerRadius || this.shape.radius;
                const distanceToCenter = Math.sqrt(
                    Math.pow(marble.position.x - this.position.x, 2) +
                    Math.pow(marble.position.y - this.position.y, 2)
                );
                isInside = distanceToCenter < boundingRadius + marble.radius;
                break;
        }

        if (isInside && !marble.qualified && !marble.touchedGreen) {
            marble.qualified = true;
            marble.touchedGreen = true;
            marble.qualificationTime = Date.now() - game.raceStartTime;
            marble.qualificationRank = game.currentQualificationRank++;

            // Create explosion animation at marble position
            game.createExplosion(marble.position.x, marble.position.y, marble.color);

            // Update leaderboard immediately
            game.updateLeaderboard();
            return true;
        }
        return false;
    }
}

class MarbleRaceGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.allMarbleColors = ['#ff0000', '#ff8800', '#ffff00', '#00ff00', '#0088ff', '#8800ff', '#ffffff', '#00ffff', '#ff00ff', 'flash', 'rainbow'];
        this.marbleColors = []; // Will be set based on level count
        this.marbles = [];
        this.obstacles = [];
        this.qualificationZone = null;
        this.currentLevel = 1;
        this.totalLevels = 10;
        this.gameRunning = false;
        this.levelComplete = false;
        this.animationId = null;
        this.eliminatedMarble = null;
        this.levelResults = [];
        this.currentQualificationRank = 1;
        this.raceStartTime = null;
        this.winner = null;
        this.showWinnerScreen = false;
        this.stars = this.generateStars();
        this.planets = this.generatePlanets();
        this.explosions = [];

        this.setupEventListeners();
        this.applyLevelCount();
        this.initializeMarbles();
        this.generateLevel();
        this.updateUI();
        this.updateLeaderboard();
    }

    applyLevelCount() {
        const levelCountSelect = document.getElementById('levelCount');
        this.totalLevels = parseInt(levelCountSelect.value);

        // Number of marbles = levels + 1 (one eliminated per level, one winner)
        const numMarbles = this.totalLevels + 1;

        // Randomly select marble colors if we need fewer than all available
        if (numMarbles >= this.allMarbleColors.length) {
            this.marbleColors = [...this.allMarbleColors];
        } else {
            // Shuffle and pick random colors
            const shuffled = [...this.allMarbleColors].sort(() => Math.random() - 0.5);
            this.marbleColors = shuffled.slice(0, numMarbles);
        }
    }

    setupEventListeners() {
        document.getElementById('startBtn').addEventListener('click', () => this.startRace());
        document.getElementById('nudgeBtn').addEventListener('click', () => this.nudgeMarbles());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetGame());
        document.getElementById('levelCount').addEventListener('change', () => this.resetGame());
    }

    nudgeMarbles() {
        // Apply a random force to all active marbles that aren't in the chute
        const activeMarbles = this.marbles.filter(m => !m.eliminated && !m.qualified && !m.inChute);

        activeMarbles.forEach(marble => {
            // Generate random direction
            const angle = Math.random() * Math.PI * 2;
            const force = 2 + Math.random() * 3; // Random force between 2-5

            const nudgeForce = new Vector2(
                Math.cos(angle) * force,
                Math.sin(angle) * force
            );

            marble.applyForce(nudgeForce);
        });
    }

    initializeMarbles() {
        this.marbles = [];
        for (let i = 0; i < this.marbleColors.length; i++) {
            const x = 50 + i * 70; // Adjust spacing for 11 marbles
            const y = 50;
            this.marbles.push(new Marble(x, y, this.marbleColors[i], i));
        }
    }

    generateStars() {
        const stars = [];
        for (let i = 0; i < 150; i++) {
            stars.push({
                x: Math.random() * 800,
                y: Math.random() * 600,
                size: Math.random() * 2 + 0.5,
                twinkleSpeed: Math.random() * 0.02 + 0.005,
                twinkleOffset: Math.random() * Math.PI * 2
            });
        }
        return stars;
    }

    generatePlanets() {
        const planets = [];
        for (let i = 0; i < 5; i++) {
            planets.push({
                x: Math.random() * 800,
                y: Math.random() * 600,
                size: Math.random() * 30 + 20,
                hueOffset: Math.random() * 360,
                speedX: (Math.random() - 0.5) * 0.5, // Horizontal drift speed
                speedY: (Math.random() - 0.5) * 0.3, // Vertical drift speed
                colorSpeed: Math.random() * 0.2 + 0.1 // Slow color change
            });
        }
        return planets;
    }

    generateLevel() {
        this.obstacles = [];
        this.qualificationZone = null;

        const obstacleTypes = ['spinner', 'blower', 'platform', 'bumper'];
        const numObstacles = 3 + Math.floor(Math.random() * 4);

        for (let i = 0; i < numObstacles; i++) {
            const type = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];
            const x = 100 + Math.random() * 600;
            const y = 150 + Math.random() * 300;
            this.obstacles.push(new Obstacle(x, y, type));
        }

        // Generate random position anywhere on screen, including edges and corners
        const zonePosition = this.generateRandomQualificationPosition();
        this.qualificationZone = new QualificationZone(zonePosition.x, zonePosition.y);

        this.resetMarblePositions();
    }

    generateRandomQualificationPosition() {
        const positions = [
            'center', 'top-edge', 'bottom-edge', 'left-edge', 'right-edge',
            'top-left-corner', 'top-right-corner', 'bottom-left-corner', 'bottom-right-corner'
        ];
        const positionType = positions[Math.floor(Math.random() * positions.length)];

        const margin = 50; // Distance from screen edge

        switch (positionType) {
            case 'center':
                return {
                    x: 200 + Math.random() * 400,
                    y: 150 + Math.random() * 300
                };

            case 'top-edge':
                return {
                    x: 100 + Math.random() * 600,
                    y: margin
                };

            case 'bottom-edge':
                return {
                    x: 100 + Math.random() * 600,
                    y: 600 - margin
                };

            case 'left-edge':
                return {
                    x: margin,
                    y: 100 + Math.random() * 400
                };

            case 'right-edge':
                return {
                    x: 800 - margin,
                    y: 100 + Math.random() * 400
                };

            case 'top-left-corner':
                return {
                    x: margin + Math.random() * 100,
                    y: margin + Math.random() * 100
                };

            case 'top-right-corner':
                return {
                    x: 700 - Math.random() * 100,
                    y: margin + Math.random() * 100
                };

            case 'bottom-left-corner':
                return {
                    x: margin + Math.random() * 100,
                    y: 500 - Math.random() * 100
                };

            case 'bottom-right-corner':
                return {
                    x: 700 - Math.random() * 100,
                    y: 500 - Math.random() * 100
                };

            default:
                return { x: 400, y: 300 }; // Fallback center
        }
    }

    resetMarblePositions() {
        const activeMarbles = this.marbles.filter(m => !m.eliminated);

        // Sort marbles by their finishing order from the previous level
        // First race: use original order (by ID)
        // Subsequent races: use qualification order from previous level
        let sortedMarbles;
        if (this.currentLevel === 1 || this.levelResults.length === 0) {
            // First level - use original marble order
            sortedMarbles = [...activeMarbles].sort((a, b) => a.id - b.id);
        } else {
            // Use previous level's qualification order
            const lastLevelResult = this.levelResults[this.levelResults.length - 1];
            const qualificationOrder = lastLevelResult.qualified.map(q => q.color);

            sortedMarbles = [...activeMarbles].sort((a, b) => {
                const aIndex = qualificationOrder.indexOf(a.color);
                const bIndex = qualificationOrder.indexOf(b.color);

                // If both marbles qualified in previous level, use their qualification order
                if (aIndex !== -1 && bIndex !== -1) {
                    return aIndex - bIndex;
                }
                // If only one qualified, qualified marble goes first
                if (aIndex !== -1) return -1;
                if (bIndex !== -1) return 1;
                // If neither qualified (shouldn't happen), use ID order
                return a.id - b.id;
            });
        }

        sortedMarbles.forEach((marble, index) => {
            // Position marbles in horizontal chute at top of screen
            const spacing = 50; // Space between marbles in chute
            const chuteStartX = 200; // Start position in chute
            const chuteY = 30; // Height from top of screen

            const x = chuteStartX + index * spacing;
            const y = chuteY;

            marble.position = new Vector2(x, y);
            marble.velocity = new Vector2(0, 0); // Start stationary in chute
            marble.qualified = false;
            marble.touchedGreen = false;
            marble.inChute = true;
            marble.chuteIndex = index;
            marble.releaseDelay = index * 1000; // 1 second delay between each marble
            marble.releaseTime = Date.now() + marble.releaseDelay;
        });
    }

    startRace() {
        if (this.gameRunning) return;

        this.gameRunning = true;
        this.levelComplete = false;
        this.raceStartTime = Date.now();
        this.currentQualificationRank = 1;

        // Reset level qualification tracking
        this.marbles.forEach(marble => {
            if (!marble.eliminated) {
                marble.qualified = false;
                marble.touchedGreen = false;
                marble.qualificationTime = null;
                marble.qualificationRank = null;
            }
        });

        document.getElementById('startBtn').disabled = true;
        document.getElementById('levelCount').disabled = true;

        // Update leaderboard for new level
        this.updateLeaderboard();
        this.gameLoop();
    }

    gameLoop() {
        this.update();
        this.draw();

        if (this.gameRunning || this.levelComplete || this.showWinnerScreen) {
            this.animationId = requestAnimationFrame(() => this.gameLoop());
        }
    }

    update() {
        // No random impulses - let marbles move naturally based only on physics

        this.marbles.forEach(marble => {
            if (!marble.eliminated) {
                marble.update();

                this.obstacles.forEach(obstacle => {
                    obstacle.update();
                    obstacle.checkCollision(marble);
                });

                if (this.qualificationZone) {
                    this.qualificationZone.checkCollision(marble, this);
                }
            }
        });

        // Check marble-to-marble collisions
        this.checkMarbleCollisions();

        // Update explosions
        this.updateExplosions();

        this.checkLevelCompletion();
    }

    checkMarbleCollisions() {
        const activeMarbles = this.marbles.filter(m => !m.eliminated && !m.qualified);

        for (let i = 0; i < activeMarbles.length; i++) {
            for (let j = i + 1; j < activeMarbles.length; j++) {
                const marble1 = activeMarbles[i];
                const marble2 = activeMarbles[j];

                const dx = marble2.position.x - marble1.position.x;
                const dy = marble2.position.y - marble1.position.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const minDistance = marble1.radius + marble2.radius;

                if (distance < minDistance && distance > 0) {
                    // Calculate collision normal
                    const nx = dx / distance;
                    const ny = dy / distance;

                    // Separate marbles to prevent overlap
                    const overlap = minDistance - distance;
                    const separationX = nx * overlap * 0.5;
                    const separationY = ny * overlap * 0.5;

                    marble1.position.x -= separationX;
                    marble1.position.y -= separationY;
                    marble2.position.x += separationX;
                    marble2.position.y += separationY;

                    // Calculate relative velocity
                    const relativeVelocityX = marble2.velocity.x - marble1.velocity.x;
                    const relativeVelocityY = marble2.velocity.y - marble1.velocity.y;

                    // Calculate relative velocity along collision normal
                    const velocityAlongNormal = relativeVelocityX * nx + relativeVelocityY * ny;

                    // Don't resolve if velocities are separating
                    if (velocityAlongNormal > 0) continue;

                    // Calculate bounce intensity (restitution)
                    const restitution = 0.8;
                    const impulse = -(1 + restitution) * velocityAlongNormal;

                    // Apply impulse to both marbles (equal masses)
                    const impulseX = impulse * nx;
                    const impulseY = impulse * ny;

                    marble1.velocity.x -= impulseX;
                    marble1.velocity.y -= impulseY;
                    marble2.velocity.x += impulseX;
                    marble2.velocity.y += impulseY;
                }
            }
        }
    }

    checkLevelCompletion() {
        const activeMarbles = this.marbles.filter(m => !m.eliminated);
        const qualifiedMarbles = activeMarbles.filter(m => m.qualified).sort((a, b) => a.qualificationRank - b.qualificationRank);

        if (qualifiedMarbles.length === activeMarbles.length - 1 && activeMarbles.length > 1) {
            const eliminatedMarble = activeMarbles.find(m => !m.qualified);
            if (eliminatedMarble) {
                eliminatedMarble.eliminated = true;
                eliminatedMarble.lastEliminationLevel = this.currentLevel; // Track when eliminated
                this.eliminatedMarble = eliminatedMarble; // Store for display
            }

            // Record level results
            this.recordLevelResults(qualifiedMarbles, eliminatedMarble);

            this.gameRunning = false;
            this.levelComplete = true;
            document.getElementById('startBtn').disabled = false;

            if (this.currentLevel < this.totalLevels && this.marbles.filter(m => !m.eliminated).length > 1) {
                // Auto-advance to next level after a short delay
                setTimeout(() => {
                    this.nextLevel();
                    this.startRace();
                }, 2000); // 2 second delay to show elimination
            } else {
                this.endGame();
            }

            this.updateUI();
            this.updateLeaderboard();
        }
    }

    nextLevel() {
        if (this.currentLevel >= this.totalLevels) {
            this.endGame();
            return;
        }

        this.currentLevel++;
        this.eliminatedMarble = null; // Clear eliminated marble for next level
        this.currentQualificationRank = 1; // Reset qualification rank for new level
        this.generateLevel();
        this.updateUI();
    }

    endGame() {
        const winner = this.marbles.find(m => !m.eliminated);
        if (winner) {
            this.winner = winner;
            this.showWinnerScreen = true;
        }
        this.gameRunning = false;
        this.updateLeaderboard();
    }

    resetGame() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        this.gameRunning = false;
        this.levelComplete = false;
        this.currentLevel = 1;
        this.levelResults = [];
        this.eliminatedMarble = null;
        this.currentQualificationRank = 1;
        this.raceStartTime = null;
        this.winner = null;
        this.showWinnerScreen = false;
        this.explosions = [];
        this.applyLevelCount();
        this.initializeMarbles();
        this.generateLevel();
        this.updateUI();
        this.updateLeaderboard();

        document.getElementById('startBtn').disabled = false;
        document.getElementById('levelCount').disabled = false;
    }

    updateUI() {
        document.getElementById('levelInfo').textContent = `Level ${this.currentLevel} of ${this.totalLevels}`;
        const activeMarbles = this.marbles.filter(m => !m.eliminated).length;
        document.getElementById('marbleStatus').textContent = `${activeMarbles} marbles remaining`;
    }

    getColorName(colorHex) {
        const colorMap = {
            '#ff0000': 'Red',
            '#ff8800': 'Orange',
            '#ffff00': 'Yellow',
            '#00ff00': 'Green',
            '#0088ff': 'Blue',
            '#8800ff': 'Purple',
            '#ffffff': 'White',
            '#00ffff': 'Cyan',
            '#ff00ff': 'Magenta',
            'flash': 'Flash',
            'rainbow': 'Rainbow'
        };
        return colorMap[colorHex] || 'Unknown';
    }

    getWinnerMarbleStyle(color) {
        if (color === 'flash') {
            const flashColor = Math.floor(Date.now() / 200) % 2 === 0 ? '#000000' : '#ffffff';
            return `background-color: ${flashColor}`;
        } else if (color === 'rainbow') {
            const hue = (Date.now() / 5) % 360;
            return `background: linear-gradient(45deg, hsl(${hue}, 100%, 50%), hsl(${(hue + 60) % 360}, 100%, 50%))`;
        } else {
            return `background-color: ${color}`;
        }
    }

    lightenColor(color, percent) {
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw animated background
        this.drawStars();
        this.drawPlanets();

        // Draw marble chute at the top
        this.drawMarbleChute();

        this.obstacles.forEach(obstacle => obstacle.draw(this.ctx));

        if (this.qualificationZone) {
            this.qualificationZone.draw(this.ctx);
        }

        this.marbles.forEach(marble => marble.draw(this.ctx));

        // Draw explosions
        this.drawExplosions();

        // Update leaderboard animations continuously
        this.updateAnimatedMarbles();

        this.ctx.fillStyle = '#fff';
        this.ctx.font = '14px Arial';
        this.ctx.fillText(`Level ${this.currentLevel}/${this.totalLevels}`, 10, 25);

        const activeCount = this.marbles.filter(m => !m.eliminated).length;
        this.ctx.fillText(`Marbles: ${activeCount}`, 10, 45);

        if (this.levelComplete) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

            this.ctx.fillStyle = '#fff';
            this.ctx.font = '48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('LEVEL COMPLETE!', this.canvas.width/2, this.canvas.height/2 - 80);

            if (this.eliminatedMarble) {
                this.ctx.fillStyle = '#ff4444';
                this.ctx.font = '36px Arial';
                this.ctx.fillText('ELIMINATED:', this.canvas.width/2, this.canvas.height/2 - 20);

                // Draw the eliminated marble larger
                this.ctx.save();
                this.ctx.beginPath();
                this.ctx.arc(this.canvas.width/2, this.canvas.height/2 + 40, 30, 0, Math.PI * 2);

                let eliminatedColor = this.eliminatedMarble.color;
                if (this.eliminatedMarble.color === 'flash') {
                    eliminatedColor = Math.floor(Date.now() / 200) % 2 === 0 ? '#000000' : '#ffffff';
                } else if (this.eliminatedMarble.color === 'rainbow') {
                    const hue = (Date.now() / 5) % 360;
                    eliminatedColor = `hsl(${hue}, 100%, 50%)`;
                }

                const gradient = this.ctx.createRadialGradient(
                    this.canvas.width/2 - 10, this.canvas.height/2 + 30, 0,
                    this.canvas.width/2, this.canvas.height/2 + 40, 30
                );
                gradient.addColorStop(0, this.lightenColor(eliminatedColor, 40));
                gradient.addColorStop(1, eliminatedColor);

                this.ctx.fillStyle = gradient;
                this.ctx.fill();

                this.ctx.strokeStyle = '#ff0000';
                this.ctx.lineWidth = 4;
                this.ctx.stroke();

                // Draw X over the marble
                this.ctx.strokeStyle = '#ff0000';
                this.ctx.lineWidth = 6;
                this.ctx.lineCap = 'round';
                this.ctx.beginPath();
                this.ctx.moveTo(this.canvas.width/2 - 20, this.canvas.height/2 + 20);
                this.ctx.lineTo(this.canvas.width/2 + 20, this.canvas.height/2 + 60);
                this.ctx.moveTo(this.canvas.width/2 + 20, this.canvas.height/2 + 20);
                this.ctx.lineTo(this.canvas.width/2 - 20, this.canvas.height/2 + 60);
                this.ctx.stroke();

                this.ctx.restore();

                // Show color name
                this.ctx.fillStyle = '#fff';
                this.ctx.font = '24px Arial';
                const colorName = this.getColorName(this.eliminatedMarble.color);
                this.ctx.fillText(`${colorName} Marble`, this.canvas.width/2, this.canvas.height/2 + 100);
            }

            this.ctx.textAlign = 'left';
        }

        // Show winner screen
        if (this.showWinnerScreen && this.winner) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

            // Draw fireworks/confetti background in winner's color
            let confettiColor = this.winner.color;
            if (this.winner.color === 'flash') {
                confettiColor = Math.floor(Date.now() / 200) % 2 === 0 ? '#000000' : '#ffffff';
            } else if (this.winner.color === 'rainbow') {
                const hue = (Date.now() / 5) % 360;
                confettiColor = `hsl(${hue}, 100%, 50%)`;
            }
            const confettiRgb = this.winner.color === 'rainbow' || this.winner.color === 'flash'
                ? null : this.hexToRgb(confettiColor);

            for (let i = 0; i < 15; i++) {
                const x = Math.random() * this.canvas.width;
                const y = Math.random() * this.canvas.height;
                const size = Math.random() * 4 + 2;
                const alpha = Math.sin(Date.now() * 0.01 + i) * 0.5 + 0.5;

                if (this.winner.color === 'flash') {
                    this.ctx.fillStyle = confettiColor;
                    this.ctx.globalAlpha = alpha;
                } else if (this.winner.color === 'rainbow') {
                    const hue = ((Date.now() / 5) + i * 24) % 360;
                    this.ctx.fillStyle = `hsla(${hue}, 100%, 50%, ${alpha})`;
                } else {
                    this.ctx.fillStyle = `rgba(${confettiRgb}, ${alpha})`;
                }
                this.ctx.beginPath();
                this.ctx.arc(x, y, size, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.globalAlpha = 1;
            }

            // Trophy
            this.ctx.save();
            const trophyX = this.canvas.width/2;
            const trophyY = this.canvas.height/2 - 100;

            // Get winner's color for the trophy
            let trophyColor = this.winner.color;
            if (this.winner.color === 'flash') {
                trophyColor = Math.floor(Date.now() / 200) % 2 === 0 ? '#000000' : '#ffffff';
            } else if (this.winner.color === 'rainbow') {
                const hue = (Date.now() / 5) % 360;
                trophyColor = `hsl(${hue}, 100%, 50%)`;
            }
            const trophyColorLight = this.lightenColor(trophyColor, 30);

            // Trophy base
            this.ctx.fillStyle = '#8B4513';
            this.ctx.fillRect(trophyX - 30, trophyY + 40, 60, 20);

            // Trophy stem
            this.ctx.fillStyle = trophyColor;
            this.ctx.fillRect(trophyX - 8, trophyY + 20, 16, 20);

            // Trophy cup
            this.ctx.fillStyle = trophyColor;
            this.ctx.beginPath();
            this.ctx.ellipse(trophyX, trophyY, 25, 30, 0, 0, Math.PI * 2);
            this.ctx.fill();

            // Trophy handles
            this.ctx.strokeStyle = trophyColor;
            this.ctx.lineWidth = 6;
            this.ctx.beginPath();
            this.ctx.arc(trophyX - 35, trophyY - 5, 12, -0.5, 0.5);
            this.ctx.arc(trophyX + 35, trophyY - 5, 12, Math.PI - 0.5, Math.PI + 0.5);
            this.ctx.stroke();

            // Trophy shine
            this.ctx.fillStyle = trophyColorLight;
            this.ctx.beginPath();
            this.ctx.ellipse(trophyX - 8, trophyY - 10, 8, 12, 0, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.restore();

            // Championship text
            this.ctx.fillStyle = '#FFD700';
            this.ctx.font = 'bold 48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('🏆 CHAMPION! 🏆', this.canvas.width/2, this.canvas.height/2 + 50);

            // Winner marble and name
            this.ctx.save();
            const marbleX = this.canvas.width/2;
            const marbleY = this.canvas.height/2 + 100;

            // Draw winner marble (extra large)
            this.ctx.beginPath();
            this.ctx.arc(marbleX, marbleY, 40, 0, Math.PI * 2);

            let winnerColor = this.winner.color;
            if (this.winner.color === 'flash') {
                winnerColor = Math.floor(Date.now() / 200) % 2 === 0 ? '#000000' : '#ffffff';
            } else if (this.winner.color === 'rainbow') {
                const hue = (Date.now() / 5) % 360;
                winnerColor = `hsl(${hue}, 100%, 50%)`;
            }

            const gradient = this.ctx.createRadialGradient(
                marbleX - 15, marbleY - 15, 0,
                marbleX, marbleY, 40
            );
            gradient.addColorStop(0, this.lightenColor(winnerColor, 40));
            gradient.addColorStop(1, winnerColor);

            this.ctx.fillStyle = gradient;
            this.ctx.fill();

            // Golden border for winner
            this.ctx.strokeStyle = '#FFD700';
            this.ctx.lineWidth = 6;
            this.ctx.stroke();

            // Crown on marble
            this.ctx.fillStyle = '#FFD700';
            this.ctx.beginPath();
            this.ctx.moveTo(marbleX - 20, marbleY - 35);
            this.ctx.lineTo(marbleX - 10, marbleY - 50);
            this.ctx.lineTo(marbleX, marbleY - 45);
            this.ctx.lineTo(marbleX + 10, marbleY - 50);
            this.ctx.lineTo(marbleX + 20, marbleY - 35);
            this.ctx.lineTo(marbleX, marbleY - 30);
            this.ctx.closePath();
            this.ctx.fill();

            this.ctx.restore();

            // Winner name
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 36px Arial';
            this.ctx.textAlign = 'center';
            const winnerName = this.getColorName(this.winner.color);
            this.ctx.fillText(winnerName, this.canvas.width/2, this.canvas.height/2 + 170);

            this.ctx.fillStyle = '#FFD700';
            this.ctx.font = '24px Arial';
            this.ctx.fillText('Marble Race Champion!', this.canvas.width/2, this.canvas.height/2 + 200);

            this.ctx.textAlign = 'left';
        }
    }

    createExplosion(x, y, marbleColor) {
        const explosion = {
            x: x,
            y: y,
            particles: [],
            startTime: Date.now(),
            duration: 1000, // 1 second
            marbleColor: marbleColor
        };

        // Create explosion particles
        const particleCount = 20;
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 3 + Math.random() * 4;

            explosion.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 2 + Math.random() * 4,
                life: 1.0,
                decay: 0.02 + Math.random() * 0.02
            });
        }

        this.explosions.push(explosion);
    }

    updateExplosions() {
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const explosion = this.explosions[i];
            const elapsed = Date.now() - explosion.startTime;

            if (elapsed > explosion.duration) {
                this.explosions.splice(i, 1);
                continue;
            }

            // Update particles
            for (let j = explosion.particles.length - 1; j >= 0; j--) {
                const particle = explosion.particles[j];
                particle.x += particle.vx;
                particle.y += particle.vy;
                particle.vx *= 0.98; // Friction
                particle.vy *= 0.98;
                particle.life -= particle.decay;

                if (particle.life <= 0) {
                    explosion.particles.splice(j, 1);
                }
            }
        }
    }

    drawExplosions() {
        this.ctx.save();

        this.explosions.forEach(explosion => {
            explosion.particles.forEach(particle => {
                const alpha = particle.life;

                // Use marble color for explosion, or gold for special marbles
                let particleColor;
                if (explosion.marbleColor === 'flash') {
                    particleColor = Math.floor(Date.now() / 100) % 2 === 0 ? '255,255,255' : '0,0,0';
                } else if (explosion.marbleColor === 'rainbow') {
                    const hue = (Date.now() / 5) % 360;
                    particleColor = this.hslToRgb(hue, 100, 50);
                } else {
                    particleColor = this.hexToRgb(explosion.marbleColor);
                }

                this.ctx.fillStyle = `rgba(${particleColor}, ${alpha})`;
                this.ctx.beginPath();
                this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                this.ctx.fill();

                // Add sparkle effect
                this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
                this.ctx.beginPath();
                this.ctx.arc(particle.x, particle.y, particle.size * 0.3, 0, Math.PI * 2);
                this.ctx.fill();
            });
        });

        this.ctx.restore();
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (result) {
            return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`;
        }
        return '255, 255, 255'; // Default white
    }

    hslToRgb(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;

        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1/6) return p + (q - p) * 6 * t;
            if (t < 1/2) return q;
            if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
        };

        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        const r = Math.round(hue2rgb(p, q, h + 1/3) * 255);
        const g = Math.round(hue2rgb(p, q, h) * 255);
        const b = Math.round(hue2rgb(p, q, h - 1/3) * 255);

        return `${r}, ${g}, ${b}`;
    }

    drawMarbleChute() {
        this.ctx.save();

        // Draw horizontal chute at top of screen
        const chuteStartX = 150;
        const chuteEndX = 650;
        const chuteY = 30;
        const chuteHeight = 25;
        const chuteLength = chuteEndX - chuteStartX;

        // Draw chute background (the track)
        this.ctx.fillStyle = 'rgba(100, 100, 100, 0.8)';
        this.ctx.fillRect(chuteStartX, chuteY - chuteHeight/2, chuteLength, chuteHeight);

        // Chute rails (top and bottom)
        this.ctx.strokeStyle = '#555';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(chuteStartX, chuteY - chuteHeight/2);
        this.ctx.lineTo(chuteEndX, chuteY - chuteHeight/2);
        this.ctx.moveTo(chuteStartX, chuteY + chuteHeight/2);
        this.ctx.lineTo(chuteEndX, chuteY + chuteHeight/2);
        this.ctx.stroke();

        // Draw chute end caps
        this.ctx.fillStyle = 'rgba(80, 80, 80, 0.9)';
        this.ctx.fillRect(chuteStartX - 5, chuteY - chuteHeight/2, 5, chuteHeight);
        this.ctx.fillRect(chuteEndX, chuteY - chuteHeight/2, 5, chuteHeight);

        // Draw chute exit opening
        this.ctx.fillStyle = 'rgba(50, 50, 50, 0.3)';
        this.ctx.fillRect(chuteEndX - 20, chuteY - chuteHeight/2 + 3, 20, chuteHeight - 6);


        this.ctx.restore();
    }

    drawStars() {
        this.ctx.save();
        this.stars.forEach(star => {
            const twinkle = Math.sin(Date.now() * star.twinkleSpeed + star.twinkleOffset) * 0.5 + 0.5;
            const alpha = 0.3 + twinkle * 0.7;

            this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();

            // Add sparkle effect for larger stars
            if (star.size > 1.5) {
                this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
                this.ctx.lineWidth = 1;
                this.ctx.beginPath();
                this.ctx.moveTo(star.x - star.size * 2, star.y);
                this.ctx.lineTo(star.x + star.size * 2, star.y);
                this.ctx.moveTo(star.x, star.y - star.size * 2);
                this.ctx.lineTo(star.x, star.y + star.size * 2);
                this.ctx.stroke();
            }
        });
        this.ctx.restore();
    }

    drawPlanets() {
        this.ctx.save();
        this.planets.forEach(planet => {
            // Update planet position (slow drift motion)
            planet.x += planet.speedX;
            planet.y += planet.speedY;

            // Wrap around screen edges
            if (planet.x > 800 + planet.size) planet.x = -planet.size;
            if (planet.x < -planet.size) planet.x = 800 + planet.size;
            if (planet.y > 600 + planet.size) planet.y = -planet.size;
            if (planet.y < -planet.size) planet.y = 600 + planet.size;

            // Draw planet with slowly changing rainbow colors
            const hue = (Date.now() * planet.colorSpeed + planet.hueOffset) % 360;
            const gradient = this.ctx.createRadialGradient(
                planet.x - planet.size * 0.3, planet.y - planet.size * 0.3, 0,
                planet.x, planet.y, planet.size
            );
            gradient.addColorStop(0, `hsl(${hue}, 40%, 45%)`);
            gradient.addColorStop(0.7, `hsl(${(hue + 60) % 360}, 35%, 35%)`);
            gradient.addColorStop(1, `hsl(${(hue + 120) % 360}, 30%, 25%)`);

            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(planet.x, planet.y, planet.size, 0, Math.PI * 2);
            this.ctx.fill();

            // Add atmospheric glow
            const glowGradient = this.ctx.createRadialGradient(
                planet.x, planet.y, planet.size * 0.8,
                planet.x, planet.y, planet.size * 1.3
            );
            glowGradient.addColorStop(0, `hsla(${hue}, 40%, 40%, 0.05)`);
            glowGradient.addColorStop(1, `hsla(${hue}, 40%, 40%, 0)`);

            this.ctx.fillStyle = glowGradient;
            this.ctx.beginPath();
            this.ctx.arc(planet.x, planet.y, planet.size * 1.3, 0, Math.PI * 2);
            this.ctx.fill();

            // Add planet rings for some planets
            if (planet.size > 35) {
                this.ctx.strokeStyle = `hsla(${(hue + 180) % 360}, 30%, 40%, 0.15)`;
                this.ctx.lineWidth = 1;
                this.ctx.beginPath();
                this.ctx.ellipse(planet.x, planet.y, planet.size * 1.5, planet.size * 0.3, 0, 0, Math.PI * 2);
                this.ctx.stroke();
            }
        });
        this.ctx.restore();
    }

    recordLevelResults(qualifiedMarbles, eliminatedMarble) {
        const result = {
            level: this.currentLevel,
            qualified: qualifiedMarbles.map(m => ({
                color: m.color,
                name: this.getColorName(m.color)
            })),
            eliminated: eliminatedMarble ? {
                color: eliminatedMarble.color,
                name: this.getColorName(eliminatedMarble.color)
            } : null
        };
        this.levelResults.push(result);
    }

    updateLeaderboard() {
        const content = document.getElementById('leaderboardContent');

        // Show champion screen in leaderboard
        if (this.showWinnerScreen && this.winner) {
            const winnerName = this.getColorName(this.winner.color);
            content.innerHTML = `
                <div class="level-header" style="background: linear-gradient(45deg, #FFD700, #FFA500); color: #000;">
                    🏆 CHAMPION! 🏆
                </div>
                <div class="qualified-rank" style="border-left: 4px solid #FFD700; background: #555;">
                    <div class="rank-number" style="color: #FFD700;">👑</div>
                    <div class="marble-info">
                        <div class="marble-dot" id="winner-marble-dot" style="${this.getWinnerMarbleStyle(this.winner.color)}; border: 3px solid #FFD700;"></div>
                        <div class="marble-name" style="color: #FFD700; font-size: 20px;">${winnerName}</div>
                    </div>
                    <div class="qualification-time" style="color: #FFD700;">Winner!</div>
                </div>
                <div style="text-align: center; margin-top: 20px; color: #FFD700; font-style: italic;">
                    Marble Race Champion<br>
                    Survived all ${this.totalLevels} levels!
                </div>
            `;
            return;
        }

        if (!this.gameRunning && !this.levelComplete) {
            content.innerHTML = '<div class="waiting-message">Start the race to see live qualifications!</div>';
            return;
        }

        let html = '';

        // Add level header
        html += `<div class="level-header">Level ${this.currentLevel}</div>`;

        // Get qualified marbles for current level, sorted by qualification order
        const activeMarbles = this.marbles.filter(m => !m.eliminated);
        const qualifiedMarbles = activeMarbles.filter(m => m.qualified).sort((a, b) => a.qualificationRank - b.qualificationRank);

        // Show qualified marbles in ranking order
        qualifiedMarbles.forEach(marble => {
            const timeText = marble.qualificationTime ? `${(marble.qualificationTime / 1000).toFixed(1)}s` : '';
            html += `<div class="qualified-rank">`;
            html += `<div class="rank-number">${marble.qualificationRank}</div>`;
            html += `<div class="marble-info">`;

            // Handle special marble display in leaderboard with unique IDs for animation
            let marbleId = `marble-${marble.id}-qualified`;
            if (marble.color === 'flash' || marble.color === 'rainbow') {
                html += `<div class="marble-dot animated-marble" id="${marbleId}" data-color="${marble.color}"></div>`;
            } else {
                html += `<div class="marble-dot" style="background-color: ${marble.color}"></div>`;
            }

            html += `<div class="marble-name">${this.getColorName(marble.color)}</div>`;
            html += `</div>`;
            html += `<div class="qualification-time">${timeText}</div>`;
            html += `</div>`;
        });

        // Show waiting message if no one has qualified yet
        if (qualifiedMarbles.length === 0 && this.gameRunning) {
            html += '<div class="waiting-message">Racing in progress... Touch the green zone to qualify!</div>';
        }

        // Show remaining marbles if race is still going
        const unqualifiedMarbles = activeMarbles.filter(m => !m.qualified);
        if (unqualifiedMarbles.length > 0 && this.gameRunning) {
            html += '<div style="margin-top: 20px; padding-top: 10px; border-top: 1px solid #555;">';
            html += '<div style="color: #888; text-align: center; margin-bottom: 10px; font-size: 14px;">Still Racing:</div>';
            unqualifiedMarbles.forEach(marble => {
                html += `<div style="display: flex; align-items: center; margin: 5px 0; padding: 5px; background: #333; border-radius: 3px;">`;

                // Handle special marble display in still racing section with unique IDs
                let smallMarbleId = `marble-${marble.id}-racing`;
                if (marble.color === 'flash' || marble.color === 'rainbow') {
                    html += `<div class="marble-dot animated-marble" id="${smallMarbleId}" data-color="${marble.color}" style="width: 16px; height: 16px;"></div>`;
                } else {
                    html += `<div class="marble-dot" style="background-color: ${marble.color}; width: 16px; height: 16px;"></div>`;
                }

                html += `<span style="color: #ccc; font-size: 14px;">${this.getColorName(marble.color)}</span>`;
                html += `</div>`;
            });
            html += '</div>';
        }

        content.innerHTML = html;

        // Update animated marbles after DOM is updated
        this.updateAnimatedMarbles();
    }

    updateAnimatedMarbles() {
        // Update all animated marbles in the leaderboard
        const animatedMarbles = document.querySelectorAll('.animated-marble');
        animatedMarbles.forEach(element => {
            const color = element.getAttribute('data-color');
            if (color === 'flash') {
                const flashColor = Math.floor(Date.now() / 200) % 2 === 0 ? '#000000' : '#ffffff';
                element.style.backgroundColor = flashColor;
                element.style.background = flashColor;
            } else if (color === 'rainbow') {
                const hue = (Date.now() / 5) % 360;
                element.style.background = `linear-gradient(45deg, hsl(${hue}, 100%, 50%), hsl(${(hue + 60) % 360}, 100%, 50%))`;
            }
        });

        // Update winner marble if it exists
        const winnerMarble = document.getElementById('winner-marble-dot');
        if (winnerMarble && this.winner) {
            winnerMarble.style.cssText = this.getWinnerMarbleStyle(this.winner.color) + '; border: 3px solid #FFD700;';
        }
    }
}

window.addEventListener('load', () => {
    new MarbleRaceGame();
});