import { HttpErrorResponse } from '@angular/common/http';
import { problemMessage, toProblemDetails } from './problem-details';

describe('toProblemDetails', () => {
  it('reads the ProblemDetails body of an API error', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { title: 'Conflict', detail: 'Table 2 is taken from 19:00 to 21:00.' },
    });

    expect(problemMessage(toProblemDetails(error))).toBe('Table 2 is taken from 19:00 to 21:00.');
  });

  it('explains a network error', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(toProblemDetails(error).title).toBe('No connection');
  });
});
