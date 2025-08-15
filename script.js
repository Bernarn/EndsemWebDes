
class EventManager {
    constructor() {
        this.events = this.loadEvents();
        this.bookings = this.loadBookings();
        this.init();
    }

    // Default events data
    getDefaultEvents() {
        return [
            {
                id: 1,
                name: "Tech Innovation Summit 2025",
                date: "2025-09-15",
                venue: "Main Auditorium",
                slotsAvailable: 100
            },
            {
                id: 2,
                name: "Career Fair & Networking",
                date: "2025-09-22",
                venue: "Student Center",
                slotsAvailable: 0
            },
            {
                id: 3,
                name: "International Cultural Festival",
                date: "2025-10-05",
                venue: "Campus Grounds",
                slotsAvailable: 150
            },
            {
                id: 4,
                name: "Research Symposium",
                date: "2025-10-12",
                venue: "Conference Hall",
                slotsAvailable: 5
            },
            {
                id: 5,
                name: "Alumni Homecoming Gala",
                date: "2025-10-20",
                venue: "Grand Ballroom",
                slotsAvailable: 75
            }
        ];
    }

    // Load events from localStorage or use defaults
    loadEvents() {
        const stored = localStorage.getItem('uieu_events');
        return stored ? JSON.parse(stored) : this.getDefaultEvents();
    }

    // Load bookings from localStorage
    loadBookings() {
        const stored = localStorage.getItem('uieu_bookings');
        return stored ? JSON.parse(stored) : [];
    }

    // Save events to localStorage
    saveEvents() {
        localStorage.setItem('uieu_events', JSON.stringify(this.events));
    }

    // Save bookings to localStorage
    saveBookings() {
        localStorage.setItem('uieu_bookings', JSON.stringify(this.bookings));
    }

    // Initialize the dashboard
    init() {
        this.renderEvents();
        this.populateEventDropdown();
        this.setupEventListeners();
    }

    // Render events table
    renderEvents() {
        const tbody = document.getElementById('eventsTableBody');
        tbody.innerHTML = '';

        this.events.forEach(event => {
            const row = document.createElement('tr');
            
            const slotsClass = event.slotsAvailable === 0 ? 'slots-none' : 
                             event.slotsAvailable <= 10 ? 'slots-low' : 'slots-available';
            
            const buttonText = event.slotsAvailable === 0 ? 'Fully Booked' : 'Quick Register';
            const buttonDisabled = event.slotsAvailable === 0 ? 'disabled' : '';
            
            row.innerHTML = `
                <td><strong>${event.name}</strong></td>
                <td>${this.formatDate(event.date)}</td>
                <td>${event.venue}</td>
                <td class="${slotsClass}">${event.slotsAvailable}</td>
                <td>
                    <button class="register-btn" 
                            onclick="eventManager.quickRegister(${event.id})" 
                            ${buttonDisabled}>
                        ${buttonText}
                    </button>
                </td>
            `;
            
            tbody.appendChild(row);
        });
    }

    // Format date for display
    formatDate(dateString) {
        const options = { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            weekday: 'long'
        };
        return new Date(dateString).toLocaleDateString('en-US', options);
    }

    // Populate event dropdown
    populateEventDropdown() {
        const select = document.getElementById('selectedEvent');
        select.innerHTML = '<option value="">Choose an event</option>';

        this.events.forEach(event => {
            if (event.slotsAvailable > 0) {
                const option = document.createElement('option');
                option.value = event.id;
                option.textContent = `${event.name} (${event.slotsAvailable} slots left)`;
                select.appendChild(option);
            }
        });
    }

    // Quick register from table button
    quickRegister(eventId) {
        const event = this.events.find(e => e.id === eventId);
        if (!event || event.slotsAvailable <= 0) {
            this.showMessage('This event is fully booked!', 'error');
            return;
        }

        // Reduce slots
        event.slotsAvailable--;
        this.saveEvents();

        // Show success message
        this.showMessage(`Successfully registered for "${event.name}"! Slots remaining: ${event.slotsAvailable}`, 'success');

        // Refresh display
        this.renderEvents();
        this.populateEventDropdown();
    }

    // Setup form event listeners
    setupEventListeners() {
        const form = document.getElementById('registrationForm');
        form.addEventListener('submit', (e) => this.handleFormSubmit(e));

        // Student ID validation
        const studentIdInput = document.getElementById('studentId');
        studentIdInput.addEventListener('input', (e) => {
            const value = e.target.value.toUpperCase();
            e.target.value = value;
            
            if (value && !value.match(/^USI\d{0,6}$/)) {
                e.target.setCustomValidity('Student ID must be in format USI followed by 6 digits');
            } else {
                e.target.setCustomValidity('');
            }
        });
    }

    // Handle form submission
    handleFormSubmit(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const studentName = formData.get('studentName').trim();
        const studentId = formData.get('studentId').trim();
        const selectedEventId = parseInt(formData.get('selectedEvent'));

        // Validation
        if (!studentName || !studentId || !selectedEventId) {
            this.showMessage('Please fill in all fields!', 'error');
            return;
        }

        // Validate Student ID format
        if (!studentId.match(/^USI\d{6}$/)) {
            this.showMessage('Student ID must be in format USI followed by 6 digits (e.g., USI001234)', 'error');
            return;
        }

        // Check if event exists and has slots
        const event = this.events.find(e => e.id === selectedEventId);
        if (!event) {
            this.showMessage('Selected event not found!', 'error');
            return;
        }

        if (event.slotsAvailable <= 0) {
            this.showMessage('Sorry, this event is fully booked!', 'error');
            return;
        }

        // Check for duplicate bookings
        const existingBooking = this.bookings.find(b => 
            b.studentId === studentId && b.eventId === selectedEventId
        );

        if (existingBooking) {
            this.showMessage('You are already registered for this event!', 'error');
            return;
        }

        // Process registration
        event.slotsAvailable--;
        const booking = {
            id: Date.now(),
            studentName,
            studentId,
            eventId: selectedEventId,
            eventName: event.name,
            bookingDate: new Date().toISOString()
        };

        this.bookings.push(booking);
        this.saveEvents();
        this.saveBookings();

        // Show confirmation
        this.showConfirmation(booking);

        // Reset form and refresh display
        e.target.reset();
        this.renderEvents();
        this.populateEventDropdown();
    }

    // Show messages
    showMessage(message, type) {
        const messagesDiv = document.getElementById('messages');
        const messageEl = document.createElement('div');
        messageEl.className = `message ${type}`;
        messageEl.textContent = message;
        
        messagesDiv.innerHTML = '';
        messagesDiv.appendChild(messageEl);

        // Auto remove after 5 seconds
        setTimeout(() => {
            messageEl.remove();
        }, 5000);
    }

    // Show confirmation message
    showConfirmation(booking) {
        const confirmationDiv = document.getElementById('confirmationMessage');
        confirmationDiv.innerHTML = `
            <div class="message success">
                <h4>Registration Confirmed!</h4>
                <p><strong>Name:</strong> ${booking.studentName}</p>
                <p><strong>Student ID:</strong> ${booking.studentId}</p>
                <p><strong>Event:</strong> ${booking.eventName}</p>
                <p><strong>Registration Date:</strong> ${new Date(booking.bookingDate).toLocaleString()}</p>
            </div>
        `;

        // Auto remove confirmation after 10 seconds
        setTimeout(() => {
            confirmationDiv.innerHTML = '';
        }, 10000);
    }
}

// Initialize the event manager when page loads
let eventManager;
document.addEventListener('DOMContentLoaded', () => {
    eventManager = new EventManager();
});