const calendarGrid = document.getElementById('calendarGrid');
if (!calendarGrid) throw new Error("Calendar grid element not found");
const currentMonthYear = document.getElementById('currentMonthYear');
if (!currentMonthYear) throw new Error("Current month year element not found");
const prevMonthBtn = document.getElementById('prevMonth');
if (!prevMonthBtn) throw new Error("Previous month button not found");
const nextMonthBtn = document.getElementById('nextMonth');
if (!nextMonthBtn) throw new Error("Next month button not found");

let currentDate = new Date(); // Stores the currently displayed month/year

// Define meteor shower events (you can expand this with more details)
const meteorShowers = [
    { name: 'Quadrantids', month: 0, day: 3 }, // January 3rd
    { name: 'Lyrids', month: 3, day: 22 },    // April 22nd
    { name: 'Perseids', month: 7, day: 12 },  // August 12th
    { name: 'Orionids', month: 9, day: 21 },  // October 21st
    { name: 'Leonids', month: 10, day: 17 },  // November 17th
    { name: 'Geminids', month: 11, day: 14 }   // December 14th
];

function renderCalendar() {
    if (!calendarGrid) return;
    calendarGrid.innerHTML = ''; // Clear previous grid
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    if (currentMonthYear) {
        currentMonthYear.textContent = new Date(year, month).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    }

    // Add day names
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayNames.forEach(day => {
        const dayNameDiv = document.createElement('div');
        dayNameDiv.classList.add('day-name');
        dayNameDiv.textContent = day;
        calendarGrid.appendChild(dayNameDiv);
    });

    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Fill in blank days before the 1st
    for (let i = 0; i < firstDayOfMonth; i++) {
        const emptyDiv = document.createElement('div');
        calendarGrid.appendChild(emptyDiv);
    }

    // Fill in days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dayDiv = document.createElement('div');
        dayDiv.classList.add('day', 'current-month');
        dayDiv.textContent = day.toString();

        // Check for meteor shower events on this day
        const hasEvent = meteorShowers.some(event => 
            event.month === month && event.day === day
        );

        if (hasEvent) {
            dayDiv.classList.add('has-event');
            dayDiv.title = meteorShowers.filter(event => 
                event.month === month && event.day === day
            ).map(event => event.name).join(', ');
        }

        calendarGrid.appendChild(dayDiv);
    }
}

// Event Listeners for navigation buttons
prevMonthBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
});

nextMonthBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
});

// Initial render
renderCalendar();