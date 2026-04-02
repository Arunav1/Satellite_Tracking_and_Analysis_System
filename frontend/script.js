// ===============================
// SECTION SWITCHING
// ===============================

let satellites = [];
let angle = 0;

const ORBITS = {
  LEO: 120,
  MEO: 180,
  GEO: 240,
};

const COLORS = {
  LEO: "#00d4ff",
  MEO: "#ffd700",
  GEO: "#ff4d4d",
};

function showSection(sectionId) {
  document.querySelectorAll(".section").forEach((sec) => {
    sec.style.display = "none";
  });

  document.getElementById(sectionId).style.display = "block";

  // Load data per page
  if (sectionId === "dashboard") loadDashboard();
  if (sectionId === "visual") startVisualization();
  if (sectionId === "home") loadHomeStats();
}

function loadHomeStats() {
  fetch("http://127.0.0.1:5001/dashboard")
    .then((res) => res.json())
    .then((data) => {
      document.getElementById("homeTotal").innerText = data.total;

      let active = 0;
      data.status.forEach((s) => {
        if (s.status === "Active") active = s.count;
      });

      document.getElementById("homeActive").innerText = active;
    });
}
// ===============================
// LOAD SATELLITES
// ===============================
let satellitesData = [];

function loadSatellites() {
  fetch("http://127.0.0.1:5001/satellites")
    .then((res) => res.json())
    .then((data) => {
      satellitesData = data;
      displaySatellites(data);
    });
}

function displaySatellites(data) {
  let grid = document.getElementById("satGrid");
  grid.innerHTML = "";

  data.forEach((s) => {
    const satCardHTML = `
      <div class="sat-card">
        <div class="status ${s.status.toLowerCase()}">${s.status}</div>
        <h3>${s.name}</h3>
        <p>Type: ${s.type}</p>
        <p>Agency: ${s.agency}</p>
        <div class="sat-card-actions">
          <button class="btn-edit" data-id="${s.satellite_id}" data-action="edit">Edit</button>
          <button class="btn-delete" data-id="${s.satellite_id}" data-action="delete">Delete</button>
        </div>
      </div>
    `;
    grid.innerHTML += satCardHTML;
  });

  // Attach event listeners to all buttons
  document.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      const satelliteId = parseInt(this.dataset.id);
      const satellite = satellitesData.find(
        (s) => s.satellite_id === satelliteId,
      );
      if (satellite) {
        editSatellite(
          satelliteId,
          satellite.name,
          satellite.type,
          satellite.launch_date || "",
          satellite.status,
          satellite.agency_id,
        );
      }
    });
  });

  document.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      console.log("Delete button clicked!");
      const satelliteId = parseInt(this.dataset.id);
      console.log("Satellite ID:", satelliteId);
      const satellite = satellitesData.find(
        (s) => s.satellite_id === satelliteId,
      );
      console.log("Found satellite:", satellite);
      if (satellite) {
        deleteSatellite(satelliteId, satellite.name);
      }
    });
  });
}

function filterSatellites() {
  let input = document.getElementById("searchInput").value.toLowerCase();

  let filtered = satellitesData.filter((s) =>
    s.name.toLowerCase().includes(input),
  );

  displaySatellites(filtered);
}

// ===============================
// LOAD ORBITS
// ===============================

let orbitData = [];
function loadOrbits() {
  fetch("http://127.0.0.1:5001/orbits")
    .then((res) => res.json())
    .then((data) => {
      orbitData = data;
      displayOrbits(data);
    });
}

function displayOrbits(data) {
  let grid = document.getElementById("orbitGrid");
  grid.innerHTML = "";

  data.forEach((o) => {
    let typeClass = o.orbit_type.toLowerCase();

    grid.innerHTML += `
      <div class="orbit-card">
        <div class="orbit-type ${typeClass}">
          ${o.orbit_type}
        </div>
        <h3>${o.name}</h3>
        <p class="altitude">Altitude: ${o.altitude_km} km</p>
      </div>
    `;
  });
}

