// Data for parking locations
// ============================================
// UPDATED PARKING LOCATIONS DATA
// Copy this to replace the parkingLocations array in your app.js
// ============================================

const parkingLocations = [
  // Your college area - Knowledge Park 2, Greater Noida
  {
    name: "Knowledge Park 2 Metro Parking",
    lat: 28.4744,
    lng: 77.4860,
    totalSlots: 60,
    levels: 5,
    address: "Knowledge Park 2 Metro Station, Greater Noida, Uttar Pradesh 201310",
    timings: "5:00 AM - 12:00 AM"
  },
  
  // Greater Noida area
  {
    name: "Pari Chowk Multi-Level Parking",
    lat: 28.4595,
    lng: 77.4914,
    totalSlots: 80,
    levels: 6,
    address: "Pari Chowk, Greater Noida, Uttar Pradesh 201310",
    timings: "24 Hours"
  },
  
  {
    name: "Alpha 1 Commercial Parking",
    lat: 28.4700,
    lng: 77.5040,
    totalSlots: 45,
    levels: 4,
    address: "Alpha 1, Greater Noida, Uttar Pradesh 201308",
    timings: "6:00 AM - 11:00 PM"
  },
  
  // Delhi locations (keeping original + adding more)
  {
    name: "Connaught Place Parking",
    lat: 28.6315,
    lng: 77.2167,
    totalSlots: 50,
    levels: 5,
    address: "Block A, Connaught Place, New Delhi, Delhi 110001",
    timings: "6:00 AM - 11:00 PM"
  },
  
  {
    name: "Karol Bagh Parking",
    lat: 28.6517,
    lng: 77.1907,
    totalSlots: 40,
    levels: 4,
    address: "Pusa Road, Karol Bagh, New Delhi, Delhi 110005",
    timings: "6:30 AM - 10:30 PM"
  },
  
  {
    name: "Nehru Place Parking",
    lat: 28.5494,
    lng: 77.2501,
    totalSlots: 55,
    levels: 5,
    address: "3rd Ave, Nehru Place, New Delhi, Delhi 110019",
    timings: "5:45 AM - 11:30 PM"
  },
  
  {
    name: "Saket Metro Multi-Level Parking",
    lat: 28.5244,
    lng: 77.2066,
    totalSlots: 70,
    levels: 6,
    address: "M Block, Saket, New Delhi, Delhi 110017",
    timings: "5:00 AM - 12:00 AM"
  },
  
  {
    name: "Rajiv Chowk Metro Parking",
    lat: 28.6328,
    lng: 77.2197,
    totalSlots: 65,
    levels: 6,
    address: "Rajiv Chowk Metro Station, Connaught Place, New Delhi, Delhi 110001",
    timings: "5:30 AM - 11:30 PM"
  },
  
  {
    name: "Dwarka Sector 21 Metro Parking",
    lat: 28.5520,
    lng: 77.0588,
    totalSlots: 75,
    levels: 5,
    address: "Dwarka Sector 21, New Delhi, Delhi 110075",
    timings: "6:00 AM - 12:00 AM"
  },
  
  {
    name: "Noida City Centre Parking",
    lat: 28.5747,
    lng: 77.3560,
    totalSlots: 85,
    levels: 6,
    address: "Noida City Centre Metro Station, Sector 32, Noida, Uttar Pradesh 201301",
    timings: "24 Hours"
  }
];

// ============================================
// INSTRUCTIONS TO UPDATE YOUR APP.JS:
// ============================================

/*
1. Open your app.js file
2. Find the line that starts with: const parkingLocations = [
3. Replace the ENTIRE parkingLocations array with the one above
4. Save the file
5. Refresh your browser
6. You'll now see 10 parking locations on the map!

FEATURES:
- 10 parking locations total
- Levels range from 4 to 6
- Total slots range from 40 to 85
- Knowledge Park 2 Metro (near your college) is the FIRST location
- Mix of Delhi, Noida, and Greater Noida locations
- Realistic addresses and timings
- Higher capacity multi-level parking structures

MAP COVERAGE:
- Greater Noida (3 locations including your college area)
- Delhi (5 locations)
- Noida (2 locations)
*/

let map;
let currentParkingLocation = null;
let selectedSlot = null, selectedLocation = null;
let parkingData = {};
let notifications = [];
let userProfile = {};
let notificationCheckInterval;
let userMarker, routeControl, userWatchId = null;

// ========== LOCATION SEARCH UTILITIES ==========
// Haversine formula: returns distance in kilometers between two lat/lng points
function haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // in km
}

// Choose the best (lowest reported accuracy) position from samples
function chooseBestFromSamples(samples) {
    if (!samples || samples.length === 0) return null;
    return samples.reduce(
        (best, cur) =>
            ((cur.coords && cur.coords.accuracy) || Infinity) <
            ((best.coords && best.coords.accuracy) || Infinity)
                ? cur
                : best,
        samples[0]
    );
}

// Compute weighted average of the top-N most accurate samples
function averageTopSamples(samples, topN = 3) {
    if (!samples || samples.length === 0) return null;
    const sorted = samples
        .slice()
        .sort(
            (a, b) =>
                (a.coords.accuracy || Infinity) - (b.coords.accuracy || Infinity)
        );
    const take = sorted.slice(0, Math.min(topN, sorted.length));
    let weightSum = 0, latSum = 0, lngSum = 0;
    take.forEach((s) => {
        const acc = s.coords.accuracy || 10000;
        const w = 1 / Math.max(acc, 1);
        weightSum += w;
        latSum += s.coords.latitude * w;
        lngSum += s.coords.longitude * w;
    });
    return {
        coords: {
            latitude: latSum / weightSum,
            longitude: lngSum / weightSum,
            accuracy: take[0].coords.accuracy || 9999,
        },
    };
}

