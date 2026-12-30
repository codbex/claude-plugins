# Equipment rental

> An application for a company that rents construction equipment. Customers with a unique code, e-mail and phone. Equipment with a category, a daily price and a status Available / Rented / In repair. A rental contract has a number like RC-2026-00001, a customer, a start and an end date, and lines: a piece of equipment, days, price, amount. The end date is not before the start. Totals on the contract. The contract goes Draft, Active, Closed, and a closed one cannot be changed. A manager approves a contract over 5000 before it becomes active. A report: turnover by category for a chosen period. Seed the categories and the statuses. The customer gets an e-mail when the contract becomes active.

The result has to:

- refuse a second customer with the same code, and a contract that ends before it starts
- keep the total of the contract equal to the sum of its lines
- decide about the approval by the total, so after the lines are entered, not when the contract is created
- refuse a change of a closed contract and of its lines
- send the e-mail when the contract becomes active, by either way
