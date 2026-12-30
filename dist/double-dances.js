globalThis.findDoubleDances = events => {
  const normalize = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ").toLocaleLowerCase("sv-SE");
  const groups = new Map();
  for (const event of events) {
    if (event.status === "cancelled" || !event.date || !event.venue || !event.time) continue;
    const key = JSON.stringify([event.date, normalize(event.venue), normalize(event.city), normalize(event.time)]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(event);
  }
  return [...groups.values()]
    .filter(group => group.length === 2 && normalize(group[0].band) !== normalize(group[1].band))
    .map(events => ({
      date: events[0].date,
      venue: events[0].venue,
      city: events[0].city,
      time: events[0].time,
      events: events.sort((a, b) => a.band.localeCompare(b.band, "sv"))
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.venue.localeCompare(b.venue, "sv"));
};
