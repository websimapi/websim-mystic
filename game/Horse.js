import * as THREE from 'three';

export class Horse {
    constructor(scene, listener) {
        this.scene = scene;
        this.mesh = new THREE.Group();
        this.listener = listener;
        
        // Settings
        this.config = {
            colors: {
                body: '#ffffff',
                mane: '#ff69b4',
                horn: '#ffd700',
                wings: '#ffffff'
            },
            features: {
                horn: true,
                wings: true,
                cutieMark: 'none'
            }
        };

        // Physics/Movement State
        this.velocity = new THREE.Vector3();
        this.speed = 0;
        this.isFlying = false;
        this.isJumping = false;
        this.animationTime = 0;

        // Assets
        this.loadAssets();
        this.buildModel();
        
        // Shadow/Camera target
        this.mesh.castShadow = true;
        this.scene.add(this.mesh);
    }

    loadAssets() {
        const texLoader = new THREE.TextureLoader();
        this.wingTexture = texLoader.load('wing_texture.png');
        this.starMark = texLoader.load('star_mark.png');
        
        // Audio
        this.audioLoader = new THREE.AudioLoader();
        this.hoofSound = new THREE.Audio(this.listener);
        this.magicSound = new THREE.Audio(this.listener);
        
        this.audioLoader.load('hoofbeat.mp3', (buffer) => {
            this.hoofSound.setBuffer(buffer);
            this.hoofSound.setVolume(0.3);
        });
        
        this.audioLoader.load('magic_shimmer.mp3', (buffer) => {
            this.magicSound.setBuffer(buffer);
            this.magicSound.setVolume(0.4);
        });
    }

