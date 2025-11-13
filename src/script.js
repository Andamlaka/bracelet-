import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

// import beads.json
import beadsJSON from "./beads.json";

// Scene, Camera, Renderer
const scene = new THREE.Scene();

const canvas = document.getElementById("three-canvas");

const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true, // Enable antialiasing
});
renderer.setPixelRatio(window.devicePixelRatio);

const container = document.getElementById("canvas-container");
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setClearColor(0xffffff); // White background

renderer.toneMapping = THREE.ACESFilmicToneMapping; // Improves dynamic range
renderer.toneMappingExposure = 1.5; // Adjust exposure for brighter results

// Button selectors - Moved to top
const zoomInButton = document.querySelector(
  ".fa-plus.canvas-icon"
).parentElement;
const zoomOutButton = document.querySelector(
  ".fa-minus.canvas-icon"
).parentElement;
const upButton = document.querySelector(
  ".fa-angle-up.canvas-icon"
).parentElement;
const downButton = document.querySelector(
  ".fa-angle-down.canvas-icon"
).parentElement;
const leftButton = document.querySelector(
  ".fa-chevron-left.canvas-icon"
).parentElement;
const rightButton = document.querySelector(
  ".fa-angle-right.canvas-icon"
).parentElement;
const moveLeftButton =
  document.querySelector(".bead-rotate-left").parentElement;
const moveRightButton =
  document.querySelector(".bead-rotate-right").parentElement;
const resetViewButton = document.querySelector(
  ".fa-rotate.canvas-icon-red"
).parentElement;

// Movement and animation variables
const moveStep = 0.15; // Reduced from 0.8
const zoomStep = 0.2; // Reduced from 1.0
const MOVEMENT_SPEED = 0.01; // Reduced from 0.02
const ROTATION_SPEED = 0.01; // Reduced from 0.02

// Camera movement variables
let isUpPressed = false;
let isDownPressed = false;
let isLeftPressed = false;
let isRightPressed = false;
let currentMovementAnimation = null;
let animationFrameId = null;

// Variables to track zoom button states
let isZoomInPressed = false;
let isZoomOutPressed = false;
let zoomAnimationFrameId = null;

// Bead movement and rotation control variables
let isMovingLeft = false;
let isMovingRight = false;
let isRotatingLeft = false;
let isRotatingRight = false;
let beadMovementFrameId = null;
let rotationAnimationFrameId = null;
let torusRotationAngle = 0;

// Initial camera and controls state
const INITIAL_CAMERA_POSITION = {
  x: 0,
  y: 0,
  z: 15,
};

const INITIAL_CONTROLS_TARGET = {
  x: 0,
  y: 0,
  z: 0,
};

// Camera
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

// Set initial camera position based on screen size
const isMobile = window.innerWidth <= 768;
const initialZ = isMobile ? 8 : 10;
camera.position.set(0, 0, initialZ);
camera.aspect = container.clientWidth / container.clientHeight;
camera.updateProjectionMatrix();

// OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 4;
controls.maxDistance = 30;
controls.dampingFactor = 0.05;
controls.enablePan = false;

// Flag to track if beads are compressed
let areBeadsCompressed = false;

// Add postprocessing
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const fxaaPass = new ShaderPass(FXAAShader);
fxaaPass.uniforms["resolution"].value.set(
  1 / window.innerWidth,
  1 / window.innerHeight
);
// composer.addPass(fxaaPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  1.5, // Intensity
  0.4, // Threshold
  0.85 // Radius
);
// composer.addPass(bloomPass);

// Lights
const light = new THREE.PointLight(0xffffff, 1);
light.position.set(5, 5, 5);
scene.add(light);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.8); // Bright ambient light
scene.add(ambientLight);

const pointLight = new THREE.PointLight(0xffffff, 2); // Bright point light
pointLight.position.set(5, 5, 5);
scene.add(pointLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5); // Mimic sunlight
directionalLight.position.set(-5, 10, 5);
scene.add(directionalLight);

// Constants for bead and cord calculations
const BEAD_SIZE = 0.6; // 6mm in cm
const MIN_CORD_LENGTH = 17; // cm
const MAX_CORD_LENGTH = 63; // cm
let BEAD_GAP = 0.35; // Increased to 3.5mm gap between beads
const SPACING_FACTOR = 1.1; // 10% spacing between beads
const FIXED_GAP = 0.5;

// Calculate initial radius from minimum circumference (C = 2πr)
const INITIAL_RADIUS = MIN_CORD_LENGTH / (2 * Math.PI);

// Global state
let isCompressed = true; // Start with beads compressed
let cordLength = MIN_CORD_LENGTH; // Start with minimum length
let selectedLength = null; // Store the user-selected length

// Bracelet (Torus)
const torusGeometry = new THREE.TorusGeometry(INITIAL_RADIUS, 0.05, 16, 100);
const torusMaterial = new THREE.MeshBasicMaterial({ color: 0xbfbfbf });
let torus = new THREE.Mesh(torusGeometry, torusMaterial);
scene.add(torus);

const exrLoader = new EXRLoader();
function loadHDRI(hdriPath) {
  exrLoader.load(hdriPath, (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
    // scene.background = texture;

    // render(); // Ensure the environment updates immediately
  });
}

// // Default HDRI
// loadHDRI(
//   "https://cdn.shopify.com/s/files/1/0634/1941/6746/files/poly_haven_studio_1k.exr?v=1750242637"
// );

// loadHDRI("https://andamlaka.github.io/exr/poly_haven_studio_1k.exr");

let beads = []; // Start with empty beads array

// Cache for loaded bead models
const beadModelCache = new Map();

// Function to load and cache a bead model
function loadBeadModel(beadId) {
  return new Promise((resolve, reject) => {
    if (beadModelCache.has(beadId)) {
      // Return a clone of the cached model
      resolve(beadModelCache.get(beadId).clone());
      return;
    }

    const beadData = beadsJSON.beads[beadId];
    const beadUrl = beadData.url;
    // const url = `src/obj/${beadUrl}`;
    const url = `${beadUrl}`;

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        const model = gltf.scene;
        // Cache the original model
        beadModelCache.set(beadId, model);
        // Return a clone for use
        resolve(model.clone());
      },
      undefined,
      reject
    );
  });
}

// Calculate maximum beads that can fit on the cord
function calculateMaxBeads(cordLength) {
  return Math.floor(cordLength / (BEAD_SIZE * SPACING_FACTOR));
}

// Calculate required cord length for number of beads
function calculateRequiredLength(beadCount) {
  return beadCount * (BEAD_SIZE * SPACING_FACTOR);
}

// Function to calculate required radius for beads
function calculateRequiredRadius(beadCount) {
  // Calculate total length needed including gaps between beads
  const totalBeadsLength = beadCount * BEAD_SIZE + (beadCount - 1) * BEAD_GAP;

  // Add extra space for the end gap (about 1 bead width + gap)
  const extraSpace = BEAD_GAP;
  const totalLengthWithGap = totalBeadsLength + extraSpace;

  // If total length needed is less than selected cord length, use selected length
  const minCircumference = Math.max(cordLength, totalLengthWithGap);

  // Ensure we don't exceed maximum length
  const finalCircumference = Math.min(minCircumference, MAX_CORD_LENGTH);

  // Calculate radius (C = 2πr)
  return finalCircumference / (2 * Math.PI);
}

// Add global variables for selection
let selectedBead = null;
let selectedBeadIndex = -1;
let selectionMesh = null;
let rotationAngle = 0;

// Function to create selection mesh
function createSelectionMesh(targetBead) {
  // Use the constant BEAD_SIZE for consistent wireframe size
  const radius = BEAD_SIZE * 0.9;

  // Create a sphere with consistent size
  const geometry = new THREE.SphereGeometry(
    radius, // Use fixed radius based on BEAD_SIZE
    8, // Fewer segments for simpler wireframe
    8 // Fewer segments for simpler wireframe
  );

  // Create white wireframe material
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    wireframeLinewidth: 2,
    transparent: true,
    opacity: 0.8,
  });

  // Create the mesh
  const mesh = new THREE.Mesh(geometry, material);

  // Position and rotate the mesh to match the bead exactly
  mesh.position.copy(targetBead.position);
  mesh.rotation.copy(targetBead.rotation);
  mesh.scale.copy(targetBead.scale);

  return mesh;
}

// Function to handle bead selection
function selectBead(beadModel) {
  // Remove previous selection mesh
  if (selectionMesh) {
    selectionMesh.parent.remove(selectionMesh);
  }

  // Deselect previous bead
  if (selectedBead) {
    selectedBead = null;
  }

  // Select new bead
  selectedBead = beadModel;
  selectedBeadIndex = beadModel.userData.beadIndex;

  // Create and add selection mesh
  selectionMesh = createSelectionMesh(beadModel);

  // Add the selection mesh to the scene at the same level as the bead
  beadModel.parent.add(selectionMesh);

  // Show manipulation buttons
  const manipulationButtons = document.querySelector(
    ".bottom-right-button-container"
  );
  if (manipulationButtons) {
    manipulationButtons.style.display = "flex";
  }
}

// Function to deselect bead
function deselectBead() {
  if (selectedBead || selectionMesh) {
    // Remove selection mesh
    if (selectionMesh && selectionMesh.parent) {
      selectionMesh.parent.remove(selectionMesh);
      selectionMesh = null;
    }
    // Clear selection
    selectedBead = null;
    selectedBeadIndex = -1;
    rotationAngle = 0;
    // Hide manipulation buttons
    const manipulationButtons = document.querySelector(
      ".bottom-right-button-container"
    );
    if (manipulationButtons) {
      manipulationButtons.style.display = "none";
    }
  }
  updateBraceletDisplay()
}

