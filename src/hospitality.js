import { dateOffset, today } from './data.js';
import { attendanceIssue } from './model.js';
import { availableRooms, bookingActions, bookings, bookingTitle, dateValid, nights, outlets, rooms, tableTimes } from './hospitality-model.js';
import { badge, button, card, esc, fmtDate, icon, link, money, stat, tableHtml } from './ui.js';

const photo = (name, alt, loading = 'lazy') => `<img src="./assets/hospitality/${name}.jpg" alt="${alt}" loading="${loading}" width="800" height="520">`;
const dateInput = (name, title, value, min = today(), max = '') => `<label>${title}<input name="${name}" type="date" min="${min}" ${max ? `max="${max}"` : ''} value="${esc(value)}" required></label>`;
const partyInput = (max, value = 2) => `<label>Guests<input name="guests" type="number" min="1" max="${max}" step="1" value="${value}" required></label>`;
const contactFields = () => `<p class="guest-hint">Use fictional contact details. Requests are saved in this browser.</p><label>Name<input name="name" value="Alex Guest" maxlength="100" required></label><label>Email<input type="email" name="email" value="alex@example.com" maxlength="200" required></label><label>Mobile<input type="tel" name="mobile" value="09000000000" maxlength="25" required></label><label>Special requests <span>(optional)</span><textarea name="note" maxlength="500" rows="2"></textarea></label><p class="form-error" hidden role="alert"></p>`;
const guestLink = (route, title, type = 'guest-cta') => link(route, title, type);
const guestSubmit = title => `<button type="submit" class="guest-cta">${title}</button>`;

export function guestPage(state, route, params, signedIn) {
  const sections = [['hotel', 'Home'], ['stay', 'Stay'], ['dine', 'Dine'], ['events', 'Events'], ['my-booking', 'My booking']];
  const staff = signedIn ? 'operations' : 'login';
  const themeText = state.settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  const start = dateValid(params.get('start')) && params.get('start') >= today() ? params.get('start') : dateOffset(today(), 1);
  const end = dateValid(params.get('end')) && nights(start, params.get('end')) >= 1 && nights(start, params.get('end')) <= 30 ? params.get('end') : dateOffset(start, 1);
  const guests = Math.max(1, Math.min(4, Number(params.get('guests')) || 2));
  let content;
  if (route === 'stay') content = stayPage(state, params, start, end, guests);
  else if (route === 'dine') content = dinePage(params);
  else if (route === 'events') content = `<section class="guest-feature guest-width"><div><h1>Gather at Atiera</h1><p>Explore the ballroom for celebrations, dining events and meetings.</p><dl><dt>Ballroom</dt><dd>Up to 120 guests</dd><dt>Meeting room</dt><dd>Up to 24 guests</dd></dl><p class="guest-hint">Sample venue details for this portfolio demo.</p></div><div class="guest-arch">${photo('events-ballroom', 'Ballroom arranged for an event', 'eager')}</div></section>`;
  else if (route === 'my-booking') content = `<section class="guest-narrow"><h1>My booking</h1><p>Enter the reference and email from your room or table request.</p><form class="guest-form" data-form="booking-lookup"><label>Booking reference<input name="reference" maxlength="80" placeholder="RES-… or TBL-…" value="${esc(params.get('ref') || '')}" required></label><label>Email<input name="email" maxlength="200" type="email" required></label><p class="form-error" hidden role="alert"></p>${guestSubmit('Find booking')}</form></section>`;
  else content = `<section class="guest-hero guest-width"><div class="guest-hero-copy"><p class="guest-eyebrow">Hotel &amp; Restaurant</p><h1>Stay a little.<br><em>Dine well.</em></h1><p class="guest-lead">Find a room for your stay, reserve a table, or explore spaces for your next gathering.</p><form class="guest-form stay-form" data-form="guest-stay" aria-label="Find a room"><div class="guest-dates">${dateInput('start', 'Arrive', start)}${dateInput('end', 'Depart', end)}${partyInput(4, guests)}</div><p class="form-error" hidden role="alert"></p>${guestSubmit('Find a room')}</form><p class="guest-hours">Check-in from 2:00 PM <span>·</span> Check-out by 12:00 PM</p></div><div class="guest-hero-photos"><div class="guest-arch">${photo('hero-room', 'Hotel guest room with a lounge area', 'eager')}</div><div class="guest-inset">${photo('hero-dining', 'Dinner plated at a restaurant', 'eager')}</div></div></section><section class="guest-width guest-home-links"><a href="#/stay"><strong>Stay</strong><span>Browse rooms and rates</span></a><a href="#/dine"><strong>Dine</strong><span>Explore menus and request a table</span></a><a href="#/events"><strong>Events</strong><span>Explore our gathering spaces</span></a></section>`;
  return `<div class="guest-site"><header class="guest-header"><div class="guest-width guest-header-inner"><a href="#/hotel" class="guest-brand"><img src="./assets/logo2.png" alt="" width="40" height="40"><span>ATIERA<small>Hotel &amp; Restaurant</small></span></a><nav aria-label="Guest navigation">${sections.map(([id, title]) => `<a href="#/${id}" ${id === route ? 'aria-current="page"' : ''}>${title}</a>`).join('')}</nav><div class="guest-header-actions">${button(icon('sun'), 'theme', `aria-label="${themeText}" title="${themeText}"`, 'guest-theme')}${guestLink(staff, signedIn ? 'Staff workspace' : 'Staff sign-in', 'guest-staff')}</div></div></header><main id="main-content" tabindex="-1">${content}</main><footer class="guest-footer"><div class="guest-width"><span>ATIERA Hotel &amp; Restaurant</span><span>Interactive portfolio demo by Charles Pura</span></div></footer></div>`;
}

