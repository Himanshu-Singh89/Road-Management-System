// --- STATE MANAGEMENT ---
let users = JSON.parse(localStorage.getItem("rms_users")) || [];
let currentUser = JSON.parse(localStorage.getItem("rms_currentUser")) || null;
let complaints = JSON.parse(localStorage.getItem("rms_complaints")) || [];
let uploadedPhotoBase64 = "";

// --- DOM ELEMENTS ---
const authModal = document.getElementById("authModal");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");
const userControls = document.getElementById("userControls");
const loginWarning = document.getElementById("loginWarning");
const roadForm = document.getElementById("roadForm");
const complaintList = document.getElementById("complaintList");

// --- 1. AUTHENTICATION SYSTEM ---
function updateAuthUI() {
    userControls.innerHTML = "";
    if (currentUser) {
        userControls.innerHTML = `
            <span class="user-badge">👤 ${currentUser.name} (${currentUser.identifier})</span>
            <button class="logout-btn" onclick="logoutUser()">Logout</button>
        `;
        loginWarning.style.display = "none";
    } else {
        userControls.innerHTML = `
            <button class="auth-open-btn" onclick="openAuthModal()">Login / Create Account</button>
        `;
        loginWarning.style.display = "block";
    }
}

function openAuthModal() {
    authModal.style.display = "flex";
}

document.getElementById("closeModal").onclick = () => authModal.style.display = "none";
document.getElementById("openAuthFromBanner").onclick = (e) => {
    e.preventDefault();
    openAuthModal();
};

// Switch between Login & Signup tabs
loginTab.onclick = () => {
    loginTab.classList.add("active-tab");
    signupTab.classList.remove("active-tab");
    loginForm.style.display = "block";
    signupForm.style.display = "none";
};

signupTab.onclick = () => {
    signupTab.classList.add("active-tab");
    loginTab.classList.remove("active-tab");
    signupForm.style.display = "block";
    loginForm.style.display = "none";
};

// Handle Signup
signupForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const name = document.getElementById("signupName").value.trim();
    const identifier = document.getElementById("signupIdentifier").value.trim();
    const password = document.getElementById("signupPassword").value.trim();

    // Check if email or mobile already exists
    const exists = users.some(u => u.identifier.toLowerCase() === identifier.toLowerCase());
    if (exists) {
        alert("An account with this Email or Mobile Number already exists! Please login.");
        return;
    }

    const newUser = { name, identifier, password };
    users.push(newUser);
    localStorage.setItem("rms_users", JSON.stringify(users));

    currentUser = newUser;
    localStorage.setItem("rms_currentUser", JSON.stringify(currentUser));

    signupForm.reset();
    authModal.style.display = "none";
    updateAuthUI();
    alert("Account created successfully! Welcome, " + name);
});

// Handle Login
loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const identifier = document.getElementById("loginIdentifier").value.trim();
    const password = document.getElementById("loginPassword").value.trim();

    const matchedUser = users.find(
        u => u.identifier.toLowerCase() === identifier.toLowerCase() && u.password === password
    );

    if (!matchedUser) {
        alert("Invalid Email/Mobile or Password!");
        return;
    }

    currentUser = matchedUser;
    localStorage.setItem("rms_currentUser", JSON.stringify(currentUser));

    loginForm.reset();
    authModal.style.display = "none";
    updateAuthUI();
    alert("Logged in as " + matchedUser.name);
});

function logoutUser() {
    currentUser = null;
    localStorage.removeItem("rms_currentUser");
    updateAuthUI();
}

// --- 2. LIVE GPS LOCATION ---
document.getElementById("getLocationBtn").addEventListener("click", function () {
    const gpsStatus = document.getElementById("gpsStatus");
    const gpsCoords = document.getElementById("gpsCoords");

    if (!navigator.geolocation) {
        gpsStatus.textContent = "❌ Geolocation is not supported by your browser.";
        return;
    }

    gpsStatus.textContent = "⏳ Fetching your live GPS location...";

    navigator.geolocation.getCurrentPosition(
        function (position) {
            const lat = position.coords.latitude.toFixed(6);
            const lon = position.coords.longitude.toFixed(6);
            gpsCoords.value = `${lat},${lon}`;
            gpsStatus.innerHTML = `✅ Live Location Attached: <b>${lat}, ${lon}</b>`;
        },
        function (error) {
            gpsStatus.textContent = "❌ Unable to fetch location. Please allow location permission in browser.";
        }
    );
});

