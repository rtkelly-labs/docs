'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { FrameNode } from '@/lib/widgets/frames';
import type { LanesDiagram } from '@/lib/widgets/spec';

export interface DiagramProps {
  nodes: FrameNode[];
}

/**
 * Diagram components by the name a spec gives in `diagram.component`. Each is
 * split into its own chunk, so a page only loads the diagrams it uses. Adding
 * a component means adding its name to the spec schema and an entry here; the
 * type below fails until both agree.
 */
export const DIAGRAMS: Record<
  LanesDiagram['component'],
  ComponentType<DiagramProps>
> = {
  lanes: dynamic(() => import('./LanesDiagram').then((m) => m.LanesDiagram)),
};
