import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateLiveWindow,
  getEthiopianDateKey,
  getRecordDateKey,
  timeToMinutes,
} from '../time.ts';
import {
  isValidStudentIdFormat,
  validateDateRange,
  validateTimeWindow,
} from '../validation.ts';
import { buildCsv, escapeCsvCell } from '../csv.ts';

describe('validation utils', () => {
  it('validates Ethiopian Student ID format', () => {
    assert.equal(isValidStudentIdFormat('መርሐ/0001/19'), true);
    assert.equal(isValidStudentIdFormat(' መርሐ/0042/18 '), true);
    assert.equal(isValidStudentIdFormat('ADMIN-001'), false);
    assert.equal(isValidStudentIdFormat('መርሐ/01/19'), false);
    assert.equal(isValidStudentIdFormat(''), false);
  });

  it('validates schedule time window ordering and format', () => {
    assert.equal(
      validateTimeWindow({
        days: ['Monday'],
        startTime: '08:00',
        lateThreshold: '08:15',
        endTime: '09:30',
      }),
      null,
    );
    assert.ok(
      validateTimeWindow({
        days: [],
        startTime: '08:00',
        lateThreshold: '08:15',
        endTime: '09:30',
      }),
    );
    assert.ok(
      validateTimeWindow({
        days: ['Monday'],
        startTime: '09:00',
        lateThreshold: '08:30',
        endTime: '10:00',
      }),
    );
    assert.ok(
      validateTimeWindow({
        days: ['Monday'],
        startTime: '09:00',
        lateThreshold: '09:00',
        endTime: '09:00',
      }),
    );
  });

  it('validates date ranges', () => {
    assert.equal(validateDateRange('2026-12-19', '2026-12-22'), null);
    assert.equal(validateDateRange('2026-12-19', '2026-12-19'), null);
    assert.ok(validateDateRange('2026-12-25', '2026-12-20'));
    assert.ok(validateDateRange('', '2026-12-20'));
  });
});

describe('time utils (Africa/Addis_Ababa)', () => {
  it('converts HH:MM to minutes', () => {
    assert.equal(timeToMinutes('00:00'), 0);
    assert.equal(timeToMinutes('08:30'), 510);
    assert.equal(timeToMinutes('23:59'), 1439);
  });

  it('extracts record date keys safely', () => {
    assert.equal(getRecordDateKey('2026-12-19T00:00:00.000Z'), '2026-12-19');
    assert.equal(getRecordDateKey('2026-01-05'), '2026-01-05');
  });

  it('evaluates regular and override attendance windows in EAT (UTC+3)', () => {
    // 2026-12-19 is a Saturday. 06:00 UTC = 09:00 EAT
    const saturday0900EAT = new Date('2026-12-19T06:00:00.000Z');
    const schedule = {
      _id: 's1',
      className: 'Grade 10A',
      isActive: true,
      regularSchedule: [
        {
          days: ['Saturday' as const],
          startTime: '08:00',
          lateThreshold: '08:30',
          endTime: '10:00',
        },
      ],
      temporaryOverrides: [],
    };
    assert.equal(getEthiopianDateKey(saturday0900EAT), '2026-12-19');
    assert.equal(evaluateLiveWindow(schedule, saturday0900EAT).state, 'late');

    // Before start (04:30 UTC = 07:30 EAT)
    const saturday0730EAT = new Date('2026-12-19T04:30:00.000Z');
    assert.equal(evaluateLiveWindow(schedule, saturday0730EAT).state, 'upcoming');

    // Override takes priority (making 09:00 EAT "open"!)
    const withOverride = {
      ...schedule,
      temporaryOverrides: [
        {
          title: 'Special Class',
          startDate: '2026-12-19T00:00:00.000Z',
          endDate: '2026-12-20T00:00:00.000Z',
          days: ['Saturday' as const],
          startTime: '08:45',
          lateThreshold: '09:15',
          endTime: '11:00',
        },
      ],
    };
    const res = evaluateLiveWindow(withOverride, saturday0900EAT);
    assert.equal(res.state, 'open');
    if ('source' in res) {
      assert.equal(res.source, 'override');
      assert.equal(res.title, 'Special Class');
    }

    // After end (08:30 UTC = 11:30 EAT)
    const saturday1130EAT = new Date('2026-12-19T08:30:00.000Z');
    assert.equal(evaluateLiveWindow(withOverride, saturday1130EAT).state, 'closed');
  });
});

describe('csv utils', () => {
  it('escapes cells and includes UTF-8 BOM for Amharic IDs', () => {
    assert.equal(escapeCsvCell('simple'), 'simple');
    assert.equal(escapeCsvCell('a, "b"'), '"a, ""b"""');
    const csv = buildCsv(['ID', 'Name'], [['መርሐ/0001/19', 'Abebe']]);
    assert.equal(csv.startsWith('\uFEFF'), true);
    assert.ok(csv.includes('መርሐ/0001/19,Abebe'));
  });
});
