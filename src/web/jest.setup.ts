import '@testing-library/jest-dom';
import { TextEncoder } from 'util';

// jsdom lacks TextEncoder, which react-router reads when its module loads.
Object.assign(globalThis, { TextEncoder });
