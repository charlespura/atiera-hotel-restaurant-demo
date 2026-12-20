import { dateOffset, daysBetween, today, uid } from './data.js';
import { requireThat } from './model.js';

export const rooms = [
  { id: 'standard', title: 'Classic Room', rate: 3200, guests: 2, units: 4, photo: 'room-standard-1', details: 'Queen bed · Rain shower · Wi-Fi' },
  { id: 'deluxe', title: 'Deluxe Room', rate: 4700, guests: 3, units: 3, photo: 'room-deluxe-1', details: 'King bed · Lounge chair · City view' },
  { id: 'suite', title: 'Atiera Suite', rate: 6900, guests: 4, units: 2, photo: 'room-suite-1', details: 'King bed · Separate living room · City view' }
];

export const outlets = [
  { id: 'restaurant', title: 'Atiera Restaurant', photo: 'dine-main-restaurant', hours: '11:00 AM – 10:00 PM', opens: 11, closes: 22, seats: 32, menu: [['Chicken adobo', 380], ['Grilled chicken', 420], ['Halo-halo', 180]] },
  { id: 'bar', title: 'Lobby Lounge', photo: 'dine-lobby-bar', hours: '8:00 AM – 9:00 PM', opens: 8, closes: 21, seats: 16, menu: [['Brewed coffee', 130], ['Iced coffee', 160], ['Mango shake', 190]] }
];

export const bookings = state => state.hospitalityBookings || [];
const catalog = { room: rooms, table: outlets };
export const bookingTitle = row => catalog[row.kind]?.find(item => item.id === row.item)?.title || 'Booking';
export const nights = (start, end) => daysBetween(start, end) - 1;
export const dateValid = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const roomHeld = row => ['Confirmed', 'In house'].includes(row.status);
const tableHeld = row => ['Booked', 'Seated'].includes(row.status);

export function availableRooms(state, room, start, end) {
  const matching = bookings(state).filter(row => row.kind === 'room' && row.item === room.id && roomHeld(row) && row.start < end && row.end > start);
  const changes = matching.flatMap(row => [[row.start < start ? start : row.start, 1], [row.end > end ? end : row.end, -1]])
    .sort(([a, x], [b, y]) => a.localeCompare(b) || x - y);
  let occupied = 0;
  let peak = 0;
  for (const [, change] of changes) {
    occupied += change;
    peak = Math.max(peak, occupied);
  }
  return Math.max(0, room.units - peak);
}

export function tableTimes(outlet) {
  return Array.from({ length: (outlet.closes - outlet.opens - 1) * 2 + 1 }, (_, index) => {
    const hour = String(outlet.opens + Math.floor(index / 2)).padStart(2, '0');
    return `${hour}:${index % 2 ? '30' : '00'}`;
  });
}

function availableSeats(state, outlet, date, time) {
  const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  const start = minutes(time);
  const matching = bookings(state).filter(row => row.kind === 'table' && row.item === outlet.id && tableHeld(row) && row.start === date);
  return Math.min(...[start, start + 30].map(slot => outlet.seats - matching.reduce((seats, row) => {
    const booked = minutes(row.time);
    return seats + (booked <= slot && booked + 60 > slot ? row.guests : 0);
  }, 0)));
}

export function requestBooking(state, kind, data, now = new Date()) {
  const item = catalog[kind]?.find(entry => entry.id === data.item);
  requireThat(item, 'Choose a room or restaurant.');
  requireThat(dateValid(data.start) && data.start >= today(), 'Choose today or a future date.');
  const guests = Number(data.guests);
  requireThat(Number.isInteger(guests) && guests >= 1 && guests <= (kind === 'room' ? item.guests : 12), 'Choose a party size within the limit.');
  const name = String(data.name || '').trim();
  const email = String(data.email || '').trim().toLowerCase();
  requireThat(name.length > 0 && name.length <= 100 && email.length <= 200 && /^\S+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a name and a valid email address.');
  const mobile = String(data.mobile || '').trim().replace(/[\s()-]/g, '');
  requireThat(/^(?:09\d{9}|\+[1-9]\d{7,14})$/.test(mobile), 'Enter a Philippine mobile number or an international number with its country code.');
  const row = { ref: uid(kind === 'room' ? 'RES' : 'TBL').toUpperCase(), kind, item: item.id, name, email, mobile, guests, start: data.start, status: 'Requested', note: String(data.note || '').slice(0, 500) };
  if (kind === 'room') {
    requireThat(dateValid(data.end) && data.end > row.start && nights(row.start, data.end) <= 30, 'Choose a stay of 1 to 30 nights.');
    requireThat(availableRooms(state, item, row.start, data.end) > 0, 'This room is sold out for the dates selected.');
    row.end = data.end;
    row.total = item.rate * nights(row.start, row.end);
  } else {
    requireThat(tableTimes(item).includes(data.time) && row.start <= dateOffset(today(), 60), 'Choose an available seating time within the next 60 days.');
    requireThat(Date.parse(`${row.start}T${data.time}:00+08:00`) >= now.getTime() + 3600000, 'Choose a seating time at least one hour from now.');
    requireThat(availableSeats(state, item, row.start, data.time) >= guests, 'This seating time does not have enough space.');
    row.time = data.time;
  }
  state.hospitalityBookings = [row, ...bookings(state)];
  return row;
}

export const bookingActions = {
  room: { Requested: [['Confirmed', 'Confirm'], ['Cancelled', 'Decline']], Confirmed: [['In house', 'Check in'], ['Cancelled', 'Cancel']], 'In house': [['Completed', 'Check out']] },
  table: { Requested: [['Booked', 'Confirm'], ['Cancelled', 'Decline']], Booked: [['Seated', 'Seat party'], ['Cancelled', 'Cancel']], Seated: [['Completed', 'Complete service']] }
};

export function reviewBooking(state, reference, next, note = '') {
  const row = bookings(state).find(item => item.ref === reference);
  requireThat(row && bookingActions[row.kind]?.[row.status]?.some(([status]) => status === next), 'This booking cannot make that change.');
  if (next === 'Confirmed') {
    const room = rooms.find(item => item.id === row.item);
    requireThat(availableRooms(state, room, row.start, row.end) > 0, 'This room is sold out for the dates selected.');
  }
  if (next === 'Booked') {
    const outlet = outlets.find(item => item.id === row.item);
    requireThat(availableSeats(state, outlet, row.start, row.time) >= row.guests, 'This seating time does not have enough space.');
  }
  if (next === 'Cancelled') {
    requireThat(note.trim().length > 0, 'Enter a reason for the guest.');
    row.response = note.trim().slice(0, 500);
  }
  row.status = next;
  return row;
}

export function lookupBooking(state, reference, email) {
  return bookings(state).find(row => row.ref === reference.trim().toUpperCase() && row.email === email.trim().toLowerCase());
}
