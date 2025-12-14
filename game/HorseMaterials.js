import * as THREE from 'three';

export class HorseMaterials {
    constructor(config) {
        this.matBody = new THREE.MeshStandardMaterial({ color: config.colors.body, side: THREE.DoubleSide });
        this.matMane = new THREE.MeshStandardMaterial({ color: config.colors.mane });
        this.matHorn = new THREE.MeshStandardMaterial({ color: config.colors.horn, metalness: 0.8, roughness: 0.2 });
        this.matWing = new THREE.MeshStandardMaterial({ color: config.colors.wings, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
        this.matHoof = new THREE.MeshStandardMaterial({ color: 0x333333 });
        this.matEye = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });
        this.matCM = new THREE.MeshStandardMaterial({ 
            transparent: true,
            visible: false,
            roughness: 1
        });
    }

    setTextures(wingTexture, starMark) {
        if (wingTexture) {
            this.matWing.map = wingTexture;
            this.matWing.needsUpdate = true;
        }
        if (starMark) {
            this.matCM.map = starMark;
            this.matCM.needsUpdate = true;
        }
    }

    updateColors(colors) {
        this.matBody.color.set(colors.body);
        this.matMane.color.set(colors.mane);
        this.matHorn.color.set(colors.horn);
        this.matWing.color.set(colors.wings);
    }
}

