const STORAGE_KEY = "agenda-oficina-bookings";

const form = document.getElementById("booking-form");
const formMessage = document.getElementById("form-message");
const scheduleList = document.getElementById("schedule-list");
const clearScheduleButton = document.getElementById("clear-schedule");
const summaryTotal = document.getElementById("summary-total");
const summaryUrgent = document.getElementById("summary-urgent");
const summaryNext = document.getElementById("summary-next");
const heroNextSlot = document.getElementById("hero-next-slot");
const dateInput = form.querySelector('input[name="date"]');

const getBookings = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch (error) {
    return [];
  }
};

const saveBookings = (bookings) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
};

const normalizeDateTime = (date, time) => `${date}T${time}:00`;

const sortBookings = (bookings) =>
  [...bookings].sort(
    (first, second) =>
      new Date(normalizeDateTime(first.date, first.time)) -
      new Date(normalizeDateTime(second.date, second.time))
  );

const formatDate = (date) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));

const formatDateTimeLabel = (booking) => `${formatDate(booking.date)} as ${booking.time}`;

const getPriorityLabel = (priority) => {
  if (priority === "Urgente") return "Urgente";
  if (priority === "Imobilizado") return "Imobilizado";
  return "Normal";
};

const getToday = () => new Date().toISOString().split("T")[0];

const renderSummary = (bookings) => {
  summaryTotal.textContent = String(bookings.length);
  summaryUrgent.textContent = String(
    bookings.filter((booking) => booking.priority !== "Normal").length
  );

  const nextBooking = bookings[0];
  const nextLabel = nextBooking ? `${formatDate(nextBooking.date)} ${nextBooking.time}` : "-";

  summaryNext.textContent = nextLabel;
  heroNextSlot.textContent = nextBooking ? nextLabel : "Hoje, 09:00";
};

const renderBookings = () => {
  const bookings = sortBookings(getBookings());
  renderSummary(bookings);

  if (!bookings.length) {
    scheduleList.innerHTML = `
      <div class="empty-state">
        <h3>Nenhum carro agendado ainda.</h3>
        <p>Preencha o formulario acima para comecar sua agenda da oficina.</p>
      </div>
    `;
    return;
  }

  scheduleList.innerHTML = bookings
    .map(
      (booking) => `
        <article class="schedule-item">
          <div class="schedule-item__main">
            <div class="schedule-item__top">
              <span class="schedule-item__time">${booking.time}</span>
              <span class="schedule-item__badge">${getPriorityLabel(booking.priority)}</span>
            </div>
            <h3>${booking.customerName} • ${booking.carModel}</h3>
            <div class="schedule-item__meta">
              <span>${formatDateTimeLabel(booking)}</span>
              <span>Placa ${booking.plate}</span>
              <span>${booking.service}</span>
              <span>${booking.phone}</span>
            </div>
            ${
              booking.notes
                ? `<p>${booking.notes}</p>`
                : `<p>Sem observacoes registradas para este atendimento.</p>`
            }
          </div>
          <div class="schedule-item__actions">
            <button class="schedule-item__delete" type="button" data-id="${booking.id}">
              Excluir
            </button>
          </div>
        </article>
      `
    )
    .join("");
};

const isTimeSlotTaken = (bookings, date, time) =>
  bookings.some((booking) => booking.date === date && booking.time === time);

const resetFeedback = () => {
  formMessage.textContent = "";
};

dateInput.min = getToday();
dateInput.value = getToday();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  resetFeedback();

  const formData = new FormData(form);
  const booking = Object.fromEntries(formData.entries());
  const bookings = getBookings();

  if (booking.date < getToday()) {
    formMessage.textContent = "Escolha uma data de hoje em diante.";
    formMessage.style.color = "var(--danger)";
    return;
  }

  if (isTimeSlotTaken(bookings, booking.date, booking.time)) {
    formMessage.textContent = "Este horario ja esta reservado. Escolha outro encaixe.";
    formMessage.style.color = "var(--danger)";
    return;
  }

  const createdBooking = {
    ...booking,
    plate: booking.plate.toUpperCase().replace(/\s+/g, ""),
    id: crypto.randomUUID(),
  };

  saveBookings(sortBookings([...bookings, createdBooking]));
  renderBookings();
  form.reset();
  dateInput.value = getToday();
  formMessage.textContent = "Agendamento salvo com sucesso.";
  formMessage.style.color = "var(--success)";
});

scheduleList.addEventListener("click", (event) => {
  const target = event.target;

  if (!(target instanceof HTMLButtonElement)) return;
  if (!target.dataset.id) return;

  const updatedBookings = getBookings().filter((booking) => booking.id !== target.dataset.id);
  saveBookings(updatedBookings);
  renderBookings();
});

clearScheduleButton.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  renderBookings();
  resetFeedback();
});

renderBookings();