// Update the navbar accuracy badge
function updateAccuracyBadge(m) {
    try {
        const badge = document.getElementById("accuracyBadge");
        if (!badge) return;
        if (m == null || m === undefined) {
            badge.textContent = "--";
            badge.className = "accuracy-badge";
            return;
        }
        const val = Math.round(m);
        badge.textContent = `${val}m`;
        badge.className = "accuracy-badge";
        if (val <= 25) badge.classList.add("good");
        else if (val <= 100) badge.classList.add("ok");
        else badge.classList.add("poor");
    } catch (e) {}
}

// Show route on map
function showRoute(start, end) {
    if (routeControl) {
        map.removeControl(routeControl);
    }
    routeControl = L.Routing.control({
        waypoints: [L.latLng(start[0], start[1]), L.latLng(end[0], end[1])],
        createMarker: function () {
            return null;
        },
    }).addTo(map);
}

// Get user location and find nearest parking
function getUserLocationAndFindParking() {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by this browser.");
        return;
    }

    const desiredAccuracy = 20;
    const maxWatchAttempts = 40;
    let watchAttempts = 0;
    let samples = [];
    let samplingWatchId = null;

    function processPosition(pos, fromWatch = false) {
        let lat = pos.coords.latitude;
        let lng = pos.coords.longitude;
        let accuracy = pos.coords.accuracy || 9999;

        // Add/update user marker
        try {
            if (!userMarker) {
                const userIcon = L.divIcon({
                    className: "user-location-icon",
                    html: "<div></div>",
                    iconSize: [20, 20],
                    iconAnchor: [10, 10],
                });
                userMarker = L.marker([lat, lng], { icon: userIcon }).addTo(map);
            } else {
                userMarker.setLatLng([lat, lng]);
            }
            userMarker.bindPopup(
                `<b>You are here</b><br/><small>Accuracy: ${Math.round(accuracy)}m</small>`
            );
        } catch (e) {}

        try {
            map.setView([lat, lng], accuracy <= 200 ? 14 : 13);
        } catch (e) {}

        // If accuracy is poor, start sampling
        if (accuracy > desiredAccuracy && watchAttempts < maxWatchAttempts) {
            watchAttempts++;
            samples.push(pos);
            addNotification(
                `📡 Collecting GPS samples (${Math.round(accuracy)}m). Move to open sky for better accuracy...`,
                "info"
            );
            
            if (!samplingWatchId) {
                samplingWatchId = navigator.geolocation.watchPosition(
                    (p) => {
                        samples.push(p);
                        watchAttempts++;
                        const best = chooseBestFromSamples(samples);
                        if (
                            (best && best.coords && best.coords.accuracy <= desiredAccuracy) ||
                            watchAttempts >= maxWatchAttempts
                        ) {
                            try {
                                navigator.geolocation.clearWatch(samplingWatchId);
                            } catch (e) {}
                            samplingWatchId = null;
                            const chosen = averageTopSamples(samples, 3) || chooseBestFromSamples(samples);
                            if (chosen) {
                                try {
                                    updateAccuracyBadge(chosen.coords && chosen.coords.accuracy);
                                } catch (e) {}
                                try {
                                    localStorage.setItem(
                                        "refinedLocation",
                                        JSON.stringify({
                                            lat: chosen.coords.latitude,
                                            lng: chosen.coords.longitude,
                                            accuracy: chosen.coords.accuracy,
                                        })
                                    );
                                } catch (e) {}
                                processPosition(chosen, true);
                            }
                        }
                    },
                    (err) => {
                        console.warn("sampling watch error", err);
                        try {
                            if (samplingWatchId) navigator.geolocation.clearWatch(samplingWatchId);
                        } catch (e) {}
                        samplingWatchId = null;
                    },
                    { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
                );
            }
            return;
        }

        // If we were sampling, stop and pick best sample
        if (samplingWatchId) {
            try {
                navigator.geolocation.clearWatch(samplingWatchId);
            } catch (e) {}
            samplingWatchId = null;
            samples.push(pos);
            const chosen = averageTopSamples(samples, 3) || chooseBestFromSamples(samples);
            if (chosen) {
                const cLat = chosen.coords.latitude;
                const cLng = chosen.coords.longitude;
                const cAcc = chosen.coords.accuracy || accuracy;
                
                try {
                    if (userMarker) userMarker.setLatLng([cLat, cLng]);
                    else {
                        const userIcon = L.divIcon({
                            className: "user-location-icon",
                            html: "<div></div>",
                            iconSize: [20, 20],
                            iconAnchor: [10, 10],
                        });
                        userMarker = L.marker([cLat, cLng], { icon: userIcon }).addTo(map);
                    }
                    userMarker.bindPopup(
                        `<b>You are here</b><br/><small>Accuracy: ${Math.round(cAcc)}m</small>`
                    );
                } catch (e) {}
                
                pos = { coords: { latitude: cLat, longitude: cLng, accuracy: cAcc } };
                lat = cLat;
                lng = cLng;
                accuracy = cAcc;
                try {
                    updateAccuracyBadge(accuracy);
                } catch (e) {}
                try {
                    localStorage.setItem(
                        "refinedLocation",
                        JSON.stringify({ lat: cLat, lng: cLng, accuracy: cAcc })
                    );
                } catch (e) {}
            }
        }

        // Compute distances to parking locations
        const latC = pos.coords.latitude;
        const lngC = pos.coords.longitude;
        const withDist = parkingLocations.map((loc) => ({
            name: loc.name,
            lat: loc.lat,
            lng: loc.lng,
            totalSlots: loc.totalSlots,
            address: loc.address,
            timings: loc.timings,
            distKm: haversineDistance(latC, lngC, loc.lat, loc.lng),
        }));

        withDist.sort((a, b) => a.distKm - b.distKm);
        const nearest = withDist[0];

        if (nearest) {
            const popupHtml = `
                <div style="min-width:200px">
                    <h3 style="margin:0 0 6px 0">${nearest.name}</h3>
                    <div style="font-size:0.9rem;color:#95a5a6">${nearest.address}</div>
                    <div style="margin-top:6px;font-weight:600">Distance: ${nearest.distKm.toFixed(2)} km</div>
                    <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
                        <button onclick="showParkingSlots('${nearest.name}')" style="padding:6px 8px;border-radius:6px;border:none;background:#27ae60;color:white;cursor:pointer">View Slots</button>
                        <button onclick="showRoute([${lat}, ${lng}], [${nearest.lat}, ${nearest.lng}])" style="padding:6px 8px;border-radius:6px;border:none;background:#3498db;color:white;cursor:pointer">Route</button>
                    </div>
                </div>
            `;
            L.popup({ maxWidth: 320 })
                .setLatLng([nearest.lat, nearest.lng])
                .setContent(popupHtml)
                .openOn(map);

            try {
                const highlight = L.circle([nearest.lat, nearest.lng], {
                    radius: Math.max(30, 50),
                    color: "#3498db",
                    weight: 2,
                    opacity: 0.6,
                }).addTo(map);
                setTimeout(() => {
                    try {
                        map.removeLayer(highlight);
                    } catch (e) {}
                }, 4000);
            } catch (e) {}
        }

        try {
            showNearbyList(withDist.slice(0, 3));
        } catch (e) {}
    }

    navigator.geolocation.getCurrentPosition(
        (pos) => processPosition(pos, false),
        (err) => {
            console.warn("Geolocation error", err);
            alert("Unable to retrieve your location. Please allow location access and try again.");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
}

// Show nearby parking list
function showNearbyList(parks) {
    const panel = document.getElementById("nearbyPanel");
    const list = document.getElementById("nearbyList");
    if (!panel || !list) return;

    list.innerHTML = "";
    if (!parks || parks.length === 0) {
        list.innerHTML = '<div class="empty-message">No nearby parking found.</div>';
        panel.style.display = "flex";
        return;
    }

    parks.forEach((p) => {
        const item = document.createElement("div");
        item.className = "nearby-item";

        item.innerHTML = `
            <div class="title">${p.name}</div>
            <div class="meta">${p.address || ""}</div>
            <div class="meta">
                Distance: ${p.distKm.toFixed(2)} km • Slots: ${p.totalSlots}
            </div>
            <div class="actions">
                <button class="view-slots refine-btn">View Slots</button>
                <button class="route refine-btn">Route</button>
            </div>
        `;

        // -------------------------------
        // ADDING YOUR REQUIRED FUNCTIONS
        // -------------------------------

        // View Slots button
        const viewBtn = item.querySelector(".view-slots");
        viewBtn.onclick = function () {
            showParkingSlots(p.name);   // Directly open slots
        };

        // Route button
        const routeBtn = item.querySelector(".route");
        routeBtn.onclick = function () {
            if (userMarker && userMarker.getLatLng) {
                const u = userMarker.getLatLng();
                showRoute(
                    [u.lat, u.lng],
                    [p.lat, p.lng]
                );
            } else {
                alert("Please enable location first");
            }
        };

        list.appendChild(item);
    });

    panel.style.display = "flex";
}
function hideNearbyPanel() {
    const panel = document.getElementById('nearbyPanel');
    if (panel) panel.style.display = 'none';
    
    // Actually show the main sections (not just a comment!)
    const mainSection = document.getElementById('main-section');
    if (mainSection) mainSection.style.display = 'block';
    
    const mapSection = document.getElementById('map');
    if (mapSection) mapSection.style.display = 'block';
    
    // Refresh map
    if (map) {
        setTimeout(() => map.invalidateSize(), 100);
    }
}



function toggleNearbyPanel() {
    const panel = document.getElementById("nearbyPanel");
    const toggle = document.getElementById("toggleNearbyBtn");
    if (!panel) return;
    if (panel.style.display === "none") {
        panel.style.display = "none";
        if (toggle) toggle.classList.remove("active");
    } else {
        panel.style.display = "none";
        if (toggle) toggle.classList.add("active");
    }
}

function moveNearbyPanel() {
    const panel = document.getElementById("nearbyPanel");
    if (!panel) return;
    if (panel.classList.contains("left")) panel.classList.remove("left");
    else panel.classList.add("left");
}

// =======
// === INITIALIZE ON DOM LOAD ==========
document.addEventListener('DOMContentLoaded', function() {
    initializeMap();
    initializeParkingData();
    initializeUserProfile();
    loadNotifications();
    setupModalHandlers();
    setupFormHandler();
    setupSearchFunctionality();
    setupUserProfile();
    setupNotifications();
    setupAllParkingAreas();
    setupHistoryModal();
    startNotificationChecker();
    
    // Wire nearby panel controls
    const nbClose = document.getElementById("nearbyClose");
    if (nbClose) nbClose.addEventListener("click", hideNearbyPanel);
    
    const toggleNearbyBtn = document.getElementById("toggleNearbyBtn");
    if (toggleNearbyBtn) toggleNearbyBtn.addEventListener("click", toggleNearbyPanel);
    
    const moveNearbyBtn = document.getElementById("moveNearbyBtn");
    if (moveNearbyBtn) moveNearbyBtn.addEventListener("click", moveNearbyPanel);
});

// ========== MAP INITIALIZATION ==========
function initializeMap() {
    map = L.map('map').setView([28.6139, 77.2090], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
        minZoom: 10
    }).addTo(map);

    parkingLocations.forEach(location => {
        const parkingIcon = L.divIcon({
            className: 'custom-parking-icon',
            html: '<div style="background-color: #3498db; color: white; padding: 10px; border-radius: 50%; font-size: 20px; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 10px rgba(52, 152, 219, 0.5);">🅿️</div>',
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        });
        const marker = L.marker([location.lat, location.lng], {icon: parkingIcon}).addTo(map);
        const popupContent = `
            <div class="parking-popup">
                <h3>${location.name}</h3>
                <p><strong>Total Slots:</strong> ${location.totalSlots}</p>
                <p><strong>Levels:</strong> ${location.levels}</p>
                <button onclick="showParkingSlots('${location.name}')">View Available Slots</button>
            </div>
        `;
        marker.bindPopup(popupContent);
    });
}

// ========== PARKING DATA INITIALIZATION ==========
function initializeParkingData() {
    const savedData = localStorage.getItem('parkingData');
    if (savedData) {
        parkingData = JSON.parse(savedData);
    } else {
        parkingLocations.forEach(location => {
            parkingData[location.name] = { levels: [] };
            const base = Math.floor(location.totalSlots / location.levels);
            for (let l = 0; l < location.levels; l++) {
                const slotsThisLevel = base + (Math.random() > 0.5 ? 0 : 1);
                const levelSlots = [];
                for (let j = 0; j < slotsThisLevel; j++) {
                    let slot = {
                        id: `L${l+1}-${String(j+1).padStart(2,'0')}`,
                        status: ["available","booked","reserved"][Math.floor(Math.random()*3)],
                        vehicleNumber: null,
                        bookingTime: null,
                        vehicleType: ["car","bike","truck"][Math.floor(Math.random()*3)],
                        duration: null,
                        endTime: null
                    };
                    if (slot.status !== "available") {
                        slot.vehicleNumber = generateRandomVehicleNumber();
                    }
                    levelSlots.push(slot);
                }
                shuffleArray(levelSlots);
                parkingData[location.name].levels.push(levelSlots);
            }
        });
        localStorage.setItem('parkingData', JSON.stringify(parkingData));
    }
}

function generateRandomVehicleNumber() {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    return "DL" + String(Math.floor(Math.random()*90)+10)
        + letters[Math.floor(Math.random()*letters.length)]
        + letters[Math.floor(Math.random()*letters.length)]
        + String(Math.floor(Math.random()*9000)+1000);
}

function shuffleArray(ar) {
    for (let i = ar.length-1; i>0; i--) {
        const j = Math.floor(Math.random()*(i+1));
        [ar[i], ar[j]] = [ar[j], ar[i]];
    }
}

// ========== USER PROFILE ==========
function initializeUserProfile() {
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
        userProfile = JSON.parse(savedProfile);
    } else {
        userProfile = {
            name: "Shivam Kumar",
            email: "skshivam975@gmail.com",
            phone: "+91 9971847648",
            defaultVehicle: "DL12SM3334",
            notificationPreference: 30,
            autoExtend: "no"
        };
        localStorage.setItem('userProfile', JSON.stringify(userProfile));
    }
    
    if(document.getElementById('userName')) document.getElementById('userName').value = userProfile.name;
    if(document.getElementById('userEmail')) document.getElementById('userEmail').value = userProfile.email;
    if(document.getElementById('userPhone')) document.getElementById('userPhone').value = userProfile.phone;
    if(document.getElementById('defaultVehicle')) document.getElementById('defaultVehicle').value = userProfile.defaultVehicle;
    if(document.getElementById('notificationPreference')) document.getElementById('notificationPreference').value = userProfile.notificationPreference;
    if(document.getElementById('autoExtend')) document.getElementById('autoExtend').value = userProfile.autoExtend;
}