// Modify the existing animate function to include wireframe rotation
const animate = () => {
  requestAnimationFrame(animate);

  // Update wireframe rotation if it exists
  if (selectionMesh && selectionMesh.parent && selectedBead) {
    rotationAngle += 0.02;

    // Copy the bead's position and rotation
    selectionMesh.position.copy(selectedBead.position);
    selectionMesh.rotation.copy(selectedBead.rotation);

    // Apply additional rotation around the Y axis
    selectionMesh.rotateY(rotationAngle);
  }

  // Update controls for smooth movement
  controls.update();
  renderer.render(scene, camera);
};

// Add history tracking for undo/redo
let beadHistory = [];
let currentHistoryIndex = -1;
let isRestoringState = false;

// Function to save state to history
function saveToHistory() {
  // Don't save if we're currently restoring a state
  if (isRestoringState) return;

  // Remove any future states if we're not at the end of history
  if (currentHistoryIndex < beadHistory.length - 1) {
    beadHistory = beadHistory.slice(0, currentHistoryIndex + 1);
  }

  // Save current state (only save bead data, not selection)
  const state = {
    beads: JSON.parse(JSON.stringify(beads)),
  };

  beadHistory.push(state);
  currentHistoryIndex++;
}

// Function to restore state from history
async function restoreState(state) {
  isRestoringState = true;
  try {
    // Store current selection
    const currentSelection = selectedBeadIndex;

    // Restore beads
    beads = JSON.parse(JSON.stringify(state.beads));
    await createBeads();

    // Restore previous selection if the bead still exists
    if (currentSelection !== -1 && currentSelection < beads.length) {
      const beadGroup = torus.children[0];
      if (beadGroup && beadGroup.children[currentSelection]) {
        selectBead(beadGroup.children[currentSelection]);
      } else {
        deselectBead();
      }
    } else {
      deselectBead();
    }
  } finally {
    isRestoringState = false;
  }
}

// Function to undo
async function undoAction() {
  if (currentHistoryIndex > 0) {
    currentHistoryIndex--;
    await restoreState(beadHistory[currentHistoryIndex]);
  }
}

// Function to redo
async function redoAction() {
  if (currentHistoryIndex < beadHistory.length - 1) {
    currentHistoryIndex++;
    await restoreState(beadHistory[currentHistoryIndex]);
  }
}

// Modify delete function to support undo/redo
function deleteSelectedBead() {
  console.log({ selectedBeadIndex });
  if (selectedBeadIndex !== -1 && beads.length > 0) {
    saveToHistory();
    updateFinalizeButtonState();
    beads.splice(selectedBeadIndex, 1);
    deselectBead(); // Deselect before updating scene
    // Await createBeads to ensure scene is updated
    createBeads().then(() => {
      updateBraceletDisplay();
      console.log("Beads after deletion:", beads.length);
      // Explicitly hide manipulation buttons if no beads remain
      if (beads.length === 0) {
        const manipulationButtons = document.querySelector(
          ".bottom-right-button-container"
        );
        if (manipulationButtons) {
          manipulationButtons.style.display = "none";
        }
      }
    }).catch((error) => {
      console.error("Error in createBeads during deletion:", error);
    });
  } else {
    console.warn("Invalid deletion attempt:", { selectedBeadIndex, beadCount: beads.length });
  }
}

// Modify copy function to support undo/redo
function copySelectedBead() {
  if (selectedBeadIndex !== -1 && selectedBead) {
    const beadToCopy = beads[selectedBeadIndex];
    if (!beadToCopy) {
      console.error("No bead data found at index:", selectedBeadIndex);
      return;
    }

    saveToHistory();
    updateFinalizeButtonState();
    beads.splice(selectedBeadIndex + 1, 0, { ...beadToCopy });

    createBeads()
      .then(() => {
        selectedBeadIndex++;
        const beadGroup = torus.children[0];
        if (beadGroup && beadGroup.children[selectedBeadIndex]) {
          selectBead(beadGroup.children[selectedBeadIndex]);
        } else {
          console.error("Could not find new bead to select");
          selectedBeadIndex--;
        }
        updateBraceletDisplay();
      })
      .catch((error) => {
        console.error("Error recreating beads after copy:", error);
        beads.splice(selectedBeadIndex + 1, 1);
      });
  }
}

// Modify move left function to support undo/redo
function moveBeadLeft() {
  if (selectedBeadIndex > 0) {
    saveToHistory();
    updateFinalizeButtonState();
    const temp = beads[selectedBeadIndex];
    beads[selectedBeadIndex] = beads[selectedBeadIndex - 1];
    beads[selectedBeadIndex - 1] = temp;
    selectedBeadIndex--;
    createBeads();
    updateBraceletDisplay();
  }
}

// Modify move right function to support undo/redo
function moveBeadRight() {
  if (selectedBeadIndex < beads.length - 1) {
    saveToHistory();
    updateFinalizeButtonState();
    const temp = beads[selectedBeadIndex];
    beads[selectedBeadIndex] = beads[selectedBeadIndex + 1];
    beads[selectedBeadIndex + 1] = temp;
    selectedBeadIndex++;
    createBeads();
    updateBraceletDisplay();
  }
}

// Add event listeners for undo/redo buttons
const undoButton = document.querySelector(
  ".fa-rotate-left.canvas-icon"
).parentElement;
const redoButton = document.querySelector(
  ".fa-rotate-right.canvas-icon"
).parentElement;

if (undoButton) {
  undoButton.addEventListener("click", () => {
    try {
      undoAction();
    } catch (error) {
      console.error("Error in undo operation:", error);
    }
  });
}

if (redoButton) {
  redoButton.addEventListener("click", () => {
    try {
      redoAction();
    } catch (error) {
      console.error("Error in redo operation:", error);
    }
  });
}

document.addEventListener("keydown", (event) => {
  const isCtrlOrCmd = event.ctrlKey || event.metaKey;

  if (isCtrlOrCmd && event.key.toLowerCase() === "z" && !event.shiftKey) {
    // Ctrl + Z (undo)
    event.preventDefault();
    try {
      undoAction();
    } catch (error) {
      console.error("Error in undo operation (keyboard):", error);
    }
  } else if (isCtrlOrCmd && event.key.toLowerCase() === "z" && event.shiftKey) {
    // Ctrl + Shift + Z (redo)
    event.preventDefault();
    try {
      redoAction();
    } catch (error) {
      console.error("Error in redo operation (keyboard):", error);
    }
  }
});

// Initialize history with current state
saveToHistory();
updateFinalizeButtonState();
  

// Add event listeners for manipulation buttons
const deleteButton = document.querySelector(
  ".fa-trash-can.canvas-icon-red"
).parentElement;
const copyButton = document.querySelector(".fa-copy.canvas-icon").parentElement;
const beadMoveLeftButton = document.querySelector(
  ".fa-arrow-left.canvas-icon"
).parentElement;
const beadMoveRightButton = document.querySelector(
  ".fa-arrow-right.canvas-icon"
).parentElement;

// Add event listeners with error checking
if (deleteButton) {
  deleteButton.addEventListener("click", () => {
    console.log("deleting")
    try {
      deleteSelectedBead();
    } catch (error) {
      console.error("Error in delete operation:", error);
    }
  });
}

if (copyButton) {
  copyButton.addEventListener("click", () => {
    try {
      copySelectedBead();
    } catch (error) {
      console.error("Error in copy operation:", error);
    }
  });
}

if (beadMoveLeftButton) {
  beadMoveLeftButton.addEventListener("click", () => {
    try {
      moveBeadLeft();
    } catch (error) {
      console.error("Error in move left operation:", error);
    }
  });
}

if (beadMoveRightButton) {
  beadMoveRightButton.addEventListener("click", () => {
    try {
      moveBeadRight();
    } catch (error) {
      console.error("Error in move right operation:", error);
    }
  });
}

// Initially hide manipulation buttons
const manipulationButtons = document.querySelector(
  ".bottom-right-button-container"
);

if (manipulationButtons) {
  manipulationButtons.style.display = "none";
}

// Function to resize torus
function resizeTorus(newRadius) {
  // Ensure minimum radius
  newRadius = Math.max(newRadius, 2);

  // Store the current color before removing the torus
  const currentColor = torus.material.color.clone();

  scene.remove(torus);

  const geometry = new THREE.TorusGeometry(
    newRadius,
    0.05, // tube radius
    16, // radial segments
    100 // tubular segments
  );

  const material = new THREE.MeshBasicMaterial({ color: currentColor });
  torus = new THREE.Mesh(geometry, material);
  scene.add(torus);

  // Update cord length
  cordLength = 2 * Math.PI * newRadius;
}

