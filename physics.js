import * as THREE from 'three';

export class PhysicsEngine {
    constructor(camera, worldManager) {
        this.camera = camera;
        this.worldManager = worldManager;
        
        this.keys = {};
        this.mode = 'CREATIVE';
        
        // --- TWEAKED FORCES ---
        this.creativeSpeed = 0.25; // Slower fly speed
        this.survivalSpeed = 0.12; // Slower walking speed
        this.gravity = -0.008;     // Much gentler, floatier gravity
        this.jumpForce = 0.18;     // Adjusted jump to match gravity

        this.verticalVelocity = 0;
        this.isGrounded = false;

        window.addEventListener('keydown', (e) => this.keys[e.code] = true);
        window.addEventListener('keyup', (e) => this.keys[e.code] = false);
    }

    update() {
        const speed = this.mode === 'SURVIVAL' ? this.survivalSpeed : this.creativeSpeed;
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
        
        forward.y = 0; forward.normalize();
        right.y = 0; right.normalize();

        if (this.keys['KeyW']) this.camera.position.addScaledVector(forward, speed);
        if (this.keys['KeyS']) this.camera.position.addScaledVector(forward, -speed);
        if (this.keys['KeyA']) this.camera.position.addScaledVector(right, -speed);
        if (this.keys['KeyD']) this.camera.position.addScaledVector(right, speed);

        if (this.mode === 'CREATIVE') {
            if (this.keys['Space']) this.camera.position.y += speed;
            if (this.keys['ShiftLeft']) this.camera.position.y -= speed;
        } else {
            // Smooth Gravity Calculation
            this.verticalVelocity += this.gravity; 
            this.camera.position.y += this.verticalVelocity;

            const surfaceY = this.worldManager.getHeight(this.camera.position.x, this.camera.position.z);
            const playerHeight = 2.0; 

            if (this.camera.position.y <= surfaceY + playerHeight) {
                this.camera.position.y = surfaceY + playerHeight;
                this.verticalVelocity = 0;
                this.isGrounded = true;
            } else {
                this.isGrounded = false;
            }

            if (this.keys['Space'] && this.isGrounded) {
                this.verticalVelocity = this.jumpForce;
                this.isGrounded = false;
            }
        }
    }
}