// ========== EMAIL FUNCTIONALITY ==========
// Ensure a persistent user UID for server-side email mapping
function ensureUserUid() {
    try {
        let uid = localStorage.getItem('userUid');
        if (!uid) {
            uid = 'uid-' + Math.random().toString(36).slice(2, 12);
            localStorage.setItem('userUid', uid);
        }
        return uid;
    } catch (e) {
        return 'uid-unknown';
    }
}

// Send booking payload to email server
async function sendBookingEmail(payload) {
    const serverUrl = location.hostname === 'localhost' 
        ? 'http://localhost:3000' 
        : 'https://your-production-domain.com';
    
    try {
        const resp = await fetch(`${serverUrl}/send-booking-email`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const json = await resp.json();
        return json;
    } catch (err) {
        console.error('Failed to contact email server', err);
        throw err;
    }
}

// ========== SEND EXIT PASS EMAIL ==========
// ========== SEND EXIT PASS EMAIL ==========
async function sendExitPassEmail(booking) {
  const serverUrl = 'http://localhost:3000';
  
  try {
    const payload = {
      bookingId: booking.id,
      userEmail: userProfile.email,
      userName: userProfile.name,
      parkingName: booking.location,
      slotNumber: booking.slotId,
      vehicleNumber: booking.vehicleNumber
    };
    
    const resp = await fetch(`${serverUrl}/send-exit-pass-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    const json = await resp.json();
    console.log('Exit pass email sent:', json);
    
    if (json.success) {
      addNotification(`Exit pass sent to ${userProfile.email}!`, 'success');
    }
    
    return json;
  } catch (err) {
    console.error('Failed to send exit pass email:', err);
    throw err;
  }
}


// ========== NOTIFICATIONS ==========
function loadNotifications() {
    const savedNotifications = localStorage.getItem('notifications');
    if (savedNotifications) {
        notifications = JSON.parse(savedNotifications);
    } else {
        notifications = [];
    }
    updateNotificationBadge();
    displayNotifications();
}

function saveNotifications() {
    localStorage.setItem('notifications', JSON.stringify(notifications));
    updateNotificationBadge();
    displayNotifications();
}

function addNotification(message, type='info') {
    const notification = {
        id: Date.now(),
        message,
        type,
        timestamp: new Date().toISOString(),
        read: false
    };
    notifications.unshift(notification);
    saveNotifications();
}

function updateNotificationBadge() {
    const badge = document.getElementById('notificationBadge');
    const unreadCount = notifications.filter(n => !n.read).length;
    if (unreadCount > 0) {
        badge.textContent = unreadCount;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

function displayNotifications() {
    const notificationList = document.getElementById('notificationList');
    if (!notificationList) return;
    
    if (notifications.length === 0) {
        notificationList.innerHTML = '<div class="notification-empty">No notifications</div>';
        return;
    }
    
    notificationList.innerHTML = '';
    notifications.forEach(notification => {
        const notifDiv = document.createElement('div');
        notifDiv.className = `notification-item ${notification.type}`;
        notifDiv.innerHTML = `
            <div>${notification.message}</div>
            <div class="notification-time">${formatTimestamp(notification.timestamp)}</div>
        `;
        notificationList.appendChild(notifDiv);
    });
}

function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff/60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minutes ago`;
    if (minutes < 1440) return `${Math.floor(minutes/60)} hours ago`;
    return date.toLocaleDateString();
}

function startNotificationChecker() {
    notificationCheckInterval = setInterval(() => checkBookingExpirations(), 60000);
    checkBookingExpirations();
}

function checkBookingExpirations() {
    const bookingHistory = JSON.parse(localStorage.getItem('bookingHistory') || '[]');
    const now = new Date();
    const notificationMinutes = parseInt(userProfile.notificationPreference || 30);
    
    bookingHistory.forEach(booking => {
        if (booking.status !== 'closed' && booking.endTime) {
            const endTime = new Date(booking.endTime);
            const timeUntilEnd = endTime - now;
            const minutesUntilEnd = Math.floor(timeUntilEnd/60000);
            
            if (minutesUntilEnd <= notificationMinutes && minutesUntilEnd > 0) {
                const notificationKey = `notif_${booking.id}_${notificationMinutes}`;
                const alreadySent = localStorage.getItem(notificationKey);
                if (!alreadySent) {
                    addNotification(
                        `⏰ Your parking slot ${booking.slotId} at ${booking.location} expires in ${minutesUntilEnd} minutes!`,
                        'warning'
                    );
                    localStorage.setItem(notificationKey, 'true');
                }
            }
            
            if (timeUntilEnd <= 0) {
                const expiredKey = `expired_${booking.id}`;
                const alreadyNotified = localStorage.getItem(expiredKey);
                if (!alreadyNotified) {
                    addNotification(
                        `❌ Your parking booking ${booking.slotId} at ${booking.location} has expired!`,
                        'error'
                    );
                    localStorage.setItem(expiredKey, 'true');
                    closeBooking(booking.id);
                }
            }
        }
    });
}

// ========== MODAL HANDLERS ==========
function setupModalHandlers() {
    document.querySelectorAll('.close').forEach(btn => {
        btn.onclick = function() {
            this.closest('.modal').style.display = 'none';
        }
    });
    
    window.onclick = function(event) {
        if (event.target.classList && event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    };
}

// ========== SEARCH FUNCTIONALITY ==========
function setupSearchFunctionality() {
    const searchTab = document.getElementById('searchTab');
    const searchModal = document.getElementById('searchModal');
    
    if (!searchTab) return;
    
    searchTab.addEventListener('click', e => {
        e.preventDefault();
        searchModal.style.display = 'block';
    });
}

// Search by your location
function searchByLocation() {
    document.getElementById('searchModal').style.display = 'none';
    getUserLocationAndFindParking();
}

// Regular location search
function performSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    const query = searchInput.value.trim().toLowerCase();
    
    if (!query) {
        searchResults.innerHTML = '<p style="color: #95a5a6;">Please enter a location</p>';
        return;
    }
    
    searchResults.innerHTML = '<p style="color: #95a5a6;">Searching...</p>';
    
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}, Delhi`)
        .then(response => response.json())
        .then(data => {
            if (data.length === 0) {
                searchResults.innerHTML = '<p style="color: #e74c3c;">No results found</p>';
                return;
            }
            
            searchResults.innerHTML = '';
            data.slice(0, 5).forEach(result => {
                const resultDiv = document.createElement('div');
                resultDiv.className = 'search-result-item';
                resultDiv.innerHTML = `<strong>${result.display_name}</strong>`;
                resultDiv.onclick = () => {
                    map.setView([result.lat, result.lon], 15);
                    L.marker([result.lat, result.lon]).addTo(map)
                        .bindPopup(result.display_name).openPopup();
                    document.getElementById('searchModal').style.display = 'none';
                };
                searchResults.appendChild(resultDiv);
            });
        })
        .catch(() => {
            searchResults.innerHTML = '<p style="color: #e74c3c;">Error performing search</p>';
        });
}

// ========== USER PROFILE HANDLERS ==========
function setupUserProfile() {
    const userProfileIcon = document.getElementById('userProfileIcon');
    const userProfileModal = document.getElementById('userProfileModal');
    const saveProfileBtn = document.getElementById('saveProfileBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (userProfileIcon) {
        userProfileIcon.addEventListener('click', () => {
            userProfileModal.style.display = 'block';
        });
    }
    
    if (saveProfileBtn) {
        saveProfileBtn.addEventListener('click', () => {
            userProfile.name = document.getElementById('userName').value;
            userProfile.email = document.getElementById('userEmail').value;
            userProfile.phone = document.getElementById('userPhone').value;
            userProfile.defaultVehicle = document.getElementById('defaultVehicle').value;
            userProfile.notificationPreference = document.getElementById('notificationPreference').value;
            userProfile.autoExtend = document.getElementById('autoExtend').value;
            localStorage.setItem('userProfile', JSON.stringify(userProfile));
            alert('✅ Profile updated successfully!');
            userProfileModal.style.display = 'none';
        });
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to logout?')) {
                window.location.href = 'login.html';
            }
        });
    }
}

// ========== NOTIFICATION PANEL ==========
function setupNotifications() {
    const notificationIcon = document.getElementById('notificationIcon');
    const notificationPanel = document.getElementById('notificationPanel');
    const clearNotifications = document.getElementById('clearNotifications');
    
    if (!notificationIcon) return;
    
    notificationIcon.addEventListener('click', () => {
        notificationPanel.classList.toggle('show');
        notifications.forEach(n => n.read = true);
        saveNotifications();
    });
    
    clearNotifications.addEventListener('click', () => {
        notifications = [];
        saveNotifications();
    });
    
    document.addEventListener('click', e => {
        if (!notificationPanel.contains(e.target) && !notificationIcon.contains(e.target)) {
            notificationPanel.classList.remove('show');
        }
    });
}

// ========== ALL PARKING AREAS ==========
function setupAllParkingAreas() {
    const allParkingTab = document.getElementById('allParkingTab');
    if (allParkingTab) {
        allParkingTab.addEventListener('click', function(e) {
            e.preventDefault();
            showParkingAreasList();
        });
    }
}

function showParkingAreasList() {
    const modal = document.getElementById('parkingAreasModal');
    const areaList = document.getElementById('parkingAreasList');
    areaList.innerHTML = '';
    
    parkingLocations.forEach(loc => {
        areaList.innerHTML += `
            <div class="parking-area-item">
                <h3>${loc.name}</h3>
                <p><strong>Address:</strong> ${loc.address}</p>
                <p><strong>Timings:</strong> ${loc.timings}</p>
            </div>
            <hr />
        `;
    });
    
    modal.style.display = 'block';
}

// ========== SHOW PARKING SLOTS ==========
function showParkingSlots(locationName) {
    currentParkingLocation = locationName;
    const modal = document.getElementById('parkingModal');
    const slotDisplay = document.getElementById('slotDisplay');
    const modalTitle = document.getElementById('modalTitle');
    
    modalTitle.textContent = `${locationName} - Available Slots`;
    slotDisplay.innerHTML = '';
    
    const locationData = parkingData[locationName];
    locationData.levels.forEach((levelSlots, levelIndex) => {
        const levelDiv = document.createElement('div');
        levelDiv.className = 'level-container';
        levelDiv.innerHTML = `<h3>🚗 Level ${levelIndex + 1}</h3>`;
        
        const slotGrid = document.createElement('div');
        slotGrid.className = 'slot-grid';
        
        levelSlots.forEach(slot => {
            const slotElement = document.createElement('div');
            slotElement.className = `parking-slot slot-${slot.status}`;
            slotElement.innerHTML = `
                <div class="slot-id">${slot.id}</div>
                <div class="slot-icon">🚗</div>
            `;
            
            if (slot.status === 'available') {
                slotElement.onclick = () => openBookingForm(locationName, slot.id);
            }
            
            slotGrid.appendChild(slotElement);
        });
        
        levelDiv.appendChild(slotGrid);
        slotDisplay.appendChild(levelDiv);
    });
    
    modal.style.display = 'block';
}

// ========== BOOKING FORM ==========
function openBookingForm(locationName, slotId) {
    selectedLocation = locationName;
    selectedSlot = slotId;
    
    const bookingModal = document.getElementById('bookingModal');
    const parkingModal = document.getElementById('parkingModal');
    const selectedSlotDisplay = document.getElementById('selectedSlotDisplay');
    
    selectedSlotDisplay.textContent = slotId;
    parkingModal.style.display = 'none';
    bookingModal.style.display = 'block';
    
    document.getElementById('vehicleNumber').value = userProfile.defaultVehicle;
    
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('bookingTime').min = now.toISOString().slice(0, 16);
}

function setupFormHandler() {
    const bookingForm = document.getElementById('bookingForm');
    if (!bookingForm) return;
    
    bookingForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const bookingType = document.getElementById('bookingType').value;
        const bookingTime = document.getElementById('bookingTime').value;
        const duration = parseInt(document.getElementById('duration').value);
        const vehicleNumber = document.getElementById('vehicleNumber').value.toUpperCase();
        const vehicleType = document.getElementById('vehicleType').value;
        
        const startTime = new Date(bookingTime);
        const endTime = new Date(startTime.getTime() + duration * 60 * 60 * 1000);
        
        const locationData = parkingData[selectedLocation];
        let slotUpdated = false;
        
        locationData.levels.forEach(level => {
            level.forEach(slot => {
                if (slot.id === selectedSlot) {
                    slot.status = bookingType === 'spot' ? 'booked' : 'reserved';
                    slot.vehicleNumber = vehicleNumber;
                    slot.bookingTime = bookingTime;
                    slot.vehicleType = vehicleType;
                    slot.duration = duration;
                    slot.endTime = endTime.toISOString();
                    slotUpdated = true;
                }
            });
        });
        
        if (slotUpdated) {
            localStorage.setItem('parkingData', JSON.stringify(parkingData));
            
            const booking = {
                id: generateBookingId(),
                slotId: selectedSlot,
                location: selectedLocation,
                vehicleNumber,
                vehicleType,
                bookingTime,
                endTime: endTime.toISOString(),
                duration,
                bookingType,
                timestamp: new Date().toISOString(),
                status: 'active'
            };
            
            saveBookingToHistory(booking);
            generatePDFReceipt(booking);
            addNotification(
                `✅ Booking confirmed! Slot ${selectedSlot} at ${selectedLocation} for ${duration} hour(s)`,
                'success'
            );
            
            document.getElementById('bookingModal').style.display = 'none';
            alert('✅ Booking Confirmed!\n\nYour parking slot has been reserved.\nReceipt has been downloaded.');
            bookingForm.reset();
        }
    });
}

function generateBookingId() {
    return 'BK' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 5).toUpperCase();
}

function saveBookingToHistory(booking) {
    let bookingHistory = JSON.parse(localStorage.getItem('bookingHistory') || '[]');
    bookingHistory.push(booking);
    localStorage.setItem('bookingHistory', JSON.stringify(bookingHistory));
}

function closeBooking(bookingId) {
    let bookingHistory = JSON.parse(localStorage.getItem('bookingHistory') || '[]');
    const booking = bookingHistory.find(b => b.id === bookingId);
    
    if (booking && booking.status !== 'closed') {
        const locationData = parkingData[booking.location];
        locationData.levels.forEach(level => {
            level.forEach(slot => {
                if (slot.id === booking.slotId) {
                    slot.status = 'available';
                    slot.vehicleNumber = null;
                    slot.bookingTime = null;
                    slot.endTime = null;
                }
            });
        });
        
        localStorage.setItem('parkingData', JSON.stringify(parkingData));
        booking.status = 'closed';
        booking.closedTime = new Date().toISOString();
        localStorage.setItem('bookingHistory', JSON.stringify(bookingHistory));
    }
}

// Helper: load an image URL and convert to dataURL for jsPDF (fetch + FileReader to avoid canvas tainting)
async function loadImageAsDataURL(url) {
    // try to fetch the image as a blob, then convert to dataURL
    const cleanedUrl = url + (url.indexOf('?') === -1 ? '?' : '&') + 'cachebust=' + Date.now();
    console.log('[QR] fetching image', cleanedUrl);
    const resp = await fetch(cleanedUrl, { method: 'GET' }); // allow CORS/default mode
    if (!resp.ok) {
        console.error('[QR] fetch failed', resp.status, resp.statusText);
        throw new Error('Image fetch failed: ' + resp.status);
    }
    const blob = await resp.blob();
    console.log('[QR] fetched blob, type=', blob.type);
    const isJpeg = blob.type === 'image/jpeg' || blob.type === 'image/jpg' || (/\.jpe?g$/i).test(url);
    const format = isJpeg ? 'JPEG' : 'PNG';

    return await new Promise((resolve, reject) => {
        try {
            const reader = new FileReader();
            reader.onloadend = () => {
                console.log('[QR] converted to dataURL, format=', format);
                resolve({ dataUrl: reader.result, format });
            };
            reader.onerror = (e) => {
                console.error('[QR] FileReader error', e);
                reject(e);
            };
            reader.readAsDataURL(blob);
        } catch (e) {
            console.error('[QR] readAsDataURL failed', e);
            reject(e);
        }
    });
}

function generatePDFReceipt(booking) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFillColor(15, 52, 96);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('PARKING RECEIPT', 105, 25, { align: 'center' });

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    let yPos = 55;

    const info = [
        ['Booking ID:', booking.id],
        ['Parking Spot No.:', booking.slotId],
        ['Parking Space Name:', booking.location],
        ['Car Number:', booking.vehicleNumber],
        ['Booking Time:', new Date(booking.bookingTime).toLocaleString()],
        ['Duration (Hours):', booking.duration],
        ['Billing Amount:', '₹' + (booking.duration * 20)],
        ['Booked On:', new Date(booking.timestamp).toLocaleString()],
    ];

    info.forEach(item => {
        doc.setFont('helvetica', 'bold');
        doc.text(item[0], 20, yPos);
        doc.setFont('helvetica', 'normal');
        doc.text("" + item[1], 70, yPos);
        yPos += 10;
    });

    // Add QR image centered near the bottom and caption below it
    (async () => {
        try {
            // Generate QR code dynamically using QRCode.js library
            const exitPassUrl = `http://localhost:3000/exit-pass?bookingId=${booking.id}`;

            // Generate QR code as data URL
            const qrDataUrl = await QRCode.toDataURL(exitPassUrl, {
              width: 200,
              margin: 1,
              color: {
                dark: '#000000',
                light: '#FFFFFF'
              }
            });

            const imgW = 50; // mm
            const imgH = 50; // mm
            const x = (210 - imgW) / 2;
            const y = 180; // position before footer

            doc.addImage(qrDataUrl, 'PNG', x, y, imgW, imgH);
            console.log('[QR] added to PDF');

            doc.setFontSize(10);
            doc.setTextColor(0,0,0);
            doc.text('Scan to get your Exit Pass', 105, y + imgH + 8, { align: 'center' });

            // Send exit pass email automatically
            try {
              await sendExitPassEmail(booking);
            } catch (emailErr) {
              console.error('Failed to send exit pass email:', emailErr);
            }

            doc.setFontSize(10);
            doc.text('Thank you for using Smart Parking System', 105, 280, { align: 'center' });
            doc.save(`parking-bill-${booking.id}.pdf`);
        } catch (e) {
            console.error('[QR] could not load or add QR image:', e);
            // Fallback: save without QR if loading fails
            doc.setFontSize(10);
            doc.text('Thank you for using Smart Parking System', 105, 280, { align: 'center' });
            doc.save(`parking-bill-${booking.id}.pdf`);
        }
    })();
}