// Function to handle scissors button (trim excess cord)
function trimCord() {
  const beadCount = beads.length;
  if (beadCount === 0) return;

  // Check if current length is at least 10cm before allowing trim
  const currentRadius = torus.geometry.parameters.radius;
  const currentLength = 2 * Math.PI * currentRadius;
  console.log({ currentLength });
  if (window.cordCoveredLength < 10) {
    new Notify({
      status: "warning",
      title: "Cannot Cut",
      text: "The cord must be at least <b>10 cm</b> to use the cutting feature.",
      effect: "slide",
      speed: 300,
      customClass: "dark-warning",
      customIcon: '<i class="fas fa-exclamation-triangle"></i>',
      showIcon: true,
      showCloseButton: true,
      autoclose: true,
      autotimeout: 4000,
      gap: 16,
      distance: 20,
      type: "filled",
      position: "x-center top",
    });
    return;
  }

  // Gap configuration (same as in createBeads)
  const baseGap = 0.5;
  const sizeGapMap = {
    6: 0.375,
    8: 0.5,
    10: 0.625,
    12: 0.75,
    14: 0.875,
    16: 1.0,
    18: 1.125,
    20: 1.25,
  };

  function getBeadGap(currentSize, nextSize) {
    const avgSize = (currentSize + nextSize) / 2;
    const sizes = Object.keys(sizeGapMap)
      .map(Number)
      .sort((a, b) => a - b);
    let closestSize = sizes[0];

    for (let size of sizes) {
      if (Math.abs(size - avgSize) < Math.abs(closestSize - avgSize)) {
        closestSize = size;
      }
    }

    return sizeGapMap[closestSize] || baseGap;
  }

  // Calculate total required arc length based on actual bead sizes
  let totalRequiredLength = 0;

  for (let i = 0; i < beadCount; i++) {
    const bead = beads[i];
    const beadSize = bead.size || 10;
    const visualRadius = beadSize / 2 / 10;

    // Add this bead's diameter
    totalRequiredLength += visualRadius * 2;

    // Add gap after this bead (except for the last bead)
    if (i < beadCount - 1) {
      const nextBead = beads[i + 1];
      const nextBeadSize = nextBead.size || 10;
      const gap = getBeadGap(beadSize, nextBeadSize);
      totalRequiredLength += gap;
    }
  }

  // Add extra end gaps to prevent first/last bead overlap
  const endGapLength = baseGap * 2;
  totalRequiredLength += endGapLength;

  // Ensure we don't go below minimum cord length of 10cm after trimming
  const MIN_TRIM_LENGTH = 10.0;
  const finalLength = Math.max(totalRequiredLength, MIN_TRIM_LENGTH);

  // Calculate new radius from circumference (C = 2πr)
  const newRadius = finalLength / (2 * Math.PI);

  // Only resize if current radius is larger than needed
  if (currentRadius > newRadius) {
    console.log(
      `Trimming cord from radius ${currentRadius.toFixed(
        2
      )} to ${newRadius.toFixed(2)}`
    );
    resizeTorus(newRadius);
    createBeads();
  } else {
    console.log("Cord is already at minimum required length");
  }
  updateBraceletDisplay();
}

// Function to toggle compression with size-aware gaps
function toggleCompression() {
  console.log("Toggle compression clicked");
  console.log("Previous state:", isCompressed);

  isCompressed = !isCompressed;
  console.log("New state:", isCompressed);

  const beadCount = beads.length;
  if (beadCount === 0) {
    console.log("No beads to compress/expand");
    return;
  }

  // Get current torus radius and circumference
  const currentRadius = torus.geometry.parameters.radius;
  const circumference = 2 * Math.PI * currentRadius;
  console.log(
    "Current radius:",
    currentRadius,
    "Circumference:",
    circumference
  );

  if (isCompressed) {
    console.log("Compressing beads to default size-based spacing");
    // Reset to size-based gaps - this will be handled by createBeads()
    createBeads();
  } else {
    console.log("Expanding beads with proportional size-aware gaps");

    // Calculate total space occupied by beads themselves
    let totalBeadSpace = 0;
    for (let i = 0; i < beadCount; i++) {
      const bead = beads[i];
      const beadSize = bead.size || 10;
      const visualRadius = beadSize / 2 / 10;
      totalBeadSpace += visualRadius * 2;
    }

    // Calculate base gaps using the same logic as createBeads
    const baseGap = 0.5;
    const sizeGapMap = {
      6: 0.375,
      8: 0.5,
      10: 0.625,
      12: 0.75,
      14: 0.875,
      16: 1.0,
      18: 1.125,
      20: 1.25,
    };

    function getBeadGap(currentSize, nextSize) {
      const avgSize = (currentSize + nextSize) / 2;
      const sizes = Object.keys(sizeGapMap)
        .map(Number)
        .sort((a, b) => a - b);
      let closestSize = sizes[0];

      for (let size of sizes) {
        if (Math.abs(size - avgSize) < Math.abs(closestSize - avgSize)) {
          closestSize = size;
        }
      }

      return sizeGapMap[closestSize] || baseGap;
    }

    // Calculate total base gap space using size-aware gaps
    let totalBaseGapSpace = 0;
    for (let i = 0; i < beadCount - 1; i++) {
      const currentBead = beads[i];
      const nextBead = beads[i + 1];
      const currentSize = currentBead.size || 10;
      const nextSize = nextBead.size || 10;
      totalBaseGapSpace += getBeadGap(currentSize, nextSize);
    }

    // Calculate available space for expansion
    const endGapSpace = baseGap * 2; // Reserve space at start/end
    const totalUsedSpace = totalBeadSpace + totalBaseGapSpace + endGapSpace;
    const availableSpace = circumference - totalUsedSpace;

    if (availableSpace > 0 && totalBaseGapSpace > 0) {
      // Calculate expansion multiplier
      const expansionMultiplier =
        (totalBaseGapSpace + availableSpace) / totalBaseGapSpace;
      console.log("Gap expansion multiplier:", expansionMultiplier);

      // Create beads with proportionally expanded gaps
      createBeadsWithProportionalGaps(expansionMultiplier);
    } else {
      console.log("Cannot expand - not enough space or insufficient gaps");
      createBeads(); // Fall back to normal spacing
    }
  }

  // Update compress button icon
  const compressIcon = document.querySelector(
    ".fa-down-left-and-up-right-to-center.canvas-icon, .fa-up-right-and-down-left-from-center.canvas-icon"
  );
  if (compressIcon) {
    compressIcon.classList.remove(
      "fa-down-left-and-up-right-to-center",
      "fa-up-right-and-down-left-from-center"
    );
    compressIcon.classList.add(
      isCompressed
        ? "fa-down-left-and-up-right-to-center"
        : "fa-up-right-and-down-left-from-center"
    );
    console.log(
      "Updated button icon to:",
      isCompressed ? "compress" : "expand"
    );
  } else {
    console.log("Could not find button icon");
  }
  updateBraceletDisplay();
}

// Helper function to create beads with proportionally expanded gaps (for expansion mode)
async function createBeadsWithProportionalGaps(expansionMultiplier) {
  const beadGroup = new THREE.Group();
  const beadCount = beads.length;
  if (beadCount === 0) return;

  // Gap configuration (same as createBeads)
  const baseGap = 0.5;
  const sizeGapMap = {
    6: 0.375,
    8: 0.5,
    10: 0.625,
    12: 0.75,
    14: 0.875,
    16: 1.0,
    18: 1.125,
    20: 1.25,
  };

  function getBeadGap(currentSize, nextSize) {
    const avgSize = (currentSize + nextSize) / 2;
    const sizes = Object.keys(sizeGapMap)
      .map(Number)
      .sort((a, b) => a - b);
    let closestSize = sizes[0];

    for (let size of sizes) {
      if (Math.abs(size - avgSize) < Math.abs(closestSize - avgSize)) {
        closestSize = size;
      }
    }

    const baseGapValue = sizeGapMap[closestSize] || baseGap;
    // Apply expansion multiplier to maintain proportional relationships
    return baseGapValue * expansionMultiplier;
  }

  // Calculate total arc length with expanded proportional gaps
  let totalArcLength = 0;

  for (let i = 0; i < beadCount; i++) {
    const bead = beads[i];
    const beadSize = bead.size || 10;
    const visualRadius = beadSize / 2 / 10;

    totalArcLength += visualRadius * 2;

    if (i < beadCount - 1) {
      const nextBead = beads[i + 1];
      const nextBeadSize = nextBead.size || 10;
      const expandedGap = getBeadGap(beadSize, nextBeadSize);
      totalArcLength += expandedGap;
    }
  }

  // Position calculation
  const currentRadius = torus.geometry.parameters.radius;
  const initialOffset = 1;
  let baseAngle = -Math.PI / 2 + initialOffset;

  const totalAngle = totalArcLength / currentRadius;
  const startAngle = baseAngle - totalAngle / 2;

  const beadAngles = [];
  let currentArcPosition = 0;

  for (let i = 0; i < beadCount; i++) {
    const bead = beads[i];
    const beadSize = bead.size || 10;
    const visualRadius = beadSize / 2 / 10;

    const beadCenterArc = currentArcPosition + visualRadius;
    beadAngles[i] = startAngle + beadCenterArc / currentRadius;

    currentArcPosition += visualRadius * 2;
    if (i < beadCount - 1) {
      const nextBead = beads[i + 1];
      const nextBeadSize = nextBead.size || 10;
      const expandedGap = getBeadGap(beadSize, nextBeadSize);
      currentArcPosition += expandedGap;
    }
  }

  const modelPromises = beads.map(async (bead, index) => {
    const model = await loadBeadModel(bead.id);
    const desiredDiameter = bead.size ? bead.size / 10 : BEAD_SIZE;
    const scale = desiredDiameter / BEAD_SIZE;

    const angle = beadAngles[index];

    const x = 0;
    const y = currentRadius * Math.cos(angle);
    const z = currentRadius * Math.sin(angle);

    model.position.set(x, y, z);
    model.lookAt(0, 0, 0);
    model.rotateY(Math.PI / 2);

    model.scale.set(scale, scale, scale);
    model.userData = { beadIndex: index };

    return model;
  });

  try {
    const loadedModels = await Promise.all(modelPromises);
    loadedModels.forEach((model) => beadGroup.add(model));
  } catch (error) {
    console.error("Error loading bead models:", error);
  }

  // Replace existing bead group
  if (torus.children.length > 0) {
    torus.remove(torus.children[0]);
  }
  beadGroup.rotateY(Math.PI / 2);
  torus.add(beadGroup);

  // Restore selection if needed
  if (selectedBeadIndex !== -1) {
    const newSelectedModel = beadGroup.children[selectedBeadIndex];
    if (newSelectedModel) {
      selectBead(newSelectedModel);
    }
  }
}
// Update event listeners
console.log("Setting up event listeners");
const scissorsButton = document.querySelector(
  ".fa-scissors.canvas-icon"
).parentElement;