function stayPage(state, params, start, end, guests) {
  const selected = rooms.find(room => room.id === params.get('room'));
  const duration = Math.max(1, Math.min(30, nights(start, end) || 1));
  const search = new URLSearchParams({ start, end, guests });
  return `<section class="guest-width guest-list"><div class="guest-section-heading"><h1>Stay at Atiera</h1><p>Explore room capacity, rates and availability for your dates.</p></div><form class="guest-form stay-form guest-search" data-form="guest-stay" aria-label="Check room availability"><div class="guest-dates">${dateInput('start', 'Arrive', start)}${dateInput('end', 'Depart', end)}${partyInput(4, guests)}</div>${guestSubmit('Check availability')}<p class="form-error" hidden role="alert"></p></form><div class="guest-card-grid">${rooms.map(room => {
    const available = guests <= room.guests && availableRooms(state, room, start, end);
    return `<article class="guest-card">${photo(room.photo, room.title)}<div><span class="guest-rate">${money(room.rate)} / night</span><h2>${room.title}</h2><p>${room.details}</p><p>Up to ${room.guests} guests</p><p><strong>${money(room.rate * duration)}</strong> for ${duration} ${duration === 1 ? 'night' : 'nights'}</p>${available ? guestLink(`stay?${search}&room=${room.id}`, 'Request this room') : '<p class="guest-hint">Unavailable for this search</p>'}</div></article>`;
  }).join('')}</div>${selected && guests <= selected.guests && availableRooms(state, selected, start, end) ? `<section class="guest-request" id="guest-request" tabindex="-1"><h2>Request the ${selected.title}</h2><p>${fmtDate(start)} – ${fmtDate(end)} · ${guests} guests · ${money(selected.rate * duration)}</p><form class="guest-form" data-form="guest-booking" data-kind="room"><input type="hidden" name="item" value="${selected.id}"><input type="hidden" name="start" value="${esc(start)}"><input type="hidden" name="end" value="${esc(end)}"><input type="hidden" name="guests" value="${guests}">${contactFields()}${guestSubmit('Send room request')}</form></section>` : ''}</section>`;
}

