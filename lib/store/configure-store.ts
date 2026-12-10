import type {Store} from 'redux';

import type {HyperActions, HyperDispatch, HyperState} from '../../typings/hyper';

import configureStoreForDevelopment from './configure-store.dev';
import configureStoreForProduction from './configure-store.prod';

const configureStore = (): Store<HyperState, HyperActions> & {
  dispatch: HyperDispatch;
} => {
  if (process.env.NODE_ENV === 'production') {
    return configureStoreForProduction();
  }

  return configureStoreForDevelopment();
};
export default configureStore;
