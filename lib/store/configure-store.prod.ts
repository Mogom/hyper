import {createStore, applyMiddleware} from 'redux';
import {thunk} from 'redux-thunk';
import type {ThunkMiddleware} from 'redux-thunk';

import type {HyperState, HyperActions} from '../../typings/hyper';
import rootReducer from '../reducers/index';
import effects from '../utils/effects';
import * as plugins from '../utils/plugins';

import writeMiddleware from './write-middleware';

const typedThunk: ThunkMiddleware<HyperState, HyperActions> = thunk;

const configureStoreForProd = () =>
  createStore(rootReducer, applyMiddleware(typedThunk, plugins.middleware, typedThunk, writeMiddleware, effects));

export default configureStoreForProd;
