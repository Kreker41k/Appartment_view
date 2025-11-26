let camera, scene, renderer, controls;
let moveState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false
};

init();

function init() {
    createScene();
    setupLighting();
    loadModel();
    setupControls();
    setupEventListeners();
    animate();
}

function createScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 1.6, 0);
    
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Мягкие тени
    renderer.physicallyCorrectLights = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    
    document.getElementById('container').appendChild(renderer.domElement);
}

function setupLighting() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 15);
    directionalLight.castShadow = true;
    
    // Настройка качества теней
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    directionalLight.shadow.camera.left = -20;
    directionalLight.shadow.camera.right = 20;
    directionalLight.shadow.camera.top = 20;
    directionalLight.shadow.camera.bottom = -20;
    
    // Уменьшение размытия теней для большей четкости
    directionalLight.shadow.radius = 2;
    directionalLight.shadow.bias = -0.0001;
    
    scene.add(directionalLight);
    
    // Добавляем дополнительный свет для лучшего освещения
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
    fillLight.position.set(-5, 5, -5);
    scene.add(fillLight);
}

function loadModel() {
    const loader = new THREE.GLTFLoader();
    
    const modelPaths = ['dom.glb'];
    
    let modelLoaded = false;
    
    modelPaths.forEach(path => {
        if (!modelLoaded) {
            loader.load(path, 
                function(gltf) {
                    const model = gltf.scene;
                    
                    // Рекурсивно настраиваем тени для всех мешей
                    model.traverse(function(node) {
                        if (node.isMesh) {
                            // Включаем отбрасывание и получение теней
                            node.castShadow = true;
                            node.receiveShadow = true;
                            
                            // Улучшаем материалы для лучшего отображения теней
                            if (node.material) {
                                // Если материал массив
                                if (Array.isArray(node.material)) {
                                    node.material.forEach(material => {
                                        enhanceMaterialForShadows(material);
                                    });
                                } else {
                                    enhanceMaterialForShadows(node.material);
                                }
                            }
                        }
                    });
                    
                    scene.add(model);
                    modelLoaded = true;
                    console.log('Model loaded successfully:', path);
                    
                    // Оптимизируем сцену после загрузки
                    optimizeSceneForShadows();
                },
                undefined,
                function(error) {
                    console.log('Failed to load:', path, error);
                }
            );
        }
    });
    
    setTimeout(() => {
        if (!modelLoaded) {
            createTestScene();
        }
    }, 1000);
}

// Функция для улучшения материалов для теней
function enhanceMaterialForShadows(material) {
    material.flatShading = false;
    material.needsUpdate = true;
    
    // Для MeshBasicMaterial заменяем на MeshStandardMaterial для лучших теней
    if (material.isMeshBasicMaterial) {
        const newMaterial = new THREE.MeshStandardMaterial({
            color: material.color,
            map: material.map,
            transparent: material.transparent,
            opacity: material.opacity
        });
        return newMaterial;
    }
    
    return material;
}

// Функция для оптимизации сцены для теней
function optimizeSceneForShadows() {
    scene.traverse(function(node) {
        if (node.isMesh) {
            // Убеждаемся, что геометрия вычислена
            if (node.geometry) {
                node.geometry.computeVertexNormals();
            }
        }
    });
}
    
    // Если модель не найдена, создаем простую тестовую сцену
    setTimeout(() => {
        if (!modelLoaded) {
            createTestScene();
        }
    }, 1000);

function createTestScene() {
    // Создаем простую комнату для демонстрации
    const roomGeometry = new THREE.BoxGeometry(20, 10, 20);
    const roomMaterial = new THREE.MeshPhongMaterial({ 
        color: 0x444444,
        transparent: true,
        opacity: 0.8,
        side: THREE.BackSide
    });
    const room = new THREE.Mesh(roomGeometry, roomMaterial);
    scene.add(room);
    
    // Добавляем несколько объектов
    const cube = new THREE.Mesh(
        new THREE.BoxGeometry(2, 2, 2),
        new THREE.MeshPhongMaterial({ color: 0xff0000 })
    );
    cube.position.set(5, 1, 5);
    scene.add(cube);
    
    const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x00ff00 })
    );
    sphere.position.set(-5, 1.5, -5);
    scene.add(sphere);
}

function setupControls() {
    controls = new THREE.PointerLockControls(camera, document.body);
    
    const startBtn = document.getElementById('startBtn');
    const info = document.getElementById('info');
    
    startBtn.addEventListener('click', function() {
        controls.lock();
    });
    
    controls.addEventListener('lock', function() {
        document.body.classList.add('controls-hidden');
    });
    
    controls.addEventListener('unlock', function() {
        document.body.classList.remove('controls-hidden');
    });
}

function setupEventListeners() {
    // Управление клавишами
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    
    // Ресайз окна
    window.addEventListener('resize', onWindowResize);
}

function onKeyDown(event) {
    switch(event.code) {
        case 'KeyW': moveState.forward = true; break;
        case 'KeyS': moveState.backward = true; break;
        case 'KeyA': moveState.left = true; break;
        case 'KeyD': moveState.right = true; break;
        case 'Space': moveState.up = true; break;
        case 'ShiftLeft': moveState.down = true; break;
    }
}

function onKeyUp(event) {
    switch(event.code) {
        case 'KeyW': moveState.forward = false; break;
        case 'KeyS': moveState.backward = false; break;
        case 'KeyA': moveState.left = false; break;
        case 'KeyD': moveState.right = false; break;
        case 'Space': moveState.up = false; break;
        case 'ShiftLeft': moveState.down = false; break;
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function movePlayer() {
    if (!controls.isLocked) return;
    
    const speed = 0.1;
    const velocity = new THREE.Vector3();
    const direction = new THREE.Vector3();
    
    velocity.x -= velocity.x * 0.1;
    velocity.z -= velocity.z * 0.1;
    velocity.y -= velocity.y * 0.1;
    
    direction.z = Number(moveState.forward) - Number(moveState.backward);
    direction.x = Number(moveState.right) - Number(moveState.left);
    direction.y = Number(moveState.up) - Number(moveState.down);
    direction.normalize();
    
    if (moveState.forward || moveState.backward) velocity.z -= direction.z * speed;
    if (moveState.left || moveState.right) velocity.x -= direction.x * speed;
    if (moveState.up || moveState.down) velocity.y -= direction.y * speed;
    
    controls.moveRight(-velocity.x);
    controls.moveForward(-velocity.z);
    camera.position.y += velocity.y;
}

function animate() {
    requestAnimationFrame(animate);
    movePlayer();
    renderer.render(scene, camera);
}