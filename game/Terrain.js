import * as THREE from 'three';
import { Perlin } from '../utils/Perlin.js';

export class Terrain {
    constructor(scene, seed = 12345) {
        this.scene = scene;
        this.perlin = new Perlin(seed);
        this.chunks = {};
        this.chunkSize = 32;
        this.renderDistance = 2; // Radius of chunks to keep loaded
        this.textureLoader = new THREE.TextureLoader();
        this.grassTexture = this.textureLoader.load('grass_texture.png');
        this.grassTexture.wrapS = THREE.RepeatWrapping;
        this.grassTexture.wrapT = THREE.RepeatWrapping;
        
        // Materials
        this.groundMaterial = new THREE.MeshStandardMaterial({
            map: this.grassTexture,
            color: 0x88cc88,
            roughness: 0.8,
            flatShading: true
        });

        // Environment decor (simple trees)
        this.treeGeometry = new THREE.ConeGeometry(1, 4, 5);
        this.trunkGeometry = new THREE.CylinderGeometry(0.3, 0.4, 1, 5);
        this.treeMaterial = new THREE.MeshStandardMaterial({ color: 0x2d5a27 });
        this.trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x5a4d41 });
    }

    getHeight(x, z) {
        // Octave noise for interesting terrain
        let y = this.perlin.noise(x * 0.03, 0, z * 0.03) * 10;
        y += this.perlin.noise(x * 0.1, 0, z * 0.1) * 2;
        return y;
    }

    update(playerX, playerZ) {
        const chunkX = Math.floor(playerX / this.chunkSize);
        const chunkZ = Math.floor(playerZ / this.chunkSize);

        const currentChunks = new Set();

        for (let x = -this.renderDistance; x <= this.renderDistance; x++) {
            for (let z = -this.renderDistance; z <= this.renderDistance; z++) {
                const cx = chunkX + x;
                const cz = chunkZ + z;
                const key = `${cx},${cz}`;
                currentChunks.add(key);

                if (!this.chunks[key]) {
                    this.createChunk(cx, cz);
                }
            }
        }

        // Unload far chunks
        for (const key in this.chunks) {
            if (!currentChunks.has(key)) {
                this.disposeChunk(key);
            }
        }
    }

    createChunk(cx, cz) {
        const geometry = new THREE.PlaneGeometry(
            this.chunkSize, 
            this.chunkSize, 
            16, 16
        );
        geometry.rotateX(-Math.PI / 2);

        const positions = geometry.attributes.position.array;
        
        for (let i = 0; i < positions.length; i += 3) {
            const x = positions[i] + cx * this.chunkSize;
            const z = positions[i + 2] + cz * this.chunkSize;
            positions[i + 1] = this.getHeight(x, z);
        }

        geometry.computeVertexNormals();

        const mesh = new THREE.Mesh(geometry, this.groundMaterial);
        mesh.position.set(cx * this.chunkSize, 0, cz * this.chunkSize);
        mesh.receiveShadow = true;
        
        // Decor
        const decor = new THREE.Group();
        this.populateDecor(cx, cz, decor);
        mesh.add(decor);

        this.scene.add(mesh);
        this.chunks[`${cx},${cz}`] = mesh;
    }

    populateDecor(cx, cz, group) {
        // Random trees based on noise
        const count = 5; 
        for (let i = 0; i < count; i++) {
            const lx = (Math.random() - 0.5) * this.chunkSize;
            const lz = (Math.random() - 0.5) * this.chunkSize;
            const wx = lx + cx * this.chunkSize;
            const wz = lz + cz * this.chunkSize;
            const h = this.getHeight(wx, wz);

            // Don't place trees underwater (if water existed) or too steep
            if (Math.random() > 0.6) {
                const tree = new THREE.Group();
                
                const foliage = new THREE.Mesh(this.treeGeometry, this.treeMaterial);
                foliage.position.y = 2.5;
                foliage.castShadow = true;
                
                const trunk = new THREE.Mesh(this.trunkGeometry, this.trunkMaterial);
                trunk.position.y = 0.5;
                trunk.castShadow = true;

                tree.add(trunk);
                tree.add(foliage);
                tree.position.set(lx, h, lz);
                
                // Random scale
                const s = 0.8 + Math.random() * 0.4;
                tree.scale.set(s, s, s);

                group.add(tree);
            }
        }
    }

    disposeChunk(key) {
        const chunk = this.chunks[key];
        this.scene.remove(chunk);
        chunk.geometry.dispose();
        // Material is shared, don't dispose
        // Dispose decor geometries if they were unique (they aren't here)
        delete this.chunks[key];
    }
}