console.log(scissorsButton);

if (scissorsButton) {
  console.log("Scissors button listener added");
  scissorsButton.addEventListener("click", trimCord);
} else {
  console.log("Could not find scissors button");
}

const compressButton = document.querySelector(
  ".fa-down-left-and-up-right-to-center.canvas-icon"
).parentElement;
if (compressButton) {
  compressButton.addEventListener("click", toggleCompression);
  console.log("Compress button listener added");
} else {
  console.log("Could not find compress button");
}

// Function to set cord color
function setCordColor(color) {
  if (torus) {
    // If color is a THREE.Color, use it directly
    if (color instanceof THREE.Color) {
      torus.material.color = color;
    }
    // If color is a string (hex or rgb), create new THREE.Color
    else {
      torus.material.color.set(color);
    }
  }
}

// Add color picker functionality
const colorPickerButton = document.querySelector(
  ".fa-bezier-curve.canvas-icon"
).parentElement;
const colorPickerContainer = document.getElementById("colorPickerContainer");
const colorOptions = document.querySelectorAll(".color-option");

if (colorPickerButton) {
  colorPickerButton.addEventListener("click", (e) => {
    e.stopPropagation();
    // Position the color picker above the button
    const buttonRect = colorPickerButton.getBoundingClientRect();
    colorPickerContainer.style.left = `${buttonRect.left}px`;
    colorPickerContainer.style.top = `${buttonRect.top}px`; // Position at button top
    colorPickerContainer.style.display = "block";
  }); // Function to handle scissors button (trim excess cord)
  function trimCord() {
    const beadCount = beads.length;
    if (beadCount === 0) return;

    // Gap configuration (same as in createBeads)
    const baseGap = 0.5;
    const sizeGapMap = {
      6: 0.375,
      8: 0.5,
      10: 0.625,
      12: 0.75,
      14: 0.875,
      16: 1.0,
      18: 1.125,
      20: 1.25,
    };

    function getBeadGap(currentSize, nextSize) {
      const avgSize = (currentSize + nextSize) / 2;
      const sizes = Object.keys(sizeGapMap)
        .map(Number)
        .sort((a, b) => a - b);
      let closestSize = sizes[0];

      for (let size of sizes) {
        if (Math.abs(size - avgSize) < Math.abs(closestSize - avgSize)) {
          closestSize = size;
        }
      }

      return sizeGapMap[closestSize] || baseGap;
    }

    // Calculate total required arc length based on actual bead sizes
    let totalRequiredLength = 0;

    for (let i = 0; i < beadCount; i++) {
      const bead = beads[i];
      const beadSize = bead.size || 10;
      const visualRadius = beadSize / 2 / 10;

      // Add this bead's diameter
      totalRequiredLength += visualRadius * 2;

      // Add gap after this bead (except for the last bead)
      if (i < beadCount - 1) {
        const nextBead = beads[i + 1];
        const nextBeadSize = nextBead.size || 10;
        const gap = getBeadGap(beadSize, nextBeadSize);
        totalRequiredLength += gap;
      }
    }

    // Add extra end gaps to prevent first/last bead overlap
    const endGapLength = baseGap * 2;
    totalRequiredLength += endGapLength;

    // Ensure we don't go below minimum cord length
    const MIN_CORD_LENGTH = 5.0; // Adjust this value as needed
    const finalLength = Math.max(totalRequiredLength, MIN_CORD_LENGTH);

    // Calculate new radius from circumference (C = 2πr)
    const newRadius = finalLength / (2 * Math.PI);

    // Only resize if current radius is larger than needed
    const currentRadius = torus.geometry.parameters.radius;
    if (currentRadius > newRadius) {
      console.log(
        `Trimming cord from radius ${currentRadius.toFixed(
          2
        )} to ${newRadius.toFixed(2)}`
      );
      resizeTorus(newRadius);
      createBeads();
    } else {
      console.log("Cord is already at minimum required length");
    }
  }

  // Function to toggle compression with size-aware gaps
  function toggleCompression() {
    console.log("Toggle compression clicked");
    console.log("Previous state:", isCompressed);

    isCompressed = !isCompressed;
    console.log("New state:", isCompressed);

    const beadCount = beads.length;
    if (beadCount === 0) {
      console.log("No beads to compress/expand");
      return;
    }

    // Get current torus radius and circumference
    const currentRadius = torus.geometry.parameters.radius;
    const circumference = 2 * Math.PI * currentRadius;
    console.log(
      "Current radius:",
      currentRadius,
      "Circumference:",
      circumference
    );

    if (isCompressed) {
      console.log("Compressing beads to default size-based spacing");
      // Reset to size-based gaps - this will be handled by createBeads()
      createBeads();
    } else {
      console.log("Expanding beads with proportional size-aware gaps");

      // Calculate total space occupied by beads themselves
      let totalBeadSpace = 0;
      for (let i = 0; i < beadCount; i++) {
        const bead = beads[i];
        const beadSize = bead.size || 10;
        const visualRadius = beadSize / 2 / 10;
        totalBeadSpace += visualRadius * 2;
      }

      // Calculate base gaps using the same logic as createBeads
      const baseGap = 0.5;
      const sizeGapMap = {
        6: 0.375,
        8: 0.5,
        10: 0.625,
        12: 0.75,
        14: 0.875,
        16: 1.0,
        18: 1.125,
        20: 1.25,
      };

      function getBeadGap(currentSize, nextSize) {
        const avgSize = (currentSize + nextSize) / 2;
        const sizes = Object.keys(sizeGapMap)
          .map(Number)
          .sort((a, b) => a - b);
        let closestSize = sizes[0];

        for (let size of sizes) {
          if (Math.abs(size - avgSize) < Math.abs(closestSize - avgSize)) {
            closestSize = size;
          }
        }

        return sizeGapMap[closestSize] || baseGap;
      }

      // Calculate total base gap space using size-aware gaps
      let totalBaseGapSpace = 0;
      for (let i = 0; i < beadCount - 1; i++) {
        const currentBead = beads[i];
        const nextBead = beads[i + 1];
        const currentSize = currentBead.size || 10;
        const nextSize = nextBead.size || 10;
        totalBaseGapSpace += getBeadGap(currentSize, nextSize);
      }

      // Calculate available space for expansion
      const endGapSpace = baseGap * 2; // Reserve space at start/end
      const totalUsedSpace = totalBeadSpace + totalBaseGapSpace + endGapSpace;
      const availableSpace = circumference - totalUsedSpace;

      if (availableSpace > 0 && totalBaseGapSpace > 0) {
        // Calculate expansion multiplier
        const expansionMultiplier =
          (totalBaseGapSpace + availableSpace) / totalBaseGapSpace;
        console.log("Gap expansion multiplier:", expansionMultiplier);

        // Create beads with proportionally expanded gaps
        createBeadsWithProportionalGaps(expansionMultiplier);
      } else {
        console.log("Cannot expand - not enough space or insufficient gaps");
        createBeads(); // Fall back to normal spacing
      }
    }

    // Update compress button icon
    const compressIcon = document.querySelector(
      ".fa-down-left-and-up-right-to-center.canvas-icon, .fa-up-right-and-down-left-from-center.canvas-icon"
    );
    if (compressIcon) {
      compressIcon.classList.remove(
        "fa-down-left-and-up-right-to-center",
        "fa-up-right-and-down-left-from-center"
      );
      compressIcon.classList.add(
        isCompressed
          ? "fa-down-left-and-up-right-to-center"
          : "fa-up-right-and-down-left-from-center"
      );
      console.log(
        "Updated button icon to:",
        isCompressed ? "compress" : "expand"
      );
    } else {
      console.log("Could not find button icon");
    }
  }

  // Helper function to create beads with proportionally expanded gaps (for expansion mode)
  async function createBeadsWithProportionalGaps(expansionMultiplier) {
    const beadGroup = new THREE.Group();
    const beadCount = beads.length;
    if (beadCount === 0) return;

    // Gap configuration (same as createBeads)
    const baseGap = 0.5;
    const sizeGapMap = {
      6: 0.375,
      8: 0.5,
      10: 0.625,
      12: 0.75,
      14: 0.875,
      16: 1.0,
      18: 1.125,
      20: 1.25,
    };

    function getBeadGap(currentSize, nextSize) {
      const avgSize = (currentSize + nextSize) / 2;
      const sizes = Object.keys(sizeGapMap)
        .map(Number)
        .sort((a, b) => a - b);
      let closestSize = sizes[0];

      for (let size of sizes) {
        if (Math.abs(size - avgSize) < Math.abs(closestSize - avgSize)) {
          closestSize = size;
        }
      }

      const baseGapValue = sizeGapMap[closestSize] || baseGap;
      // Apply expansion multiplier to maintain proportional relationships
      return baseGapValue * expansionMultiplier;
    }

    // Calculate total arc length with expanded proportional gaps
    let totalArcLength = 0;

    for (let i = 0; i < beadCount; i++) {
      const bead = beads[i];
      const beadSize = bead.size || 10;
      const visualRadius = beadSize / 2 / 10;

      totalArcLength += visualRadius * 2;

      if (i < beadCount - 1) {
        const nextBead = beads[i + 1];
        const nextBeadSize = nextBead.size || 10;
        const expandedGap = getBeadGap(beadSize, nextBeadSize);
        totalArcLength += expandedGap;
      }
    }

    // Position calculation
    const currentRadius = torus.geometry.parameters.radius;
    const initialOffset = 1;
    let baseAngle = -Math.PI / 2 + initialOffset;

    const totalAngle = totalArcLength / currentRadius;
    const startAngle = baseAngle - totalAngle / 2;

    const beadAngles = [];
    let currentArcPosition = 0;

    for (let i = 0; i < beadCount; i++) {
      const bead = beads[i];
      const beadSize = bead.size || 10;
      const visualRadius = beadSize / 2 / 10;

      const beadCenterArc = currentArcPosition + visualRadius;
      beadAngles[i] = startAngle + beadCenterArc / currentRadius;

      currentArcPosition += visualRadius * 2;
      if (i < beadCount - 1) {
        const nextBead = beads[i + 1];
        const nextBeadSize = nextBead.size || 10;
        const expandedGap = getBeadGap(beadSize, nextBeadSize);
        currentArcPosition += expandedGap;
      }
    }

    const modelPromises = beads.map(async (bead, index) => {
      const model = await loadBeadModel(bead.id);
      const desiredDiameter = bead.size ? bead.size / 10 : BEAD_SIZE;
      const scale = desiredDiameter / BEAD_SIZE;

      const angle = beadAngles[index];

      const x = 0;
      const y = currentRadius * Math.cos(angle);
      const z = currentRadius * Math.sin(angle);

      model.position.set(x, y, z);
      model.lookAt(0, 0, 0);
      model.rotateY(Math.PI / 2);

      model.scale.set(scale, scale, scale);
      model.userData = { beadIndex: index };

      return model;
    });

    try {
      const loadedModels = await Promise.all(modelPromises);
      loadedModels.forEach((model) => beadGroup.add(model));
    } catch (error) {
      console.error("Error loading bead models:", error);
    }

    // Replace existing bead group
    if (torus.children.length > 0) {
      torus.remove(torus.children[0]);
    }
    beadGroup.rotateY(Math.PI / 2);
    torus.add(beadGroup);

    // Restore selection if needed
    if (selectedBeadIndex !== -1) {
      const newSelectedModel = beadGroup.children[selectedBeadIndex];
      if (newSelectedModel) {
        selectBead(newSelectedModel);
      }
    }
  }
}

