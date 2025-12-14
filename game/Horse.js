import * as THREE from 'three';
import { HorseMaterials } from './HorseMaterials.js';
import { HorseMeshBuilder } from './HorseMeshes.js';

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
                horn: '#ffd700'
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

        // Initialize Materials and Builder
        this.materials = new HorseMaterials(this.config);
        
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
        
        // Pass textures to materials
        this.materials.setTextures(this.wingTexture, this.starMark);

        // Audio
        if (this.listener) {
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
    }

    buildModel() {
        // Removed inline material and geometry creation (moved to HorseMaterials.js and HorseMeshes.js)
        
        const builder = new HorseMeshBuilder(this.materials);
        const built = builder.build();

        // Attach root
        this.mesh.add(built.root);

        // Map parts to this instance for animation/config usage
        this.torso = built.parts.torso;
        this.legs = built.parts.legs;
        this.tailSegments = built.parts.tailSegments;
        
        this.horn = built.parts.horn;
        this.hornLight = built.parts.hornLight;
        
        this.wingL = built.parts.wings.left.group;
        this.wingR = built.parts.wings.right.group;
        this.wingTipL = built.parts.wings.left.tip;
        this.wingTipR = built.parts.wings.right.tip;

        this.cmL = built.parts.cutieMarks.left;
        this.cmR = built.parts.cutieMarks.right;

        this.applyConfig();
    }

    applyConfig() {
        // Update Materials
        this.materials.updateColors(this.config.colors);
        this.hornLight.color.set(this.config.colors.horn);

        // Update Visibility
        this.horn.visible = this.config.features.horn;
        this.hornLight.visible = this.config.features.horn;
        this.wingL.visible = this.config.features.wings;
        this.wingR.visible = this.config.features.wings;

        const showCM = this.config.features.cutieMark === 'star';
        this.materials.matCM.visible = showCM;
    }

    update(dt, terrain) {
        // Animation
        this.animationTime += dt * 10;

        if (this.speed > 0.1 || this.isFlying) {
            const legAmp = this.isFlying ? 0.2 : 0.6;
            const legSpeed = this.isFlying ? 0.5 : 1.0;
            
            // Walk cycle
            this.legs[0].rotation.x = Math.sin(this.animationTime * legSpeed) * legAmp;
            this.legs[3].rotation.x = Math.sin(this.animationTime * legSpeed) * legAmp;
            this.legs[1].rotation.x = Math.cos(this.animationTime * legSpeed) * legAmp;
            this.legs[2].rotation.x = Math.cos(this.animationTime * legSpeed) * legAmp;

            // Wing flap
            if (this.config.features.wings) {
                const flapSpeed = this.isFlying ? 3.0 : 0.5; 
                const flapAmp = this.isFlying ? 0.8 : 0.1;
                
                const wingCycle = this.animationTime * flapSpeed;
                const flapVal = Math.sin(wingCycle) * flapAmp;
                
                // When idle, fold them nicely
                const baseAngle = this.isFlying ? 0 : 0.8; // Fold down when idle
                
                this.wingL.rotation.z = flapVal - baseAngle;
                this.wingR.rotation.z = -flapVal + baseAngle; 
                
                // Tip drag (secondary motion)
                if (this.wingTipL) {
                    const tipBend = -Math.cos(wingCycle) * 0.3 * flapAmp;
                    this.wingTipL.rotation.z = tipBend;
                    this.wingTipR.rotation.z = tipBend; // Inherits mirroring from container
                }
            }

            // Hoofbeats
            if (!this.isFlying && Math.sin(this.animationTime) > 0.95) {
                if (this.hoofSound && this.hoofSound.buffer && !this.hoofSound.isPlaying && this.speed > 0.1) {
                     this.hoofSound.play();
                }
            }

        } else {
            // Idle
            const idleTime = Date.now() * 0.002;
            this.legs.forEach(l => l.rotation.x = 0);
            
            // Breathing
            this.torso.position.y = 1.5 + Math.sin(idleTime * 2) * 0.02;

            if (this.config.features.wings) {
                const breath = Math.sin(idleTime) * 0.05;
                // Folded wings when idle
                this.wingL.rotation.z = -0.8 + breath;
                this.wingR.rotation.z = 0.8 - breath;
                if (this.wingTipL) {
                     this.wingTipL.rotation.z = -0.2;
                     this.wingTipR.rotation.z = -0.2;
                }
            }
        }

        // Improved Tail Animation (Wave)
        const tailBaseWiggle = Math.sin(Date.now() * 0.003) * 0.1; 
        const tailSwish = (this.speed > 0.1) ? Math.sin(this.animationTime * 0.8) * 0.3 : 0;
        
        this.tailSegments.forEach((seg, i) => {
            const lag = i * 0.3;
            // Z rotation is side-to-side
            seg.rotation.z = tailBaseWiggle + tailSwish * (1 - i*0.1); 
            // X rotation for drag
            if (this.speed > 0.1) {
                seg.rotation.x = 0.2 + (i * 0.1); 
            } else {
                seg.rotation.x = Math.max(0, seg.rotation.x - dt); 
            }
        });
    }
    
    playMagicSound() {
        if(this.magicSound && this.magicSound.buffer && !this.magicSound.isPlaying) {
            this.magicSound.play();
        }
    }
}