window.downloadPDFhistory = function(bookingId) {
    const bookingHistory = JSON.parse(localStorage.getItem('bookingHistory') || '[]');
    const booking = bookingHistory.find(b => b.id === bookingId);
    if (!booking) return alert('Booking not found.');

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFillColor(15, 52, 96);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('PARKING BILL', 105, 25, { align: 'center' });

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    let yPos = 55;

    doc.text(`Booking ID: ${booking.id}`, 20, yPos); yPos += 10;
    doc.text(`Parking Spot No.: ${booking.slotId}`, 20, yPos); yPos += 10;
    doc.text(`Parking Space Name: ${booking.location}`, 20, yPos); yPos += 10;
    doc.text(`Car Number: ${booking.vehicleNumber}`, 20, yPos); yPos += 10;
    doc.text(`Booking Time: ${new Date(booking.bookingTime).toLocaleString()}`, 20, yPos); yPos += 10;
    doc.text(`Duration (Hours): ${booking.duration || '-'}`, 20, yPos); yPos += 10;
    const amount = booking.duration ? booking.duration * 20 : 0;
    doc.text(`Billing Amount: ₹${amount}`, 20, yPos); yPos += 20;

    // Add QR image and caption (async)
    (async () => {
        try {
            // Generate QR code for exit pass
            const exitPassUrl = `http://localhost:3000/exit-pass?bookingId=${booking.id}`;

            const qrDataUrl = await QRCode.toDataURL(exitPassUrl, {
              width: 200,
              margin: 1,
              color: {
                dark: '#000000',
                light: '#FFFFFF'
              }
            });

            const imgW = 50;
            const imgH = 50;
            const x = (210 - imgW) / 2;
            const y = 180;

            doc.addImage(qrDataUrl, 'PNG', x, y, imgW, imgH);
            doc.setFontSize(10);
            doc.setTextColor(0,0,0);
            doc.text('Scan to get your Exit Pass', 105, y + imgH + 8, { align: 'center' });
            doc.setFontSize(10);
            doc.text('Thank you for using Smart Parking System', 105, 280, { align: 'center' });

            doc.save(`parking-bill-${booking.id}.pdf`);
        } catch (e) {
            console.error('[QR-history] could not load or add QR image:', e);
            doc.setFontSize(10);
            doc.text('Thank you for using Smart Parking System', 105, 280, { align: 'center' });
            doc.save(`parking-bill-${booking.id}.pdf`);
        }
    })();
};