// Add click handlers for color options
colorOptions.forEach((option) => {
  option.addEventListener("click", (e) => {
    e.stopPropagation();
    const color = e.target.dataset.color;
    setCordColor(color);

    // Update selected state
    colorOptions.forEach((opt) => opt.classList.remove("selected"));
    e.target.classList.add("selected");

    // Hide the color picker
    colorPickerContainer.style.display = "none";
  });
});

// Close color picker when clicking outside
document.addEventListener("click", () => {
  if (colorPickerContainer) {
    colorPickerContainer.style.display = "none";
  }
});

// Prevent color picker from closing when clicking inside it
colorPickerContainer.addEventListener("click", (e) => {
  e.stopPropagation();
});

// Update OrbitControls event listener
controls.addEventListener("start", () => {
  // Stop any ongoing animations when user starts manual control
  if (currentMovementAnimation) {
    currentMovementAnimation.kill();
  }
  if (zoomAnimationFrameId) {
    cancelAnimationFrame(zoomAnimationFrameId);
    zoomAnimationFrameId = null;
  }
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  if (beadMovementFrameId) {
    cancelAnimationFrame(beadMovementFrameId);
    beadMovementFrameId = null;
  }

  // Reset all button states
  isUpPressed = false;
  isDownPressed = false;
  isLeftPressed = false;
  isRightPressed = false;
  isZoomInPressed = false;
  isZoomOutPressed = false;
});

// Add click handling to the scene
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

canvas.addEventListener("click", (event) => {
  // Calculate mouse position in normalized device coordinates
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  // Update the picking ray with the camera and mouse position
  raycaster.setFromCamera(mouse, camera);

  // Calculate objects intersecting the picking ray
  const intersects = raycaster.intersectObjects(scene.children, true);

  if (intersects.length > 0) {
    // Find the first intersected bead model
    const intersectedBead = intersects[0].object.parent;
    if (
      intersectedBead &&
      intersectedBead.userData &&
      typeof intersectedBead.userData.beadIndex !== "undefined"
    ) {
      selectBead(intersectedBead);
    } else {
      deselectBead();
    }
  } else {
    deselectBead();
  }
});

// Start the animation loop
animate();
// Fixed createBeads function with size-based gap calculation

function updateBraceletDisplay() {
  const braceletSizeDisplay = document.getElementById("braceletSizeDisplay");
  const braceletDefaultSize = document.getElementById("braceletDefaultSize");
  const beadCountDisplay = document.getElementById("beadCountDisplay");
  const trimButton = document.querySelector("#trim-button");

  // Ensure global variables exist
  const currentBeads = Array.isArray(beads) ? beads : [];
  const currentCordLength = typeof cordLength === "number" ? cordLength : 17; // default 17 cm
  const currentSelectedLength =
    typeof selectedLength === "number" ? selectedLength : currentCordLength;

  // Initialize covered length
  let coveredLength = 0;
  const beadCount = currentBeads.length;

  if (beadCount > 0) {
    // Gap configuration
    const baseGap = 0.5;
    const sizeGapMap = {
      6: 0.375,
      8: 0.5,
      10: 0.625,
      12: 0.75,
      14: 0.875,
      16: 1.0,
      18: 1.125,
      20: 1.25,
    };

    function getBeadGap(currentSize, nextSize) {
      const avgSize = (currentSize + nextSize) / 2;
      const sizes = Object.keys(sizeGapMap).map(Number).sort((a, b) => a - b);
      let closestSize = sizes[0];

      for (let size of sizes) {
        if (Math.abs(size - avgSize) < Math.abs(closestSize - avgSize)) {
          closestSize = size;
        }
      }

      return sizeGapMap[closestSize] || baseGap;
    }

    // Calculate total covered length
    for (let i = 0; i < beadCount; i++) {
      const bead = currentBeads[i];
      const beadSize = bead?.size || 10; // Default size is 10mm
      const visualRadius = beadSize / 20; // Convert mm to cm (beadSize / 2 / 10)

      coveredLength += visualRadius * 2; // bead diameter

      if (i < beadCount - 1) {
        const nextBead = currentBeads[i + 1];
        const nextBeadSize = nextBead?.size || 10;
        coveredLength += getBeadGap(beadSize, nextBeadSize);
      }
    }

    // Add end gaps
    coveredLength += 0.5 * 2; // baseGap * 2

    // Cap to cord length
    coveredLength = Math.min(coveredLength, currentCordLength);
  }

  // Update global variable
  window.cordCoveredLength = coveredLength;

  // Enable/disable trim button
  if (trimButton) {
    if (coveredLength < 10) {
      trimButton.classList.add("disabled");
    } else {
      trimButton.classList.remove("disabled");
    }
  }

  // Update displays safely
  if (braceletSizeDisplay) {
    braceletSizeDisplay.textContent = `${coveredLength.toFixed(
      1
    )} cm / ${currentSelectedLength.toFixed(1)} cm`;
  }

  if (braceletDefaultSize) {
    braceletDefaultSize.textContent = `${currentSelectedLength.toFixed(1)} cm`;
  }

  if (beadCountDisplay) {
    beadCountDisplay.textContent = beadCount.toString();
  }
}


window.updateBraceletDisplays = updateBraceletDisplay;

