const canvas = document.getElementById('orbitCanvas');
const ctx = canvas.getContext('2d');

let centerX, centerY, scaleFactor;

// --- State Variables ---
let simulationDate = new Date(); // The date the simulation is showing.
let isLive = true; // Flag to check if we are showing real-time or a projected date.

// A fixed point in time to calculate all positions from, preventing jumps between years.
const EPOCH = new Date('2000-01-01T00:00:00Z');

// --- Data for Celestial Bodies ---

// The Sun (at the center)
const sun = { name: 'Sun', color: '#FFD700', size: 20 };

// --- High-Accuracy Planet Data (Keplerian Elements for Epoch J2000) ---
// This is the new dataset format.
// a: semi-major axis (AU), e: eccentricity, i: inclination (deg),
// L: mean longitude (deg), lp: longitude of perihelion (deg), N: longitude of ascending node (deg)
const planets = [
    // Data from a source like NASA JPL. Using simplified Mean Longitude (L) for this example.
    // Note: Our old 'a' was in pixels, this new 'a' is in AU. We'll scale it.
    { name: 'Mercury', a: 0.387, e: 0.205, i: 7.0, L: 252.2, lp: 77.4, N: 48.3, period: 88, color: '#E5E5E5', size: 3 },
    { name: 'Venus',   a: 0.723, e: 0.007, i: 3.4, L: 181.9, lp: 131.5, N: 76.7, period: 225, color: '#F4A460', size: 6 },
    { name: 'Earth',   a: 1.000, e: 0.017, i: 0.0, L: 100.4, lp: 102.9, N: -11.2, period: 365.25, color: '#4682B4', size: 6 },
    { name: 'Mars',    a: 1.524, e: 0.093, i: 1.8, L: -4.5, lp: -23.9, N: 49.5, period: 687, color: '#FF4500', size: 4 },
    { name: 'Jupiter', a: 5.203, e: 0.048, i: 1.3, L: 34.4, lp: 14.7, N: 100.5, period: 4332, color: '#D2B48C', size: 14 },
    { name: 'Saturn',  a: 9.537, e: 0.054, i: 2.5, L: 49.9, lp: 92.4, N: 113.7, period: 10759, color: '#F0E68C', size: 12, hasRings: true },
    { name: 'Uranus',  a: 19.19, e: 0.047, i: 0.8, L: 313.2, lp: 170.9, N: 74.2, period: 30688, color: '#AFEEEE', size: 10 },
    { name: 'Neptune', a: 30.07, e: 0.008, i: 1.8, L: -55.1, lp: 44.9, N: 131.7, period: 60182, color: '#3F51B5', size: 10 },
];

// Meteor Showers: Period is roughly 1 year as they are tied to Earth's orbit.
const meteors = [
    { name: 'Quadrantids', a: 560, b: 530, period: 365, color: '#add8e6', size: 3, peakDate: 'Jan 3-4', location: 'Northern Hemisphere', isVisible: true, imageSrc: './assets/quadrantids.jpg' },
    { name: 'Lyrids',      a: 550, b: 540, period: 365, color: '#90ee90', size: 3, peakDate: 'Apr 22-23', location: 'Northern Hemisphere', isVisible: true, imageSrc: './assets/lyrids.jpg' },
    { name: 'Perseids',    a: 280, b: 250, period: 365, color: '#ffffe0', size: 3, peakDate: 'Aug 12-13', location: 'Northern Hemisphere', isVisible: true, imageSrc: './assets/perseids.jpg' },
    { name: 'Orionids',    a: 180, b: 170, period: 365, color: '#ffcccb', size: 3, peakDate: 'Oct 21-22', location: 'Both Hemispheres', isVisible: true, imageSrc: './assets/orionids.jpg' },
    { name: 'Leonids',     a: 350, b: 330, period: 365, color: '#f0e68c', size: 3, peakDate: 'Nov 17-18', location: 'Both Hemispheres', isVisible: true, imageSrc: './assets/leonids.jpg' },
    { name: 'Geminids',    a: 170, b: 160, period: 365, color: '#e6e6fa', size: 3, peakDate: 'Dec 13-14', location: 'Both Hemispheres', isVisible: true, imageSrc: './assets/geminids.jpg' }
];

function drawOrbit(meteor) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'; // Faint white for the orbit path
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, meteor.a * scaleFactor, meteor.b * scaleFactor, 0, 0, 2 * Math.PI);
  ctx.stroke();
}

