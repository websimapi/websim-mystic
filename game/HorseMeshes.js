import * as THREE from 'three';

export class HorseMeshBuilder {
    constructor(materials) {
        this.materials = materials;
    }

    build() {
        const root = new THREE.Group();
        const parts = {};

        // Torso
        const torsoGeo = new THREE.BoxGeometry(1, 1, 2);
        const torso = new THREE.Mesh(torsoGeo, this.materials.matBody);
        torso.position.y = 1.5;
        root.add(torso);
        parts.torso = torso;

        // Neck
        const neckGeo = new THREE.BoxGeometry(0.45, 1.1, 0.6);
        const neck = new THREE.Mesh(neckGeo, this.materials.matBody);
        neck.position.set(0, 0.7, 0.85); 
        neck.rotation.x = Math.PI / 6; 
        torso.add(neck);

        // Head
        const headData = this.buildHead(neck);
        parts.horn = headData.horn;
        parts.hornLight = headData.hornLight;

        // Mane
        this.buildMane(neck);

        // Legs
        parts.legs = this.buildLegs(root);

        // Tail
        parts.tailSegments = this.buildTail(torso);

        // Wings
        const wingData = this.buildWings(torso);
        parts.wings = wingData;

        // Cutie Marks
        parts.cutieMarks = this.buildCutieMarks(torso);

        return { root, parts };
    }

    buildHead(parent) {
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.55, 0.1); 
        headGroup.rotation.x = -0.3; 
        parent.add(headGroup);

        // Cranium
        const craniumGeo = new THREE.BoxGeometry(0.5, 0.55, 0.6);
        const head = new THREE.Mesh(craniumGeo, this.materials.matBody);
        headGroup.add(head);

        // Snout
        const snoutGeo = new THREE.BoxGeometry(0.4, 0.35, 0.5);
        const snout = new THREE.Mesh(snoutGeo, this.materials.matBody);
        snout.position.set(0, -0.1, 0.45);
        headGroup.add(snout);

        // Ears
        const earGeo = new THREE.ConeGeometry(0.1, 0.3, 4);
        const earL = new THREE.Mesh(earGeo, this.materials.matBody);
        earL.position.set(-0.18, 0.4, -0.15);
        earL.rotation.set(-0.2, -Math.PI/4, 0.2);
        headGroup.add(earL);

        const earR = new THREE.Mesh(earGeo, this.materials.matBody);
        earR.position.set(0.18, 0.4, -0.15);
        earR.rotation.set(-0.2, Math.PI/4, -0.2);
        headGroup.add(earR);

        // Eyes
        const eyeGeo = new THREE.SphereGeometry(0.06, 8, 8);
        const eyeL = new THREE.Mesh(eyeGeo, this.materials.matEye);
        eyeL.position.set(-0.26, 0.05, 0.1);
        headGroup.add(eyeL);

        const eyeR = new THREE.Mesh(eyeGeo, this.materials.matEye);
        eyeR.position.set(0.26, 0.05, 0.1);
        headGroup.add(eyeR);

        // Horn
        const hornGeo = new THREE.ConeGeometry(0.08, 0.8, 12);
        const horn = new THREE.Mesh(hornGeo, this.materials.matHorn);
        horn.position.set(0, 0.4, 0.2);
        horn.rotation.x = Math.PI / 8;
        headGroup.add(horn);
        
        // Horn Light
        const hornLight = new THREE.PointLight(0xffd700, 1, 5);
        hornLight.position.set(0, 0.4, 0.4);
        headGroup.add(hornLight);

