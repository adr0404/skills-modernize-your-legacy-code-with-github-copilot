# COBOL Account Management System

This application provides a small console-based student account management system. It starts with a balance of `1000.00`, allows the balance to be viewed, credited, or debited, and keeps the account balance in the data program while the application is running.

## COBOL file responsibilities

### `src/cobol/main.cob`

`MainProgram` is the application entry point and menu controller. It displays the account management options, accepts a choice from 1 through 4, and dispatches operations to `Operations`:

- `1` calls `Operations` with `TOTAL ` to view the balance.
- `2` calls `Operations` with `CREDIT` to credit the account.
- `3` calls `Operations` with `DEBIT ` to debit the account.
- `4` sets the continuation flag to `NO` and exits.
- Any other choice displays an invalid-choice message.

The menu repeats until the exit choice is selected.

### `src/cobol/operations.cob`

`Operations` implements the account actions and accepts one operation code from `MainProgram`.

- **View balance (`TOTAL `):** Calls `DataProgram` with `READ` and displays the returned balance.
- **Credit (`CREDIT`):** Prompts for an amount, reads the current balance, adds the amount, writes the new balance through `DataProgram`, and displays the updated balance.
- **Debit (`DEBIT `):** Prompts for an amount, reads the current balance, and only writes a reduced balance when sufficient funds are available.

Amounts are stored in a `PIC 9(6)V99` field, which represents up to six integer digits and two decimal places.

### `src/cobol/data.cob`

`DataProgram` owns the in-process account balance. `STORAGE-BALANCE` starts at `1000.00` and is updated by write operations.

- **`READ`:** Copies `STORAGE-BALANCE` into the balance passed by the caller.
- **`WRITE`:** Copies the caller's balance into `STORAGE-BALANCE`.

`DataProgram` does not perform account validation or arithmetic; it only stores and returns the balance.

## Student account business rules

- The starting account balance is `1000.00`.
- The balance is shared through `DataProgram` across view, credit, and debit operations.
- Credits increase the stored balance by the entered amount.
- Debits are permitted only when the current balance is greater than or equal to the debit amount.
- If a debit exceeds the available balance, the account is unchanged and the application displays `Insufficient funds for this debit.`
- No debit or credit is applied without a successful `WRITE` operation back to `DataProgram`.

## Data flow

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Operations as Operations
    participant Data as DataProgram

    User->>Main: Select menu action
    alt View balance
        Main->>Operations: Call with TOTAL
        Operations->>Data: Call with READ and balance
        Data-->>Operations: Return stored balance
        Operations-->>User: Display current balance
    else Credit account
        Main->>Operations: Call with CREDIT
        Operations-->>User: Prompt for credit amount
        User-->>Operations: Enter amount
        Operations->>Data: Call with READ and balance
        Data-->>Operations: Return stored balance
        Operations->>Operations: Add amount to balance
        Operations->>Data: Call with WRITE and new balance
        Data-->>Operations: Store new balance
        Operations-->>User: Display new balance
    else Debit account
        Main->>Operations: Call with DEBIT
        Operations-->>User: Prompt for debit amount
        User-->>Operations: Enter amount
        Operations->>Data: Call with READ and balance
        Data-->>Operations: Return stored balance
        alt Sufficient funds
            Operations->>Operations: Subtract amount
            Operations->>Data: Call with WRITE and new balance
            Data-->>Operations: Store new balance
            Operations-->>User: Display new balance
        else Insufficient funds
            Operations-->>User: Display insufficient funds
        end
    else Exit
        Main-->>User: Display goodbye message
    end
```
