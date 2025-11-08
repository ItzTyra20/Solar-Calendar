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

// Planets: Orbital periods in Earth days. Theta will be calculated in real-time.
const planets = [
    { name: 'Mercury', a: 58, b: 58, period: 88, color: '#E5E5E5', size: 3 },
    { name: 'Venus', a: 108, b: 108, period: 225, color: '#F4A460', size: 6 },
    { name: 'Earth', a: 150, b: 150, period: 365, color: '#4682B4', size: 6 },
    { name: 'Mars', a: 228, b: 228, period: 687, color: '#FF4500', size: 4 },
    { name: 'Jupiter', a: 320, b: 320, period: 4332, color: '#D2B48C', size: 14 },
    { name: 'Saturn', a: 400, b: 400, period: 10759, color: '#F0E68C', size: 12, hasRings: true },
    { name: 'Uranus', a: 460, b: 460, period: 30688, color: '#AFEEEE', size: 10 },
    { name: 'Neptune', a: 520, b: 520, period: 60182, color: '#3F51B5', size: 10 },
];

// Meteor Showers: Period is roughly 1 year as they are tied to Earth's orbit.
const meteors = [
    { name: 'Quadrantids', a: 560, b: 530, period: 365, color: '#add8e6', size: 3, peakDate: 'Jan 3-4', location: 'Northern Hemisphere', isVisible: true },
    { name: 'Lyrids',      a: 550, b: 540, period: 365, color: '#90ee90', size: 3, peakDate: 'Apr 22-23', location: 'Northern Hemisphere', isVisible: true },
    { name: 'Perseids',    a: 280, b: 250, period: 365, color: '#ffffe0', size: 3, peakDate: 'Aug 12-13', location: 'Northern Hemisphere', isVisible: true },
    { name: 'Orionids',    a: 180, b: 170, period: 365, color: '#ffcccb', size: 3, peakDate: 'Oct 21-22', location: 'Both Hemispheres', isVisible: true },
    { name: 'Leonids',     a: 350, b: 330, period: 365, color: '#f0e68c', size: 3, peakDate: 'Nov 17-18', location: 'Both Hemispheres', isVisible: true },
    { name: 'Geminids',    a: 170, b: 160, period: 365, color: '#e6e6fa', size: 3, peakDate: 'Dec 13-14', location: 'Both Hemispheres', isVisible: true }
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

    meteors.forEach(meteor => {
        if (meteor.isVisible) {
            const infoP = document.createElement('p');
            infoP.style.margin = '0 0 5px 0';
            infoP.style.fontSize = '12px';
            infoP.style.color = meteor.color;
            infoP.textContent = `${meteor.name}: ${meteor.peakDate} | Dist: ${meteor.distanceAU.toFixed(2)} AU (${meteor.location})`;
            infoContainer.appendChild(infoP);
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

  // --- Draw Planets ---
  planets.forEach(planet => {
    // Calculate theta based on the current day of the year and the planet's orbital period
    const theta = (totalDaysSinceEpoch / planet.period) * 2 * Math.PI;
    planet.x = centerX + planet.a * scaleFactor * Math.cos(theta);
    planet.y = centerY + planet.b * scaleFactor * Math.sin(theta);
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
    // Earth's 'a' is 150, which we define as 1 AU.
    meteor.distanceAU = unitDist / 150;
  });

  // Update the info box with the new distances
  updateInfoBox();
}

function animate() {
  drawScene();
  requestAnimationFrame(animate); // Loop forever
}

function initialize() {
    // Initial setup
    resizeCanvas();
    createChecklist();
    renderCalendar();
    setupCalendarControls();
    animate(); // Start the animation loop
}

initialize();