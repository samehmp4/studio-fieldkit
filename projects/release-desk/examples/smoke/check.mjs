import assert from 'node:assert/strict';
import test from 'node:test';

function chooseRoom(rooms, index) {
  return rooms.at(index % rooms.length);
}

test('the sample arcade first loads the intended room', () => {
  assert.equal(chooseRoom(['Harbor', 'Sorting floor'], 0), 'Harbor');
});