        return { horn, hornLight };
    }

    buildMane(parent) {
        const maneGroup = new THREE.Group();
        parent.add(maneGroup);

        for (let i = 0; i < 5; i++) {
            const maneSegGeo = new THREE.BoxGeometry(0.15, 0.25, 0.35);
            const segment = new THREE.Mesh(maneSegGeo, this.materials.matMane);
            segment.position.set(0, -0.4 + (i * 0.22), -0.35);
            segment.rotation.x = -Math.PI / 8; 
            segment.rotation.y = (Math.random() - 0.5) * 0.1;
            maneGroup.add(segment);
        }
    }

    buildLegs(parent) {
        const legs = [];
        const legPositions = [
            { x: -0.4, z: 0.8 },
            { x: 0.4, z: 0.8 },
            { x: -0.4, z: -0.8 },
            { x: 0.4, z: -0.8 }
        ];

        legPositions.forEach(pos => {
            const legGroup = new THREE.Group();
            legGroup.position.set(pos.x, 1, pos.z);
            parent.add(legGroup);

            const legGeo = new THREE.CylinderGeometry(0.18, 0.12, 1.5);
            const legMesh = new THREE.Mesh(legGeo, this.materials.matBody);
            legMesh.position.y = -0.75;
            legGroup.add(legMesh);

            const hoofGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.2);
            const hoofMesh = new THREE.Mesh(hoofGeo, this.materials.matHoof);
            hoofMesh.position.y = -0.85;
            legMesh.add(hoofMesh);

            legs.push(legGroup);
        });
        return legs;
    }

    buildTail(parent) {
        const tailSegments = [];
        const tailRootGeo = new THREE.BoxGeometry(0.25, 0.4, 0.25);
        const tailRoot = new THREE.Mesh(tailRootGeo, this.materials.matMane);
        tailRoot.position.set(0, 0.5, -1);
        tailRoot.rotation.x = Math.PI / 4; 
        parent.add(tailRoot);
        tailSegments.push(tailRoot);

        let currentParent = tailRoot;
        for(let i=0; i<3; i++) {
             const s = 0.2 - (i*0.04);
             const segGeo = new THREE.BoxGeometry(s, 0.4, s);
             const seg = new THREE.Mesh(segGeo, this.materials.matMane);
             seg.position.set(0, -0.35, 0); 
             currentParent.add(seg);
             tailSegments.push(seg);
             currentParent = seg;
        }
        return tailSegments;
    }

    buildWings(parent) {
        const wingsGroup = new THREE.Group();
        parent.add(wingsGroup);

        const createWing = (side) => {
             const wingGroup = new THREE.Group();
             wingGroup.position.set(side * 0.45, 0.45, 0.48); 
             
             const wingWrapper = new THREE.Group();
             if (side === -1) {
                 wingWrapper.scale.set(-1, 1, 1); 
             }
             wingGroup.add(wingWrapper);

             // Shoulder
             const jointGeo = new THREE.SphereGeometry(0.14, 12, 12);
             jointGeo.scale(1, 0.8, 1);
             const joint = new THREE.Mesh(jointGeo, this.materials.matBody);
             wingWrapper.add(joint);

             // Main Arm
             const armLength = 0.7;
             const armGeo = new THREE.CapsuleGeometry(0.05, armLength, 4, 8);
             armGeo.rotateZ(-Math.PI / 2);
             armGeo.translate(armLength/2, 0, 0);
             
             const arm = new THREE.Mesh(armGeo, this.materials.matBody);
             arm.rotation.y = 0.1; 
             arm.rotation.z = 0.1;
             wingWrapper.add(arm);

             // Forearm
             const forearmLength = 1.3;
             const forearmGroup = new THREE.Group();
             forearmGroup.position.set(armLength, 0, 0);
             forearmGroup.rotation.y = 0.15; 
             arm.add(forearmGroup);

             const forearmGeo = new THREE.CapsuleGeometry(0.04, forearmLength, 4, 8);
             forearmGeo.rotateZ(-Math.PI / 2);
             forearmGeo.translate(forearmLength/2, 0, 0);
             const forearm = new THREE.Mesh(forearmGeo, this.materials.matBody);
             forearmGroup.add(forearm);

             // Feathers
             const createFeathers = (p, count, lenScale, wScale, startOff, angOff, mat, segLen) => {
                 for(let i=0; i<count; i++) {
                     const t = i / (count - 1);
                     const curve = Math.sin(t * Math.PI);
                     const fLen = lenScale * (0.8 + curve * 0.4 + t * 0.2);
                     
                     const fGeo = new THREE.BoxGeometry(fLen, 0.04, wScale);
                     fGeo.translate(fLen/2, 0, 0);
                     
                     const feather = new THREE.Mesh(fGeo, mat);
                     const xPos = startOff + t * (segLen * 0.85);
                     feather.position.set(xPos, 0, 0);
                     
                     const baseRot = Math.PI / 1.9;
                     const fanRot = baseRot - (t * 0.6) + angOff;
                     feather.rotation.y = fanRot;
                     feather.rotation.x = 0.15;
                     
                     p.add(feather);
                 }
             };

             createFeathers(forearmGroup, 9, 1.4, 0.25, 0.1, 0, this.materials.matWing, forearmLength);
             createFeathers(forearmGroup, 7, 0.6, 0.2, 0.15, 0.1, this.materials.matWing, forearmLength);
             createFeathers(arm, 6, 1.0, 0.25, 0.1, 0.8, this.materials.matWing, armLength);
             createFeathers(arm, 5, 0.5, 0.2, 0.1, 0.85, this.materials.matWing, armLength);

             wingsGroup.add(wingGroup);
             return { group: wingWrapper, tip: forearmGroup };
        };

        const left = createWing(-1);
        const right = createWing(1);

        return { left, right };
    }

    buildCutieMarks(parent) {
        const cmGeo = new THREE.PlaneGeometry(0.35, 0.35);
        
        const cmL = new THREE.Mesh(cmGeo, this.materials.matCM);
        cmL.position.set(-0.51, 0, -0.5);
        cmL.rotation.y = -Math.PI / 2;
        parent.add(cmL);

        const cmR = new THREE.Mesh(cmGeo, this.materials.matCM);
        cmR.position.set(0.51, 0, -0.5);
        cmR.rotation.y = Math.PI / 2;
        parent.add(cmR);

        return { left: cmL, right: cmR };
    }
}

