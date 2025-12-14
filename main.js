import * as THREE from 'three';
import nipplejs from 'nipplejs';
import { Terrain } from './game/Terrain.js';
import { Horse } from './game/Horse.js';

// --- Global State ---
const state = {
    mode: 'customization', // 'customization' | 'gameplay'
    input: { x: 0, y: 0 },
    cameraInput: { x: 0, y: 0 },
    cameraAngle: 0,
    cameraPitch: 0,
    sprint: false
};

// --- Setup Three.js ---
const container = document.getElementById('game-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.Fog(0x87CEEB, 20, 100);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// Lighting
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(50, 100, 50);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 200;
dirLight.shadow.camera.left = -50;
dirLight.shadow.camera.right = 50;
dirLight.shadow.camera.top = 50;
dirLight.shadow.camera.bottom = -50;
scene.add(dirLight);

// Audio Listener
const listener = new THREE.AudioListener();
camera.add(listener);

// --- Game Objects ---
const terrain = new Terrain(scene);
const horse = new Horse(scene, listener);

// --- Input Handling ---
let joystickManager;
let cameraJoystickManager;

function initJoysticks() {
    if (joystickManager) return;

    joystickManager = nipplejs.create({
        zone: document.getElementById('joystick-zone'),
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: 'white'
    });

    joystickManager.on('move', (evt, data) => {
        if (data.vector) {
            state.input.x = data.vector.x;
            state.input.y = data.vector.y;
        }
    });

    joystickManager.on('end', () => {
        state.input.x = 0;
        state.input.y = 0;
    });

    // Camera joystick
    cameraJoystickManager = nipplejs.create({
        zone: document.getElementById('camera-joystick-zone'),
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: 'white'
    });

    cameraJoystickManager.on('move', (evt, data) => {
        if (data.vector) {
            state.cameraInput.x = data.vector.x;
            state.cameraInput.y = data.vector.y;
        }
    });

    cameraJoystickManager.on('end', () => {
        state.cameraInput.x = 0;
        state.cameraInput.y = 0;
    });
}

// Keyboard Fallback
const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    updateKeyboardInput();
});
window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    updateKeyboardInput();
});

function updateKeyboardInput() {
    state.input.y = (keys['ArrowUp'] || keys['KeyW']) ? 1 : (keys['ArrowDown'] || keys['KeyS']) ? -1 : 0;
    state.input.x = (keys['ArrowRight'] || keys['KeyD']) ? 1 : (keys['ArrowLeft'] || keys['KeyA']) ? -1 : 0;
}

// Action Buttons
document.getElementById('btn-jump').addEventListener('click', () => {
    if (state.mode === 'gameplay') {
        if (horse.config.features.wings) {
            horse.isFlying = !horse.isFlying;
            if(horse.isFlying) {
                horse.velocity.y = 10; // Launch
                horse.playMagicSound();
            }
        } else if (!horse.isFlying && !horse.isJumping) {
            // Simple jump
            horse.velocity.y = 8;
            horse.isJumping = true;
        }
    }
});

document.getElementById('btn-play').addEventListener('click', () => {
    setMode('gameplay');
});

document.getElementById('btn-edit').addEventListener('click', () => {
    setMode('customization');
});

document.getElementById('btn-save').addEventListener('click', () => {
    localStorage.setItem('mythicHorseConfig', JSON.stringify(horse.config));
    alert('Design Saved!');
});

// UI Customization Wiring
const bindInput = (id, path) => {
    const el = document.getElementById(id);
    if(!el) return;
    el.addEventListener('input', (e) => {
        const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        const parts = path.split('.');
        horse.config[parts[0]][parts[1]] = val;
        horse.applyConfig();
    });
};

bindInput('color-body', 'colors.body');
bindInput('color-mane', 'colors.mane');
bindInput('color-horn', 'colors.horn');
bindInput('has-horn', 'features.horn');
bindInput('has-wings', 'features.wings');
bindInput('cutie-mark-select', 'features.cutieMark');

// Load saved config
const saved = localStorage.getItem('mythicHorseConfig');
if (saved) {
    try {
        const parsed = JSON.parse(saved);
        // Merge deeply
        horse.config = { ...horse.config, ...parsed };
        horse.config.colors = { ...horse.config.colors, ...parsed.colors };
        horse.config.features = { ...horse.config.features, ...parsed.features };
        
        // Update UI
        document.getElementById('color-body').value = horse.config.colors.body;
        document.getElementById('color-mane').value = horse.config.colors.mane;
        document.getElementById('color-horn').value = horse.config.colors.horn;
        document.getElementById('has-horn').checked = horse.config.features.horn;
        document.getElementById('has-wings').checked = horse.config.features.wings;
        document.getElementById('cutie-mark-select').value = horse.config.features.cutieMark;
        
        horse.applyConfig();
    } catch(e) { console.error("Save load failed", e); }
}

// UI Tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
});

