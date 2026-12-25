import Link from 'next/link';
import type { EstateProject } from '@/config/estate';
import { LINK } from './ui';

export function ProjectLinks({ project }: { project: EstateProject }) {
  return (
    <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {project.docs && (
        <Link href={project.docs} className={LINK}>
          Read the docs
        </Link>
      )}
      {project.site && (
        <a href={project.site.href} className={LINK}>
          {project.site.label}
        </a>
      )}
      <a href={project.source} className={LINK}>
        Source<span className="sr-only"> of {project.name}</span>
      </a>
    </span>
  );
}
