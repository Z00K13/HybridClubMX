const STORAGE_KEY = 'hybrid_club_data_v2';

let appData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
    events: [
        {
            id: 'ev-1',
            title: 'TROTADA DOMINICAL 10K',
            date: '2026-05-15T08:00',
            location: 'Parque de los Venados',
            distance: '10K',
            registrations: []
        },
        {
            id: 'ev-2',
            title: 'CARRERA RELAX CON AMIGOS',
            date: '2026-06-02T19:00',
            location: 'Circuito Central',
            distance: '5K',
            registrations: []
        }
    ]
};

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('es-MX', options).toUpperCase();
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.querySelector('.toast-msg').textContent = message;
    toast.className = "toast-glass show";
    setTimeout(() => { toast.className = "toast-glass"; }, 3000);
}

function renderPublicEvents() {
    const container = document.getElementById('events-container');
    container.innerHTML = '';

    if (appData.events.length === 0) {
        container.innerHTML = '<p>Aún no hay salidas programadas. ¡Mantente alerta para la siguiente!</p>';
        return;
    }

    appData.events.forEach(event => {
        const card = document.createElement('div');
        card.className = 'event-card glass-card';
        card.innerHTML = `
            <div class="event-date">${formatDate(event.date)}</div>
            <h3 class="event-title">${event.title}</h3>
            <div class="event-info">
                <p>Lugar: ${event.location}</p>
                <p>Distancia: ${event.distance}</p>
            </div>
            <button class="modern-btn primary w-full glow-btn" onclick="openRegistrationModal('${event.id}', '${event.title}')">
                <span>QUIERO ASISTIR</span>
            </button>
        `;
        container.appendChild(card);
    });
}

const modal = document.getElementById('registration-modal');
const closeBtn = document.querySelector('.modal-close');

function openRegistrationModal(eventId, eventTitle) {
    document.getElementById('registration-form').reset();
    document.getElementById('reg-event-id').value = eventId;
    document.getElementById('modal-event-name').textContent = eventTitle;
    modal.classList.remove('hidden');
}

closeBtn.onclick = () => modal.classList.add('hidden');
window.onclick = (e) => {
    if (e.target == modal) modal.classList.add('hidden');
}

document.getElementById('registration-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const eventId = document.getElementById('reg-event-id').value;
    const event = appData.events.find(ev => ev.id === eventId);
    
    if(event) {
        event.registrations.push({
            date: new Date().toISOString(),
            name: document.getElementById('reg-name').value,
            email: document.getElementById('reg-email').value,
            phone: document.getElementById('reg-phone').value,
            category: document.getElementById('reg-category').value,
            tshirt: document.getElementById('reg-tshirt').value
        });
        
        saveData();
        renderAdminEvents();
        modal.classList.add('hidden');
        showToast("¡Súper! Nos vemos para correr.");
    }
});

function toggleAdminPanel() {
    const publicView = document.getElementById('public-view');
    const adminView = document.getElementById('admin-view');
    
    if (adminView.classList.contains('hidden')) {
        publicView.classList.add('hidden');
        window.scrollTo({ top: 0, behavior: 'instant' }); 
        
        setTimeout(() => {
            adminView.classList.remove('hidden');
            renderAdminEvents();
        }, 50); // slight delay to allow smooth view entrance
    } else {
        adminView.classList.add('hidden');
        window.scrollTo({ top: 0, behavior: 'instant' });
        
        setTimeout(() => {
            publicView.classList.remove('hidden');
        }, 50);
    }
}

document.getElementById('create-event-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const newEvent = {
        id: 'ev-' + Date.now(),
        title: document.getElementById('event-title').value.toUpperCase(),
        date: document.getElementById('event-date').value,
        location: document.getElementById('event-location').value,
        distance: document.getElementById('event-distance').value,
        registrations: []
    };

    appData.events.push(newEvent);
    saveData();
    
    this.reset();
    renderAdminEvents();
    renderPublicEvents();
    showToast("Nueva salida creada con éxito.");
});

function renderAdminEvents() {
    const list = document.getElementById('admin-events-list');
    list.innerHTML = '';

    appData.events.forEach(event => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${event.title}</strong></td>
            <td>${formatDate(event.date)}</td>
            <td><span class="badge-pill">${event.registrations.length}</span></td>
            <td>
                <div class="action-row">
                    <button class="mini-btn btn-excel" onclick="downloadExcel('${event.id}')">XLSX</button>
                    <button class="mini-btn btn-del" onclick="deleteEvent('${event.id}')">ELIMINAR</button>
                </div>
            </td>
        `;
        list.appendChild(row);
    });
}

function deleteEvent(eventId) {
    if(confirm('¿Seguro que deseas cancelar esta salida y borrar su lista de inscritos?')) {
        appData.events = appData.events.filter(ev => ev.id !== eventId);
        saveData();
        renderAdminEvents();
        renderPublicEvents();
        showToast("Salida cancelada exitosamente.");
    }
}

function downloadExcel(eventId) {
    const event = appData.events.find(ev => ev.id === eventId);
    if (!event) return;

    if (event.registrations.length === 0) {
        alert("Aún no hay inscritos para esta salida.");
        return;
    }

    const data = event.registrations.map((reg, index) => ({
        'N°': index + 1,
        'Fecha de Registro': new Date(reg.date).toLocaleString('es-MX'),
        'Nombre': reg.name,
        'Correo Electrónico': reg.email,
        'Teléfono': reg.phone,
        'Categoría': reg.category,
        'Talla': reg.tshirt
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Inscritos");
    
    const cleanTitle = event.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    XLSX.writeFile(workbook, `INSCRITOS_${cleanTitle}.xlsx`);
}

function initializeReveal() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.bento-card, .section-header, .event-card').forEach(el => {
        el.classList.add('reveal');
        observer.observe(el);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    renderPublicEvents();
    setTimeout(initializeReveal, 100);
});
