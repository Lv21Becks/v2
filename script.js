let projects = [],
  currentUser = null,
  currentProjectId = null,
  pendingAction = null;
let slideshowInterval = null,
  currentCategory = "All",
  searchDebounceTimer = null;
const STORAGE_KEY = "greenfund_projects",
  USER_KEY = "greenfund_user";
function init() {
  loadProjects();
  checkAuth();
  updateAuthButton();
  const hamburger = document.querySelector(".hamburger");
  if (hamburger) {
    hamburger.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMobileMenu();
      hamburger.setAttribute(
        "aria-expanded",
        hamburger.getAttribute("aria-expanded") === "true" ? "false" : "true"
      );
    });
  }
  const fileInput = document.getElementById("project-image-file");
  fileInput?.addEventListener("change", handleImageUpload);
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  const lastView = localStorage.getItem("lastView") || "home";
  const lastProjectId = localStorage.getItem("lastProjectId");
  if (lastView === "project-detail" && lastProjectId) {
    showProjectDetail(lastProjectId);
  } else if (lastView === "create") {
    showView("create");
  } else {
    showView("home");
  }
  document.body.classList.add("loaded");
  window.addEventListener("popstate", (event) => {
    if (event.state?.view) {
      showView(event.state.view, event.state.projectId, true);
    } else {
      showView("home", null, true);
    }
  });
  if (!history.state) {
    history.replaceState(
      { view: lastView, projectId: lastProjectId },
      "",
      `#${lastView}`
    );
  }
  document.addEventListener("click", (e) => {
    const mobileMenu = document.getElementById("mobile-menu");
    const overlay = document.getElementById("mobile-menu-overlay");
    const hamburger = document.querySelector(".hamburger");
    const isClickInsideMenu = mobileMenu?.contains(e.target);
    const isClickOnHamburger = hamburger?.contains(e.target);
    if (
      mobileMenu?.classList.contains("active") &&
      !isClickInsideMenu &&
      !isClickOnHamburger
    ) {
      closeMobileMenu();
    }
    const searchBar = document.getElementById("search-bar");
    if (searchBar?.classList.contains("show")) {
      const searchBtn =
        e.target.closest('[onclick*="toggleSearch"]') ||
        e.target.closest(".mobile-search-btn") ||
        e.target.closest(".desktop-search-btn");
      const isClickInside = searchBar.contains(e.target);
      if (!searchBtn && !isClickInside) {
        searchBar.classList.remove("show");
      }
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLoginModal();
      const searchBar = document.getElementById("search-bar");
      if (searchBar?.classList.contains("show")) {
        searchBar.classList.remove("show");
      }
    }
  });
}
function initHeroSlideshow() {
  if (slideshowInterval) clearInterval(slideshowInterval);
  let currentSlide = 0;
  const slides = document.querySelectorAll(".hero-slide");
  if (!slides.length) return;
  slides.forEach((s) => s.classList.remove("active"));
  slides[currentSlide].classList.add("active");
  slideshowInterval = setInterval(() => {
    slides[currentSlide].classList.remove("active");
    currentSlide = (currentSlide + 1) % slides.length;
    slides[currentSlide].classList.add("active");
  }, 4000);
}
function pauseSlideshow() {
  if (slideshowInterval) clearInterval(slideshowInterval);
}
function resumeSlideshow() {
  initHeroSlideshow();
}
function loadProjects() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    projects = stored ? JSON.parse(stored) : [];
  } catch (e) {
    projects = [];
    showToast("Error loading projects", "error");
  }
}
function saveProjects() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch (e) {
    showToast("Error saving project", "error");
  }
}
function checkAuth() {
  try {
    const user = localStorage.getItem(USER_KEY);
    if (user) currentUser = user;
  } catch (e) {}
}
function showView(viewName, projectId = null, isPopState = false) {
  if (viewName !== "home" && slideshowInterval) {
    clearInterval(slideshowInterval);
    slideshowInterval = null;
  }
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  const targetView = document.getElementById(`${viewName}-view`);
  if (targetView) targetView.classList.remove("hidden");
  localStorage.setItem("lastView", viewName);
  if (projectId) localStorage.setItem("lastProjectId", projectId);
  const searchBar = document.getElementById("search-bar");
  if (searchBar) {
    searchBar.classList.remove("show");
    document
      .querySelectorAll(".desktop-search-btn, .mobile-search-btn")
      .forEach((btn) => {
        btn.style.display = viewName === "home" ? "block" : "none";
      });
  }
  const isCreateView = viewName === "create";
  const desktopBtn = document.querySelector(
    ".desktop-menu.start-fundraiser-btn"
  );
  const mobileBtn = document.querySelector(
    "#mobile-menu .start-fundraiser-btn"
  );
  if (desktopBtn) {
    if (isCreateView) {
      desktopBtn.style.setProperty("display", "none", "important");
    } else {
      desktopBtn.style.removeProperty("display");
    }
  }
  if (mobileBtn) {
    mobileBtn.style.display = isCreateView ? "none" : "block";
  }
  if (viewName === "home") {
    renderProjects();
    updateStats();
    initHeroSlideshow();
  }
  if (viewName !== "home") window.scrollTo(0, 0);
  const stateData = { view: viewName };
  if (projectId) stateData.projectId = projectId;
  if (!isPopState) {
    if (
      !history.state ||
      history.state.view !== viewName ||
      history.state.projectId !== projectId
    ) {
      history.pushState(
        stateData,
        "",
        `#${viewName}${projectId ? "/" + projectId : ""}`
      );
    }
  }
  closeMobileMenu();
}
function toggleMobileMenu() {
  const mobileMenu = document.getElementById("mobile-menu");
  const overlay = document.getElementById("mobile-menu-overlay");
  const body = document.body;
  const isActive = mobileMenu.classList.contains("active");
  if (isActive) {
    mobileMenu.classList.remove("active");
    overlay.classList.remove("active");
    body.classList.remove("menu-open");
  } else {
    mobileMenu.classList.add("active");
    overlay.classList.add("active");
    body.classList.add("menu-open");
  }
}
function closeMobileMenu() {
  const mobileMenu = document.getElementById("mobile-menu");
  const overlay = document.getElementById("mobile-menu-overlay");
  const body = document.body;
  if (mobileMenu) mobileMenu.classList.remove("active");
  if (overlay) overlay.classList.remove("active");
  if (body) body.classList.remove("menu-open");
}
function toggleSearch(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const searchBar = document.getElementById("search-bar");
  if (!searchBar) return;
  const isHomeView = !document
    .getElementById("home-view")
    .classList.contains("hidden");
  if (!isHomeView) return;
  const isCurrentlyShown = searchBar.classList.contains("show");
  if (isCurrentlyShown) {
    searchBar.classList.remove("show");
  } else {
    searchBar.classList.add("show");
    setTimeout(() => {
      const input = document.getElementById("search-input");
      if (input) input.focus();
    }, 100);
  }
}
function handleStartFundraiser() {
  if (!currentUser) {
    pendingAction = { type: "create" };
    document.getElementById("login-modal").classList.remove("hidden");
    showToast("Please login to start a fundraiser");
    return;
  }
  const form = document.getElementById("fundraiser-form");
  if (form) form.reset();
  document.getElementById("edit-project-id").value = "";
  document.getElementById("form-title").textContent = "Start Your Fundraiser";
  document.getElementById("fundraiser-submit").textContent =
    "Create Fundraiser";
  const preview = document.getElementById("image-preview");
  if (preview) preview.classList.add("hidden");
  document.getElementById("project-image-data").value = "";
  document
    .querySelectorAll("#fundraiser-form .text-red-600")
    .forEach((e) => e.classList.add("hidden"));
  showView("create");
  closeMobileMenu();
}
function handleAuth() {
  if (currentUser) {
    const username = currentUser;
    currentUser = null;
    localStorage.removeItem(USER_KEY);
    updateAuthButton();
    showToast(`Goodbye, ${username}! You've been logged out.`, "success");
    showView("home");
  } else {
    document.getElementById("login-modal").classList.remove("hidden");
  }
  closeMobileMenu();
}
function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("username-input").value.trim();
  const errorEl = document.getElementById("username-input-error");
  errorEl.classList.add("hidden");
  if (!username) {
    errorEl.textContent = "Please enter a username";
    errorEl.classList.remove("hidden");
    showToast("Please enter a username", "error");
    return;
  }
  if (username.length > 50) {
    errorEl.textContent = "Username must be 50 characters or less";
    errorEl.classList.remove("hidden");
    showToast("Username too long", "error");
    return;
  }
  currentUser = username;
  localStorage.setItem(USER_KEY, username);
  updateAuthButton();
  closeLoginModal();
  showToast(`Welcome, ${username}!`, "success");
  if (pendingAction) {
    if (pendingAction.type === "create") showView("create");
    else if (pendingAction.type === "donate" && pendingAction.projectId)
      showProjectDetail(pendingAction.projectId);
    pendingAction = null;
  }
  closeMobileMenu();
}
function closeLoginModal() {
  const modal = document.getElementById("login-modal");
  const input = document.getElementById("username-input");
  const errorEl = document.getElementById("username-input-error");
  if (modal) modal.classList.add("hidden");
  if (input) input.value = "";
  if (errorEl) errorEl.classList.add("hidden");
}
function updateAuthButton() {
  const text = currentUser ? "Logout" : "Login";
  document.getElementById("auth-btn").textContent = text;
  document.getElementById("mobile-auth-btn").textContent = text;
}
function renderProjects(filteredProjects = null) {
  const grid = document.getElementById("projects-grid");
  if (!grid) return;
  const projectsToRender = filteredProjects || projects;
  if (!projectsToRender.length) {
    grid.innerHTML = `<div class="col-span-full text-center py-12"><p class="text-4xl mb-4">Search</p><p class="text-xl font-semibold text-gray-700 mb-2">No projects found</p><p class="text-gray-500">Start a new fundraiser to get things going!</p><button onclick="handleStartFundraiser(); closeMobileMenu()" class="mt-4 text-emerald-600 hover:text-emerald-700 font-semibold">Create Fundraiser</button></div>`;
    return;
  }
  grid.innerHTML = projectsToRender.map((p) => createProjectCard(p)).join("");
  attachCardClickHandlers();
}
function createProjectCard(project) {
  const raised = calculateRaised(project);
  const progress = Math.min(100, Math.round((raised / project.goal) * 100));
  const donorsCount = project.donations?.length || 0;
  const badgeClass = `badge-${
    project.category.toLowerCase() === "all"
      ? "all"
      : project.category.toLowerCase()
  }`;
  return `<div class="project-card bg-white rounded-xl shadow-sm overflow-hidden cursor-pointer" data-project-id="${
    project.id
  }"><img src="${
    project.image || "https://via.placeholder.com/400x250?text=No+Image"
  }" alt="${escapeHtml(
    project.title
  )}" class="w-full h-48 object-cover" onerror="this.src='https://via.placeholder.com/400x250?text=Image+Not+Found'"><div class="p-5"><span class="${badgeClass} inline-block mb-2">${escapeHtml(
    project.category
  )}</span><h3 class="text-xl font-bold mb-2 line-clamp-2">${escapeHtml(
    project.title
  )}</h3><p class="text-gray-600 text-sm mb-4 line-clamp-2">${escapeHtml(
    project.shortDesc
  )}</p><p class="text-2xl font-bold text-emerald-600 mb-2">${formatNaira(
    raised
  )} <span class="text-sm text-gray-500">of ${formatNaira(
    project.goal
  )}</span></p><div class="w-full bg-gray-200 rounded-full h-2 mb-3"><div class="bg-emerald-600 h-2 rounded-full transition-all duration-500" style="width: ${progress}%"></div></div><div class="flex justify-between text-sm text-gray-600"><span>${progress}% funded</span><span>${donorsCount} donor${
    donorsCount !== 1 ? "s" : ""
  }</span></div></div></div>`;
}
function attachCardClickHandlers() {
  const grid = document.getElementById("projects-grid");
  if (grid) {
    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".project-card");
      if (card) {
        showProjectDetail(card.dataset.projectId);
        closeMobileMenu();
      }
    });
  }
}
function showProjectDetail(projectId) {
  currentProjectId = projectId;
  localStorage.setItem("lastProjectId", projectId);
  localStorage.setItem("lastView", "project-detail");
  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    showToast("Project not found", "error");
    showView("home");
    return;
  }
  const raised = calculateRaised(project);
  const progress = Math.min(100, Math.round((raised / project.goal) * 100));
  const donorsCount = project.donations?.length || 0;
  const badgeClass = `badge-${
    project.category.toLowerCase() === "all"
      ? "all"
      : project.category.toLowerCase()
  }`;
  document.getElementById("project-detail-image").src =
    project.image || "https://via.placeholder.com/800x450?text=No+Image";
  document.getElementById("project-detail-image").onerror = function () {
    this.src = "https://via.placeholder.com/800x450?text=Image+Not+Found";
  };
  const badgeEl = document.getElementById("project-detail-badge");
  badgeEl.className = `${badgeClass} inline-block px-3 py-1 rounded-full text-sm font-semibold mb-2`;
  badgeEl.textContent = project.category;
  document.getElementById("project-detail-title").textContent = project.title;
  document.getElementById("project-detail-description").textContent =
    project.longDesc;
  document.getElementById(
    "project-detail-creator"
  ).textContent = `@${project.creator}`;
  document.getElementById("project-detail-raised").textContent =
    formatNaira(raised);
  document.getElementById("project-detail-goal").textContent = formatNaira(
    project.goal
  );
  const progressBar = document.getElementById("project-detail-progress");
  progressBar.style.setProperty("--progress-width", `${progress}%`);
  document.getElementById(
    "project-detail-progress-text"
  ).textContent = `${progress}% funded`;
  document.getElementById(
    "project-detail-donors-count"
  ).textContent = `${donorsCount} donor${donorsCount !== 1 ? "s" : ""}`;
  const actionsEl = document.getElementById("project-actions");
  if (actionsEl)
    actionsEl.classList.toggle("hidden", project.creator !== currentUser);
  const donorList = document.getElementById("project-detail-donors");
  if (!project.donations?.length) {
    donorList.innerHTML =
      '<p class="text-gray-500 text-center py-4">No donations yet. Be the first!</p>';
  } else {
    const sorted = [...project.donations].sort(
      (a, b) => b.timestamp - a.timestamp
    );
    donorList.innerHTML = sorted
      .map(
        (d) =>
          `<div class="donor-item p-4 rounded-lg border-l-4 border-emerald-500 bg-gray-50"><div class="flex justify-between items-start"><div><p class="font-semibold text-gray-900">${escapeHtml(
            d.name || "Anonymous"
          )}</p><p class="text-sm text-gray-500">${formatRelativeTime(
            d.timestamp
          )}</p></div><p class="font-bold text-emerald-600">${formatNaira(
            d.amount
          )}</p></div></div>`
      )
      .join("");
  }
  showView("project-detail", projectId);
}
function setDonationAmount(amount) {
  const input = document.getElementById("donation-amount");
  if (input) input.value = amount;
}
function handleDonation(e) {
  e.preventDefault();
  if (!currentUser) {
    pendingAction = { type: "donate", projectId: currentProjectId };
    document.getElementById("login-modal").classList.remove("hidden");
    showToast("Please login to donate");
    return;
  }
  const project = projects.find((p) => p.id === currentProjectId);
  if (!project) {
    showToast("Project not found", "error");
    return;
  }
  const amount = parseInt(document.getElementById("donation-amount").value);
  const name = document.getElementById("donor-name").value.trim();
  const amountError = document.getElementById("donation-amount-error");
  const nameError = document.getElementById("donor-name-error");
  amountError.classList.add("hidden");
  nameError.classList.add("hidden");
  if (isNaN(amount) || amount <= 0) {
    amountError.textContent = "Please enter a valid amount";
    amountError.classList.remove("hidden");
    showToast("Invalid donation amount", "error");
    return;
  }
  if (amount > 100000000) {
    amountError.textContent = "Maximum donation is ₦100,000,000";
    amountError.classList.remove("hidden");
    showToast("Donation amount too large", "error");
    return;
  }
  if (name.length > 100) {
    nameError.textContent = "Name must be 100 characters or less";
    nameError.classList.remove("hidden");
    showToast("Name too long", "error");
    return;
  }
  const donation = { name: name || "Anonymous", amount, timestamp: Date.now() };
  if (!project.donations) project.donations = [];
  project.donations.push(donation);
  saveProjects();
  document.getElementById("donation-amount").value = "";
  document.getElementById("donor-name").value = "";
  showProjectDetail(currentProjectId);
  updateStats();
  showToast(`Thank you for donating ${formatNaira(amount)}!`, "success");
}
function handleImageUpload(e) {
  const file = e.target.files[0];
  const preview = document.getElementById("image-preview");
  const previewImg = document.getElementById("preview-img");
  const errorEl = document.getElementById("project-image-error");
  errorEl.classList.add("hidden");
  if (!file) {
    preview.classList.add("hidden");
    document.getElementById("project-image-data").value = "";
    return;
  }
  const validTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
  ];
  if (!validTypes.includes(file.type)) {
    errorEl.textContent = "Please upload a valid image (JPG, PNG, WebP, GIF)";
    errorEl.classList.remove("hidden");
    showToast("Invalid image format", "error");
    e.target.value = "";
    preview.classList.add("hidden");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    errorEl.textContent = "Image must be under 5MB";
    errorEl.classList.remove("hidden");
    showToast("Image too large", "error");
    e.target.value = "";
    preview.classList.add("hidden");
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    const data = ev.target.result;
    document.getElementById("project-image-data").value = data;
    previewImg.src = data;
    preview.classList.remove("hidden");
  };
  reader.onerror = () => {
    errorEl.textContent = "Failed to read image";
    errorEl.classList.remove("hidden");
    showToast("Failed to read image", "error");
  };
  reader.readAsDataURL(file);
}
function handleFundraiserSubmit(e) {
  e.preventDefault();
  const editId = document.getElementById("edit-project-id").value;
  const category = document.getElementById("project-category").value;
  const title = document.getElementById("project-title").value.trim();
  const goal = parseInt(document.getElementById("project-goal").value);
  const imageData = document.getElementById("project-image-data").value;
  const shortDesc = document.getElementById("project-short-desc").value.trim();
  const longDesc = document.getElementById("project-long-desc").value.trim();
  document
    .querySelectorAll("#fundraiser-form .text-red-600")
    .forEach((e) => e.classList.add("hidden"));
  const errors = {};
  if (!category) errors["project-category"] = "Please select a category";
  if (!title) errors["project-title"] = "Please enter a title";
  else if (title.length > 100)
    errors["project-title"] = "Title must be 100 characters or less";
  if (isNaN(goal) || goal <= 0)
    errors["project-goal"] = "Please enter a valid goal";
  else if (goal > 100000000)
    errors["project-goal"] = "Goal cannot exceed ₦100,000,000";
  if (!shortDesc)
    errors["project-short-desc"] = "Please enter a short description";
  else if (shortDesc.length > 150)
    errors["project-short-desc"] = "Short description too long";
  if (!longDesc)
    errors["project-long-desc"] = "Please enter a detailed description";
  let hasErrors = false;
  Object.keys(errors).forEach((id) => {
    const el = document.getElementById(`${id}-error`);
    if (el) {
      el.textContent = errors[id];
      el.classList.remove("hidden");
      hasErrors = true;
    }
  });
  if (hasErrors) {
    showToast("Please fix the errors", "error");
    return;
  }
  const finalImage =
    imageData ||
    `https://via.placeholder.com/800x450/10b981/ffffff?text=${encodeURIComponent(
      category
    )}`;
  if (editId) {
    const project = projects.find((p) => p.id === editId);
    if (project && project.creator === currentUser) {
      Object.assign(project, {
        category,
        title,
        goal,
        image: finalImage,
        shortDesc,
        longDesc,
      });
      showToast("Project updated!");
    } else {
      showToast("You can only edit your own projects", "error");
      return;
    }
  } else {
    projects.unshift({
      id: Date.now().toString(),
      category,
      title,
      goal,
      image: finalImage,
      shortDesc,
      longDesc,
      creator: currentUser,
      createdAt: Date.now(),
      donations: [],
    });
    showToast("Fundraiser created!");
  }
  saveProjects();
  showView("home");
  renderProjects();
  updateStats();
}
function editProject() {
  const project = projects.find((p) => p.id === currentProjectId);
  if (!project || project.creator !== currentUser) {
    showToast("You can only edit your own projects", "error");
    return;
  }
  document.getElementById("form-title").textContent = "Edit Your Fundraiser";
  document.getElementById("fundraiser-submit").textContent =
    "Update Fundraiser";
  document.getElementById("edit-project-id").value = project.id;
  document.getElementById("project-category").value = project.category;
  document.getElementById("project-title").value = project.title;
  document.getElementById("project-goal").value = project.goal;
  document.getElementById("project-short-desc").value = project.shortDesc;
  document.getElementById("project-long-desc").value = project.longDesc;
  if (project.image.startsWith("data:image")) {
    document.getElementById("project-image-data").value = project.image;
    document.getElementById("preview-img").src = project.image;
    document.getElementById("image-preview").classList.remove("hidden");
  } else {
    document.getElementById("image-preview").classList.add("hidden");
  }
  document
    .querySelectorAll("#fundraiser-form .text-red-600")
    .forEach((e) => e.classList.add("hidden"));
  showView("create");
  closeMobileMenu();
}
function deleteProject() {
  const project = projects.find((p) => p.id === currentProjectId);
  if (!project || project.creator !== currentUser) {
    showToast("You can only delete your own projects", "error");
    return;
  }
  if (confirm("Delete this fundraiser?")) {
    projects = projects.filter((p) => p.id !== currentProjectId);
    saveProjects();
    showToast("Fundraiser deleted");
    showView("home");
    renderProjects();
    updateStats();
  }
  closeMobileMenu();
}
function performSearch() {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    const query = (
      document.getElementById("search-input").value || ""
    ).toLowerCase();
    const sortBy = document.getElementById("sort-filter").value;
    let filtered = projects.filter((p) => {
      const matchesSearch =
        !query ||
        [p.title, p.shortDesc, p.category, p.creator].some((field) =>
          field.toLowerCase().includes(query)
        );
      const matchesCategory =
        currentCategory === "All" || p.category === currentCategory;
      return matchesSearch && matchesCategory;
    });
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return b.createdAt - a.createdAt;
        case "trending":
          return calculateRaised(b) - calculateRaised(a);
        case "close-to-target":
          return b.goal - calculateRaised(b) - (a.goal - calculateRaised(a));
        case "most-funded":
          return calculateRaised(b) - calculateRaised(a);
        default:
          return 0;
      }
    });
    renderProjects(filtered);
  }, 300);
}
function filterByCategory(category) {
  currentCategory = category;
  performSearch();
  closeMobileMenu();
}
function clearFilters() {
  document.getElementById("search-input").value = "";
  document.getElementById("sort-filter").value = "newest";
  currentCategory = "All";
  performSearch();
}
function calculateRaised(project) {
  return (project.donations || []).reduce((sum, d) => sum + d.amount, 0);
}
function updateStats() {
  const totalRaised = projects.reduce((sum, p) => sum + calculateRaised(p), 0);
  const activeProjects = projects.length;
  const totalDonors = projects.reduce(
    (sum, p) => sum + (p.donations?.length || 0),
    0
  );
  animateCounter("stat-raised", totalRaised, true);
  animateCounter("stat-projects", activeProjects, false);
  animateCounter("stat-donors", totalDonors, false);
}
function animateCounter(elementId, targetValue, isCurrency = false) {
  const element = document.getElementById(elementId);
  if (!element) return;
  const duration = 2000;
  const startValue = 0;
  const startTime = performance.now();
  function updateCounter(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const currentValue = Math.floor(
      startValue + (targetValue - startValue) * easeOut
    );
    if (isCurrency) {
      element.textContent = formatNaira(currentValue);
    } else {
      element.textContent = currentValue.toLocaleString();
    }
    if (progress < 1) {
      requestAnimationFrame(updateCounter);
    } else {
      if (isCurrency) {
        element.textContent = formatNaira(targetValue);
      } else {
        element.textContent = targetValue.toLocaleString();
      }
    }
  }
  requestAnimationFrame(updateCounter);
}
function formatNaira(amount) {
  return `₦${Number(amount).toLocaleString()}`;
}
function formatRelativeTime(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "Just now";
}
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => {
      toast.style.top = "-100px";
      toast.style.opacity = "0";
    }, 500);
  }, 3000);
}
const STORAGE_THEME_KEY = "greenfund_theme";
function setTheme(isDark) {
  const html = document.documentElement;
  if (isDark) {
    html.setAttribute("data-theme", "dark");
    localStorage.setItem(STORAGE_THEME_KEY, "dark");
    document
      .querySelectorAll("#sun-icon-mobile, #sun-icon-desktop")
      .forEach((i) => i.classList.add("hidden"));
    document
      .querySelectorAll("#moon-icon-mobile, #moon-icon-desktop")
      .forEach((i) => i.classList.remove("hidden"));
  } else {
    html.removeAttribute("data-theme");
    localStorage.setItem(STORAGE_THEME_KEY, "light");
    document
      .querySelectorAll("#sun-icon-mobile, #sun-icon-desktop")
      .forEach((i) => i.classList.remove("hidden"));
    document
      .querySelectorAll("#moon-icon-mobile, #moon-icon-desktop")
      .forEach((i) => i.classList.add("hidden"));
  }
}
function toggleTheme() {
  const isDark = document.documentElement.hasAttribute("data-theme");
  setTheme(!isDark);
}
function applySavedTheme() {
  const saved = localStorage.getItem(STORAGE_THEME_KEY);
  if (saved === "dark") setTheme(true);
  else setTheme(false);
}
const originalInit = init;
init = function () {
  applySavedTheme();
  originalInit();
};
document.addEventListener("DOMContentLoaded", init);