async function createBeads() {
  // Remove existing bead group if present
  if (torus.children.length > 0) {
    torus.remove(torus.children[0]);
  }

  const beadGroup = new THREE.Group();
  const beadCount = beads.length;

  if (beadCount === 0) {
    // Explicitly add empty bead group to torus
    torus.add(beadGroup);
    console.log("No beads, created empty bead group");
    return;
  }

  // Counter to track toggleCompression calls
  let toggleCompressionCallCount = 0;
  const maxToggleCalls = 2;

  // Gap configuration based on bead sizes (in mm)
  const baseGap = 0.5;
  const sizeGapMap = {
    6: 0.4,
    8: 0.54,
    10: 0.7,
    12: 0.875,
    14: 1.0,
    16: 1.15,
    18: 1.3,
    20: 1.4,
  };

  const sizeBufferMap = {
    6: 0.4,
    8: 0.5,
    10: 0.6,
    12: 0.8,
    14: 1.0,
    16: 1.2,
    18: 1.3,
    20: 1.35,
  };

  function getBeadGap(currentSize, nextSize) {
    const avgSize = (currentSize + nextSize) / 2;
    const sizeDifference = Math.abs(currentSize - nextSize);
    const sizes = Object.keys(sizeGapMap)
      .map(Number)
      .sort((a, b) => a - b);
    let closestSize = sizes[0];

    for (let size of sizes) {
      if (Math.abs(size - avgSize) < Math.abs(closestSize - avgSize)) {
        closestSize = size;
      }
    }

    let gap = sizeGapMap[closestSize] || baseGap;
    const adjustmentFactor = 0.0000000000000001;
    gap += sizeDifference * adjustmentFactor;
    return gap;
  }

  // Calculate maximum bead size for dynamic buffer
  const maxBeadSize = Math.max(...beads.map((bead) => bead.size || 10));
  const buffer = sizeBufferMap[maxBeadSize] || 0.5;

  // Calculate total required arc length
  let totalArcLength = 0;
  for (let i = 0; i < beadCount; i++) {
    const bead = beads[i];
    const beadSize = bead.size || 10;
    const visualRadius = beadSize / 2 / 10;

    totalArcLength += visualRadius * 2;

    if (i < beadCount - 1) {
      const nextBead = beads[i + 1];
      const nextBeadSize = nextBead.size || 10;
      const gap = getBeadGap(beadSize, nextBeadSize);
      totalArcLength += gap;
    }
  }

  // Increase torus radius if needed
  let currentRadius = torus.geometry.parameters.radius;
  let currentCircumference = 2 * Math.PI * currentRadius;
  const requiredCircumference = totalArcLength;
  const adjustedRequiredCircumference = requiredCircumference + buffer;

  let shouldCallToggleCompression = false;
  if (adjustedRequiredCircumference > currentCircumference) {
    const beadSizes = beads.map((bead) => bead.size || 10);
    const hasDifferentSizes = new Set(beadSizes).size > 1;
    if (hasDifferentSizes) {
      shouldCallToggleCompression = true;
    }

    const newRadius = Math.max(adjustedRequiredCircumference / (2 * Math.PI));
    resizeTorus(newRadius);
    currentRadius = newRadius;
    currentCircumference = 2 * Math.PI * currentRadius;
  }

  // Calculate positions for each bead
  currentRadius = torus.geometry.parameters.radius;
  const initialOffset = 1;
  let baseAngle = -Math.PI / 2 + initialOffset;

  const totalAngle = totalArcLength / currentRadius;
  const startAngle = baseAngle - totalAngle / 2;

  const beadAngles = [];
  let currentArcPosition = 0;

  for (let i = 0; i < beadCount; i++) {
    const bead = beads[i];
    const beadSize = bead.size || 10;
    const visualRadius = beadSize / 2 / 10;

    const beadCenterArc = currentArcPosition + visualRadius;
    beadAngles[i] = startAngle + beadCenterArc / currentRadius;

    currentArcPosition += visualRadius * 2;
    if (i < beadCount - 1) {
      const nextBead = beads[i + 1];
      const nextBeadSize = nextBead.size || 10;
      const gap = getBeadGap(beadSize, nextBeadSize);
      currentArcPosition += gap;
    }
  }

  const modelPromises = beads.map(async (bead, index) => {
    const model = await loadBeadModel(bead.id);
    const desiredDiameter = bead.size ? bead.size / 10 : BEAD_SIZE;
    const scale = desiredDiameter / BEAD_SIZE;

    const angle = beadAngles[index];

    const x = 0;
    const y = currentRadius * Math.cos(angle);
    const z = currentRadius * Math.sin(angle);

    model.position.set(x, y, z);
    model.lookAt(0, 0, 0);
    model.rotateY(Math.PI / 2);

    model.scale.set(scale, scale, scale);
    model.userData = { beadIndex: index };

    return model;
  });

  try {
    const loadedModels = await Promise.all(modelPromises);
    loadedModels.forEach((model) => beadGroup.add(model));
  } catch (error) {
    console.error("Error loading bead models:", error);
  }

  // Add bead group to torus
  beadGroup.rotateY(Math.PI / 2);
  torus.add(beadGroup);
  console.log({ torus: torus, beadCount: beadGroup.children.length });

  // Restore selection if needed
  if (selectedBeadIndex !== -1 && beadGroup.children[selectedBeadIndex]) {
    selectBead(beadGroup.children[selectedBeadIndex]);
  }

  // Call toggleCompression if needed
  if (
    shouldCallToggleCompression &&
    toggleCompressionCallCount < maxToggleCalls
  ) {
    toggleCompression();
    toggleCompressionCallCount++;
    console.log(
      `toggleCompression called (${toggleCompressionCallCount}/${maxToggleCalls})`
    );
  }
}

// Fixed updateBeadPositions function with size-based gaps
function updateBeadPositions(rotationAngle) {
  if (!torus || !torus.children[0]) return;

  const beadGroup = torus.children[0];
  const currentRadius = torus.geometry.parameters.radius;
  const beadCount = beadGroup.children.length;

  if (beadCount === 0) return;

  const initialOffset = 1;

  // Gap configuration (same as createBeads) - 2.5x for better spacing
  const baseGap = 0.5;
  const sizeGapMap = {
    6: 0.375,
    8: 0.5,
    10: 0.625,
    12: 0.75,
    14: 0.875,
    16: 1.0,
    18: 1.125,
    20: 1.25,
  };

  function getBeadGap(currentSize, nextSize) {
    const avgSize = (currentSize + nextSize) / 2;
    const sizes = Object.keys(sizeGapMap)
      .map(Number)
      .sort((a, b) => a - b);
    let closestSize = sizes[0];

    for (let size of sizes) {
      if (Math.abs(size - avgSize) < Math.abs(closestSize - avgSize)) {
        closestSize = size;
      }
    }

    return sizeGapMap[closestSize] || baseGap;
  }

  // Calculate total arc length (same logic as createBeads)
  let totalArcLength = 0;
  for (let i = 0; i < beadCount; i++) {
    const bead = beads[i];
    const beadSize = bead.size || 10;
    const visualRadius = beadSize / 2 / 10;

    totalArcLength += visualRadius * 2;

    if (i < beadCount - 1) {
      const nextBead = beads[i + 1];
      const nextBeadSize = nextBead.size || 10;
      const gap = getBeadGap(beadSize, nextBeadSize);
      totalArcLength += gap;
    }
  }

  // Calculate starting position with rotation
  let baseAngle = -Math.PI / 2 + initialOffset + rotationAngle;
  const totalAngle = totalArcLength / currentRadius;
  const startAngle = baseAngle - totalAngle / 2;

  // Calculate each bead's position
  let currentArcPosition = 0;

  beadGroup.children.forEach((beadModel, index) => {
    const bead = beads[index];
    const beadSize = bead.size || 10;
    const visualRadius = beadSize / 2 / 10;

    // Position bead center
    const beadCenterArc = currentArcPosition + visualRadius;
    const angle = startAngle + beadCenterArc / currentRadius;

    // Calculate new position
    const x = 0;
    const y = currentRadius * Math.cos(angle);
    const z = currentRadius * Math.sin(angle);

    // Update position
    beadModel.position.set(x, y, z);

    // Update orientation
    beadModel.lookAt(0, 0, 0);
    beadModel.rotateY(Math.PI / 2);

    // Move to next position
    currentArcPosition += visualRadius * 2;

    if (index < beadCount - 1) {
      const nextBead = beads[index + 1];
      const nextBeadSize = nextBead.size || 10;
      const gap = getBeadGap(beadSize, nextBeadSize);
      currentArcPosition += gap;
    }

    // Update selection mesh if needed
    if (selectedBead === beadModel && selectionMesh) {
      selectionMesh.position.copy(beadModel.position);
      selectionMesh.rotation.copy(beadModel.rotation);
    }
  });
}

// Function to handle continuous torus rotation
function handleContinuousRotation() {
  if (!torus || !torus.children[0]) return;

  if (isRotatingLeft || isRotatingRight) {
    // Calculate rotation direction
    const direction = isRotatingLeft ? -1 : 1;

    // Update rotation angle
    torusRotationAngle += direction * ROTATION_SPEED;

    // Update bead positions
    updateBeadPositions(torusRotationAngle);
  }
}

// Function to start continuous rotation
function startContinuousRotation() {
  if (!rotationAnimationFrameId) {
    function animate() {
      handleContinuousRotation();
      rotationAnimationFrameId = requestAnimationFrame(animate);
    }
    animate();
  }
}

// Function to stop continuous rotation
function stopContinuousRotation() {
  if (rotationAnimationFrameId) {
    cancelAnimationFrame(rotationAnimationFrameId);
    rotationAnimationFrameId = null;
  }
}

// Update event listeners for rotation buttons
if (moveLeftButton) {
  moveLeftButton.addEventListener("mousedown", () => {
    isRotatingLeft = true;
    startContinuousRotation();
  });
  moveLeftButton.addEventListener("mouseup", () => {
    isRotatingLeft = false;
    if (!isRotatingRight) {
      stopContinuousRotation();
    }
  });
  moveLeftButton.addEventListener("mouseleave", () => {
    isRotatingLeft = false;
    if (!isRotatingRight) {
      stopContinuousRotation();
    }
  });
}

if (moveRightButton) {
  moveRightButton.addEventListener("mousedown", () => {
    isRotatingRight = true;
    startContinuousRotation();
  });
  moveRightButton.addEventListener("mouseup", () => {
    isRotatingRight = false;
    if (!isRotatingLeft) {
      stopContinuousRotation();
    }
  });
  moveRightButton.addEventListener("mouseleave", () => {
    isRotatingRight = false;
    if (!isRotatingLeft) {
      stopContinuousRotation();
    }
  });
}

