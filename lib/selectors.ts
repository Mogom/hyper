import {createSelector} from 'reselect';

import type {HyperState, ITermGroup} from '../typings/hyper';

const getTermGroups = ({termGroups}: Pick<HyperState, 'termGroups'>) => termGroups.termGroups;
export const getRootGroups = createSelector(getTermGroups, (termGroups) =>
  Object.keys(termGroups)
    .map((uid) => termGroups[uid])
    .filter(({parentUid}) => !parentUid)
);

export const makeGetChildGroups = () =>
  createSelector(
    [
      (state: HyperState) => state.termGroups.termGroups,
      (_state: HyperState, childUids: readonly string[] | ITermGroup['children']) => childUids
    ],
    (termGroups, childUids) => Array.from(childUids, (uid) => termGroups[uid])
  );