function filterOrbits() {
  let input = document.getElementById("orbitSearch").value.toLowerCase();

  let filtered = orbitData.filter(
    (o) =>
      o.name.toLowerCase().includes(input) ||
      o.orbit_type.toLowerCase().includes(input) ||
      o.altitude_km.toString().includes(input),
  );

  displayOrbits(filtered);
}
// ===============================
// DASHBOARD (FIXED CHART ISSUE)
// ===============================
function loadDashboard() {
  console.log("Loading dashboard...");

  fetch("http://127.0.0.1:5001/dashboard")
    .then((res) => res.json())
    .then((data) => {
      console.log("DATA RECEIVED:", data);

      // ===== CARDS =====
      document.getElementById("totalSat").innerText = data.total || 0;

      let active = 0;
      let inactive = 0;

      data.status.forEach((s) => {
        if (s.status === "Active") active = s.count;
        if (s.status === "Inactive") inactive = s.count;
      });

      document.getElementById("activeSat").innerText = active;
      document.getElementById("inactiveSat").innerText = inactive;

      // ===== CLEAR OLD CHARTS =====
      document
        .getElementById("orbitChart")
        .replaceWith(document.getElementById("orbitChart").cloneNode(true));
      document
        .getElementById("agencyChart")
        .replaceWith(document.getElementById("agencyChart").cloneNode(true));
      document
        .getElementById("statusChart")
        .replaceWith(document.getElementById("statusChart").cloneNode(true));
      document
        .getElementById("orbitStatusChart")
        .replaceWith(
          document.getElementById("orbitStatusChart").cloneNode(true),
        );

      // ===== SMALL DELAY (CRITICAL) =====
      setTimeout(() => {
        // ===== ORBIT PIE =====
        new Chart(document.getElementById("orbitChart"), {
          type: "pie",
          data: {
            labels: data.orbit.map((o) => o.orbit_type),
            datasets: [
              {
                data: data.orbit.map((o) => o.count),
                backgroundColor: ["#00d4ff", "#ffd700", "#ff4d4d"],
              },
            ],
          },
          options: { responsive: true, maintainAspectRatio: false },
        });

        // ===== AGENCY BAR =====
        new Chart(document.getElementById("agencyChart"), {
          type: "bar",
          data: {
            labels: data.agency.map((a) => a.name),
            datasets: [
              {
                label: "Satellites",
                data: data.agency.map((a) => a.count),
                backgroundColor: "#4da6ff",
              },
            ],
          },
          options: { responsive: true, maintainAspectRatio: false },
        });

        // ===== STATUS =====
        new Chart(document.getElementById("statusChart"), {
          type: "doughnut",
          data: {
            labels: data.status.map((s) => s.status),
            datasets: [
              {
                data: data.status.map((s) => s.count),
                backgroundColor: ["#22c55e", "#ef4444"],
              },
            ],
          },
          options: { responsive: true, maintainAspectRatio: false },
        });

        // ===== ORBIT vs STATUS =====
        new Chart(document.getElementById("orbitStatusChart"), {
          type: "bar",
          data: {
            labels: data.orbit.map((o) => o.orbit_type),
            datasets: [
              {
                label: "Active",
                data: data.orbit.map((o) => Math.floor(o.count * 0.7)),
                backgroundColor: "#22c55e",
              },
              {
                label: "Inactive",
                data: data.orbit.map((o) => Math.floor(o.count * 0.3)),
                backgroundColor: "#ef4444",
              },
            ],
          },
          options: { responsive: true, maintainAspectRatio: false },
        });
      }, 300);

      // ===== TABLE =====
      let table = document.querySelector("#agencyTable tbody");
      table.innerHTML = "";

      data.agency.forEach((a) => {
        table.innerHTML += `
          <tr>
            <td>${a.name}</td>
            <td>${a.count}</td>
          </tr>
        `;
      });
    })
    .catch((err) => {
      console.error("FETCH ERROR:", err);
      alert("Dashboard failed to load. Check backend.");
    });
}

// ===============================
// VISUALIZER (WITH CLICK SUPPORT)
// ===============================
let canvas = document.getElementById("orbitCanvas");
let ctx = canvas.getContext("2d");

let satPositions = []; // ✅ store positions
let selectedSat = null;
let animationStarted = false;

// ===============================
// LOAD DATA
// ===============================
function loadVisualizationData() {
  fetch("http://127.0.0.1:5001/satellites")
    .then((res) => res.json())
    .then((data) => {
      satellites = data;
      startVisualization();
    })
    .catch((err) => console.log("Visualization error:", err));
}

// ===============================
// START ANIMATION
// ===============================
function startVisualization() {
  fetch("http://127.0.0.1:5001/satellites")
    .then((res) => res.json())
    .then((data) => {
      satellites = data;

      if (!animationStarted) {
        // prevent multiple loops
        animationStarted = true;
        animate(); // 🔥 START LOOP
      }
    })
    .catch((err) => console.log("Visualization error:", err));
}

