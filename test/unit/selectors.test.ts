import test from 'ava';

import {makeGetChildGroups} from '../../lib/selectors';
import type {HyperState} from '../../typings/hyper';

const makeState = (termGroups: Record<string, {uid: string; parentUid: string | null}>) =>
  ({termGroups: {termGroups}}) as unknown as HyperState;

test('makeGetChildGroups() keeps the result for unrelated state changes', (t) => {
  const selector = makeGetChildGroups();
  const childUids = ['first'];
  const termGroups = {
    first: {uid: 'first', parentUid: 'root'}
  };

  const firstResult = selector(makeState(termGroups), childUids);
  const secondResult = selector({...makeState(termGroups), ui: {} as HyperState['ui']}, childUids);

  t.is(secondResult, firstResult);
});

test('makeGetChildGroups() updates when a child group changes', (t) => {
  const selector = makeGetChildGroups();
  const firstState = makeState({first: {uid: 'first', parentUid: 'root'}});
  const secondState = makeState({
    first: {uid: 'first', parentUid: 'other-root'}
  });

  t.not(selector(secondState, ['first']), selector(firstState, ['first']));
});
