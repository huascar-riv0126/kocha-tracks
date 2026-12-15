import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RedirectCommand,
  ResolveFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, of, throwError, type Observable } from 'rxjs';
import { eventResolver } from './event-resolver';
import { EventMock } from './event-mock.model';
import { EventService } from './event-service';
import { ApiError } from '../core/api/api-error.model';

const executeResolver: ResolveFn<unknown> = (...resolverParameters) =>
  TestBed.runInInjectionContext(() => eventResolver(...resolverParameters));

const notFoundUrlTree = { url: '/404' } as unknown as UrlTree;
const existingEvent = { id: 1 } as unknown as EventMock;

let eventToReturn: EventMock | undefined;
let errorToThrow: ApiError | undefined;
let requestedIds: number[];
let parsedUrls: string[];

async function resolve(eventId?: string): Promise<EventMock | RedirectCommand> {
  const route = {
    paramMap: {
      get: (key: string) => (key === 'eventId' && eventId !== undefined ? eventId : null),
    },
  } as unknown as ActivatedRouteSnapshot;

  return (await firstValueFrom(
    executeResolver(route, {} as RouterStateSnapshot) as Observable<unknown>,
  )) as EventMock | RedirectCommand;
}

function expectRedirectToNotFound(result: EventMock | RedirectCommand): void {
  expect(result).toBeInstanceOf(RedirectCommand);

  const command = result as RedirectCommand;
  expect(command.redirectTo).toBe(notFoundUrlTree);
  expect(command.navigationBehaviorOptions?.skipLocationChange).toBe(true);
  expect(parsedUrls).toEqual(['/404']);
}

describe('eventResolver', () => {
  beforeEach(() => {
    eventToReturn = undefined;
    errorToThrow = undefined;
    requestedIds = [];
    parsedUrls = [];

    TestBed.configureTestingModule({
      providers: [
        {
          provide: EventService,
          useValue: {
            getEventById: (id: number) => {
              requestedIds.push(id);
              return errorToThrow
                ? throwError(() => errorToThrow)
                : of(eventToReturn as EventMock);
            },
          },
        },
        {
          provide: Router,
          useValue: {
            parseUrl: (url: string) => {
              parsedUrls.push(url);
              return notFoundUrlTree;
            },
          },
        },
      ],
    });
  });

  describe('when the id is valid', () => {
    it('returns the event provided by the HTTP service', async () => {
      eventToReturn = existingEvent;

      expect(await resolve('1')).toBe(existingEvent);
      expect(parsedUrls).toEqual([]);
    });

    it('requests the event using the id converted to a number', async () => {
      eventToReturn = existingEvent;

      await resolve('42');

      expect(requestedIds).toEqual([42]);
    });

    it('accepts the maximum length of 10 digits', async () => {
      await resolve('9999999999');

      expect(requestedIds).toEqual([9999999999]);
    });

    it('redirects to /404 when the API responds with 404', async () => {
      errorToThrow = { status: 404, message: 'No encontramos la información que buscas.' };

      expectRedirectToNotFound(await resolve('999'));
      expect(requestedIds).toEqual([999]);
    });

    it('propagates API failures other than 404', async () => {
      errorToThrow = { status: 429, message: 'Demasiadas peticiones' };

      await expect(resolve('7')).rejects.toEqual(errorToThrow);
      expect(parsedUrls).toEqual([]);
    });
  });

  describe('when the id is missing or invalid', () => {
    it('redirects to /404 without querying the service when the id is missing', async () => {
      expectRedirectToNotFound(await resolve());
      expect(requestedIds).toEqual([]);
    });

    for (const id of ['', '-1', '0', 'text', '1.5', '01', ' 1', '1 ', '12345678901']) {
      it(`redirects to /404 without querying the service for id "${id}"`, async () => {
        expectRedirectToNotFound(await resolve(id));
        expect(requestedIds).toEqual([]);
      });
    }
  });
});
