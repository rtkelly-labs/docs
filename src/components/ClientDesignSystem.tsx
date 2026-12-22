'use client';

// Server components cannot import the design-system barrel directly (it calls
// createContext at module load), so they take its components from here.
export { Badge, Prose } from '@rtkelly13/design-system';