function dinePage(params) {
  const selected = outlets.find(outlet => outlet.id === params.get('outlet'));
  return `<section class="guest-width guest-list"><div class="guest-section-heading"><h1>Dine at Atiera</h1><p>Browse the restaurant and lounge menus or request a table.</p></div><div class="guest-card-grid dining-grid">${outlets.map(outlet => `<article class="guest-card">${photo(outlet.photo, outlet.title)}<div><h2>${outlet.title}</h2><p>${outlet.hours}</p><ul class="guest-menu">${outlet.menu.map(([title, price]) => `<li><span>${title}</span><strong>${money(price)}</strong></li>`).join('')}</ul>${guestLink(`dine?outlet=${outlet.id}`, 'Request a table')}</div></article>`).join('')}</div>${selected ? `<section class="guest-request" id="guest-request" tabindex="-1"><h2>Request a table at ${selected.title}</h2><form class="guest-form" data-form="guest-booking" data-kind="table"><input type="hidden" name="item" value="${selected.id}"><div class="guest-dates">${dateInput('start', 'Date', dateOffset(today(), 1), today(), dateOffset(today(), 60))}<label>Time<select name="time">${tableTimes(selected).map(time => `<option>${time}</option>`).join('')}</select></label>${partyInput(12)}</div>${contactFields()}${guestSubmit('Send table request')}</form></section>` : ''}</section>`;
}

export function guestBookingResult(row, created = false) {
  return `<div class="guest-result"><h3>${esc(bookingTitle(row))}</h3><p>${fmtDate(row.start)}${row.end ? ` – ${fmtDate(row.end)}` : ` at ${esc(row.time)}`} · ${esc(row.guests)} guests</p><p>Status <strong>${esc(row.status)}</strong></p><p>Reference <strong class="booking-reference">${esc(row.ref)}</strong></p>${row.total ? `<p>Stay total <strong>${money(row.total)}</strong></p>` : ''}${row.response ? `<p>${esc(row.response)}</p>` : ''}${created ? `<p>Keep the reference and use the same email to check your request in this browser.</p>${guestLink(`my-booking?ref=${encodeURIComponent(row.ref)}`, 'My booking')}` : ''}</div>`;
}