// Update reset button to handle all resets
if (resetViewButton) {
  resetViewButton.addEventListener("click", () => {
    // Reset rotation angle
    torusRotationAngle = 0;

    // Reset bead positions with animation
    if (torus && torus.children[0]) {
      updateBeadPositions(0);
    }

    // Animate camera position
    gsap.to(camera.position, {
      x: INITIAL_CAMERA_POSITION.x,
      y: INITIAL_CAMERA_POSITION.y,
      z: INITIAL_CAMERA_POSITION.z,
      duration: 1,
      ease: "power2.inOut",
    });

    // Animate controls target
    gsap.to(controls.target, {
      x: INITIAL_CONTROLS_TARGET.x,
      y: INITIAL_CONTROLS_TARGET.y,
      z: INITIAL_CONTROLS_TARGET.z,
      duration: 1,
      ease: "power2.inOut",
      onUpdate: () => {
        controls.update();
      },
    });

    // Stop all ongoing animations
    if (currentMovementAnimation) currentMovementAnimation.kill();
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    if (zoomAnimationFrameId) cancelAnimationFrame(zoomAnimationFrameId);
    if (beadMovementFrameId) cancelAnimationFrame(beadMovementFrameId);
    if (rotationAnimationFrameId)
      cancelAnimationFrame(rotationAnimationFrameId);

    // Reset all states
    isUpPressed = false;
    isDownPressed = false;
    isLeftPressed = false;
    isRightPressed = false;
    isZoomInPressed = false;
    isZoomOutPressed = false;
    isMovingLeft = false;
    isMovingRight = false;
    isRotatingLeft = false;
    isRotatingRight = false;
  });
}

// Start the animation loop
animate();

// Function to set cord length
window.setCordLength = function (length) {
  // Store current color
  const currentColor = torus.material.color.clone();

  // Validate input length
  length = Math.max(MIN_CORD_LENGTH, Math.min(MAX_CORD_LENGTH, length));
  cordLength = length;
  selectedLength = length;

  // Calculate radius from circumference (C = 2πr)
  const radius = length / (2 * Math.PI);

  // Resize torus with new radius
  resizeTorus(radius);

  // Restore color
  setCordColor(currentColor);

  // If there are existing beads, recreate them with new spacing
  if (beads.length > 0) {
    createBeads();
  }

  updateBraceletDisplay();
};

// Validation function for custom length input
window.validateCustomLength = function (input) {
  const value = parseFloat(input.value);
  const validationMessage = document.getElementById("lengthValidationMessage");

  if (value < MIN_CORD_LENGTH) {
    validationMessage.textContent = `Minimum length is ${MIN_CORD_LENGTH}cm`;
    input.setCustomValidity(`Minimum length is ${MIN_CORD_LENGTH}cm`);
  } else if (value > MAX_CORD_LENGTH) {
    validationMessage.textContent = `Maximum length is ${MAX_CORD_LENGTH}cm`;
    input.setCustomValidity(`Maximum length is ${MAX_CORD_LENGTH}cm`);
  } else {
    validationMessage.textContent = "";
    input.setCustomValidity("");
    setCordLength(value);
  }
};

// Add bead function
window.addBead = async function (id) {
  const newBeadCount = beads.length + 1;

  // Get current cord length from torus circumference
  const currentRadius = torus.geometry.parameters.radius;
  const currentLength = 2 * Math.PI * currentRadius;

  if (!isCompressed) {
    // In expanded state, try to fit the new bead in current length
    const totalBeadSpace = newBeadCount * BEAD_SIZE;
    const availableSpace = currentLength - BEAD_SIZE * 2; // Leave room for end gap

    if (availableSpace >= totalBeadSpace) {
      saveToHistory(); // Save state before adding bead
      updateFinalizeButtonState();
      beads.push({ id: id });
      // Recalculate gaps to fit all beads
      const expandedGap =
        (availableSpace - totalBeadSpace) / (newBeadCount - 1);
      BEAD_GAP = expandedGap;
      await createBeads();
      return;
    }
  }

  // Normal (compressed) handling
  // Calculate space needed for new bead including default gaps
  const spaceNeeded = newBeadCount * BEAD_SIZE + (newBeadCount - 1) * 0.35; // Use default gap

  // Check if adding another bead would exceed the selected cord length
  if (spaceNeeded > cordLength) {
    // If we can expand the cord, do so up to the maximum
    if (cordLength < MAX_CORD_LENGTH) {
      // Calculate new required length
      const newLength = Math.min(spaceNeeded, MAX_CORD_LENGTH);
      cordLength = newLength;
    } else {
      alert("Maximum cord capacity reached. Cannot add more beads.");
      return;
    }
  }

  // Save state before adding bead
  saveToHistory();
  updateFinalizeButtonState();

  // Add the bead
  beads.push({ id: id });

  // Calculate new required radius
  const requiredRadius = calculateRequiredRadius(newBeadCount);

  // Resize torus if needed
  if (requiredRadius !== currentRadius) {
    resizeTorus(requiredRadius);
  }

  // Create beads after any necessary resizing
  await createBeads();
};