// =========================
// HISTORY BUTTON FIX
// =========================
const historyTab = document.getElementById("historyTab");
const historyModal = document.getElementById("historyModal");

historyTab.onclick = () => {
    historyModal.style.display = "block";
    loadHistory(); // if you store bookings in localStorage
};


// =========================
// BOOK PARKING BUTTON FIX
// =========================
const bookBtn = document.querySelector('a[href="#book"]'); 
const bookingModal = document.getElementById("bookingModal");

bookBtn.onclick = (e) => {
    e.preventDefault(); 
    bookingModal.style.display = "block";
};


// =========================
// CLOSE ANY MODAL WHEN (×) CLICKED
// =========================
document.querySelectorAll(".modal .close").forEach(btn => {
    btn.onclick = () => btn.parentElement.parentElement.style.display = "none";
});


// =========================
// CLOSE MODAL WHEN CLICKING OUTSIDE
// =========================
window.onclick = (event) => {
    document.querySelectorAll(".modal").forEach(modal => {
        if (event.target === modal) modal.style.display = "none";
    });
};


// =========================
// OPTIONAL: AUTO-FETCH HISTORY FROM localStorage
// =========================
function loadHistory() {
    const historyTable = document.querySelector("#historyTable tbody");
    const data = JSON.parse(localStorage.getItem("bookingHistory")) || [];

    historyTable.innerHTML = data.length ?
        data.map(x => `
            <tr>
                <td>${x.id}</td>
                <td>${x.spot}</td>
                <td>${x.area}</td>
                <td>${x.vehicle}</td>
                <td>${x.time}</td>
                <td>${x.duration}</td>
                <td>₹${x.bill}</td>
                <td><button onclick="printBill('${x.id}')">🧾 Print</button></td>
            </tr>
        `).join('')
        :
        `<tr><td colspan="8" style="text-align:center;">No Booking History Found</td></tr>`;
}

