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
        // Materials
        this.matBody = new THREE.MeshStandardMaterial({ color: this.config.colors.body, side: THREE.DoubleSide });
        this.matMane = new THREE.MeshStandardMaterial({ color: this.config.colors.mane });
        this.matHorn = new THREE.MeshStandardMaterial({ color: this.config.colors.horn, metalness: 0.8, roughness: 0.2 });
        this.matWing = new THREE.MeshStandardMaterial({ color: this.config.colors.wings, map: this.wingTexture, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
        this.matHoof = new THREE.MeshStandardMaterial({ color: 0x333333 });
        this.matEye = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });

        // --- Geometry Construction ---

        // Torso
        const torsoGeo = new THREE.BoxGeometry(1, 1, 2);
        this.torso = new THREE.Mesh(torsoGeo, this.matBody);
        this.torso.position.y = 1.5;
        this.mesh.add(this.torso);

        // Neck
        const neckGeo = new THREE.BoxGeometry(0.45, 1.1, 0.6);
        this.neck = new THREE.Mesh(neckGeo, this.matBody);
        this.neck.position.set(0, 0.7, 0.65); // Moved up and back
        this.neck.rotation.x = Math.PI / 6; // More upright (30 deg)
        this.torso.add(this.neck);

        // --- IMPROVED HEAD ---
        this.headGroup = new THREE.Group();
        this.headGroup.position.set(0, 0.55, 0.1); // Top of neck
        this.headGroup.rotation.x = -0.3; // Slight downward tilt from horizontal-ish
        this.neck.add(this.headGroup);

        // Cranium
        const craniumGeo = new THREE.BoxGeometry(0.5, 0.55, 0.6);
        this.head = new THREE.Mesh(craniumGeo, this.matBody);
        this.headGroup.add(this.head);

        // Snout (Muzzle)
        const snoutGeo = new THREE.BoxGeometry(0.4, 0.35, 0.5);
        this.snout = new THREE.Mesh(snoutGeo, this.matBody);
        this.snout.position.set(0, -0.1, 0.45);
        this.headGroup.add(this.snout);

        // Ears
        const earGeo = new THREE.ConeGeometry(0.1, 0.3, 4);
        this.earL = new THREE.Mesh(earGeo, this.matBody);
        this.earL.position.set(-0.18, 0.4, -0.15);
        this.earL.rotation.set(-0.2, -Math.PI/4, 0.2);
        this.headGroup.add(this.earL);

        this.earR = new THREE.Mesh(earGeo, this.matBody);
        this.earR.position.set(0.18, 0.4, -0.15);
        this.earR.rotation.set(-0.2, Math.PI/4, -0.2);
        this.headGroup.add(this.earR);

        // Eyes
        const eyeGeo = new THREE.SphereGeometry(0.06, 8, 8);
        this.eyeL = new THREE.Mesh(eyeGeo, this.matEye);
        this.eyeL.position.set(-0.26, 0.05, 0.1);
        this.headGroup.add(this.eyeL);

        this.eyeR = new THREE.Mesh(eyeGeo, this.matEye);
        this.eyeR.position.set(0.26, 0.05, 0.1);
        this.headGroup.add(this.eyeR);

        // Horn
        const hornGeo = new THREE.ConeGeometry(0.08, 0.8, 12);
        this.horn = new THREE.Mesh(hornGeo, this.matHorn);
        this.horn.position.set(0, 0.4, 0.2);
        this.horn.rotation.x = Math.PI / 8;
        this.headGroup.add(this.horn);
        
        // Horn Light
        this.hornLight = new THREE.PointLight(this.config.colors.horn, 1, 5);
        this.hornLight.position.set(0, 0.4, 0.4);
        this.headGroup.add(this.hornLight);

        // Mane (Detailed Segments)
        this.maneGroup = new THREE.Group();
        this.neck.add(this.maneGroup);

        for (let i = 0; i < 5; i++) {
            const s = 0.2 + Math.random() * 0.1; 
            const maneSegGeo = new THREE.BoxGeometry(0.15, 0.25, 0.35);
            const segment = new THREE.Mesh(maneSegGeo, this.matMane);
            // Position along the back of the neck
            segment.position.set(0, -0.4 + (i * 0.22), -0.35);
            segment.rotation.x = -Math.PI / 8; // Hang down more naturally
            // Add some irregularity
            segment.rotation.y = (Math.random() - 0.5) * 0.1;
            this.maneGroup.add(segment);
        }
        
        // Forelock removed

        // --- Legs ---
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

            const legGeo = new THREE.CylinderGeometry(0.18, 0.12, 1.5);
            const legMesh = new THREE.Mesh(legGeo, this.matBody);
            legMesh.position.y = -0.75;
            legGroup.add(legMesh);

            const hoofGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.2);
            const hoofMesh = new THREE.Mesh(hoofGeo, this.matHoof);
            hoofMesh.position.y = -0.85;
            legMesh.add(hoofMesh);

            this.legs.push(legGroup);
        });

        // --- IMPROVED TAIL ---
        this.tailSegments = [];
        const tailRootGeo = new THREE.BoxGeometry(0.25, 0.4, 0.25);
        this.tailRoot = new THREE.Mesh(tailRootGeo, this.matMane);
        this.tailRoot.position.set(0, 0.5, -1);
        this.tailRoot.rotation.x = Math.PI / 4; 
        this.torso.add(this.tailRoot);
        this.tailSegments.push(this.tailRoot);

        let currentParent = this.tailRoot;
        for(let i=0; i<3; i++) {
             // Tapering segments
             const s = 0.2 - (i*0.04);
             const segGeo = new THREE.BoxGeometry(s, 0.4, s);
             const seg = new THREE.Mesh(segGeo, this.matMane);
             seg.position.set(0, -0.35, 0); // Attach to bottom of previous
             currentParent.add(seg);
             this.tailSegments.push(seg);
             currentParent = seg;
        }

        // --- IMPROVED WINGS (Custom Geometry & Better Attachment) ---
        this.wingsGroup = new THREE.Group();
        this.torso.add(this.wingsGroup);

        const createWing = (side) => {
             // Container for the whole wing assembly
             const wingGroup = new THREE.Group();
             
             // Position: Adjusted to center on shoulder, slightly buried for better attachment look
             // Z: 0.42 is just behind the neck base
             wingGroup.position.set(side * 0.45, 0.45, 0.42); 
             
             // Inner container to handle symmetry scale
             const wingWrapper = new THREE.Group();
             if (side === -1) {
                 wingWrapper.scale.set(-1, 1, 1); 
             }
             wingGroup.add(wingWrapper);

             // 0. Shoulder Joint (Muscle connection)
             const jointGeo = new THREE.SphereGeometry(0.14, 12, 12);
             // Squash it a bit
             jointGeo.scale(1, 0.8, 1);
             const joint = new THREE.Mesh(jointGeo, this.matBody);
             wingWrapper.add(joint);

             // 1. Main Arm (Humerus) - Bone structure
             const armLength = 0.7;
             const armGeo = new THREE.CapsuleGeometry(0.05, armLength, 4, 8);
             armGeo.rotateZ(-Math.PI / 2); // Lay along X
             armGeo.translate(armLength/2, 0, 0); // Pivot at origin
             
             const arm = new THREE.Mesh(armGeo, this.matBody);
             // Initial sweep: Back and slightly up
             // Positive Y rotates +X towards -Z (Back)
             arm.rotation.y = 0.35; 
             arm.rotation.z = 0.1;
             wingWrapper.add(arm);

             // 2. Forearm (Radius/Manus) - The outer wing bone
             const forearmLength = 1.3;
             const forearmGroup = new THREE.Group();
             forearmGroup.position.set(armLength, 0, 0);
             // Elbow bend - continue sweep back
             forearmGroup.rotation.y = 0.35; 
             arm.add(forearmGroup);

             const forearmGeo = new THREE.CapsuleGeometry(0.04, forearmLength, 4, 8);
             forearmGeo.rotateZ(-Math.PI / 2);
             forearmGeo.translate(forearmLength/2, 0, 0);
             const forearm = new THREE.Mesh(forearmGeo, this.matBody);
             forearmGroup.add(forearm);

             // 3. Detailed Feathers (Procedural Fan)
             // We use flattened cubes arranged in a nice fan shape for a clean, stylized look
             
             // Updated to accept segmentLen for different bone lengths
             const createFeathers = (parent, count, lengthScale, widthScale, startOffset, angleOffset, colorMat, segmentLen) => {
                 for(let i=0; i<count; i++) {
                     const t = i / (count - 1);
                     
                     // Quadratic length curve for realistic wing shape
                     const curve = Math.sin(t * Math.PI);
                     const fLen = lengthScale * (0.8 + curve * 0.4 + t * 0.2);
                     
                     const fGeo = new THREE.BoxGeometry(fLen, 0.04, widthScale);
                     fGeo.translate(fLen/2, 0, 0); // Pivot at root
                     
                     const feather = new THREE.Mesh(fGeo, colorMat);
                     
                     // Position along the bone
                     const xPos = startOffset + t * (segmentLen * 0.85);
                     feather.position.set(xPos, 0, 0);
                     
                     // Fan rotation
                     // Inner feathers point back (towards -Z).
                     // Rot Y +90 (PI/2) maps +X to -Z.
                     const baseRot = Math.PI / 1.9;
                     const fanRot = baseRot - (t * 0.6) + angleOffset;
                     feather.rotation.y = fanRot;
                     
                     // Slight tilt for layering (Venetian blind effect)
                     feather.rotation.x = 0.15;
                     
                     parent.add(feather);
                 }
             };

             // Primary Feathers (Long, outer on Forearm)
             createFeathers(forearmGroup, 9, 1.4, 0.25, 0.1, 0, this.matWing, forearmLength);

             // Secondary Feathers (Coverts on Forearm)
             createFeathers(forearmGroup, 7, 0.6, 0.2, 0.15, 0.1, this.matWing, forearmLength);

             // NEW: Tertiary Feathers (Inner wing on Main Arm) - Fills gap to body
             createFeathers(arm, 6, 1.0, 0.25, 0.1, 0.8, this.matWing, armLength);
             
             // NEW: Tertiary Coverts (on Main Arm)
             createFeathers(arm, 5, 0.5, 0.2, 0.1, 0.85, this.matWing, armLength);

             this.wingsGroup.add(wingGroup);
             // Return structure for animation:
             // 'group' rotates at shoulder (up/down flapping)
             // 'tip' rotates at elbow (drag/bending)
             return { group: wingWrapper, tip: forearmGroup };
        };

        this.wingStructureL = createWing(-1);
        this.wingStructureR = createWing(1);
        
        // Aliases for update logic
        this.wingL = this.wingStructureL.group;
        this.wingR = this.wingStructureR.group;
        this.wingTipL = this.wingStructureL.tip;
        this.wingTipR = this.wingStructureR.tip;

        // Cutie Mark
        const cmGeo = new THREE.PlaneGeometry(0.35, 0.35);
        this.matCM = new THREE.MeshStandardMaterial({ 
            map: this.starMark, 
            transparent: true,
            visible: false,
            roughness: 1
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
                if (this.hoofSound.buffer && !this.hoofSound.isPlaying && this.speed > 0.1) {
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
        if(this.magicSound.buffer && !this.magicSound.isPlaying) {
            this.magicSound.play();
        }
    }
}