// Function to save current state to file
window.saveToFile = function () {
  const saveData = {
    beads: beads,
    cordLength: cordLength,
    cordColor: torus.material.color.getStyle(), // Save full color string instead of hex
    isCompressed: isCompressed,
  };

  const blob = new Blob([JSON.stringify(saveData, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "bracelet-design.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Function to load state from file
window.loadFromFile = async function (input) {
  const file = input.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    // Reset current state
    beads = data.beads || [];
    cordLength = data.cordLength || MIN_CORD_LENGTH;
    isCompressed = data.isCompressed !== undefined ? data.isCompressed : true;

    // First set the cord length
    window.setCordLength(cordLength);

    // Then update cord color after the torus has been recreated
    if (data.cordColor) {
      setCordColor(data.cordColor);
    }

    // Finally recreate beads
    await createBeads();
    updateBraceletDisplay();

    // Move UI to step 3 (bead selection)
    if (window.changeBeadSelectionContent) {
      window.changeBeadSelectionContent();
    }

    // Close the overlay
    toggleOverlay();
  } catch (error) {
    console.error("Error loading file:", error);
    alert(
      "Error loading file. Please make sure it is a valid bracelet design file."
    );
  }

  // Reset the input
  input.value = "";
};

// Function to start over
window.startOver = function () {
  // Reset all state variables
  beads = [];
  cordLength = MIN_CORD_LENGTH;
  isCompressed = true;
  BEAD_GAP = 0.35;
  torusRotationAngle = 0;

  // Reset cord color to default
  setCordColor("#bfbfbf");

  // Reset torus size
  resizeTorus(INITIAL_RADIUS);

  // Reset camera and controls
  camera.position.set(
    INITIAL_CAMERA_POSITION.x,
    INITIAL_CAMERA_POSITION.y,
    INITIAL_CAMERA_POSITION.z
  );
  controls.target.set(
    INITIAL_CONTROLS_TARGET.x,
    INITIAL_CONTROLS_TARGET.y,
    INITIAL_CONTROLS_TARGET.z
  );
  controls.update();

  // Deselect any selected bead
  deselectBead();

  // Clear history
  beadHistory = [];
  currentHistoryIndex = -1;
  saveToHistory();
  updateFinalizeButtonState();

  // Close the overlay
  toggleOverlay();

  // Hide any open sections
  const quickSelection = document.getElementById("quickSelection");
  if (quickSelection) {
    quickSelection.classList.add("hidden-section");
  }

  const customLength = document.getElementById("customLength");
  if (customLength) {
    customLength.classList.add("hidden-section");
  }

  // Reset wrap selections
  const wraps = document.querySelectorAll(".selectable-wrap");
  wraps.forEach((wrap) => wrap.classList.remove("selected"));

  // Reset circumference selections
  const selectables = document.querySelectorAll(".selectable");
  selectables.forEach((selectable) => {
    selectable.classList.remove("selected");
    // Show only wrap 1 options initially
    if (selectable.dataset.wrap === "1") {
      selectable.style.display = "block";
    } else {
      selectable.style.display = "none";
    }
  });

  // Reset custom length input
  const customLengthInput = document.getElementById("customLengthInput");
  if (customLengthInput) {
    customLengthInput.value = "";
  }

  // Clear validation message
  const validationMessage = document.getElementById("lengthValidationMessage");
  if (validationMessage) {
    validationMessage.textContent = "";
  }

  // Reset continue button
  const continueBtn = document.querySelector(".continue-btn");
  if (continueBtn) {
    continueBtn.disabled = true;
  }

  // Show the fixed sidebar
  const fixedSidebar = document.querySelector(".fixed-sidebar");
  if (fixedSidebar) {
    fixedSidebar.style.display = "flex";
  }

  // Handle mobile section
  const mobileBottomSection = document.querySelector(".mobile-bottom-section");
  if (mobileBottomSection) {
    // Only show on mobile devices
    mobileBottomSection.style.display =
      window.innerWidth <= 768 ? "flex" : "none";
    // Reset mobile sections
    const mobileQuickSelection = document.getElementById(
      "mobileQuickSelection"
    );
    if (mobileQuickSelection) {
      mobileQuickSelection.classList.add("hidden-section");
    }
    const mobileCustomLength = document.getElementById("mobileCustomLength");
    if (mobileCustomLength) {
      mobileCustomLength.classList.add("hidden-section");
    }
    // Reset mobile selections
    const mobileWraps =
      mobileBottomSection.querySelectorAll(".selectable-wrap");
    mobileWraps.forEach((wrap) => wrap.classList.remove("selected"));
    const mobileSelectables =
      mobileBottomSection.querySelectorAll(".selectable");
    mobileSelectables.forEach((selectable) =>
      selectable.classList.remove("selected")
    );
  }

  // Reset the sidebar UI to step 1
  if (window.resetSidebarToStep1) {
    window.resetSidebarToStep1();
  }

  updateBraceletDisplay();
};

// Add window resize handler to manage mobile section visibility
window.addEventListener("resize", () => {
  const mobileBottomSection = document.querySelector(".mobile-bottom-section");
  if (mobileBottomSection) {
    if (window.innerWidth <= 768) {
      mobileBottomSection.style.display = "flex";
    } else {
      mobileBottomSection.style.display = "none";
    }
  }
});

// Function to handle camera movement animation
function handleCameraMovement() {
  if (isUpPressed) {
    camera.position.y += moveStep;
  }
  if (isDownPressed) {
    camera.position.y -= moveStep;
  }
  if (isLeftPressed) {
    camera.position.x -= moveStep;
  }
  if (isRightPressed) {
    camera.position.x += moveStep;
  }

  controls.update();
  animationFrameId = requestAnimationFrame(handleCameraMovement);
}

// Function to handle zoom animation
function handleZoom() {
  if (isZoomInPressed) {
    // Zoom in - move camera closer
    const newZ = Math.max(controls.minDistance, camera.position.z - zoomStep);
    camera.position.z = newZ;
  }
  if (isZoomOutPressed) {
    // Zoom out - move camera farther
    const newZ = Math.min(controls.maxDistance, camera.position.z + zoomStep);
    camera.position.z = newZ;
  }

  controls.update();
  zoomAnimationFrameId = requestAnimationFrame(handleZoom);
}

// Add event listeners for camera movement buttons
if (upButton) {
  upButton.addEventListener("mousedown", () => {
    isUpPressed = true;
    if (!animationFrameId) {
      handleCameraMovement();
    }
  });
  upButton.addEventListener("mouseup", () => {
    isUpPressed = false;
    if (!isDownPressed && !isLeftPressed && !isRightPressed) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  });
  upButton.addEventListener("mouseleave", () => {
    isUpPressed = false;
    if (!isDownPressed && !isLeftPressed && !isRightPressed) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  });
}

if (downButton) {
  downButton.addEventListener("mousedown", () => {
    isDownPressed = true;
    if (!animationFrameId) {
      handleCameraMovement();
    }
  });
  downButton.addEventListener("mouseup", () => {
    isDownPressed = false;
    if (!isUpPressed && !isLeftPressed && !isRightPressed) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  });
  downButton.addEventListener("mouseleave", () => {
    isDownPressed = false;
    if (!isUpPressed && !isLeftPressed && !isRightPressed) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  });
}

if (leftButton) {
  leftButton.addEventListener("mousedown", () => {
    isLeftPressed = true;
    if (!animationFrameId) {
      handleCameraMovement();
    }
  });
  leftButton.addEventListener("mouseup", () => {
    isLeftPressed = false;
    if (!isUpPressed && !isDownPressed && !isRightPressed) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  });
  leftButton.addEventListener("mouseleave", () => {
    isLeftPressed = false;
    if (!isUpPressed && !isDownPressed && !isRightPressed) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  });
}

if (rightButton) {
  rightButton.addEventListener("mousedown", () => {
    isRightPressed = true;
    if (!animationFrameId) {
      handleCameraMovement();
    }
  });
  rightButton.addEventListener("mouseup", () => {
    isRightPressed = false;
    if (!isUpPressed && !isDownPressed && !isLeftPressed) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  });
  rightButton.addEventListener("mouseleave", () => {
    isRightPressed = false;
    if (!isUpPressed && !isDownPressed && !isLeftPressed) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  });
}

// Add event listeners for zoom buttons
if (zoomInButton) {
  zoomInButton.addEventListener("mousedown", () => {
    isZoomInPressed = true;
    if (!zoomAnimationFrameId) {
      handleZoom();
    }
  });

  zoomInButton.addEventListener("mouseup", () => {
    isZoomInPressed = false;
    if (!isZoomOutPressed) {
      cancelAnimationFrame(zoomAnimationFrameId);
      zoomAnimationFrameId = null;
    }
  });

  zoomInButton.addEventListener("mouseleave", () => {
    isZoomInPressed = false;
    if (!isZoomOutPressed) {
      cancelAnimationFrame(zoomAnimationFrameId);
      zoomAnimationFrameId = null;
    }
  });
}

if (zoomOutButton) {
  zoomOutButton.addEventListener("mousedown", () => {
    isZoomOutPressed = true;
    if (!zoomAnimationFrameId) {
      handleZoom();
    }
  });

  zoomOutButton.addEventListener("mouseup", () => {
    isZoomOutPressed = false;
    if (!isZoomInPressed) {
      cancelAnimationFrame(zoomAnimationFrameId);
      zoomAnimationFrameId = null;
    }
  });

  zoomOutButton.addEventListener("mouseleave", () => {
    isZoomOutPressed = false;
    if (!isZoomInPressed) {
      cancelAnimationFrame(zoomAnimationFrameId);
      zoomAnimationFrameId = null;
    }
  });
}

// Add touch events for mobile support
if (zoomInButton) {
  zoomInButton.addEventListener("touchstart", (e) => {
    e.preventDefault();
    isZoomInPressed = true;
    if (!zoomAnimationFrameId) {
      handleZoom();
    }
  });

  zoomInButton.addEventListener("touchend", () => {
    isZoomInPressed = false;
    if (!isZoomOutPressed) {
      cancelAnimationFrame(zoomAnimationFrameId);
      zoomAnimationFrameId = null;
    }
  });
}

if (zoomOutButton) {
  zoomOutButton.addEventListener("touchstart", (e) => {
    e.preventDefault();
    isZoomOutPressed = true;
    if (!zoomAnimationFrameId) {
      handleZoom();
    }
  });

  zoomOutButton.addEventListener("touchend", () => {
    isZoomOutPressed = false;
    if (!isZoomInPressed) {
      cancelAnimationFrame(zoomAnimationFrameId);
      zoomAnimationFrameId = null;
    }
  });
}

// Add bead with size (called from UI)
window.addBeadWithSizeToBracelet = async function (id, size) {
  console.log({ id, size, selectedBeadIndex, beadCount: beads.length });
  saveToHistory();
  updateFinalizeButtonState();
  // If no bead is selected or beads array is empty, append the new bead
  if (selectedBeadIndex === -1 || beads.length === 0) {
    beads.push({ id: id, size: size });
    selectedBeadIndex = beads.length - 1; // Select the newly added bead
  } else {
    // Insert after the selected bead
    beads.splice(selectedBeadIndex + 1, 0, { id: id, size: size });
    selectedBeadIndex++; // Update selection to the new bead
  }
  await createBeads();
  // Select the newly added bead
  if (torus.children[0]?.children[selectedBeadIndex]) {
    selectBead(torus.children[0].children[selectedBeadIndex]);
  }
  updateBraceletDisplay();
};

function updateFinalizeButtonState() {
  const finalizeButtons = document.querySelectorAll(".finalize-btn");
  window.finalizeButtons = finalizeButtons; // Store in window if needed
  finalizeButtons.forEach((button) => {
    button.disabled = beads.length === 0; // Disable all buttons when beads.length is 0
  });
}

window.handleResize = function handleResize() {
  // Get current viewport dimensions
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const isMobile = viewportWidth <= 768;

  // Calculate canvas dimensions based on device type
  let canvasWidth, canvasHeight;

  if (isMobile) {
    // Mobile: Full width, height minus mobile bottom section
    const mobileBottomSection = document.querySelector(
      ".mobile-bottom-section"
    );
    const bottomSectionHeight = mobileBottomSection
      ? mobileBottomSection.offsetHeight || 250
      : 250;

    canvasWidth = viewportWidth;
    canvasHeight = viewportHeight - bottomSectionHeight;
    console.log({ canvasHeight, bottomSectionHeight });
    // Update canvas container size
    container.style.width = "100%";
    container.style.height = `${canvasHeight}px`;

    // Show mobile bottom section
    if (mobileBottomSection) {
      mobileBottomSection.style.display = "flex";
    }
  } else {
    // Desktop: 75% width (leaving 25% for sidebar), full height
    canvasWidth = viewportWidth * 0.75;
    canvasHeight = viewportHeight;

    // Update canvas container size
    container.style.width = "75%";
    container.style.height = "100vh";

    // Hide mobile bottom section
    const mobileBottomSection = document.querySelector(
      ".mobile-bottom-section"
    );
    if (mobileBottomSection) {
      mobileBottomSection.style.display = "none";
    }
  }

  // Update renderer size
  renderer.setSize(canvasWidth, canvasHeight);

  // Update camera aspect ratio
  camera.aspect = canvasWidth / canvasHeight;
  camera.updateProjectionMatrix();

  // Update composer size for post-processing
  if (composer) {
    composer.setSize(canvasWidth, canvasHeight);
  }

  // Update FXAA shader resolution
  if (fxaaPass) {
    fxaaPass.uniforms["resolution"].value.set(
      1 / canvasWidth,
      1 / canvasHeight
    );
  }

  // Check if device orientation changed (mobile zoom adjustment)
  const newInitialZ = isMobile ? 8 : 15;

  // Only adjust camera distance if it's still at initial position
  const currentDistance = camera.position.distanceTo(
    new THREE.Vector3(0, 0, 0)
  );
  const initialDistance = Math.sqrt(
    INITIAL_CAMERA_POSITION.x * INITIAL_CAMERA_POSITION.x +
      INITIAL_CAMERA_POSITION.y * INITIAL_CAMERA_POSITION.y +
      INITIAL_CAMERA_POSITION.z * INITIAL_CAMERA_POSITION.z
  );

  // If camera is roughly at initial position, adjust for mobile/desktop
  if (Math.abs(currentDistance - initialDistance) < 2) {
    camera.position.setZ(newInitialZ);
  }

  // Update controls
  controls.update();

  // Force a render to see changes immediately
  renderer.render(scene, camera);
};

window.addEventListener("resize", handleResize);

// Also add a ResizeObserver for better container size detection
if (window.ResizeObserver) {
  const resizeObserver = new ResizeObserver((entries) => {
    for (let entry of entries) {
      if (entry.target === container) {
        handleResize();
      }
    }
  });
  resizeObserver.observe(container);
}
