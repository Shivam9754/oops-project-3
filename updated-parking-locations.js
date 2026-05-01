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