function drawBody(x, y, body) {
  const scaledSize = body.size * (scaleFactor / 2 + 0.5);
  ctx.fillStyle = body.color;
  ctx.beginPath();
  ctx.arc(x, y, scaledSize, 0, 2 * Math.PI);
  ctx.fill();

  // Special case for Saturn's rings
  if (body.hasRings) {
      ctx.strokeStyle = '#A09060';
      ctx.lineWidth = 1.5 * (scaleFactor / 2 + 0.5);
      ctx.beginPath();
      const ringRadius = scaledSize * 1.8;
      ctx.ellipse(x, y, ringRadius, ringRadius / 2.5, Math.PI * 0.1, 0, 2 * Math.PI);
      ctx.stroke();
  }
}

function drawSun() {
    // Draw a glow
    ctx.beginPath();
    ctx.arc(centerX, centerY, sun.size + 5, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
    ctx.fill();
    drawBody(centerX, centerY, sun);
}

function updateInfoBox() {
    const infoContainer = document.getElementById('meteor-info');
    infoContainer.innerHTML = ''; // Clear previous info

    meteors.forEach((meteor, index) => {
        if (meteor.isVisible) {
            // Create a container for each meteor's info
            const meteorInfoDiv = document.createElement('div');
            meteorInfoDiv.id = `meteor-info-${index}`;
            meteorInfoDiv.style.marginBottom = '10px';

            const infoP = document.createElement('p');
            infoP.style.margin = '0 0 5px 0';
            infoP.style.fontSize = '12px';
            infoP.style.color = meteor.color;
            // We will update the text content in the animation loop
            infoP.id = `meteor-text-${index}`; 
            
            meteorInfoDiv.appendChild(infoP);

            // If the preloaded image exists, display it
            if (meteor.imageObject) {
                meteor.imageObject.style.display = 'block';
                meteorInfoDiv.appendChild(meteor.imageObject);
            }

            infoContainer.appendChild(meteorInfoDiv);
        }
    });
}

function createChecklist() {
    const checklistContainer = document.getElementById('meteor-checklist');
    meteors.forEach((meteor, index) => {
        const item = document.createElement('div');
        item.className = 'checklist-item';

        const label = document.createElement('label');
        label.style.color = meteor.color;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = meteor.isVisible;
        checkbox.onchange = () => {
            meteors[index].isVisible = checkbox.checked;
            updateInfoBox(); // Re-build the info box structure on change
        };

        label.appendChild(checkbox);
        label.append(` ${meteor.name}`);
        item.appendChild(label);

        checklistContainer.appendChild(item);
    });
}

function renderCalendar() {
    const calendarGrid = document.getElementById('calendar-grid');
    const currentMonthYearEl = document.getElementById('current-month-year');
    calendarGrid.innerHTML = ''; // Clear previous grid

    const year = simulationDate.getFullYear();
    const month = simulationDate.getMonth();

    currentMonthYearEl.textContent = new Date(year, month).toLocaleString('en-US', { month: 'long', year: 'numeric' });

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayNames.forEach(day => {
        const dayNameDiv = document.createElement('div');
        dayNameDiv.textContent = day;
        calendarGrid.appendChild(dayNameDiv);
    });

    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDayOfMonth; i++) {
        calendarGrid.appendChild(document.createElement('div'));
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dayDiv = document.createElement('div');
        dayDiv.classList.add('calendar-day');
        dayDiv.textContent = day.toString();

        if (day === simulationDate.getDate() && month === simulationDate.getMonth() && year === simulationDate.getFullYear()) {
            dayDiv.classList.add('selected-day');
        }

        dayDiv.addEventListener('click', () => {
            simulationDate.setDate(day);
            isLive = false; // We are now viewing a specific projected date
            renderCalendar(); // Re-render to show selection
            drawScene(); // Redraw the scene for the new date
        });
        calendarGrid.appendChild(dayDiv);
    }
}

function setupCalendarControls() {
    document.getElementById('prev-month').addEventListener('click', () => {
        simulationDate.setMonth(simulationDate.getMonth() - 1);
        isLive = false;
        renderCalendar();
    });

    document.getElementById('next-month').addEventListener('click', () => {
        simulationDate.setMonth(simulationDate.getMonth() + 1);
        isLive = false;
        renderCalendar();
    });

    // Add a "Today" button or similar functionality if desired
    document.getElementById('current-month-year').addEventListener('click', () => {
        simulationDate = new Date();
        isLive = true;
        renderCalendar();
    });
}

