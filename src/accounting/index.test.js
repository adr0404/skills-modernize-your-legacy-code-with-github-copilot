'use strict';

const { spawnSync } = require('node:child_process');
const path = require('node:path');
const {
  DataProgram,
  Operations,
  formatMoney,
  parseAmount,
} = require('./index');

const appPath = path.join(__dirname, 'index.js');

function runApp(input) {
  const result = spawnSync(process.execPath, [appPath], {
    encoding: 'utf8',
    input,
  });
  expect(result.status).toBe(0);
  return result.stdout;
}

describe('account operations and menu', () => {
  test('TC-001 initializes the account at 1000.00', () => {
    expect(runApp('1\n4\n')).toContain('Current balance: 1000.00');
  });

  test('TC-002 views the current balance without changing it', () => {
    const output = runApp('1\n1\n4\n');
    expect(output.match(/Current balance: 1000\.00/g)).toHaveLength(2);
  });

  test('TC-003 credits the account and retains the updated balance', () => {
    const output = runApp('2\n125.50\n1\n4\n');
    expect(output).toContain('Amount credited. New balance: 1125.50');
    expect(output).toContain('Current balance: 1125.50');
  });

  test('TC-004 accepts a zero credit without changing the balance', () => {
    const output = runApp('2\n0.00\n1\n4\n');
    expect(output).toContain('Amount credited. New balance: 1000.00');
    expect(output).toContain('Current balance: 1000.00');
  });

  test('TC-005 debits an amount below the current balance', () => {
    const output = runApp('3\n250.25\n1\n4\n');
    expect(output).toContain('Amount debited. New balance: 749.75');
    expect(output).toContain('Current balance: 749.75');
  });

  test('TC-006 permits a debit equal to the current balance', () => {
    const output = runApp('3\n1000.00\n1\n4\n');
    expect(output).toContain('Amount debited. New balance: 0.00');
    expect(output).toContain('Current balance: 0.00');
  });

  test('TC-007 rejects an unaffordable debit without changing the balance', () => {
    const output = runApp('3\n1000.01\n1\n4\n');
    expect(output).toContain('Insufficient funds for this debit.');
    expect(output).toContain('Current balance: 1000.00');
  });

  test('TC-008 preserves balance across multiple operations', () => {
    const output = runApp('2\n50.00\n3\n20.00\n1\n4\n');
    expect(output).toContain('Amount credited. New balance: 1050.00');
    expect(output).toContain('Amount debited. New balance: 1030.00');
    expect(output).toContain('Current balance: 1030.00');
  });

  test('TC-009 reports an invalid menu choice and displays the menu again', () => {
    const output = runApp('5\n1\n4\n');
    expect(output).toContain('Invalid choice, please select 1-4.');
    expect(output).toContain('Current balance: 1000.00');
    expect(output.match(/Account Management System/g)).toHaveLength(3);
  });

  test('TC-010 exits with the original goodbye message', () => {
    expect(runApp('4\n')).toContain('Exiting the program. Goodbye!');
  });

  test('TC-011 reads and writes the shared data balance', () => {
    const data = new DataProgram();
    expect(data.call('READ')).toBe(100_000);
    data.call('WRITE', parseAmount('1234.56'));
    expect(data.call('READ')).toBe(123_456);
  });

  test('keeps cents exact and rejects credits above the maximum balance', () => {
    const data = new DataProgram();
    const operations = new Operations(data);

    expect(operations.credit('998999.99')).toBe('Amount credited. New balance: 999999.99');
    expect(operations.credit('0.01')).toBe(
      'Credit would exceed the maximum balance of 999999.99.',
    );
    expect(operations.viewBalance()).toBe('Current balance: 999999.99');
    expect(formatMoney(parseAmount('0.09'))).toBe('0.09');
  });

  test('rejects amounts with more than two decimal places', () => {
    expect(() => parseAmount('1.001')).toThrow(RangeError);
  });
});