export function hospitalityView(state, route, params) {
  const rows = bookings(state);
  if (route === 'room-requests' || route === 'table-requests') {
    const isRoom = route === 'room-requests';
    const only = params.get('view') !== 'all';
    const matching = rows.filter(row => row.kind === (isRoom ? 'room' : 'table'));
    const visible = matching.filter(row => !only || row.status === 'Requested');
    const tabs = `<div class="button-row hospitality-filters">${link(route, `Online requests (${matching.filter(row => row.status === 'Requested').length})`, `btn ${only ? 'primary' : 'secondary'}`)}${link(`${route}?view=all`, `All bookings (${matching.length})`, `btn ${only ? 'secondary' : 'primary'}`)}${guestLink(isRoom ? 'stay' : 'dine', 'Open guest site', 'btn secondary')}</div>`;
    return card(isRoom ? 'Room reservations' : 'Table bookings', tabs + tableHtml(['Reference', 'Guest', isRoom ? 'Room' : 'Outlet', 'Arrival', 'Guests', 'Status', 'Actions'], visible.map(row => [
      `<code title="${esc(row.ref)}">${esc(row.ref.slice(0, 12))}…</code>`,
      esc(row.name), esc(bookingTitle(row)), fmtDate(row.start) + (row.time ? ` · ${esc(row.time)}` : ''), esc(row.guests), badge(row.status),
      `<div class="button-row">${(bookingActions[row.kind][row.status] || []).map(([next, label]) => button(label, 'booking-review', `data-id="${esc(row.ref)}" data-status="${next}"`, next === 'Cancelled' ? 'secondary' : 'primary')).join('')}</div>`
    ]).map(cells => ({ cells }))));
  }
  const roomRequests = rows.filter(row => row.kind === 'room' && row.status === 'Requested').length;
  const tableRequests = rows.filter(row => row.kind === 'table' && row.status === 'Requested').length;
  if (route === 'guest-folios') return card('Guest folios', tableHtml(['Guest', 'Room', 'Arrival', 'Departure', 'Stay total', 'Status'], rows.filter(row => row.kind === 'room' && ['Confirmed', 'In house', 'Completed'].includes(row.status)).map(row => [
    esc(row.name), esc(bookingTitle(row)), fmtDate(row.start), fmtDate(row.end), money(row.total), badge(row.status)
  ]).map(cells => ({ cells }))));
  if (route === 'staffing-planner') {
    const rawDate = params.get('date');
    const day = rawDate && dateValid(rawDate) ? rawDate : today();
    const activeRooms = rows.filter(row => row.kind === 'room' && ['Confirmed', 'In house'].includes(row.status));
    const arrivals = activeRooms.filter(row => row.start === day).length;
    const occupied = activeRooms.filter(row => row.start <= day && row.end > day).length;
    const covers = rows.filter(row => row.kind === 'table' && ['Booked', 'Seated'].includes(row.status) && row.start === day).reduce((sum, row) => sum + row.guests, 0);
    const teams = [['Front Office', arrivals, Math.ceil(arrivals / 5)], ['Housekeeping', occupied, Math.ceil(occupied / 4)], ['Food & Beverage', covers, Math.ceil(covers / 8)]];
    return card('Staffing planner', `<form class="button-row hospitality-filters" data-form="staffing-date"><label>Date <input type="date" name="date" value="${esc(day)}" required></label><button class="btn secondary" type="submit">Apply</button></form>` + tableHtml(['Department', 'Arrivals / rooms / covers', 'Suggested staff', 'Scheduled staff'], teams.map(([department, volumes, demand]) => [
      esc(department), volumes, demand, state.shifts.filter(shift => shift.date === day && state.employees.some(employee => employee.id === shift.employeeId && employee.department === department) && !state.leaves.some(leave => leave.employeeId === shift.employeeId && leave.status === 'Approved' && leave.start <= day && leave.end >= day)).length
    ]).map(cells => ({ cells }))) + link(`schedule?date=${day}`, 'Open shift assignments', 'btn primary'));
  }
  const approvalItems = [
    ['Timesheets', 'HR3', state.attendance.filter(row => row.clockOut && row.review === 'Pending').length, 'timesheets', 'clock'],
    ['Attendance exceptions', 'HR3', state.attendance.filter(row => attendanceIssue(state, row)).length, 'anomalies', 'alert'],
    ['Room booking requests', 'CORE1', roomRequests, 'room-requests', 'calendar'],
    ['Table booking requests', 'CORE2', tableRequests, 'table-requests', 'users'],
    ['Leave requests', 'HR3', state.leaves.filter(row => row.status === 'Pending').length, 'leaves', 'plane'],
    ['Shift requests', 'HR3', state.shiftRequests.filter(row => row.status === 'Pending').length, 'shift-requests', 'calendar'],
    ['Claims', 'HR3', state.claims.filter(row => row.status === 'Submitted').length, 'claims', 'money']
  ];
  if (route === 'gm-dashboard') return gmDashboard(rows, approvalItems, params);
  if (route === 'live-office') return liveOffice(state, params);
  const total = approvalItems.reduce((sum, entry) => sum + entry[2], 0);
  const grid = `<div class="approval-grid">${approvalItems.map(([label, area, count, target, symbol]) => link(target, `<span class="approval-icon">${icon(symbol)}</span><div><strong>${label}</strong> ${badge(area, 'gray')}<small>${count ? 'Waiting for review' : 'Up to date'}</small></div><b>${count}</b>${icon('chevron')}`, `approval-card ${count ? 'has-work' : ''}`)).join('')}</div>`;
  if (route === 'approvals') return `<div class="approval-heading"><h2>Waiting for review ${badge(total, 'amber')}</h2></div>${grid}`;
  const day = today();
  const employeeId = 'emp-1';
  const shift = state.shifts.find(row => row.employeeId === employeeId && row.date === day);
  const next = state.shifts.filter(row => row.employeeId === employeeId && row.date > day).sort((a, b) => a.date.localeCompare(b.date))[0];
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Manila' }).format(new Date()));
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return `<section class="workspace-hero"><div><h2>${greeting}, Charles</h2><p>${new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'full', timeZone: 'UTC' })} · Super Admin</p><span class="workspace-scope">${icon('eye')} Company-wide view</span><nav aria-label="Quick actions">${[
    ['approvals', `My approvals <b>${total}</b>`, 'check'], ['gm-dashboard', 'GM dashboard', 'chart'], ['leaves', 'File leave', 'calendar'], ['assign-claim', 'Submit a claim', 'money'], ['timesheets?employee=emp-1', 'My timesheet', 'file'], ['staffing-planner', 'Staffing planner', 'users']
  ].map(([target, label, symbol]) => link(target, icon(symbol) + label)).join('')}</nav></div><aside class="workspace-myday"><div><span>My day</span>${link('timesheets?employee=emp-1', 'My timesheet')}</div><strong>${shift ? esc(shift.shiftType) : 'Day off'}</strong><p>${shift ? 'You have a shift today' : 'No shift today'}</p><footer>${icon('calendar')} ${next ? `Next shift · ${fmtDate(next.date)}` : 'No upcoming shift scheduled'}</footer></aside></section><section><div class="approval-heading"><h2>${icon('bell')} Needs your attention ${badge(total, 'amber')}</h2>${link('approvals', 'My approvals')}</div>${grid}</section>`;
}