function setMode(newMode) {
    state.mode = newMode;
    const customPanel = document.getElementById('customization-panel');
    const hudPanel = document.getElementById('hud-panel');
    
    if (newMode === 'gameplay') {
        customPanel.classList.remove('active');
        hudPanel.classList.add('active');
        hudPanel.style.pointerEvents = 'auto'; // enable HUD
        
        document.getElementById('action-buttons').style.display = 'flex';
        document.getElementById('minimap-container').style.display = 'block';
        document.getElementById('joystick-zone').style.display = 'block';
        document.getElementById('camera-joystick-zone').style.display = 'block';

        initJoysticks();

        // Initialize camera orbit behind horse
        state.cameraAngle = horse.mesh.rotation.y + Math.PI;
        state.cameraPitch = 0;
    } else {
        customPanel.classList.add('active');
        hudPanel.classList.remove('active');
        hudPanel.style.pointerEvents = 'none';
        
        document.getElementById('action-buttons').style.display = 'none';
        document.getElementById('minimap-container').style.display = 'none';
        document.getElementById('joystick-zone').style.display = 'none';
        document.getElementById('camera-joystick-zone').style.display = 'none';
        
        // Reset horse position for preview
        horse.mesh.position.set(0, 0, 0);
        horse.mesh.rotation.set(0, 0, 0);
        camera.position.set(3, 2, 5);
        camera.lookAt(0, 1, 0);
    }
}

// Minimap
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
minimapCanvas.width = 100;
minimapCanvas.height = 100;

function updateMinimap(px, pz) {
    minimapCtx.fillStyle = '#2d5a27'; // Dark green background
    minimapCtx.fillRect(0, 0, 100, 100);
    
    // Draw player
    minimapCtx.fillStyle = 'white';
    minimapCtx.beginPath();
    minimapCtx.arc(50, 50, 4, 0, Math.PI * 2);
    minimapCtx.fill();
    
    // Simple indication of terrain (could be expanded)
    minimapCtx.strokeStyle = 'rgba(255,255,255,0.2)';
    minimapCtx.beginPath();
    minimapCtx.moveTo(50, 0);
    minimapCtx.lineTo(50, 100);
    minimapCtx.moveTo(0, 50);
    minimapCtx.lineTo(100, 50);
    minimapCtx.stroke();
}

// --- Game Loop ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    const dt = Math.min(clock.getDelta(), 0.1);
    
    if (state.mode === 'customization') {
        // Rotate horse for display
        horse.mesh.rotation.y += dt * 0.5;
        horse.update(dt);
        
        // Simple preview cam
        camera.position.set(4, 2, 4);
        camera.lookAt(0, 1, 0);
        
    } else {
        // Gameplay physics
        const moveSpeed = horse.isFlying ? 15 : 6;
        const rotateSpeed = 3;
        
        // Input processing
        if (state.input.x !== 0 || state.input.y !== 0) {
            horse.speed = moveSpeed;
            // Rotate horse based on horizontal input
            horse.mesh.rotation.y -= state.input.x * rotateSpeed * dt;
            
            // Move forward based on Y input
            const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), horse.mesh.rotation.y);
            
            // Just use input magnitude for forward speed
            horse.mesh.position.add(forward.multiplyScalar(state.input.y * moveSpeed * dt));
            
        } else {
            horse.speed = 0;
        }

        // Camera orbit input
        const cameraTurnSpeed = 1.8;
        const cameraPitchSpeed = 1.2;
        state.cameraAngle += state.cameraInput.x * cameraTurnSpeed * dt;
        state.cameraPitch += state.cameraInput.y * cameraPitchSpeed * dt;
        // Clamp vertical rotation
        state.cameraPitch = Math.max(-0.4, Math.min(0.8, state.cameraPitch));
        
        // Physics (Gravity & Terrain)
        const px = horse.mesh.position.x;
        const pz = horse.mesh.position.z;
        const terrainHeight = terrain.getHeight(px, pz);
        
        // Gravity
        horse.velocity.y -= 20 * dt;
        
        if (horse.isFlying) {
            // Flight mechanics: Maintain altitude or drift down slowly
            if (horse.velocity.y < -2) horse.velocity.y = -2; // Glide
            
            if (horse.mesh.position.y < terrainHeight + 1) {
                horse.mesh.position.y = terrainHeight + 1;
                horse.velocity.y = 0;
                horse.isFlying = false; // Land
            }
        } else {
            // Walking physics
            if (horse.mesh.position.y + horse.velocity.y * dt <= terrainHeight) {
                horse.mesh.position.y = terrainHeight;
                horse.velocity.y = 0;
                horse.isJumping = false;
            }
        }
        
        horse.mesh.position.y += horse.velocity.y * dt;
        
        // Update systems
        terrain.update(px, pz);
        horse.update(dt);
        updateMinimap(px, pz);
        
        // Camera Follow (orbit around horse)
        const radius = 8;
        const heightBase = 5;
        const camX = horse.mesh.position.x + Math.sin(state.cameraAngle) * radius;
        const camZ = horse.mesh.position.z + Math.cos(state.cameraAngle) * radius;
        const camY = horse.mesh.position.y + heightBase + state.cameraPitch * 2.5;
        const targetPos = new THREE.Vector3(camX, camY, camZ);
        
        // Smooth lerp
        camera.position.lerp(targetPos, dt * 3);
        camera.lookAt(horse.mesh.position.clone().add(new THREE.Vector3(0, 2, 0)));
    }

    renderer.render(scene, camera);
}

// Cleanup loading screen
window.onload = () => {
    setTimeout(() => {
        document.getElementById('loading-screen').style.opacity = 0;
        setTimeout(() => document.getElementById('loading-screen').remove(), 500);
    }, 1000);
    
    // Initial Mode
    setMode('customization');
};

// Resize handler
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();

