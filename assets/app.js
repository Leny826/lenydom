const apiUrl = 'index.php?api=patients';
const patientList = document.querySelector('#patient-list');
const patientForm = document.querySelector('#patient-form');
const searchInput = document.querySelector('#patient-search');
const formError = document.querySelector('#form-error');
const submitButton = patientForm.querySelector('button[type="submit"]');

let patients = [];

const today = new Date();
document.querySelector('#today-label').textContent = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
}).format(today);
document.querySelector('#visit-date').value = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
].join('-');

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

function updateStats() {
    const todayValue = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0'),
    ].join('-');

    document.querySelector('#total-count').textContent = patients.length;
    document.querySelector('#today-count').textContent = patients.filter((patient) => patient.visitDate === todayValue).length;
    document.querySelector('#waiting-count').textContent = patients.filter((patient) => patient.status === 'Menunggu').length;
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

async function loadPatients() {
    try {
        const response = await fetch(apiUrl, { headers: { Accept: 'application/json' } });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Data pasien gagal dimuat.');
        patients = result.patients;
        renderPatients();
    } catch (error) {
        patientList.replaceChildren();
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 6;
        cell.className = 'empty-state';
        cell.textContent = error.message;
        row.append(cell);
        patientList.append(row);
    }
}

patientForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    formError.hidden = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Menyimpan...';

    const formData = new FormData(patientForm);
    const payload = Object.fromEntries(formData.entries());
    payload.age = Number(payload.age);

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
        });
        const result = response.status === 201 || response.headers.get('content-type')?.includes('application/json')
            ? await response.json()
            : {};
        if (!response.ok) throw new Error(result.error || 'Data pasien gagal disimpan.');

        patientForm.reset();
        document.querySelector('#visit-date').value = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, '0'),
            String(today.getDate()).padStart(2, '0'),
        ].join('-');
        patients.unshift(result.patient);
        renderPatients();
    } catch (error) {
        formError.textContent = error.message;
        formError.hidden = false;
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = '<span aria-hidden="true">＋</span> Simpan Data Pasien';
    }
});

patientList.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-patient-id]');
    if (!button) return;

    button.disabled = true;
    try {
        const response = await fetch(`${apiUrl}&id=${encodeURIComponent(button.dataset.patientId)}`, {
            method: 'DELETE',
            headers: { Accept: 'application/json' },
        });
        if (!response.ok) {
            const result = await response.json();
            throw new Error(result.error || 'Data pasien gagal dihapus.');
        }
        patients = patients.filter((patient) => patient.id !== button.dataset.patientId);
        renderPatients();
    } catch (error) {
        button.disabled = false;
        window.alert(error.message);
    }
});

searchInput.addEventListener('input', renderPatients);
loadPatients();
