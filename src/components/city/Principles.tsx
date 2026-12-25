import { TENETS, type TenetId } from '@/city/story';
import { LINK } from './ui';

interface PrinciplesProps {
  /** Principles found so far. Leave out to show all of them. */
  found?: readonly TenetId[];
}

export function Principles({ found }: PrinciplesProps) {
  return (
    <ol className="grid gap-4 md:grid-cols-2">
      {TENETS.map((tenet) => {
        const known = !found || found.includes(tenet.id);
        return (
          <li
            key={tenet.id}
            className={`border-2 p-4 ${
              known
                ? 'border-edge-strong bg-surface-raised'
                : 'border-dashed border-edge-default bg-surface-sunken'
            }`}
          >
            {known ? (
              <>
                <h3 className="font-display text-lg font-black text-content-primary">
                  {tenet.title}
                </h3>
                <p className="mt-1 text-base text-content-secondary">
                  {tenet.gist}
                </p>
                <blockquote className="mt-3 border-l-4 border-accent-primary pl-3 text-sm text-content-secondary">
                  “{tenet.quote}”
                  <footer className="mt-1">
                    <a href={tenet.quoteHref} className={LINK}>
                      {tenet.quoteFrom}
                    </a>
                  </footer>
                </blockquote>
              </>
            ) : (
              <p className="text-sm text-content-muted">
                Not found yet. Someone in the city works by this one.
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
