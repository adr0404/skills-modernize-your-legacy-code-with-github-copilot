#!/usr/bin/env node
'use strict';

const readline = require('node:readline');

const INITIAL_BALANCE_CENTS = 100_000;
const MAX_BALANCE_CENTS = 99_999_999;
const MAXIMUM_BALANCE_MESSAGE = 'Credit would exceed the maximum balance of 999999.99.';
const INVALID_AMOUNT_MESSAGE = 'Invalid amount. Enter an amount from 0.00 to 999999.99.';

function assertBalanceCents(cents) {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents > MAX_BALANCE_CENTS) {
    throw new RangeError('Balance must be between 0.00 and 999999.99.');
  }
}

function parseAmount(value) {
  const input = String(value).trim();
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input);
  if (!match) {
    throw new RangeError(INVALID_AMOUNT_MESSAGE);
  }

  const whole = Number(match[1]);
  const fraction = Number((match[2] || '').padEnd(2, '0'));
  const cents = whole * 100 + fraction;
  if (!Number.isSafeInteger(cents) || cents > MAX_BALANCE_CENTS) {
    throw new RangeError(INVALID_AMOUNT_MESSAGE);
  }
  return cents;
}

function formatMoney(cents) {
  assertBalanceCents(cents);
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

class DataProgram {
  constructor() {
    this.balanceCents = INITIAL_BALANCE_CENTS;
  }

  call(operation, balanceCents) {
    if (operation === 'READ') {
      return this.balanceCents;
    }
    if (operation === 'WRITE') {
      assertBalanceCents(balanceCents);
      this.balanceCents = balanceCents;
      return this.balanceCents;
    }
    throw new Error(`Unknown data operation: ${operation}`);
  }
}

class Operations {
  constructor(dataProgram) {
    this.dataProgram = dataProgram;
  }

  viewBalance() {
    const balance = this.dataProgram.call('READ');
    return `Current balance: ${formatMoney(balance)}`;
  }

  credit(amountInput) {
    const amount = parseAmount(amountInput);
    const balance = this.dataProgram.call('READ');
    const newBalance = balance + amount;
    if (newBalance > MAX_BALANCE_CENTS) {
      return MAXIMUM_BALANCE_MESSAGE;
    }
    this.dataProgram.call('WRITE', newBalance);
    return `Amount credited. New balance: ${formatMoney(newBalance)}`;
  }

  debit(amountInput) {
    const amount = parseAmount(amountInput);
    const balance = this.dataProgram.call('READ');
    if (balance < amount) {
      return 'Insufficient funds for this debit.';
    }
    const newBalance = balance - amount;
    this.dataProgram.call('WRITE', newBalance);
    return `Amount debited. New balance: ${formatMoney(newBalance)}`;
  }
}

async function run({ input = process.stdin, output = process.stdout } = {}) {
  const lines = readline.createInterface({ input, crlfDelay: Infinity });
  const iterator = lines[Symbol.asyncIterator]();
  const dataProgram = new DataProgram();
  const operations = new Operations(dataProgram);
  const writeLine = (message) => output.write(`${message}\n`);
  const readLine = async (prompt) => {
    writeLine(prompt);
    const { value, done } = await iterator.next();
    return done ? null : value;
  };

  const menu = [
    '--------------------------------',
    'Account Management System',
    '1. View Balance',
    '2. Credit Account',
    '3. Debit Account',
    '4. Exit',
    '--------------------------------',
  ];

  while (true) {
    menu.forEach(writeLine);
    const choice = await readLine('Enter your choice (1-4): ');
    if (choice === null || choice.trim() === '4') {
      break;
    }

    if (choice.trim() === '1') {
      writeLine(operations.viewBalance());
    } else if (choice.trim() === '2' || choice.trim() === '3') {
      const isCredit = choice.trim() === '2';
      const amount = await readLine(isCredit ? 'Enter credit amount: ' : 'Enter debit amount: ');
      if (amount === null) {
        break;
      }
      try {
        writeLine(isCredit ? operations.credit(amount) : operations.debit(amount));
      } catch (error) {
        if (!(error instanceof RangeError)) {
          throw error;
        }
        writeLine(INVALID_AMOUNT_MESSAGE);
      }
    } else {
      writeLine('Invalid choice, please select 1-4.');
    }
  }

  lines.close();
  writeLine('Exiting the program. Goodbye!');
}

if (require.main === module) {
  run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = {
  DataProgram,
  Operations,
  formatMoney,
  parseAmount,
  run,
};
