import * as THREE from 'three';
import { WorldManager } from './world.js';
import { PhysicsEngine } from './physics.js';

class GameEngine {
    constructor() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x7ec0ee);
        this.scene.fog = new THREE.FogExp2(0x7ec0ee, 0.015);

        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(8, 25, 8);

        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        document.body.appendChild(this.renderer.domElement);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(20, 40, 20);
        this.scene.add(dirLight);

        this.worldManager = new WorldManager(this.scene, 3);
        this.physics = new PhysicsEngine(this.camera, this.worldManager);

        this.raycaster = new THREE.Raycaster();
        this.centerScreen = new THREE.Vector2(0, 0);

        this.isMenuOpen = false;
        this.yaw = 0;
        this.pitch = 0;
        this.mouseSensitivity = 0.002;

        this.setupControls();
        this.setupUIListeners();
        this.animate();
    }

    setupControls() {
        this.renderer.domElement.addEventListener('click', (e) => {
            if (!this.isMenuOpen) {
                this.renderer.domElement.requestPointerLock();
            }
        });

        // Block Placing with Left Click
        window.addEventListener('mousedown', (e) => {
            if (document.pointerLockElement === this.renderer.domElement && e.button === 0) {
                this.raycaster.setFromCamera(this.centerScreen, this.camera);
                const intersects = this.raycaster.intersectObjects(this.scene.children, true);
                if (intersects.length > 0) {
                    const hit = intersects[0];
                    const placePos = hit.point.clone().add(hit.face.normal.clone().multiplyScalar(0.5));
                    this.worldManager.placeUserBlock(placePos);
                }
            }
        });

        document.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement === this.renderer.domElement) {
                this.yaw -= e.movementX * this.mouseSensitivity;
                this.pitch -= e.movementY * this.mouseSensitivity;
                this.pitch = Math.max(-Math.PI/2 + 0.01, Math.min(Math.PI/2 - 0.01, this.pitch));
                this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
            }
        });

        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyE') {
                e.preventDefault();
                this.isMenuOpen = !this.isMenuOpen;
                const menu = document.getElementById('engineMenu');
                if (this.isMenuOpen) {
                    menu.style.display = 'block';
                    document.exitPointerLock();
                } else {
                    menu.style.display = 'none';
                    this.renderer.domElement.click();
                }
            }
        });

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    setupUIListeners() {
        window.addEventListener('engineUpdate', (e) => {
            const data = e.detail;
            if (data.action === 'setBlock') this.worldManager.currentMaterial = this.worldManager.materials[data.value];
            if (data.action === 'setMode') this.physics.mode = data.value;
            if (data.action === 'setAutoAdjust') this.worldManager.autoAdjustGraphics = data.value;
            if (data.action === 'setDistance') {
                this.worldManager.renderDistance = data.value;
                this.worldManager.clearAllChunks();
            }
            if (data.action === 'setFov') {
                this.camera.fov = data.value;
                this.camera.updateProjectionMatrix();
            }
            if (data.action === 'setGraphics') {
                if (data.value === 'pretty') {
                    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
                    this.scene.fog.density = 0.015;
                } else if (data.value === 'meh') {
                    this.renderer.setPixelRatio(1.0);
                    this.scene.fog.density = 0.025;
                } else if (data.value === 'pixle') {
                    this.renderer.setPixelRatio(0.35);
                    this.scene.fog.density = 0.03;
                } else if (data.value === 'potato') {
                    this.renderer.setPixelRatio(0.15);
                    this.scene.fog.density = 0.05;
                    this.worldManager.renderDistance = 2;
                    this.worldManager.clearAllChunks();
                    document.getElementById('renderDistanceSlider').value = 2;
                    document.getElementById('distanceVal').innerText = "2 Chunks";
                }
            }
        });
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        if (!this.isMenuOpen) this.physics.update();
        this.worldManager.updateChunks(this.camera.position.x, this.camera.position.z);
        this.renderer.render(this.scene, this.camera);
    }
}

// Start the engine
const game = new GameEngine();