async function preloadAssets() {
    const promises = meteors.map(meteor => {
        return new Promise((resolve) => {
            if (!meteor.imageSrc) return resolve();
            // Create an image object and store it on the meteor object
            meteor.imageObject = new Image();
            meteor.imageObject.className = 'meteor-photo';
            meteor.imageObject.onload = () => resolve();
            meteor.imageObject.onerror = () => {
                console.warn(`Failed to load asset: ${meteor.imageSrc}.`);
                meteor.imageObject = null; // Nullify on error so we don't try to display it
                resolve(); 
            };
            meteor.imageObject.src = meteor.imageSrc;
        });
    });
    // Wait for all images to either load or fail
    await Promise.all(promises);
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    centerX = canvas.width / 2;
    centerY = canvas.height / 2;
    // Scale orbits based on the smaller of the window's dimensions
    // The 570 is based on the largest orbit radius to ensure it fits
    scaleFactor = Math.min(centerX, centerY) / 570;
}

// Resize canvas on window resize
window.addEventListener('resize', resizeCanvas);

function drawScene() {
  // Clear the canvas for the new frame
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // --- Calculate Time ---
  if (isLive) {
      simulationDate = new Date(); // Keep updating to current time if live
  }

  // Calculate total days passed since the epoch for continuous positioning
  const diff = simulationDate.getTime() - EPOCH.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const totalDaysSinceEpoch = diff / oneDay;

  // Draw the sun at the center
  drawSun();

  // --- Find Earth's Position ---
  let earthX, earthY;
  const AU_IN_PIXELS = 150; // Define 1 AU = 150 pixels for our scaling

  // --- Draw Planets ---
  planets.forEach(planet => {
    // --- THIS IS WHERE THE NEW, ACCURATE CALCULATION WOULD GO ---
    // The process is:
    // 1. Calculate Mean Anomaly (M) for the current date.
    // 2. Solve Kepler's Equation iteratively to find Eccentric Anomaly (E).
    // 3. Calculate True Anomaly (v).
    // 4. Calculate 3D coordinates (x, y, z) using all orbital elements.
    // 5. Project the 3D coordinates to 2D for drawing (we'll just use x and y).

    // For this template, we will stick to the simplified circular model but use the new 'a' value.
    const theta = (totalDaysSinceEpoch / planet.period) * 2 * Math.PI; // Simplified angle
    const radiusInPixels = planet.a * AU_IN_PIXELS * scaleFactor; // Use new 'a' in AU

    planet.x = centerX + radiusInPixels * Math.cos(theta);
    planet.y = centerY + radiusInPixels * Math.sin(theta);
    drawBody(planet.x, planet.y, planet, true);

    if (planet.name === 'Earth') {
        earthX = planet.x;
        earthY = planet.y;
    }
  });

  // --- Draw Meteors ---
  meteors.forEach(meteor => {
    // Only draw the meteor and its orbit if it's visible
    if (!meteor.isVisible) return;

    // Calculate theta based on the current day of the year
    const theta = (totalDaysSinceEpoch / meteor.period) * 2 * Math.PI;

    // Draw the orbit path
    drawOrbit(meteor);

    // Calculate the new position of the meteor
    meteor.x = centerX + meteor.a * scaleFactor * Math.cos(theta);
    meteor.y = centerY + meteor.b * scaleFactor * Math.sin(theta);

    // Draw the body at its new position
    drawBody(meteor.x, meteor.y, meteor);

    // Calculate distance from Earth
    const pixelDist = Math.sqrt(Math.pow(meteor.x - earthX, 2) + Math.pow(meteor.y - earthY, 2));
    const unitDist = pixelDist / scaleFactor; // Convert from pixels to our base units
    // We defined 1 AU = 150 pixels
    meteor.distanceAU = unitDist / AU_IN_PIXELS;
  });

  // Update only the text in the info box, not the structure
  meteors.forEach((meteor, index) => {
    if (meteor.isVisible) {
      const textElement = document.getElementById(`meteor-text-${index}`);
      if (textElement) {
        textElement.textContent = `${meteor.name}: ${meteor.peakDate} | Dist: ${meteor.distanceAU.toFixed(2)} AU (${meteor.location})`;
      }
    }
  });
}

function animate() {
  drawScene();
  requestAnimationFrame(animate); // Loop forever
}

async function initialize() {
    // Initial setup
    resizeCanvas();
    await preloadAssets(); // Preload images before building UI
    createChecklist();
    updateInfoBox(); // Initial build of the info box
    renderCalendar();
    setupCalendarControls();
    animate(); // Start the animation loop
}

initialize();