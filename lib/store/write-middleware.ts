import type {Dispatch, Middleware} from 'redux';

import type {HyperActions, HyperState} from '../../typings/hyper';
import terms from '../terms';

const isSessionPtyDataAction = (action: unknown): action is Extract<HyperActions, {type: 'SESSION_PTY_DATA'}> =>
  typeof action === 'object' &&
  action !== null &&
  'type' in action &&
  action.type === 'SESSION_PTY_DATA' &&
  'uid' in action &&
  typeof action.uid === 'string' &&
  'data' in action &&
  typeof action.data === 'string';

// the only side effect we perform from middleware
// is to write to the react term instance directly
// to avoid a performance hit
const writeMiddleware: Middleware<{}, HyperState, Dispatch<HyperActions>> = () => (next) => (action) => {
  if (isSessionPtyDataAction(action)) {
    const term = terms[action.uid];
    if (term) {
      term.term.write(action.data);
    }
  }
  next(action);
};

export default writeMiddleware;
