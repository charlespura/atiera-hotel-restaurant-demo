import test from 'node:test';
import assert from 'node:assert/strict';
import { dateOffset, seedState, today } from '../src/data.js';
import { availableRooms, lookupBooking, outlets, requestBooking, reviewBooking, rooms, tableTimes } from '../src/hospitality-model.js';

const arrival = dateOffset(today(), 2);
const departure = dateOffset(today(), 4);
const contact = { name: 'Alex Guest', mobile: '09000000000', email: 'alex@example.com' };
const stay = { ...contact, item: 'suite', guests: 2, start: arrival, end: departure };

test('room requests feed a capacity-checked staff queue and booking lookup', () => {
  const state = seedState();
  const first = requestBooking(state, 'room', stay);
  const second = requestBooking(state, 'room', stay);
  const third = requestBooking(state, 'room', stay);
  assert.equal(first.total, 13800);
  assert.equal(lookupBooking(state, first.ref.toLowerCase(), 'ALEX@EXAMPLE.COM'), first);
  assert.equal(lookupBooking(state, first.ref, 'another@example.com'), undefined);
  reviewBooking(state, first.ref, 'Confirmed');
  reviewBooking(state, second.ref, 'Confirmed');
  assert.equal(availableRooms(state, rooms[2], arrival, departure), 0);
  assert.throws(() => reviewBooking(state, third.ref, 'Confirmed'), /sold out/);
  assert.equal(third.status, 'Requested');
  assert.throws(() => reviewBooking(state, second.ref, 'Cancelled'), /reason/);
  reviewBooking(state, second.ref, 'Cancelled', 'Guest changed plans');
  reviewBooking(state, third.ref, 'Confirmed');
  reviewBooking(state, first.ref, 'In house');
  reviewBooking(state, first.ref, 'Completed');
  assert.throws(() => reviewBooking(state, first.ref, 'In house'), /cannot/);
});

test('room capacity uses peak occupancy across adjacent stays', () => {
  const state = seedState();
  const middle = dateOffset(arrival, 1);
  for (const [start, end] of [[arrival, middle], [middle, departure]]) {
    const row = requestBooking(state, 'room', { ...stay, start, end });
    reviewBooking(state, row.ref, 'Confirmed');
  }
  assert.equal(availableRooms(state, rooms[2], arrival, departure), 1);
});

test('table confirmation checks overlap and rejects times outside outlet hours', () => {
  const state = seedState();
  const outlet = outlets[1];
  const [firstTime, nextTime] = tableTimes(outlet);
  const first = requestBooking(state, 'table', { ...contact, start: arrival, item: outlet.id, time: firstTime, guests: 12 });
  const second = requestBooking(state, 'table', { ...contact, start: arrival, item: outlet.id, time: nextTime, guests: 6 });
  reviewBooking(state, first.ref, 'Booked');
  assert.throws(() => reviewBooking(state, second.ref, 'Booked'), /enough space/);
  assert.throws(() => requestBooking(state, 'table', { ...contact, start: arrival, item: outlet.id, time: '06:00', guests: 2 }), /available seating time/);
  reviewBooking(state, first.ref, 'Cancelled', 'Private event');
  reviewBooking(state, second.ref, 'Booked');
  reviewBooking(state, second.ref, 'Seated');
  assert.equal(reviewBooking(state, second.ref, 'Completed').status, 'Completed');
});