// ===============================
// DRAW LOOP
// ===============================
let hoveredSatellite = null;
canvas.addEventListener("mousemove", function (e) {
  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  hoveredSatellite = null;

  satellites.forEach((sat) => {
    const dx = mouseX - sat.x;
    const dy = mouseY - sat.y;

    if (Math.sqrt(dx * dx + dy * dy) < 8) {
      hoveredSatellite = sat;
    }
  });
});
function draw() {
  // Background
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  let centerX = canvas.width / 2;
  let centerY = canvas.height / 2;

  // Earth
  ctx.beginPath();
  ctx.arc(centerX, centerY, 25, 0, Math.PI * 2);
  ctx.fillStyle = "blue";
  ctx.fill();

  // Orbit circles
  Object.values(ORBITS).forEach((radius) => {
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "white";
    ctx.stroke();
  });

  // Reset positions
  satPositions = [];

  // Group satellites
  let groups = {
    LEO: [],
    MEO: [],
    GEO: [],
  };

  satellites.forEach((sat, i) => {
    if (i % 3 === 0) groups.LEO.push(sat);
    else if (i % 3 === 1) groups.MEO.push(sat);
    else groups.GEO.push(sat);
  });

  // Speed map
  let speedMap = {
    LEO: 0.03,
    MEO: 0.02,
    GEO: 0.01,
  };

  // Draw satellites
  Object.keys(groups).forEach((orbitType) => {
    let sats = groups[orbitType];
    if (sats.length === 0) return;

    let radius = ORBITS[orbitType];

    sats.forEach((sat, i) => {
      let angleStep = (2 * Math.PI) / sats.length;

      let satAngle = angle * speedMap[orbitType] + i * angleStep;

      let x = centerX + radius * Math.cos(satAngle);
      let y = centerY + radius * Math.sin(satAngle);

      // Save for hover
      sat.x = x;
      sat.y = y;

      // 🔥 ADD THIS (FOR CLICK)
      satPositions.push({
        x: x,
        y: y,
        sat: sat,
        orbit: orbitType,
      });

      // Save position (VERY IMPORTANT)
      sat.x = x;
      sat.y = y;

      // Hover effect
      let size = 5;

      if (hoveredSatellite === sat) {
        size = 8;

        ctx.shadowBlur = 25;
        ctx.shadowColor = "white";
      } else {
        ctx.shadowBlur = 10;
        ctx.shadowColor = COLORS[orbitType];
      }

      // Draw satellite
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fillStyle = COLORS[orbitType];
      ctx.fill();

      ctx.shadowBlur = 0;

      // Highlight selected
      if (selectedSat && selectedSat.sat.name === sat.name) {
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.strokeStyle = "white";
        ctx.stroke();
      }

      // Label
      ctx.fillStyle = "white";
      ctx.font = "10px Arial";
      ctx.fillText(sat.name, x + 6, y);
    });
  });

  angle += 0.1;
}

// ===============================
// CLICK DETECTION
// ===============================
canvas.addEventListener("click", function (e) {
  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  satPositions.forEach((obj) => {
    const dx = mouseX - obj.x;
    const dy = mouseY - obj.y;

    if (Math.sqrt(dx * dx + dy * dy) < 8) {
      selectedSat = obj;

      showSatelliteInfo(obj);
    }
  });
});

// ===============================
// SHOW INFO PANEL
// ===============================
function showSatelliteInfo(data) {
  let panel = document.getElementById("satInfo");
  let text = document.getElementById("infoText");

  panel.classList.remove("hidden");

  text.innerHTML = `
    <b>Name:</b> ${data.sat.name} <br>
    <b>Orbit:</b> ${data.orbit} <br>
    <b>Status:</b> ${data.sat.status || "Active"}
  `;
}

document.querySelectorAll(".sidebar li").forEach((item) => {
  item.addEventListener("click", () => {
    document.querySelector(".sidebar").classList.remove("active");
  });
});
function toggleSidebar() {
  document.querySelector(".sidebar").classList.toggle("active");
}
function animate() {
  draw(); // draw everything
  requestAnimationFrame(animate); // loop forever
}

// ===============================
// MODAL AND CRUD OPERATIONS
// ===============================

function openAddSatelliteModal() {
  document.getElementById("modalTitle").innerText = "Add New Satellite";
  document.getElementById("satelliteForm").reset();
  document.getElementById("satelliteId").value = "";
  document.getElementById("satelliteModal").classList.remove("hidden");
}

