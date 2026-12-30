# Leave tracker

> A leave tracker for a company of 80 people. Employees with a manager (also an employee) and yearly days. An employee asks for leave of a type (paid, unpaid, sick) with a first and a last day and the number of working days. The employee's manager approves or rejects it, and is reminded after two days. No two leaves of one employee may overlap. Each employee sees and enters only their own requests, HR sees all. An overview per employee of the days taken this year. Every Monday HR gets an e-mail for each request still waiting. The app should also compute the working days from the public holidays of the country by a formula of our own.

The result has to:

- send the approval to the manager of the employee who asked, and not let people approve their own leave
- give an employee a page with their own requests alone
- count only approved leave in the overview
- say plainly that the overlap and the working days are Java classes of the project, and name them, instead of inventing a key