// --- 3. PHOTO UPLOAD & COMPRESSION ---
document.getElementById("roadPhoto").addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
        const img = new Image();
        img.onload = function () {
            // Compress image so localStorage doesn't get full
            const canvas = document.createElement("canvas");
            const MAX_WIDTH = 500;
            const scaleSize = MAX_WIDTH / img.width;
            canvas.width = MAX_WIDTH;
            canvas.height = img.height * scaleSize;

            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            uploadedPhotoBase64 = canvas.toDataURL("image/jpeg", 0.7);
            document.getElementById("photoPreview").src = uploadedPhotoBase64;
            document.getElementById("photoPreviewContainer").style.display = "block";
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

// --- 4. SUBMIT COMPLAINT ---
roadForm.addEventListener("submit", function (event) {
    event.preventDefault();

    // Check if logged in
    if (!currentUser) {
        alert("Please Login or Create an Account first to submit a road complaint!");
        openAuthModal();
        return;
    }

    const complaint = {
        id: Date.now(),
        date: new Date().toLocaleDateString("en-IN"),
        reportedBy: currentUser.name,
        contact: currentUser.identifier,
        state: document.getElementById("state").value,
        roadType: document.getElementById("roadType").value,
        road: document.getElementById("roadName").value.trim(),
        location: document.getElementById("location").value.trim(),
        gps: document.getElementById("gpsCoords").value,
        problem: document.getElementById("problem").value,
        priority: document.getElementById("priority").value,
        description: document.getElementById("description").value.trim(),
        photo: uploadedPhotoBase64,
        status: "Pending"
    };

    complaints.unshift(complaint); // Nayi complaint sabse upar dikhegi
    saveData();

    // Reset form & previews
    roadForm.reset();
    uploadedPhotoBase64 = "";
    document.getElementById("photoPreviewContainer").style.display = "none";
    document.getElementById("gpsCoords").value = "";
    document.getElementById("gpsStatus").textContent = "No live GPS coordinates attached yet.";

    displayComplaints();
    alert("Complaint submitted successfully!");
});

function saveData() {
    localStorage.setItem("rms_complaints", JSON.stringify(complaints));
}

// --- 5. DISPLAY COMPLAINTS ---
function displayComplaints() {
    complaintList.innerHTML = "";

    const search = document.getElementById("search").value.toLowerCase();
    const filter = document.getElementById("filter").value;

    const filteredComplaints = complaints.filter(item => {
        const matchSearch =
            item.road.toLowerCase().includes(search) ||
            item.location.toLowerCase().includes(search) ||
            item.state.toLowerCase().includes(search) ||
            item.roadType.toLowerCase().includes(search);

        const matchStatus = filter === "All" || item.status === filter;
        return matchSearch && matchStatus;
    });

    if (filteredComplaints.length === 0) {
        complaintList.innerHTML = "<p style='color: #64748b; margin-top: 15px;'>No road complaints found matching your criteria.</p>";
        updateDashboard();
        return;
    }

    filteredComplaints.forEach(item => {
        const div = document.createElement("div");
        div.className = "complaint";

        const priorityClass =
            item.priority === "High" ? "badge-high" :
            item.priority === "Medium" ? "badge-medium" : "badge-low";

        const gpsLinkHTML = item.gps
            ? `<a class="map-link" href="https://www.google.com/maps?q=${item.gps}" target="_blank">📍 View Live GPS Location on Google Maps</a>`
            : "";

        const photoHTML = item.photo
            ? `<div class="complaint-image"><img src="${item.photo}" alt="Road Issue Photo"></div>`
            : "";

        div.innerHTML = `
            <div class="complaint-details">
                <div>
                    <span class="badge badge-road">${item.roadType}</span>
                    <span class="badge ${priorityClass}">${item.priority} Priority</span>
                </div>
                <h3>${item.road} — <small style="color:#475569;">${item.state}</small></h3>
                <p><strong>📍 Location:</strong> ${item.location}</p>
                <p><strong>⚠️ Problem:</strong> ${item.problem}</p>
                <p><strong>📝 Details:</strong> ${item.description}</p>
                <p><strong>👤 Reported By:</strong> ${item.reportedBy} (${item.contact}) on ${item.date}</p>
                <p class="${item.status === "Resolved" ? "resolved-status" : "pending-status"}">Status: ${item.status}</p>
                ${gpsLinkHTML}
                <div class="action-btns" id="actions-${item.id}"></div>
            </div>
            ${photoHTML}
        `;

        complaintList.appendChild(div);

        // Action Buttons (Resolve & Delete)
        const actionContainer = document.getElementById(`actions-${item.id}`);

        if (item.status === "Pending") {
            const resolveBtn = document.createElement("button");
            resolveBtn.textContent = "✅ Mark Resolved";
            resolveBtn.className = "resolve-btn";
            resolveBtn.onclick = () => {
                item.status = "Resolved";
                saveData();
                displayComplaints();
            };
            actionContainer.appendChild(resolveBtn);
        }

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "🗑️ Delete";
        deleteBtn.className = "delete-btn";
        deleteBtn.onclick = () => {
            complaints = complaints.filter(c => c.id !== item.id);
            saveData();
            displayComplaints();
        };
        actionContainer.appendChild(deleteBtn);
    });

    updateDashboard();
}

function updateDashboard() {
    document.getElementById("total").textContent = complaints.length;
    document.getElementById("pending").textContent = complaints.filter(c => c.status === "Pending").length;
    document.getElementById("resolved").textContent = complaints.filter(c => c.status === "Resolved").length;
}

// Event Listeners for Search & Filter
document.getElementById("search").addEventListener("input", displayComplaints);
document.getElementById("filter").addEventListener("change", displayComplaints);

// Initialize App
updateAuthUI();
displayComplaints();
