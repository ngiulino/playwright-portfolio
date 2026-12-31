// Offline tests of the API response classifier: a mistake there could pass a defect off as a block.
import { expect, test } from '@playwright/test';
import { ApiBlockedError, parseApiResponse } from '../../api/response';
import { SiteUnavailableError } from '../../pages/siteResponse';

const answer = (status: number, text: string, headers: Record<string, string> = {}) => ({
  method: 'GET',
  path: '/api/productsList',
  status,
  headers: { 'content-type': 'text/html; charset=utf-8', ...headers },
  text,
});

function errorFrom(status: number, text: string, headers?: Record<string, string>): Error {
  try {
    parseApiResponse(answer(status, text, headers));
  } catch (error) {
    return error as Error;
  }
  throw new Error('the response was accepted');
}

/** A plain Error is a failure to analyse: neither a block nor an outage. */
function expectToAnalyse(error: Error, message: RegExp): void {
  expect(error.name).toBe('Error');
  expect(error.message).toMatch(message);
  expect(error.message).not.toContain('[API BLOCKED]');
}

test('a waiting page is a block', () => {
  const page = '<!DOCTYPE html><html><head><title>One moment, please...</title></head></html>';
  const error = errorFrom(200, page);
  expect(error).toBeInstanceOf(ApiBlockedError);
  expect(error.message).toContain('[API BLOCKED]');
});

test('status 503 is a site outage', () => {
  const error = errorFrom(503, 'This website is under heavy load (queue full)');
  expect(error).toBeInstanceOf(SiteUnavailableError);
  expect(error.message).toContain('[SITE 503]');
});

test('an HTML 500 is a failure to analyse', () => {
  expectToAnalyse(errorFrom(500, '<h1>Server Error (500)</h1>'), /expected JSON, got HTTP 500/);
});

test('a JSON answer returns its body', () => {
  const body = { responseCode: 200, products: [] };
  expect(parseApiResponse(answer(200, JSON.stringify(body)))).toEqual(body);
});

test('unknown HTML with status 200 is a failure to analyse, not a block', () => {
  const page = '<!DOCTYPE html><html><head><title>Maintenance</title></head></html>';
  expectToAnalyse(errorFrom(200, page), /expected JSON, got HTTP 200/);
});

test('truncated or invalid JSON is a failure to analyse', () => {
  for (const text of ['{"responseCode": 200, "products": [{"id": 1', "{'responseCode': 200}"]) {
    expectToAnalyse(errorFrom(200, text), /expected JSON/);
  }
});

// Same status and body in both tests below: only the header differs.
const unknownPage = '<!DOCTYPE html><html><head><title>Forbidden</title></head></html>';

test('a 403 marked cf-mitigated is a block', () => {
  const error = errorFrom(403, unknownPage, { 'cf-mitigated': 'challenge' });
  expect(error).toBeInstanceOf(ApiBlockedError);
  expect(error.message).toContain('[API BLOCKED]');
});

test('a 403 without cf-mitigated and an unknown body is a failure to analyse', () => {
  expectToAnalyse(errorFrom(403, unknownPage), /expected JSON, got HTTP 403/);
});
