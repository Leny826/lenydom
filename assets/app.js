const storageKey = 'sehatkita-patients-v1';
const patientList = document.querySelector('#patient-list');
const patientForm = document.querySelector('#patient-form');
const searchInput = document.querySelector('#patient-search');
const formError = document.querySelector('#form-error');
const submitButton = patientForm.querySelector('button[type="submit"]');

let patients = [];

function localDateValue(date = new Date()) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-');
}

function setFormError(message) {
    formError.textContent = message;
    formError.hidden = !message;
}

function formatDate(value) {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(new Date(year, month - 1, day));
}

function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function savePatients(nextPatients) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(nextPatients));
        return true;
    } catch (error) {
        setFormError('Data tidak dapat disimpan di browser ini. Periksa ruang penyimpanan atau pengaturan browser.');
        return false;
    }
}

function updateStats() {
    const today = localDateValue();
    document.querySelector('#total-count').textContent = patients.length;
    document.querySelector('#today-count').textContent =
        patients.filter((patient) => patient.visitDate === today).length;
    document.querySelector('#waiting-count').textContent =
        patients.filter((patient) => patient.status === 'Menunggu').length;
}

function renderPatients() {
    const query = searchInput.value.trim().toLocaleLowerCase('id-ID');
    const visiblePatients = patients.filter((patient) =>
        `${patient.name} ${patient.complaint} ${patient.id}`.toLocaleLowerCase('id-ID').includes(query)
    );

    patientList.replaceChildren();
    if (visiblePatients.length === 0) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 6;
        cell.className = 'empty-state';
        cell.textContent = query ? 'Pasien tidak ditemukan.' : 'Belum ada data pasien. Silakan isi formulir.';
        row.append(cell);
        patientList.append(row);
    } else {
        visiblePatients.forEach((patient) => {
            const row = document.createElement('tr');

            const nameCell = document.createElement('td');
            const nameWrap = document.createElement('div');
            nameWrap.className = 'patient-name';
            const avatar = document.createElement('span');
            avatar.className = 'patient-initial';
            avatar.textContent = initials(patient.name);
            const nameText = document.createElement('span');
            const name = document.createElement('strong');
            name.textContent = patient.name;
            const id = document.createElement('small');
            id.textContent = patient.id;
            nameText.append(name, id);
            nameWrap.append(avatar, nameText);
            nameCell.append(nameWrap);

            const ageCell = document.createElement('td');
            ageCell.textContent = `${patient.age} th`;
            const complaintCell = document.createElement('td');
            complaintCell.textContent = patient.complaint;
            const dateCell = document.createElement('td');
            dateCell.textContent = formatDate(patient.visitDate);
            const statusCell = document.createElement('td');
            const status = document.createElement('span');
            status.className = 'status';
            status.textContent = patient.status;
            statusCell.append(status);
            const actionCell = document.createElement('td');
            const removeButton = document.createElement('button');
            removeButton.className = 'delete-button';
            removeButton.type = 'button';
            removeButton.dataset.patientId = patient.id;
            removeButton.setAttribute('aria-label', `Hapus data ${patient.name}`);
            removeButton.title = 'Hapus pasien';
            removeButton.textContent = '×';
            actionCell.append(removeButton);

            row.append(nameCell, ageCell, complaintCell, dateCell, statusCell, actionCell);
            patientList.append(row);
        });
    }

    document.querySelector('#patient-summary').textContent =
        `Menampilkan ${visiblePatients.length} dari ${patients.length} pasien`;
    updateStats();
}

function loadPatients() {
    try {
        const saved = localStorage.getItem(storageKey);
        const parsed = saved ? JSON.parse(saved) : [];
        if (!Array.isArray(parsed)) throw new Error('Format data pasien tidak valid.');
        patients = parsed;
        renderPatients();
    } catch (error) {
        patientList.replaceChildren();
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 6;
        cell.className = 'empty-state';
        cell.textContent = 'Data lokal tidak dapat dibaca. Periksa pengaturan penyimpanan browser.';
        row.append(cell);
        patientList.append(row);
        updateStats();
    }
}

const today = new Date();
document.querySelector('#today-label').textContent = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
}).format(today);
document.querySelector('#visit-date').value = localDateValue(today);

patientForm.addEventListener('submit', (event) => {
    event.preventDefault();
    setFormError('');

    const formData = new FormData(patientForm);
    const patient = {
        id: `PS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        name: String(formData.get('name') || '').trim(),
        age: Number(formData.get('age')),
        gender: String(formData.get('gender') || ''),
        complaint: String(formData.get('complaint') || '').trim(),
        visitDate: String(formData.get('visitDate') || ''),
        status: 'Menunggu',
    };

    if (
        !patient.name || patient.name.length > 100 ||
        !Number.isInteger(patient.age) || patient.age < 1 || patient.age > 120 ||
        !['Perempuan', 'Laki-laki'].includes(patient.gender) ||
        !patient.complaint || patient.complaint.length > 500 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(patient.visitDate)
    ) {
        setFormError('Periksa kembali nama, usia, jenis kelamin, keluhan, dan tanggal kunjungan.');
        return;
    }

    const nextPatients = [patient, ...patients];
    if (!savePatients(nextPatients)) return;
    patients = nextPatients;
    patientForm.reset();
    document.querySelector('#visit-date').value = localDateValue();
    renderPatients();
});

patientList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-patient-id]');
    if (!button) return;

    const nextPatients = patients.filter((patient) => patient.id !== button.dataset.patientId);
    if (!savePatients(nextPatients)) return;
    patients = nextPatients;
    renderPatients();
});

searchInput.addEventListener('input', renderPatients);
loadPatients();
