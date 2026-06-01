import * as THREE from 'three';
import { createNoise2D, createNoise3D } from 'simplex-noise';

export class WorldManager {
    constructor(scene, renderDistance = 3) {
        this.scene = scene;
        this.renderDistance = renderDistance;
        this.maxRenderDistance = 6;
        this.minRenderDistance = 2;
        this.chunkSize = 16;
        this.chunks = new Map();
        
        this.noise2D = createNoise2D();
        this.noise3D = createNoise3D();
        this.blockGeometry = new THREE.BoxGeometry(1, 1, 1);

        this.autoAdjustGraphics = true;
        this.fpsHistory = [];
        this.lastFrameTime = performance.now();
        this.adjustTimer = 0;

        this.blockTypes = ['Grass', 'Dirt', 'Stone', 'Sand', 'Wood', 'Leaves', 'Bedrock'];
        this.materials = {};

        this.blockTypes.forEach(type => {
            const texture = this.createBlockTexture(type);
            this.materials[type] = new THREE.MeshStandardMaterial({
                map: texture, roughness: type === 'Leaves' ? 0.6 : 0.9
            });
        });

        this.currentMaterial = this.materials['Grass'];
        this.placedBlocksGroup = new THREE.Group();
        this.scene.add(this.placedBlocksGroup);
    }

