//import beads json
import { add } from "three/tsl";
import beadsJSON from "./beads.json";

let stepHistory = [];
let currentStep = 0; // 0: Circumference selection, 1: Cord selection, 2: Beads selection

// Global variable to store selected length
let selectedLength = null;

// function escapeSingleQuotes(str) {
window.escapeSingleQuotes = function (str) {
  let string = str.replace(/'/g, "&#39;");

  return string;
};

window.toggleOverlay = function () {
  document.getElementById("overlaySidebar").classList.toggle("open");
};

window.toggleSection = function (sectionId) {
  let sections = document.querySelectorAll(".hidden-section");
  sections.forEach((section) => {
    if (section.id !== sectionId) {
      section.style.display = "none";
    }
  });

  let section = document.getElementById(sectionId);
  if (section.style.display === "block") {
    section.style.display = "none";
  } else {
    section.style.display = "block";

    // If opening quick selection, show wrap 1 options by default
    if (
      sectionId === "quickSelection" ||
      sectionId === "mobileQuickSelection"
    ) {
      // Select wrap 1 by default for both desktop and mobile
      const defaultWrapButton = section.querySelector(".selectable-wrap");
      if (defaultWrapButton) {
        selectWrapOption(defaultWrapButton);
      }
    }
  }
};

document
  .getElementById("canvasToggleButton")
  .addEventListener("click", function () {
    let buttonContainer = document.querySelector(
      ".bottom-left-button-container"
    );
    let buttonRows = document.querySelectorAll(".button-row-hidden");

    let isMobile = window.innerWidth <= 768; // Check if it's mobile
    let isExpanded = Array.from(buttonRows).some(
      (row) => row.style.display === "flex"
    );

    if (isExpanded) {
      buttonRows.forEach((row) => (row.style.display = "none"));
      if (isMobile) {
        buttonContainer.style.transform = "translateY(0)"; // Reset position only on mobile
      }
    } else {
      buttonRows.forEach((row) => (row.style.display = "flex"));
      if (isMobile) {
        buttonContainer.style.transform = "translateY(-60px)"; // Move up only on mobile
      }
    }
  });

window.selectOption = function (element) {
  // Find all selectable options in the same container (desktop or mobile)
  const container = element.closest(".sidebar-body, .mobile-sidebar-body");
  let options = container.querySelectorAll(".selectable");
  options.forEach((opt) => opt.classList.remove("selected"));
  element.classList.add("selected");

  // Get the selected length from the heading
  const lengthText = element.querySelector(".sel-circum-heading").textContent;
  selectedLength = parseInt(lengthText);

  // Update the cord length in the 3D view
  if (window.setCordLength) {
    window.setCordLength(selectedLength);
  }

  // Enable the continue button (both desktop and mobile)
  const continueBtn = document.querySelector(".continue-btn");
  if (continueBtn) {
    continueBtn.disabled = false;
  }

  // Also enable mobile continue button if it exists
  const mobileContinueBtn = document.querySelector(
    ".mobile-sidebar-footer .continue-btn"
  );
  if (mobileContinueBtn) {
    mobileContinueBtn.disabled = false;
  }
};

window.selectWrapOption = function (element) {
  // Find the container (desktop or mobile)
  const container = element.closest(".sidebar-body, .mobile-sidebar-body");

  // Highlight the selected wrap button within the same container
  let options = container.querySelectorAll(".selectable-wrap");
  options.forEach((opt) => opt.classList.remove("selected-wrap"));
  element.classList.add("selected-wrap");

  // Determine the selected wrap number
  let wrapNumber = element.textContent.trim();

  // Hide all selectable divs in this container first
  let allSelectables = container.querySelectorAll(".selectable");
  allSelectables.forEach((div) => {
    div.style.display = "none";
  });

  // Show only the divs with the matching data-wrap attribute in this container
  let matchingDivs = container.querySelectorAll(
    `.selectable[data-wrap="${wrapNumber}"]`
  );
  matchingDivs.forEach((div) => {
    div.style.display = "block";
  });
};

// function changeSidebarContent() {
window.changeSidebarContent = function () {
  // Cord selection state (from circumference selection)
  let sidebarBody = document.getElementById("sidebarBody");
  stepHistory.push(sidebarBody.innerHTML);
  sidebarBody.classList.add("hidden");

  setTimeout(() => {
    sidebarBody.innerHTML = `
          <button class="back-btn" onclick="goBackAndUpdateStep()">&#8592; Back</button>
          <p class="sidebar-body-main-heading">Please select the bracelet cord</p>
          <div class="card-container">
              <div class="card" onclick="selectCard(this)">
                  <img src="https://cdn.shopify.com/s/files/1/0614/6028/3479/files/cord1.jpg?v=1750329626" alt="Cord 1">
                  <div class="card-content">
                      <h6>Classic Cord</h6>
                      <div class="color-options">
                          <span style="background: red;"></span>
                          <span style="background: blue;"></span>
                          <span style="background: black;"></span>
                      </div>
                      <p>A durable and stylish cord for everyday wear.</p>
                  </div>
              </div>
              <div class="card" onclick="selectCard(this)">
                  <img src="https://cdn.shopify.com/s/files/1/0614/6028/3479/files/cord1.jpg?v=1750329626" alt="Cord 2">
                  <div class="card-content">
                      <h6>Premium Cord</h6>
                      <div class="color-options">
                          <span style="background: green;"></span>
                          <span style="background: yellow;"></span>
                          <span style="background: white;"></span>
                      </div>
                      <p>Luxurious and elegant, made from high-quality materials.</p>
                  </div>
              </div>
          </div>
      `;
    sidebarBody.classList.remove("hidden");
    document.querySelector(".back-btn").style.display = "block";
    // Always show continue button in step 2
    const continueBtn = document.querySelector(".continue-btn");
    if (continueBtn) continueBtn.style.display = "block";
  }, 100);
};

let selectedCord = null;

// function selectCard(selectedCard) {
window.selectCard = function (selectedCard) {
  let cards = document.querySelectorAll(".card");
  cards.forEach((card) => card.classList.remove("selected"));
  selectedCard.classList.add("selected");
  selectedCord = selectedCard.querySelector("h5, h6").textContent; 
};

// function changeBeadSelectionContent() {
window.changeBeadSelectionContent = function (pushHistory = true) {
  // Beads selection state (from cord selection)
  let sidebarBody = document.getElementById("sidebarBody");
  if (pushHistory) stepHistory.push(sidebarBody.innerHTML);
  sidebarBody.classList.add("hidden");

  setTimeout(() => {
    function renderBead(bead) {
      return `
              <div class="grid-item" onclick="selectGridItem(this, ${bead.id})">
                  <img class="bead-image" src="${
                    bead.img
                  }" alt="${escapeSingleQuotes(bead.name)}">
                  <p class="bead-title">
                      ${escapeSingleQuotes(bead.name)}
                      <span class="fas fa-circle-info info-icon" 
                            onclick="event.stopPropagation(); showToast('${escapeSingleQuotes(
                              bead.name
                            )}', '${escapeSingleQuotes(bead.description)}', '${
        bead.img
      }')">
                      </span>
                  </p>
              </div>
          `;
    }

    const beadsContent = beadsJSON.beads.map(renderBead).join("");
    console.log({
      beadsContent,
    });
    sidebarBody.innerHTML = `
          <!-- No back button in step 3 -->
          <div class="tab-container">
              <div class="tab active" id="beadsTabButton" onclick="showBeads()">Beads</div>
              <div class="tab" id="accessoriesTabButton" onclick="showAccessories()">Accessories</div>
          </div>
          <!-- Filter Button -->
          <div class="search-filter-container">
              <input type="text" class="search-input" placeholder="Search...">
              <button class="filter-btn" onclick="toggleFilterSection()">
                  <i class="fa-solid fa-sliders filter-btn-icon"></i> Filter
              </button>
          </div>

          <!-- Hidden Filter Section -->
          <div id="filterSection" class="filter-container hidden">
  
              <!-- Color Filter -->
              <div class="filter-group">
                  <h4>Color</h4>
                  <div class="checkbox-group">
                      <label><input type="checkbox" name="color" value="Red & Pink"> Red & Pink</label>
                      <label><input type="checkbox" name="color" value="Yellow, Orange & Brown"> Yellow, Orange & Brown</label>
                      <label><input type="checkbox" name="color" value="Green"> Green</label>
                      <label><input type="checkbox" name="color" value="Blue"> Blue</label>
                      <label><input type="checkbox" name="color" value="Purple"> Purple</label>
                      <label><input type="checkbox" name="color" value="White & Silver"> White & Silver</label>
                      <label><input type="checkbox" name="color" value="Black"> Black</label>
                      <label><input type="checkbox" name="color" value="Multicolor"> Multicolor</label>
                  </div>
              </div>

              <!-- Size Filter -->
              <div class="filter-group">
                  <h4>Size</h4>
                  <div class="checkbox-group">
                      <label><input type="checkbox" name="size" value="6"> 6mm</label>
                      <label><input type="checkbox" name="size" value="8"> 8mm</label>
                      <label><input type="checkbox" name="size" value="10"> 10mm</label>
                      <label><input type="checkbox" name="size" value="12"> 12mm</label>
                      <label><input type="checkbox" name="size" value="14"> 14mm</label>
                      <label><input type="checkbox" name="size" value="16"> 16mm</label>
                      <label><input type="checkbox" name="size" value="18"> 18mm</label>
                      <label><input type="checkbox" name="size" value="20"> 20mm</label>
                  </div>
              </div>

              <!-- Energy Filter -->
              <div class="filter-group">
                  <h4>Energy</h4>
                  <div class="checkbox-group">
                      <label><input type="checkbox" name="energy" value="Wealth & Career"> Wealth & Career</label>
                      <label><input type="checkbox" name="energy" value="Love & Relationships"> Love & Relationships</label>
                      <label><input type="checkbox" name="energy" value="Health & Vitality"> Health & Vitality</label>
                      <label><input type="checkbox" name="energy" value="Calm & Relaxation"> Calm & Relaxation</label>
                      <label><input type="checkbox" name="energy" value="Intuition & Spirituality"> Intuition & Spirituality</label>
                      <label><input type="checkbox" name="energy" value="Protection & Shielding"> Protection & Shielding</label>
                  </div>
              </div>

              <button class="apply-filter-btn" onclick="applyBeadFilters()">Apply</button>
          </div>
          <div id="beadsContent" class="grid-container">
          ${beadsContent}
          </div>
          <div id="accessoriesContent" class="grid-container" style="display: none;">
              <p>Accessories content goes here</p>
          </div>
          <div class="toast" id="infoToast">
              <div class="toast-header"> 
                  <img src="/img" alt="Bead Image" class="toast-img" id="toastImg" />
                  <span id="toastTitle" class="toast-title">Toast Title</span>
                  <button class="close-btn" onclick="closeToast()">&times;</button>
              </div>
              <div class="toast-body">
                  <p id="toastMessage">Your message here</p>
              </div>
          </div>
      `;
    sidebarBody.classList.remove("hidden");
    // Always hide continue button in step 3
    const continueBtn = document.querySelector(".continue-btn");
    if (continueBtn) continueBtn.style.display = "none";
    // Setup filter listeners after content is added
    setupFilterListeners();
  }, 300);
};

// function showBeads() {
window.showBeads = function () {
  // Activate the beads tab and show beads content
  document.getElementById("beadsTabButton").classList.add("active");
  document.getElementById("accessoriesTabButton").classList.remove("active");
  document.getElementById("beadsContent").style.display = "grid";
  document.getElementById("accessoriesContent").style.display = "none";

  // Trigger canvas resize on mobile after tab switch
  if (window.handleResize) {
    setTimeout(window.handleResize, 10);
  }
};

// function showAccessories() {
window.showAccessories = function () {
  // Activate the accessories tab and show accessories content
  document.getElementById("accessoriesTabButton").classList.add("active");
  document.getElementById("beadsTabButton").classList.remove("active");
  document.getElementById("accessoriesContent").style.display = "grid";
  document.getElementById("beadsContent").style.display = "none";

  // Trigger canvas resize on mobile after tab switch
  if (window.handleResize) {
    setTimeout(window.handleResize, 10);
  }
};

window.selectGridItem = function (item, id) {
  // Find the bead data
  const bead = beadsJSON.beads.find((b) => b.id === id);
  if (!bead) return;
  console.log({
    bead,
  });
  const sidebarBody = document.getElementById("sidebarBody");
  const mobileSidebarBody = document.getElementById("mobileSidebarBody");

  if (window.innerWidth <= 768) {
    // Mobile UI
    sidebarBody.innerHTML = `
      <div class="bead-menu handsome-bead-menu">
        <div class="bead-header" style="width : 100%">
          <div style="display: flex; display: flex; justify-content: space-between; width: 100%; align-items: start;">
            <img
              class="bead-menu-image"
              src="${bead.img}"
              alt="${escapeSingleQuotes(bead.name)}"
            />
            <div>
              <h3 class="bead-menu-title">${escapeSingleQuotes(bead.name)}</h3>
              <span class="bead-type">Rock Crystal</span>
            </div>
        <button onclick="closeBeadMenu()"><i class="fa-solid fa-x"></i></button>

          </div>
        </div>
        <div class="bead-sizes-container">
          ${bead.sizes
            .map(
              (sizeObj) => `
                <div class="bead-size-option">
                  <span class="bead-size">${sizeObj.size}mm</span>
                  <span class="bead-price">$${sizeObj.price}</span>
                  <button class="add-btn" onclick="addBeadWithSize(${bead.id}, ${sizeObj.size}, event)"><i class="fa-solid fa-plus"></i></button>
                </div>
              `
            )
            .join("")}
        </div>
      </div>
    `;
    if (mobileSidebarBody) {
      mobileSidebarBody.innerHTML = sidebarBody.innerHTML;
    }
  } else {
    // Desktop UI (original)
    sidebarBody.innerHTML = `
      <div class="bead-menu handsome-bead-menu">
        <button class="bead-menu-close-btn" onclick="closeBeadMenu()"><i class="fa-solid fa-x"></i></button>
        <img class="bead-menu-image" src="${
          bead.img
        }" alt="${escapeSingleQuotes(bead.name)}">
        <h3 class="bead-menu-title">${escapeSingleQuotes(bead.name)}</h3>
        <div class="bead-menu-sizes">
          ${bead.sizes
            .map(
              (sizeObj) => `
                <div class="bead-size-wrapper">
                  <button class="bead-size-btn" onclick="addBeadWithSize(${bead.id}, ${sizeObj.size}, event)">
                    ${sizeObj.size}mm
                  </button>
                  <div class="bead-size-price"><strong>$${sizeObj.price}</strong></div>
                </div>
              `
            )
            .join("")}
        </div>
      </div>
    `;
    if (mobileSidebarBody) {
      mobileSidebarBody.innerHTML = sidebarBody.innerHTML;
    }
  }
};

window.showToast = function (title, message, img) {
  let toast = document.getElementById("infoToast");
  let toastTitle = document.getElementById("toastTitle");
  let toastMessage = document.getElementById("toastMessage");
  let toastImg = document.getElementById("toastImg");

  if (!toast) {
    console.error("Toast element not found!");
    return;
  }

  if (img) {
    toastImg.src = `/img/${img}`;
    toastImg.style.display = "block";
  } else {
  }
  toastTitle.innerText = title;
  toastMessage.innerHTML = message;
  toast.classList.add("show");
};

// function closeToast() {
window.closeToast = function () {
  let toast = document.getElementById("infoToast");
  toast.classList.remove("show");
};

// function goBackAndUpdateStep() {
window.goBackAndUpdateStep = function () {
  goBack();
  window.updateBraceletDisplays();
  // When going back from beads selection, revert step to cord selection state
  if (currentStep > 0) {
    currentStep = currentStep - 1;
  }
};

// function goBack() {
window.goBack = function () {
  let sidebarBody = document.getElementById("sidebarBody");
  if (stepHistory.length > 0) {
    sidebarBody.classList.add("hidden");
    setTimeout(() => {
      sidebarBody.innerHTML = stepHistory.pop();
      sidebarBody.classList.remove("hidden");
    }, 300);
  }
};

// function handleContinue() {
window.handleContinue = function () {
  if (currentStep === 0) {
    if (!selectedLength) {
      new Notify({
        status: "warning",
        title: "Selection Required",
        text: "Please select a <b>bracelet length</b> or enter a <b>custom length</b>.",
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

      // alert('Please select a bracelet length or enter a custom length');
      return;
    }

    // Set the cord length in the main script
    window.setCordLength(selectedLength);

    const braceletSizeDisplay = document.getElementById("braceletSizeDisplay");
    if (braceletSizeDisplay) {
      braceletSizeDisplay.textContent = `${selectedLength.toFixed(1)} cm`;
    }

    // Continue with the normal flow
    changeSidebarContent();
    currentStep = 1;
    window.updateBraceletDisplays();
  } else if (currentStep === 1) {
    if (!selectedCord) {
      new Notify({
        status: "warning",
        title: "Cord Selection Required",
        text: "Please select a <b>bracelet cord</b> before continuing.",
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
    changeBeadSelectionContent();
    currentStep = 2;
    window.updateBraceletDisplays();
  }
};

//
// function toggleFilterSection() {
window.toggleFilterSection = function () {
  const filterSection = document.getElementById("filterSection");
  filterSection.classList.toggle("hidden");
};

// function toggleMobileSidebar() {
window.toggleMobileSidebar = function () {
  const overlaySidebar = document.getElementById("overlaySidebar");
  if (overlaySidebar.classList.contains("open")) {
    overlaySidebar.classList.remove("open");
  } else {
    overlaySidebar.classList.add("open");
  }
};

// function goBackMobile() {
window.goBackMobile = function () {
  if (stepHistory.length > 0) {
    mobileSidebarBody.classList.add("hidden");
    setTimeout(() => {
      mobileSidebarBody.innerHTML = stepHistory.pop();
      mobileSidebarBody.classList.remove("hidden");
    }, 300);
  }
};

// function handleMobileContinue() {
window.handleMobileContinue = function () {
  if (currentStep === 0) {
    handleResize();
    updateBraceletDisplays();
    if (!selectedLength) {
      new Notify({
        status: "warning",
        title: "Selection Required",
        text: "Please select a <b>bracelet length</b> or enter a <b>custom length</b>.",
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

    // Set the cord length in the main script
    window.setCordLength(selectedLength);
    const braceletSizeDisplay = document.getElementById("braceletSizeDisplay");
    if (braceletSizeDisplay) {
      braceletSizeDisplay.textContent = `${selectedLength.toFixed(1)} cm`;
    }

    let mobileSidebarBody = document.getElementById("mobileSidebarBody");
    stepHistory.push(mobileSidebarBody.innerHTML);
    mobileSidebarBody.classList.add("hidden");

    setTimeout(() => {
      mobileSidebarBody.innerHTML = `
          <button class="back-btn" id="backButton" onclick="goBackMobile()">← Back</button>                
          <p class="sidebar-body-main-heading">Please select the bracelet cord</p>
          <div class="card-container">
            <div class="card" onclick="selectCard(this)">
              <img src="https://cdn.shopify.com/s/files/1/0614/6028/3479/files/cord1.jpg?v=1750329626" alt="Cord 1">
              <div class="card-content">
                <’H5>Classic Cord</h5>
                <div class="color-options">
                  <span style="background: red;"></span>
                  <span style="background: blue;"></span>
                  <span style="background: black;"></span>
                </div>
                <p>A durable and stylish cord for everyday wear.</p>
              </div>
            </div>
            <div class="card" onclick="selectCard(this)">
              <img src="https://cdn.shopify.com/s/files/1/0614/6028/3479/files/cord1.jpg?v=1750329626" alt="Cord 2">
              <div class="card-content">
                <h5>Premium Cord</h5>
                <div class="color-options">
                  <span style="background: green;"></span>
                  <span style="background: yellow;"></span>
                  <span style="background: white;"></span>
                </div>
                <p>Luxurious and elegant, made from high-quality materials.</p>
              </div>
            </div>
          </div>
        `;
      window.handleResize();
      currentStep = 1;
      mobileSidebarBody.classList.remove("hidden");
      window.updateBraceletDisplays();
    }, 300);
  } else if (currentStep === 1) {
    if (!selectedCord) {
      new Notify({
        status: "warning",
        title: "Cord Selection Required",
        text: "Please select a <b>bracelet cord</b> before continuing.",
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
    const continueBtn = document.querySelector(".mobile-sidebar-footer");
    const searchIcon = document.getElementById("searchIcon");
    searchIcon.style.display = "flex";
    if (continueBtn) {
      continueBtn.style.display = "none";
    }

    const mobileBottomSection = document.querySelector(
      ".mobile-bottom-section"
    );
    if (mobileBottomSection) {
      mobileBottomSection.style.maxHeight = "300px";
      window.handleResize();
    }

    const canvasContainer = document.getElementById("canvas-container");
    if (canvasContainer) {
      window.handleResize();
    }

    function renderBead(bead) {
      return `
            <div class="swiper-slide">
              <div class="grid-item" onclick="selectGridItem(this, ${bead.id})">
                <img class="bead-image" src="${
                  bead.img
                }" alt="${escapeSingleQuotes(bead.name)}">
                <p class="bead-title">
                  ${escapeSingleQuotes(bead.name)}
                  <span class="fas fa-circle-info info-icon" 
                        onclick="event.stopPropagation(); showToast('${escapeSingleQuotes(
                          bead.name
                        )}', '${escapeSingleQuotes(bead.description)}', '${
        bead.img
      }')">
                  </span>
                </p>
              </div>
            </div>
          `;
    }

    const beadsContent = beadsJSON.beads.map(renderBead).join("");
    mobileSidebarBody.innerHTML = `
          <div class="search-filter-container">
              <input type="text" class="search-input" placeholder="Search...">
              <button class="filter-btn" onclick="toggleFilterSection()">
                  <i class="fa-solid fa-sliders filter-btn-icon"></i> Filter
              </button>
          </div>
          <!-- Hidden Filter Section -->
          <div id="filterSection" class="filter-container hidden">
              <!-- Color Filter -->
              <div class="filter-group">
                  <h4>Color</h4>
                  <div class="checkbox-group">
                      <label><input type="checkbox" name="color" value="Red & Pink"> Red & Pink</label>
                      <label><input type="checkbox" name="color" value="Yellow, Orange & Brown"> Yellow, Orange & Brown</label>
                      <label><input type="checkbox" name="color" value="Green"> Green</label>
                      <label><input type="checkbox" name="color" value="Blue"> Blue</label>
                      <label><input type="checkbox" name="color" value="Purple"> Purple</label>
                      <label><input type="checkbox" name="color" value="White & Silver"> White & Silver</label>
                      <label><input type="checkbox" name="color" value="Black"> Black</label>
                      <label><input type="checkbox" name="color" value="Multicolor"> Multicolor</label>
                  </div>
              </div>
              <!-- Size Filter -->
              <div class="filter-group">
                  <h4>Size</h4>
                  <div class="checkbox-group">
                      <label><input type="checkbox" name="size" value="6"> 6mm</label>
                      <label><input type="checkbox" name="size" value="8"> 8mm</label>
                      <label><input type="checkbox" name="size" value="10"> 10mm</label>
                      <label><input type="checkbox" name="size" value="12"> 12mm</label>
                      <label><input type="checkbox" name="size" value="14"> 14mm</label>
                      <label><input type="checkbox" name="size" value="16"> 16mm</label>
                      <label><input type="checkbox" name="size" value="18"> 18mm</label>
                      <label><input type="checkbox" name="size" value="20"> 20mm</label>
                  </div>
              </div>
              <!-- Energy Filter -->
              <div class="filter-group">
                  <h4>Energy</h4>
                  <div class="checkbox-group">
                      <label><input type="checkbox" name="energy" value="Wealth & Career"> Wealth & Career</label>
                      <label><input type="checkbox" name="energy" value="Love & Relationships"> Love & Relationships</label>
                      <label><input type="checkbox" name="energy" value="Health & Vitality"> Health & Vitality</label>
                      <label><input type="checkbox" name="energy" value="Calm & Relaxation"> Calm & Relaxation</label>
                      <label><input type="checkbox" name="energy" value="Intuition & Spirituality"> Intuition & Spirituality</label>
                      <label><input type="checkbox" name="energy" value="Protection & Shielding"> Protection & Shielding</label>
                  </div>
              </div>
              <button class="apply-filter-btn" onclick="applyBeadFilters()">Apply</button>
          </div>
          <div class="tab-swiper-container swiper-container">
            <div class="swiper-wrapper">
              <div class="swiper-slide">
                <div class="tab active" style="text-align: center" id="beadsTabButton" onclick="showBeads()">Beads</div>
              </div>
              <div class="swiper-slide">
                <div class="tab" id="accessoriesTabButton" onclick="showAccessories()">Accessories</div>
              </div>
              <div class="swiper-slide">
                <div class="tab active" style="text-align: center" id="beadsTabButton" onclick="showBeads()">Beads</div>
              </div>
              <div class="swiper-slide">
                <div class="tab" id="accessoriesTabButton" onclick="showAccessories()">Accessories</div>
              </div>
            </div>
          </div>
          <div id="beadsContent" class="swiper-container">
            <div class="swiper-wrapper">
              ${beadsContent}
            </div>
          </div>
          <div id="accessoriesContent" class="grid-container" style="display: none;">
            <p>Accessories content goes here</p>
          </div>
          <div class="toast" id="infoToast">
            <div class="toast-header"> 
              <img src="/img" alt="Bead Image" class="toast-img" id="toastImg" />
              <span id="toastTitle" class="toast-title">Toast Title</span>
              <button class="close-btn" onclick="closeToast()">×</button>
            </div>
            <div class="toast-body">
              <p id="toastMessage">Your message here</p>
            </div>
          </div>
        `;
    setTimeout(() => {
      window.handleResize();
      currentStep = 2;
      new Swiper(".swiper-container", {
        slidesPerView: 3,
        spaceBetween: 10,
        navigation: {
          nextEl: ".swiper-button-next",
          prevEl: ".swiper-button-prev",
        },
        pagination: {
          el: ".swiper-pagination",
          clickable: true,
        },
        breakpoints: {
          768: {
            slidesPerView: 3,
            spaceBetween: 10,
          },
          320: {
            slidesPerView: 3,
            spaceBetween: 10,
          },
        },
      });
      window.handleResize();
      mobileSidebarBody.classList.remove("hidden");
      window.updateBraceletDisplays();
    }, 300);
  } else {
    alert("Next step not implemented yet.");
  }
};

// Function to validate custom length input - Updated to handle both desktop and mobile
window.validateCustomLength = function (input) {
  const value = parseFloat(input.value);

  // Determine which validation message element to use based on input ID
  let validationMessage;
  if (input.id === "mobileCustomLengthInput") {
    validationMessage = document.getElementById("mobileValidationMessage");
  } else {
    validationMessage = document.getElementById("lengthValidationMessage");
  }

  const continueBtn = document.querySelector(".continue-btn");
  const mobileContinueBtn = document.querySelector(
    ".mobile-sidebar-footer .continue-btn"
  );

  if (value < 17) {
    validationMessage.textContent = "Minimum length is 17cm";
    input.setCustomValidity("Minimum length is 17cm");
    selectedLength = null;
    if (continueBtn) continueBtn.disabled = true;
    if (mobileContinueBtn) mobileContinueBtn.disabled = true;
  } else if (value > 63) {
    validationMessage.textContent = "Maximum length is 63cm";
    input.setCustomValidity("Maximum length is 63cm");
    selectedLength = null;
    if (continueBtn) continueBtn.disabled = true;
    if (mobileContinueBtn) mobileContinueBtn.disabled = true;
  } else {
    validationMessage.textContent = "";
    input.setCustomValidity("");
    selectedLength = value;
    if (continueBtn) continueBtn.disabled = false;
    if (mobileContinueBtn) mobileContinueBtn.disabled = false;

    // Update the cord length in the 3D view
    if (window.setCordLength) {
      window.setCordLength(selectedLength);
    }
  }
};

// Function to filter beads based on selected criteria
function filterBeads() {
  const colorFilters = Array.from(
    document.querySelectorAll('input[name="color"]:checked')
  ).map((input) => input.value);
  const sizeFilters = Array.from(
    document.querySelectorAll('input[name="size"]:checked')
  ).map((input) => parseInt(input.value));
  const energyFilters = Array.from(
    document.querySelectorAll('input[name="energy"]:checked')
  ).map((input) => input.value);
  const searchQuery = document
    .querySelector(".search-input")
    .value.toLowerCase();

  const filteredBeads = beadsJSON.beads.filter((bead) => {
    // Check if bead matches color filter
    const colorMatch =
      colorFilters.length === 0 || colorFilters.includes(bead.color);

    // Check if bead matches size filter
    const sizeMatch =
      sizeFilters.length === 0 ||
      bead.sizes.some((size) => sizeFilters.includes(size.size));

    // Check if bead matches energy filter
    const energyMatch =
      energyFilters.length === 0 || energyFilters.includes(bead.energy);

    // Check if bead matches search query
    const searchMatch =
      !searchQuery ||
      bead.name.toLowerCase().includes(searchQuery) ||
      bead.description.toLowerCase().includes(searchQuery);

    return colorMatch && sizeMatch && energyMatch && searchMatch;
  });

  return filteredBeads;
}

// Function to update the bead grid display
function updateBeadGrid() {
  const filteredBeads = filterBeads();
  const beadsContent = document.getElementById("beadsContent");

  if (filteredBeads.length === 0) {
    beadsContent.innerHTML =
      '<p class="no-results">No beads match your selected filters</p>';
    return;
  }

  const beadsHtml = filteredBeads
    .map(
      (bead) => `
      <div class="grid-item" onclick="selectGridItem(this, ${bead.id})">
          <img class="bead-image" src="${bead.img}" alt="${escapeSingleQuotes(
        bead.name
      )}">
          <p class="bead-title">
              ${escapeSingleQuotes(bead.name)}
              <span class="fas fa-circle-info info-icon" 
                    onclick="event.stopPropagation(); showToast('${escapeSingleQuotes(
                      bead.name
                    )}', '${escapeSingleQuotes(bead.description)}', '${
        bead.img
      }')">
              </span>
          </p>
      </div>
  `
    )
    .join("");

  beadsContent.innerHTML = beadsHtml;
}

// Add event listeners for filter changes
function setupFilterListeners() {
  // No auto-filtering on change/input; filtering only happens on Apply
}

// Add styles for no results message
const style = document.createElement("style");
style.textContent = `
  .handsome-bead-menu {
    height: 100%;
    background: #fff;
    border-radius: 18px;
    box-shadow: 0 4px 24px rgba(0,0,0,0.12);
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
    animation: fadeInBeadMenu 0.3s;
    width: 100%;
    box-sizing: border-box;
    margin-left: auto;
    margin-right: auto;
    padding: 20px;
  }
  .bead-menu-close-btn {
    position: absolute;
    top: 12px;
    right: 16px;
    background: transparent;
    border: none;
    font-size: 2rem;
    color: #888;
    cursor: pointer;
    transition: color 0.2s;
  }
  .bead-menu-close-btn:hover {
    color: #e74c3c;
  }
  .bead-menu-image {
    width: 60px !important;
    height: auto;
    object-fit: contain;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
    margin: 0px;
  }
  .bead-menu-title {
    font-size: 1.3rem;
    font-weight: 600;
    margin-bottom: 18px;
    color: #333;
    text-align: center;
  }
  .bead-menu-sizes {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    justify-content: center;
  }
  .bead-size-btn {
    background: #f5f5f5;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 10px 18px;
    font-size: 1rem;
    color: #333;
    cursor: pointer;
    transition: background 0.2s, color 0.2s, border 0.2s;
  }
  .bead-size-btn:hover {
    background: #007bff;
    color: #fff;
    border: 1px solid #007bff;
  }
  .bead-size-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
  }
  .bead-size-price {
    font-weight: bold;
  }
  /* Mobile-specific styles */
  @media (max-width: 768px) {
    .bead-header {
      text-align: center;
    }
    img{
      display : block
    }
    .bead-menu-title {
      font-size: 24px;
      font-weight: 600;
      color: #333;
      margin: 0;
    }
    .bead-type {
      font-size: 14px;
      color: #666;
      margin-top: 5px;
    }
    .bead-sizes-container {
      display: flex;
      flex-direction: column;
      gap: 15px;
      width: 100%;
    }
    .bead-size-option {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px;
      background: #f9f9f9;
      border-radius: 8px;
      border: 1px solid #ddd;
    }
    .bead-size {
      font-size: 18px;
      color: #333;
    }
    .bead-price {
      font-size: 18px;
      color: #333;
      font-weight: bold;
    }
    .add-btn {
      background: #333;
      color: white;
      border: none;
      border-radius: 50%;
      cursor: pointer;
      transition: background-color 0.3s;
    }
    .add-btn:hover {
      background: #555;
    }
  }
  @keyframes fadeInBeadMenu {
    from { opacity: 0; transform: translateY(30px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
document.head.appendChild(style);

// Add this function to render the initial step 1 UI
window.resetSidebarToStep1 = function () {
  // Reset step and history
  currentStep = 0;
  stepHistory = [];
  selectedLength = null;
  selectedCord = null;
  const sidebarBody = document.getElementById("sidebarBody");
  sidebarBody.innerHTML = `
    <p class="sidebar-body-main-heading">Please select the bracelet circumference</p>
    <div class="nav-item" onclick="toggleSection('quickSelection')">
      <i class="fa-solid fa-angles-right nav-item-icon"></i><span class="nav-text">Quick Selection</span>
      <span class="fa-solid fa-chevron-right"></span>
    </div>
    <div id="quickSelection" class="hidden-section">
      <div class="wrap-selection">
        <p>Wrap:</p>
        <button class="selectable-wrap" onclick="selectWrapOption(this)">1</button>
        <button class="selectable-wrap" onclick="selectWrapOption(this)">2</button>
        <button class="selectable-wrap" onclick="selectWrapOption(this)">3</button>
        <span class="fa-regular fa-circle-question help-icon"
          onclick="event.stopPropagation(); 
                              showToast('How to measure your wrist size?', 
                                          'Wrist circumference + 2 cm <br/><br/> 1. First, use a measuring tape to measure the circumference of your wrist where you usually wear your bracelet. If you do not have a measuring tape, you can use a strip of paper, ribbon, or string, and wrap it around your wrist to take the measurement. <br/><br/>2. If you are using a strip of paper, ribbon, or string, mark the endpoint and then measure the length with a ruler to get the wrist circumference. To ensure a comfortable fit, add 2 cm to your wrist measurement to determine the ideal bracelet circumference.')">
        </span>
      </div>
      
      <div class="selectable" data-wrap="1"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">17cm</h3>
        <span class="sel-circum-text">Suitable for women with slimmer wrists</span>
      </div>
      <div class="selectable" data-wrap="1"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">18cm</h3>
        <span class="sel-circum-text">Suitable for most women</span>
      </div>
      <div class="selectable" data-wrap="1"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">19cm</h3>
        <span class="sel-circum-text">Suitable for women who like a loose fit or men like a snug fit</span>
      </div>
      <div class="selectable" data-wrap="1"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">20cm</h3>
        <span class="sel-circum-text">Suitable for most men</span>
      </div>
      <div class="selectable" data-wrap="1"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">21cm</h3>
        <span class="sel-circum-text">Suitable for men with thicker wrists</span>
      </div>

      <div class="selectable" data-wrap="2"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">34cm</h3>
        <span class="sel-circum-text">Suitable for women with slimmer wrists</span>
      </div>
      <div class="selectable" data-wrap="2"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">36cm</h3>
        <span class="sel-circum-text">Suitable for most women</span>
      </div>
      <div class="selectable" data-wrap="2"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">38cm</h3>
        <span class="sel-circum-text">Suitable for women who like a loose fit or men like a snug fit</span>
      </div>
      <div class="selectable" data-wrap="2"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">40cm</h3>
        <span class="sel-circum-text">Suitable for most men</span>
      </div>
      <div class="selectable" data-wrap="2"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">42cm</h3>
        <span class="sel-circum-text">Suitable for men with thicker wrists</span>
      </div>
      
      <div class="selectable" data-wrap="3"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">51cm</h3>
        <span class="sel-circum-text">Suitable for women with slimmer wrists</span>
      </div>
      <div class="selectable" data-wrap="3"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">54cm</h3>
        <span class="sel-circum-text">Suitable for most women</span>
      </div>
      <div class="selectable" data-wrap="3"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">57cm</h3>
        <span class="sel-circum-text">Suitable for women who like a loose fit or men like a snug fit</span>
      </div>
      <div class="selectable" data-wrap="3"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">60cm</h3>
        <span class="sel-circum-text">Suitable for most men</span>
      </div>
      <div class="selectable" data-wrap="3"  onclick="selectOption(this)">
        <h3 class="sel-circum-heading">63cm</h3>
        <span class="sel-circum-text">Suitable for men with thicker wrists</span>
      </div>
    </div>
    <div class="nav-item" onclick="toggleSection('customLength')">
      <i class="fa-regular fa-user nav-item-icon"></i><span class="nav-text">Custom Length</span>
      <span class="fa-solid fa-chevron-right"></span>
    </div>
    <div id="customLength" class="hidden-section custom-length-field">
      <div class="input-wrapper">
        <input type="number" 
               placeholder="Circumference (cm)" 
               min="17" 
               max="63" 
               step="0.1"
               id="customLengthInput"
               oninput="validateCustomLength(this)">
        <span class="validation-message" id="lengthValidationMessage"></span>
      </div>
    </div>
  `;
  // Always show continue button in step 1
  const continueBtn = document.querySelector(".continue-btn");
  if (continueBtn) continueBtn.style.display = "block";

  const braceletSizeDisplay = document.getElementById("braceletSizeDisplay");
  const beadCountDisplay = document.getElementById("beadCountDisplay");

  if (braceletSizeDisplay) {
    braceletSizeDisplay.textContent = "17 cm";
  }

  if (beadCountDisplay) {
    beadCountDisplay.textContent = "0";
  }
};

// Add the applyBeadFilters function
window.applyBeadFilters = function () {
  updateBeadGrid();
  const filterSection = document.getElementById("filterSection");
  if (filterSection) filterSection.classList.add("hidden");
};

// Add bead with size and return to grid
window.addBeadWithSize = function (id, size, event) {
  if (event) event.stopPropagation(); // Prevent closing modal on desktop
  if (window.addBeadWithSizeToBracelet) {
    window
      .addBeadWithSizeToBracelet(id, size)
      .then(() => {
        // Do not close the menu, just update UI if needed
      })
      .catch((error) => {
        console.error("Error adding bead:", error);
      });
  }
};

// Function to render bead selection content on mobile
window.changeMobileBeadSelectionContent = function (pushHistory = false) {
  let mobileSidebarBody = document.getElementById("mobileSidebarBody");
  if (pushHistory) {
    stepHistory.push(mobileSidebarBody.innerHTML);
  }
  mobileSidebarBody.classList.add("hidden");

  // Destroy existing Swiper instance if it exists
  const existingSwiper = document.querySelector(".swiper-container")?.swiper;
  if (existingSwiper) {
    existingSwiper.destroy(true, true);
  }

  setTimeout(() => {
    function renderBead(bead) {
      return `
        <div class="swiper-slide">
          <div class="grid-item" onclick="selectGridItem(this, ${bead.id})">
            <img class="bead-image" src="${bead.img}" alt="${escapeSingleQuotes(
        bead.name
      )}">
            <p class="bead-title">
              ${escapeSingleQuotes(bead.name)}
              <span class="fas fa-circle-info info-icon" 
                    onclick="event.stopPropagation(); showToast('${escapeSingleQuotes(
                      bead.name
                    )}', '${escapeSingleQuotes(bead.description)}', '${
        bead.img
      }')">
              </span>
            </p>
          </div>
        </div>
      `;
    }

    const beadsContent = beadsJSON.beads.map(renderBead).join("");
    mobileSidebarBody.innerHTML = `
    <div class="search-filter-container">
              <input type="text" class="search-input" placeholder="Search...">
              <button class="filter-btn" onclick="toggleFilterSection()">
                  <i class="fa-solid fa-sliders filter-btn-icon"></i> Filter
              </button>
          </div>

          <!-- Hidden Filter Section -->
          <div id="filterSection" class="filter-container hidden">
  
              <!-- Color Filter -->
              <div class="filter-group">
                  <h4>Color</h4>
                  <div class="checkbox-group">
                      <label><input type="checkbox" name="color" value="Red & Pink"> Red & Pink</label>
                      <label><input type="checkbox" name="color" value="Yellow, Orange & Brown"> Yellow, Orange & Brown</label>
                      <label><input type="checkbox" name="color" value="Green"> Green</label>
                      <label><input type="checkbox" name="color" value="Blue"> Blue</label>
                      <label><input type="checkbox" name="color" value="Purple"> Purple</label>
                      <label><input type="checkbox" name="color" value="White & Silver"> White & Silver</label>
                      <label><input type="checkbox" name="color" value="Black"> Black</label>
                      <label><input type="checkbox" name="color" value="Multicolor"> Multicolor</label>
                  </div>
              </div>

              <!-- Size Filter -->
              <div class="filter-group">
                  <h4>Size</h4>
                  <div class="checkbox-group">
                      <label><input type="checkbox" name="size" value="6"> 6mm</label>
                      <label><input type="checkbox" name="size" value="8"> 8mm</label>
                      <label><input type="checkbox" name="size" value="10"> 10mm</label>
                      <label><input type="checkbox" name="size" value="12"> 12mm</label>
                      <label><input type="checkbox" name="size" value="14"> 14mm</label>
                      <label><input type="checkbox" name="size" value="16"> 16mm</label>
                      <label><input type="checkbox" name="size" value="18"> 18mm</label>
                      <label><input type="checkbox" name="size" value="20"> 20mm</label>
                  </div>
              </div>

              <!-- Energy Filter -->
              <div class="filter-group">
                  <h4>Energy</h4>
                  <div class="checkbox-group">
                      <label><input type="checkbox" name="energy" value="Wealth & Career"> Wealth & Career</label>
                      <label><input type="checkbox" name="energy" value="Love & Relationships"> Love & Relationships</label>
                      <label><input type="checkbox" name="energy" value="Health & Vitality"> Health & Vitality</label>
                      <label><input type="checkbox" name="energy" value="Calm & Relaxation"> Calm & Relaxation</label>
                      <label><input type="checkbox" name="energy" value="Intuition & Spirituality"> Intuition & Spirituality</label>
                      <label><input type="checkbox" name="energy" value="Protection & Shielding"> Protection & Shielding</label>
                  </div>
              </div>

              <button class="apply-filter-btn" onclick="applyBeadFilters()">Apply</button>
          </div>
      <div class="tab-swiper-container swiper-container">
            <div class="swiper-wrapper">
              <div class="swiper-slide">
                <div class="tab active" style="text-align: center" id="beadsTabButton" onclick="showBeads()">Beads</div>
              </div>
              <div class="swiper-slide">
                <div class="tab" id="accessoriesTabButton" onclick="showAccessories()">Accessories</div>
              </div>
              <div class="swiper-slide">
                <div class="tab active" style="text-align: center" id="beadsTabButton" onclick="showBeads()">Beads</div>
              </div>
              <div class="swiper-slide">
                <div class="tab" id="accessoriesTabButton" onclick="showAccessories()">Accessories</div>
              </div>
            </div>
          </div>
      
      <div id="beadsContent" class="swiper-container">
        <div class="swiper-wrapper">
          ${beadsContent}
        </div>
      </div>
      <div id="accessoriesContent" class="grid-container" style="display: none;">
        <p>Accessories content goes here</p>
      </div>
      <div class="toast" id="infoToast">
        <div class="toast-header"> 
          <img src="/img" alt="Bead Image" class="toast-img" id="toastImg" />
          <span id="toastTitle" class="toast-title">Toast Title</span>
          <button class="close-btn" onclick="closeToast()">×</button>
        </div>
        <div class="toast-body">
          <p id="toastMessage">Your message here</p>
        </div>
      </div>
    `;
    mobileSidebarBody.classList.remove("hidden");

    // Ensure back button visibility
    const backBtn = mobileSidebarBody.querySelector(".back-btn");
    if (backBtn) backBtn.style.display = "block";

    // Initialize Swiper
    new Swiper(".swiper-container", {
      slidesPerView: 3,
      spaceBetween: 10,
      navigation: {
        nextEl: ".swiper-button-next",
        prevEl: ".swiper-button-prev",
      },
      pagination: {
        el: ".swiper-pagination",
        clickable: true,
      },
      breakpoints: {
        768: {
          slidesPerView: 3,
          spaceBetween: 10,
        },
        320: {
          slidesPerView: 3,
          spaceBetween: 10,
        },
      },
    });

    // Setup filter listeners
    setupFilterListeners();
  }, 300);
};

// Update closeBeadMenu to use the new function for mobile
window.closeBeadMenu = function () {
  const sidebarBody = document.getElementById("sidebarBody");
  const mobileSidebarBody = document.getElementById("mobileSidebarBody");
  if (sidebarBody) sidebarBody.innerHTML = "";
  if (mobileSidebarBody) {
    mobileSidebarBody.innerHTML = "";
    // Revert to bead selection content on mobile
    if (window.innerWidth <= 768) {
      changeMobileBeadSelectionContent();
    } else {
      changeBeadSelectionContent(true);
    }
  }
  // On desktop, also revert to bead selection content instead of previous step
  if (window.innerWidth > 768 && sidebarBody) {
    changeBeadSelectionContent(false);
  }
};

// Add a function to add a bead with size but NOT close the menu
window.addBeadWithSizeNoClose = function (id, size) {
  if (window.addBeadWithSizeToBracelet) {
    window.addBeadWithSizeToBracelet(id, size);
  }
};

/* Add styles for handsome bead menu */
const handsomeBeadMenuStyle = document.createElement("style");
handsomeBeadMenuStyle.textContent = `
.handsome-bead-menu {
height : 100%;
background: #fff;
border-radius: 18px;
box-shadow: 0 4px 24px rgba(0,0,0,0.12);
display: flex;
flex-direction: column;
align-items: center;
position: relative;
animation: fadeInBeadMenu 0.3s;
width: 100%;
box-sizing: border-box;
margin-left: auto;
margin-right: auto;
}
.bead-menu-close-btn {
position: absolute;
top: 12px;
right: 16px;
background: transparent;
border: none;
font-size: 2rem;
color: #888;
cursor: pointer;
transition: color 0.2s;
}
.bead-menu-close-btn:hover {
color: #e74c3c;
}
.bead-menu-image {
width: 90px;
height: auto;
object-fit: contain;
border-radius: 50%;
margin-bottom: 18px;
box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}
.bead-menu-title {
font-size: 1.3rem;
font-weight: 600;
margin-bottom: 18px;
color: #333;
text-align: center;
}
.bead-menu-sizes {
display: flex;
flex-wrap: wrap;
gap: 12px;
justify-content: center;
}
.bead-size-btn {
background: #f5f5f5;
border: 1px solid #ddd;
border-radius: 8px;
padding: 10px 18px;
font-size: 1rem;
color: #333;
cursor: pointer;
transition: background 0.2s, color 0.2s, border 0.2s;
}
.bead-size-btn:hover {
background: #007bff;
color: #fff;
border: 1px solid #007bff;
}
@keyframes fadeInBeadMenu {
from { opacity: 0; transform: translateY(30px); }
to { opacity: 1; transform: translateY(0); }
}
`;
document.head.appendChild(handsomeBeadMenuStyle);

document.addEventListener("DOMContentLoaded", () => {
  const braceletSizeDisplay = document.getElementById("braceletSizeDisplay");
  const beadCountDisplay = document.getElementById("beadCountDisplay");
  window.updateBraceletDisplays();

  if (braceletSizeDisplay) {
    braceletSizeDisplay.textContent = "17 cm";
  }

  if (beadCountDisplay) {
    beadCountDisplay.textContent = "0";
  }
});

window.seachOpen = function () {
  const searchBars = document.querySelectorAll(".search-filter-container");
  console.log({ searchBars });

  searchBars.forEach((el) => {
    el.style.display = "flex";
  });

  const searchIcon = document.getElementById("searchIcon");
  const closeIcon = document.getElementById("closeIcon");
  const searchInput = document.getElementById("mobileSearchInput");

  searchIcon.style.display = "none";
  closeIcon.style.display = "flex";
  searchInput.value = "";
};

window.seachClose = function () {
  const searchBars = document.querySelectorAll(".search-filter-container");

  searchBars.forEach((el) => {
    el.style.display = "none";
  });

  const searchIcon = document.getElementById("searchIcon");
  const closeIcon = document.getElementById("closeIcon");
  const searchInput = document.getElementById("mobileSearchInput");

  searchIcon.style.display = "flex";
  closeIcon.style.display = "none";
  searchInput.value = "";
};

window.toggleSearchBar = function () {
  const searchBars = document.querySelectorAll(".search-filter-container");

  let anyVisible = false;
  searchBars.forEach((el) => {
    if (el.style.display !== "none" && el.style.display !== "") {
      anyVisible = true;
    }
  });

  if (anyVisible) {
    window.seachClose();
  } else {
    window.seachOpen();
  }
};
