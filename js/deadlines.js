(() => {
  const upcoming = document.querySelector("#upcoming-deadlines");
  const past = document.querySelector("#past-deadlines");
  const pastList = past.querySelector("div");
  const pastCount = past.querySelector("summary span");
  const empty = document.querySelector("#no-upcoming");
  const filters = document.querySelector(".deadline-filters");
  const offsets = { AOE: "-12:00", KST: "+09:00", UTC: "+00:00" };

  function readDeadline(time) {
    const local = time.dateTime;
    const zone = time.dataset.zone.toUpperCase();
    const offset = offsets[zone] || zone;
    if (!/^[+-]\d{2}:\d{2}$/.test(offset)) return NaN;

    // Reject calendar dates that Date.parse would silently roll into the next month.
    const check = Date.parse(local + "Z");
    if (!Number.isFinite(check) || new Date(check).toISOString().slice(0, 16) !== local) return NaN;

    const due = Date.parse(local + offset);
    if (!Number.isFinite(due)) return NaN;
    time.dateTime = local + offset;
    if (offset !== offsets.KST) {
      const korea = document.createElement("time");
      const kst = new Date(due + 9 * 3600000).toISOString().slice(0, 16);
      korea.dateTime = kst + offsets.KST;
      korea.textContent = kst.replace("T", " ") + " KST";
      time.before(korea);
    }
    return due;
  }

  const entries = Array.from(upcoming.children, row => {
    const due = readDeadline(row.querySelector("time"));
    const countdown = row.querySelector(".deadline-countdown");
    if (!Number.isFinite(due)) {
      countdown.textContent = "Check date or time zone";
      return { row, due: Infinity, countdown };
    }
    return { row, due, countdown };
  });
  entries.sort((a, b) => a.due - b.due);
  upcoming.append(...entries.map(entry => entry.row));

  function remaining(ms) {
    const seconds = Math.ceil(ms / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor(seconds / 3600) % 24;
    const minutes = Math.floor(seconds / 60) % 60;
    const clock = [hours, minutes, seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
    return days + "d " + clock;
  }

  let timer;
  function update() {
    clearTimeout(timer);
    const now = Date.now();
    let open = 0;
    let closed = 0;
    let ticking = false;
    for (const { row, due, countdown } of entries) {
      if (due <= now) {
        if (row.parentElement !== pastList) {
          countdown.textContent = "Closed";
          pastList.prepend(row);
        }
        if (!row.hidden) closed++;
      } else if (!row.hidden) {
        if (Number.isFinite(due)) {
          countdown.textContent = remaining(due - now);
          ticking = true;
        }
        open++;
      }
    }
    empty.hidden = open > 0;
    past.hidden = closed === 0;
    pastCount.textContent = closed;
    if (ticking) timer = setTimeout(update, 1000);
  }

  if (new Set(entries.map(entry => entry.row.dataset.type)).size > 1) {
    filters.hidden = false;
    for (const button of filters.children) {
      button.addEventListener("click", () => {
        for (const item of filters.children) item.setAttribute("aria-pressed", item === button);
        for (const { row } of entries) {
          row.hidden = button.value !== "all" && row.dataset.type !== button.value;
        }
        update();
      });
    }
  }

  update();
})();
