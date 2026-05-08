/**
 * @format
 */

import 'react-native';
import React from 'react';
import App from '../App';

// Note: import explicitly to use the types shipped with jest.
import {it} from '@jest/globals';

// Note: test renderer must be required after react-native.
import renderer from 'react-test-renderer';

const flushMicrotasks = () => new Promise<void>((resolve) => setImmediate(resolve));

it('renders correctly', async () => {
  await renderer.act(async () => {
    renderer.create(<App />);
    await flushMicrotasks();
    await flushMicrotasks();
  });
});
