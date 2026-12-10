import type {Dispatch, Middleware} from 'redux';

import type {HyperActions, HyperState} from '../../typings/hyper';
/**
 * Simple redux middleware that executes
 * the `effect` field if provided in an action
 * since this is preceded by the `plugins`
 * middleware. It allows authors to interrupt,
 * defer or add to existing side effects at will
 * as the result of an action being triggered.
 */
const effectsMiddleware: Middleware<{}, HyperState, Dispatch<HyperActions>> = () => (next) => (action) => {
  const ret = next(action);
  if (typeof action === 'object' && action !== null && 'effect' in action && typeof action.effect === 'function') {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    action.effect();
    delete (action as HyperActions).effect;
  }
  return ret;
};
export default effectsMiddleware;