function gmDashboard(rows, approvals, params) {
  const rawMonth = params.get('month');
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth || '') ? rawMonth : today().slice(0, 7);
  const monthStart = `${month}-01`;
  const [year, index] = month.split('-').map(Number);
  const dayCount = new Date(Date.UTC(year, index, 0)).getUTCDate();
  const inventory = rooms.reduce((sum, room) => sum + room.units, 0);
  const confirmed = rows.filter(row => row.kind === 'room' && ['Confirmed', 'In house', 'Completed'].includes(row.status));
  const perDay = Array.from({ length: dayCount }, (_, offset) => {
    const day = dateOffset(monthStart, offset);
    const occupied = confirmed.filter(row => row.start <= day && row.end > day);
    const earned = occupied.filter(row => row.status === 'Completed');
    return { day, sold: occupied.length, earned: earned.length, revenue: earned.reduce((sum, row) => sum + row.total / nights(row.start, row.end), 0) };
  });
  const sold = perDay.reduce((sum, row) => sum + row.sold, 0);
  const revenue = perDay.reduce((sum, row) => sum + row.revenue, 0);
  const possible = inventory * dayCount;
  const dining = rows.filter(row => row.kind === 'table' && row.start.startsWith(month) && ['Booked', 'Seated', 'Completed'].includes(row.status));
  const covers = dining.reduce((sum, row) => sum + row.guests, 0);
  const cards = [
    ['Occupancy', `${Math.round(sold / possible * 100)}%`, `${sold} of ${possible} available room nights`, 'calendar', 'room-requests?view=all'],
    ['Average daily rate', money(revenue / (perDay.reduce((sum, day) => sum + day.earned, 0) || 1)), 'Revenue per completed room night', 'money', 'guest-folios'],
    ['RevPAR', money(revenue / possible), 'Completed-stay revenue per available room night', 'chart', 'guest-folios'],
    ['Room revenue', money(revenue), 'Completed stay totals in this period', 'money', 'guest-folios'],
    ['Dining covers', covers, `${dining.length} confirmed table bookings`, 'users', 'table-requests?view=all'],
    ['Waiting for a decision', approvals.reduce((sum, row) => sum + row[2], 0), 'Current open requests across the workspace', 'check', 'approvals']
  ];
  const chart = (title, key, max, value) => card(title, `<div class="gm-bars" role="list" aria-label="${title}">${perDay.map((row, offset) => `<div role="listitem" aria-label="${fmtDate(row.day)}: ${value(row[key])}" title="${fmtDate(row.day)}: ${value(row[key])}"><span style="--bar:${Math.min(100, 100 * row[key] / max)}%"></span><small>${offset % 5 === 0 ? offset + 1 : ''}</small></div>`).join('')}</div>`);
  return `<form class="gm-period" data-form="gm-period"><label>Period<input type="month" name="month" value="${esc(month)}" required></label><button class="btn secondary" type="submit">Show</button><span>${new Date(`${monthStart}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</span></form><h2 class="gm-heading">Hotel and revenue</h2><div class="stats gm-metrics">${cards.map(([label, value, detail, symbol, target]) => stat(label, value, detail, symbol, 'blue', target)).join('')}</div><div class="operations-grid">${chart('Daily room revenue', 'revenue', Math.max(1, ...perDay.map(row => row.revenue)), money)}${chart('Daily occupancy', 'sold', inventory, value => `${Math.round(value / inventory * 100)}%`)}</div>`;
}

const officeZones = [
  ['HR1', 'Recruitment', '#7e55b9'], ['HR2', 'Training', '#b14b87'], ['HR3', 'Time & leave', '#298478'],
  ['HR4', 'Payroll', '#575eb3'], ['FIN', 'Finance', '#4c804f'], ['Pantry', 'Pantry', '#80664c'],
  ['Meeting', 'Meeting room', '#80664c'], ['Kiosk', 'Attendance kiosk', '#476078'], ['ADM', 'Admin', '#9d4942'],
  ['GM', 'Office', '#34465d'], ['CORE1', 'Front office', '#355eaa'], ['CORE2', 'Restaurant', '#ae5639'],
  ['LOG1', 'Warehouse', '#936e27'], ['LOG2', 'Fleet', '#576372']
];
const officeStory = [
  ['CORE1', 'A guest sends a room request'],
  ['CORE1', 'Front Office confirms the reservation'],
  ['HR3', 'The staffing planner includes the arrival'],
  ['CORE2', 'The restaurant prepares for booked tables'],
  ['FIN', 'A completed stay appears in the guest folio']
];
function liveOffice(state, params) {
  const zone = officeZones.find(([id]) => id === params.get('zone'))?.[0];
  const demos = params.get('demo') === '1';
  const filter = ['local', 'demo'].includes(params.get('filter')) ? params.get('filter') : 'all';
  const step = Math.max(0, Math.min(officeStory.length - 1, Number.parseInt(params.get('step'), 10) || 0));
  const placed = zone || (demos ? officeStory[step][0] : '');
  const local = state.audit.slice(0, 12).map(row => ({ ...row, zone: row.module === 'Hotel' ? 'CORE1' : row.module === 'Restaurant' ? 'CORE2' : 'HR3' }));
  const query = values => {
    const copy = new URLSearchParams(params);
    Object.entries(values).forEach(([key, value]) => value === '' ? copy.delete(key) : copy.set(key, value));
    return `live-office?${copy}`;
  };
  const scene = officeZones.map(([id, label, color]) => link(query({ zone: id }), `<span class="office-code" style="--zone-color:${color}">${id}</span><strong>${label}</strong><span class="office-desks" aria-hidden="true"><i></i><i></i><i></i></span>`, `office-room ${placed === id ? 'is-focused' : ''}`)).join('');
  const activity = filter === 'demo' ? [] : local.filter(row => !zone || row.zone === zone);
  const story = demos && filter !== 'local' ? `<article><strong>${officeStory[step][1]}</strong><small>Demo · ${officeStory[step][0]}</small></article>` : '';
  return `<div class="office-layout"><section class="office-board" aria-label="Office floor">
    <div class="office-controls">${link(query({ demo: demos ? '' : '1', step: '', zone: '' }), demos ? 'Demo workflows on' : 'Demo workflows off', `btn ${demos ? 'primary' : 'secondary'}`)}
    ${demos ? link(query({ step: (step + 1) % officeStory.length, zone: '' }), `Next story step (${step + 1}/${officeStory.length})`, 'btn secondary') : ''}
    ${link(query({ zone: '' }), 'Whole floor', 'btn secondary')}${button('Full screen', 'fullscreen', '', 'secondary')}</div>
    <div class="office-stage"><div class="office-floor">${scene}</div></div>
    <div class="office-departments" aria-label="Filter by department">${officeZones.filter(([id]) => !['Pantry', 'Meeting', 'Kiosk'].includes(id)).map(([id, , color]) => link(query({ zone: zone === id ? '' : id }), `<i style="--zone-color:${color}"></i> ${id}`, zone === id ? 'selected' : '')).join('')}</div></section>
    <aside class="office-activity"><h2>Activity</h2><div class="office-metrics"><div><strong>${state.employees.filter(employee => employee.status === 'Active').length}</strong><small>Active staff</small></div><div><strong>${state.attendance.filter(row => row.date === today() && row.clockIn && !row.clockOut).length}</strong><small>Clocked in</small></div><div><strong>${state.audit.length}</strong><small>Local actions</small></div></div>
    <nav class="office-filters" aria-label="Activity filter">${[['all', 'All'], ['local', 'Local'], ['demo', 'Demo']].map(([id, label]) => link(query({ filter: id }), label, id === filter ? 'selected' : '')).join('')}</nav>
    <div class="office-feed">${story}${activity.map(row => `<article><strong>${esc(row.actor || 'Atiera')}</strong><p>${esc(row.action)}</p><small>Local · ${row.zone}</small></article>`).join('') || (story ? '' : '<p class="office-empty">No activity in this view.</p>')}</div></aside></div>`;
}