    createBlockTexture(type) {
        const canvas = document.createElement('canvas');
        canvas.width = 16; canvas.height = 16;
        const ctx = canvas.getContext('2d');

        for (let x = 0; x < 16; x++) {
            for (let y = 0; y < 16; y++) {
                let r, g, b;
                const rand = Math.random();
                switch(type) {
                    case 'Grass': r = 75 + rand*20; g = 140 + rand*25; b = 45 + rand*15; break;
                    case 'Dirt':  r = 115 + rand*20; g = 75 + rand*15; b = 45 + rand*10; break;
                    case 'Stone': const gray = 105 + rand*20; r = gray; g = gray; b = gray; break;
                    case 'Sand':  r = 220 + rand*15; g = 200 + rand*15; b = 145 + rand*10; break;
                    case 'Wood':  const bark = (x===0||x===15||y===0||y===15)?80:135; r=bark+rand*15; g=bark-45+rand*10; b=bark-75+rand*10; break;
                    case 'Leaves': r = 45 + rand*15; g = 115 + rand*20; b = 35 + rand*10; break;
                    case 'Bedrock': const d = rand > 0.5 ? 20 + rand*15 : 55 + rand*20; r = d; g = d; b = d; break;
                }
                ctx.fillStyle = `rgb(${Math.floor(r)},${Math.floor(g)},${Math.floor(b)})`;
                ctx.fillRect(x, y, 1, 1);
            }
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        return texture;
    }

    getChunkKey(cx, cz) { return `${cx},${cz}`; }

    getHeight(x, z) {
        const nx = x * 0.015;
        const nz = z * 0.015;
        let elevation = this.noise2D(nx, nz) * 12;
        return Math.floor(elevation) + 10;
    }

    placeUserBlock(position) {
        const gridX = Math.floor(position.x) + 0.5;
        const gridY = Math.floor(position.y) + 0.5;
        const gridZ = Math.floor(position.z) + 0.5;
        const newBlock = new THREE.Mesh(this.blockGeometry, this.currentMaterial);
        newBlock.position.set(gridX, gridY, gridZ);
        this.placedBlocksGroup.add(newBlock);
    }

    generateChunk(cx, cz) {
        const key = this.getChunkKey(cx, cz);
        if (this.chunks.has(key)) return;

        const startX = cx * this.chunkSize;
        const startZ = cz * this.chunkSize;
        const positionsByBlock = {};
        this.blockTypes.forEach(b => positionsByBlock[b] = []);

        for (let x = 0; x < this.chunkSize; x++) {
            for (let z = 0; z < this.chunkSize; z++) {
                const worldX = startX + x;
                const worldZ = startZ + z;
                const surfaceY = this.getHeight(worldX, worldZ);

                for (let y = 0; y <= surfaceY; y++) {
                    if (y === 0) {
                        positionsByBlock['Bedrock'].push(new THREE.Vector3(worldX, y, worldZ));
                        continue;
                    }
                    if (this.noise3D(worldX * 0.07, y * 0.13, worldZ * 0.07) > 0.46) continue;

                    if (y === surfaceY) {
                        if (surfaceY <= 7) {
                            positionsByBlock['Sand'].push(new THREE.Vector3(worldX, y, worldZ));
                        } else {
                            positionsByBlock['Grass'].push(new THREE.Vector3(worldX, y, worldZ));
                            if (Math.abs(this.noise2D(worldX * 0.7, worldZ * 0.7)) > 0.89 && x > 2 && x < 13 && z > 2 && z < 13) {
                                this.spawnTree(worldX, y + 1, worldZ, positionsByBlock);
                            }
                        }
                    } else if (y > surfaceY - 3) {
                        positionsByBlock['Dirt'].push(new THREE.Vector3(worldX, y, worldZ));
                    } else {
                        positionsByBlock['Stone'].push(new THREE.Vector3(worldX, y, worldZ));
                    }
                }
            }
        }

        const chunkGroup = new THREE.Group();
        this.blockTypes.forEach(blockType => {
            const positions = positionsByBlock[blockType];
            if (positions.length === 0) return;
            const mesh = new THREE.InstancedMesh(this.blockGeometry, this.materials[blockType], positions.length);
            const dummy = new THREE.Object3D();
            for (let i = 0; i < positions.length; i++) {
                dummy.position.copy(positions[i]);
                dummy.updateMatrix();
                mesh.setMatrixAt(i, dummy.matrix);
            }
            chunkGroup.add(mesh);
        });

        this.scene.add(chunkGroup);
        this.chunks.set(key, chunkGroup);
    }

    spawnTree(tx, ty, tz, positionsByBlock) {
        const height = 4 + Math.floor(Math.random() * 2);
        for (let h = 0; h < height; h++) positionsByBlock['Wood'].push(new THREE.Vector3(tx, ty + h, tz));
        const leafTop = ty + height;
        for (let lx = -2; lx <= 2; lx++) {
            for (let lz = -2; lz <= 2; lz++) {
                for (let ly = -2; ly <= 1; ly++) {
                    if (Math.abs(lx) + Math.abs(ly) + Math.abs(lz) <= 4) {
                        positionsByBlock['Leaves'].push(new THREE.Vector3(tx + lx, leafTop + ly, tz + lz));
                    }
                }
            }
        }
    }

    updateChunks(playerX, playerZ) {
        this.runPerformanceOptimizer();
        const playerChunkX = Math.floor(playerX / this.chunkSize);
        const playerChunkZ = Math.floor(playerZ / this.chunkSize);
        const activeKeys = new Set();

        for (let x = -this.renderDistance; x <= this.renderDistance; x++) {
            for (let z = -this.renderDistance; z <= this.renderDistance; z++) {
                const cx = playerChunkX + x;
                const cz = playerChunkZ + z;
                this.generateChunk(cx, cz);
                activeKeys.add(this.getChunkKey(cx, cz));
            }
        }

        for (const [key, chunkGroup] of this.chunks.entries()) {
            if (!activeKeys.has(key)) {
                this.scene.remove(chunkGroup);
                chunkGroup.traverse((obj) => { if (obj.geometry) obj.geometry.dispose(); });
                this.chunks.delete(key);
            }
        }
    }

    runPerformanceOptimizer() {
        const now = performance.now();
        const fps = 1000 / (now - this.lastFrameTime);
        this.lastFrameTime = now;

        this.fpsHistory.push(fps);
        if (this.fpsHistory.length > 60) this.fpsHistory.shift();

        if (Math.random() < 0.05) {
            const avgFps = Math.round(this.fpsHistory.reduce((a,b)=>a+b,0)/this.fpsHistory.length);
            window.dispatchEvent(new CustomEvent('fpsTelemetry', { detail: { fps: avgFps, chunks: this.chunks.size, distance: this.renderDistance } }));
        }

        if (!this.autoAdjustGraphics) return;

        this.adjustTimer++;
        if (this.adjustTimer > 120) { 
            const avgFps = this.fpsHistory.reduce((a,b)=>a+b,0)/this.fpsHistory.length;
            if (avgFps < 42 && this.renderDistance > this.minRenderDistance) {
                this.renderDistance--;
                this.clearAllChunks();
            } else if (avgFps > 56 && this.renderDistance < this.maxRenderDistance) {
                this.renderDistance++;
            }
            this.adjustTimer = 0;
        }
    }

    clearAllChunks() {
        for (const [key, chunkGroup] of this.chunks.entries()) {
            this.scene.remove(chunkGroup);
            chunkGroup.traverse((obj) => { if (obj.geometry) obj.geometry.dispose(); });
        }
        this.chunks.clear();
    }
}