    buildModel() {
        // Materials (Standard for lighting support)
        this.matBody = new THREE.MeshStandardMaterial({ color: this.config.colors.body });
        this.matMane = new THREE.MeshStandardMaterial({ color: this.config.colors.mane });
        this.matHorn = new THREE.MeshStandardMaterial({ color: this.config.colors.horn, metalness: 0.8, roughness: 0.2 });
        this.matWing = new THREE.MeshStandardMaterial({ color: this.config.colors.wings, map: this.wingTexture, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
        this.matHoof = new THREE.MeshStandardMaterial({ color: 0x333333 });

        // --- Geometry Construction ---

        // Torso
        const torsoGeo = new THREE.BoxGeometry(1, 1, 2);
        this.torso = new THREE.Mesh(torsoGeo, this.matBody);
        this.torso.position.y = 1.5;
        this.mesh.add(this.torso);

        // Neck
        const neckGeo = new THREE.BoxGeometry(0.5, 1.2, 0.6);
        this.neck = new THREE.Mesh(neckGeo, this.matBody);
        this.neck.position.set(0, 0.8, 0.8);
        this.neck.rotation.x = -Math.PI / 4;
        this.torso.add(this.neck);

        // Head
        const headGeo = new THREE.BoxGeometry(0.55, 0.6, 1);
        this.head = new THREE.Mesh(headGeo, this.matBody);
        this.head.position.set(0, 0.6, 0.2);
        this.head.rotation.x = Math.PI / 4; // Counter neck
        this.neck.add(this.head);

        // Horn
        const hornGeo = new THREE.ConeGeometry(0.08, 0.8, 8);
        this.horn = new THREE.Mesh(hornGeo, this.matHorn);
        this.horn.position.set(0, 0.3, 0.4);
        this.horn.rotation.x = Math.PI / 6;
        this.head.add(this.horn);
        
        // Horn Light (Magic)
        this.hornLight = new THREE.PointLight(this.config.colors.horn, 1, 5);
        this.hornLight.position.set(0, 0.4, 0.4);
        this.head.add(this.hornLight);

        // Mane
        const maneGeo = new THREE.BoxGeometry(0.2, 1, 0.4);
        this.mane = new THREE.Mesh(maneGeo, this.matMane);
        this.mane.position.set(0, 0, -0.5);
        this.neck.add(this.mane);

        // Legs (Group for pivoting)
        this.legs = [];
        const legPositions = [
            { x: -0.4, z: 0.8, name: 'FL' },
            { x: 0.4, z: 0.8, name: 'FR' },
            { x: -0.4, z: -0.8, name: 'BL' },
            { x: 0.4, z: -0.8, name: 'BR' }
        ];

        legPositions.forEach(pos => {
            const legGroup = new THREE.Group();
            legGroup.position.set(pos.x, 1, pos.z);
            this.mesh.add(legGroup);

            const legGeo = new THREE.CylinderGeometry(0.15, 0.1, 1.5);
            const legMesh = new THREE.Mesh(legGeo, this.matBody);
            legMesh.position.y = -0.75; // Offset so pivot is at top
            legGroup.add(legMesh);

            // Hoof
            const hoofGeo = new THREE.CylinderGeometry(0.12, 0.15, 0.2);
            const hoofMesh = new THREE.Mesh(hoofGeo, this.matHoof);
            hoofMesh.position.y = -0.85;
            legMesh.add(hoofMesh);

            this.legs.push(legGroup);
        });

        // Tail
        const tailGeo = new THREE.BoxGeometry(0.3, 1.5, 0.3);
        this.tail = new THREE.Mesh(tailGeo, this.matMane);
        this.tail.position.set(0, 1.5, -1);
        this.tail.rotation.x = Math.PI / 8;
        this.mesh.add(this.tail);

        // Wings
        const wingGeo = new THREE.PlaneGeometry(3, 1.5);
        
        this.wingL = new THREE.Mesh(wingGeo, this.matWing);
        this.wingL.position.set(-0.6, 1.8, 0.5);
        this.wingL.rotation.y = -Math.PI / 2;
        this.wingL.rotation.x = -Math.PI / 2;
        this.mesh.add(this.wingL);

        this.wingR = new THREE.Mesh(wingGeo, this.matWing);
        this.wingR.position.set(0.6, 1.8, 0.5);
        this.wingR.rotation.y = Math.PI / 2;
        this.wingR.rotation.x = -Math.PI / 2;
        this.mesh.add(this.wingR);

        // Cutie Mark (Planes on hip)
        const cmGeo = new THREE.PlaneGeometry(0.4, 0.4);
        this.matCM = new THREE.MeshStandardMaterial({ 
            map: this.starMark, 
            transparent: true,
            visible: false
        });
        
        this.cmL = new THREE.Mesh(cmGeo, this.matCM);
        this.cmL.position.set(-0.51, 0, -0.5);
        this.cmL.rotation.y = -Math.PI / 2;
        this.torso.add(this.cmL);

        this.cmR = new THREE.Mesh(cmGeo, this.matCM);
        this.cmR.position.set(0.51, 0, -0.5);
        this.cmR.rotation.y = Math.PI / 2;
        this.torso.add(this.cmR);

        this.applyConfig();
    }

    applyConfig() {
        this.matBody.color.set(this.config.colors.body);
        this.matMane.color.set(this.config.colors.mane);
        this.matHorn.color.set(this.config.colors.horn);
        this.matWing.color.set(this.config.colors.wings);
        this.hornLight.color.set(this.config.colors.horn);

        this.horn.visible = this.config.features.horn;
        this.hornLight.visible = this.config.features.horn;
        this.wingL.visible = this.config.features.wings;
        this.wingR.visible = this.config.features.wings;

        if (this.config.features.cutieMark === 'star') {
            this.matCM.visible = true;
            this.matCM.map = this.starMark;
        } else {
            this.matCM.visible = false;
        }
    }

    update(dt, terrain) {
        // Animation
        if (this.speed > 0.1 || this.isFlying) {
            this.animationTime += dt * 10;
            const legAmp = this.isFlying ? 0.2 : 0.6;
            const legSpeed = this.isFlying ? 0.5 : 1.0;
            
            // Walk cycle
            this.legs[0].rotation.x = Math.sin(this.animationTime * legSpeed) * legAmp;
            this.legs[3].rotation.x = Math.sin(this.animationTime * legSpeed) * legAmp;
            this.legs[1].rotation.x = Math.cos(this.animationTime * legSpeed) * legAmp;
            this.legs[2].rotation.x = Math.cos(this.animationTime * legSpeed) * legAmp;

            // Wing flap
            if (this.config.features.wings) {
                const flapSpeed = this.isFlying ? 15 : 2;
                const flapAmp = this.isFlying ? 0.8 : 0.1;
                const wingRot = Math.abs(Math.sin(this.animationTime * 0.1 * flapSpeed)) * flapAmp;
                this.wingL.rotation.z = -wingRot;
                this.wingR.rotation.z = wingRot;
            }

            // Hoofbeats (simplified timing)
            if (!this.isFlying && Math.sin(this.animationTime) > 0.95) {
                if (this.hoofSound.buffer && !this.hoofSound.isPlaying) {
                     this.hoofSound.play();
                }
            }

        } else {
            // Idle
            this.legs.forEach(l => l.rotation.x = 0);
            if (this.config.features.wings) {
                this.wingL.rotation.z = -0.1;
                this.wingR.rotation.z = 0.1;
            }
        }

        // Tail swish
        this.tail.rotation.z = Math.sin(Date.now() * 0.002) * 0.1;
    }
    
    playMagicSound() {
        if(this.magicSound.buffer && !this.magicSound.isPlaying) {
            this.magicSound.play();
        }
    }
}