function closeSatelliteModal() {
  document.getElementById("satelliteModal").classList.add("hidden");
}

function editSatellite(satelliteId, name, type, launchDate, status, agencyId) {
  document.getElementById("modalTitle").innerText = "Edit Satellite";
  document.getElementById("satelliteId").value = satelliteId;
  document.getElementById("satName").value = name;
  document.getElementById("satType").value = type;
  document.getElementById("satLaunchDate").value = launchDate;
  document.getElementById("satStatus").value = status;
  document.getElementById("satAgencyId").value = agencyId;
  document.getElementById("satelliteModal").classList.remove("hidden");
}

function saveSatellite(event) {
  event.preventDefault();

  const satelliteId = document.getElementById("satelliteId").value;
  const name = document.getElementById("satName").value;
  const type = document.getElementById("satType").value;
  const launchDate = document.getElementById("satLaunchDate").value;
  const status = document.getElementById("satStatus").value;
  const agencyId = document.getElementById("satAgencyId").value;

  const data = {
    name: name,
    type: type,
    launch_date: launchDate,
    status: status,
    agency_id: parseInt(agencyId),
  };

  if (satelliteId) {
    // UPDATE
    fetch(`http://127.0.0.1:5001/satellite/${satelliteId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    })
      .then((res) => {
        if (!res.ok) {
          return res.json().then((data) => {
            throw new Error(data.error || `HTTP error! status: ${res.status}`);
          });
        }
        return res.json();
      })
      .then((result) => {
        alert("Satellite updated successfully!");
        closeSatelliteModal();
        loadSatellites();
      })
      .catch((err) => {
        console.error("Update error:", err);
        alert("Error updating satellite: " + err.message);
      });
  } else {
    // CREATE
    fetch("http://127.0.0.1:5001/satellite", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    })
      .then((res) => {
        if (!res.ok) {
          return res.json().then((data) => {
            throw new Error(data.error || `HTTP error! status: ${res.status}`);
          });
        }
        return res.json();
      })
      .then((result) => {
        alert("Satellite added successfully!");
        closeSatelliteModal();
        loadSatellites();
      })
      .catch((err) => {
        console.error("Add error:", err);
        alert("Error adding satellite: " + err.message);
      });
  }
}

// Global variable to store satellite to delete
let satelliteToDelete = null;

function deleteSatellite(satelliteId, satelliteName) {
  console.log("=== DELETE FUNCTION STARTED ===");
  console.log(`Satellite ID: ${satelliteId}, Name: ${satelliteName}`);

  // Store the satellite info
  satelliteToDelete = { id: satelliteId, name: satelliteName };

  // Show the custom confirmation modal
  document.getElementById("deleteMessage").innerText =
    `Are you sure you want to delete "${satelliteName}"?`;
  document.getElementById("deleteConfirmModal").classList.remove("hidden");
}

function cancelDelete() {
  console.log("Delete cancelled by user");
  document.getElementById("deleteConfirmModal").classList.add("hidden");
  satelliteToDelete = null;
}

function confirmDeleteAction() {
  if (!satelliteToDelete) {
    console.error("No satellite to delete!");
    return;
  }

  const satelliteId = satelliteToDelete.id;
  const satelliteName = satelliteToDelete.name;

  console.log(`Confirmed delete for: ${satelliteName} (ID: ${satelliteId})`);
  console.log(
    `Sending DELETE request to http://127.0.0.1:5001/satellite/${satelliteId}`,
  );

  // Close the modal immediately
  document.getElementById("deleteConfirmModal").classList.add("hidden");

  fetch(`http://127.0.0.1:5001/satellite/${satelliteId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  })
    .then((res) => {
      console.log(`⬇️ Response received with status: ${res.status}`);
      if (!res.ok) {
        return res.json().then((data) => {
          console.error("❌ Server error:", data);
          throw new Error(data.error || `HTTP error! status: ${res.status}`);
        });
      }
      return res.json();
    })
    .then((result) => {
      console.log("✅ Delete successful:", result);
      alert("✅ Satellite deleted successfully!");
      loadSatellites();
      satelliteToDelete = null;
    })
    .catch((err) => {
      console.error("❌ Delete failed:", err);
      alert("❌ Error deleting satellite: " + err.message);
      satelliteToDelete = null;
    });
}

// Close modal when clicking outside of it
window.onclick = function (event) {
  let modal = document.getElementById("satelliteModal");
  if (event.target === modal) {
    closeSatelliteModal();
  }
};

window.onload = function () {
  showSection("home");
};
