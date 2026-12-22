import { Effect } from 'effect';
import { requestJson } from '../../shared/immich.ts';
import { PersonSchema, StatisticsSchema, summarizePerson } from './people.ts';

export const getPerson = (id: string) =>
  requestJson({ method: 'GET', path: `/people/${id}` }, PersonSchema);

/** A person and how many photos and videos show them. */
export const personWithCount = (id: string) =>
  Effect.all(
    [
      getPerson(id),
      requestJson(
        { method: 'GET', path: `/people/${id}/statistics` },
        StatisticsSchema,
      ),
    ],
    { concurrency: 'unbounded' },
  ).pipe(
    Effect.map(([person, statistics]) => ({
      ...summarizePerson(person),
      assetCount: statistics.assets,
    })),
  );
