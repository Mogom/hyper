import {applyMiddleware, compose, createStore} from 'redux';
import {thunk} from 'redux-thunk';
import type {ThunkMiddleware} from 'redux-thunk';

import type {HyperState, HyperActions} from '../../typings/hyper';
import rootReducer from '../reducers/index';
import effects from '../utils/effects';
import * as plugins from '../utils/plugins';

import writeMiddleware from './write-middleware';

const typedThunk: ThunkMiddleware<HyperState, HyperActions> = thunk;

const configureStoreForDevelopment = () => {
  const composeEnhancers =
    (window as Window & {__REDUX_DEVTOOLS_EXTENSION_COMPOSE__?: typeof compose}).__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ ||
    compose;
  const enhancer = composeEnhancers(
    applyMiddleware(typedThunk, plugins.middleware, typedThunk, writeMiddleware, effects)
  );

  return createStore(rootReducer, enhancer);
};

export default configureStoreForDevelopment;
