# A change to a library

The session starts with the [app.intent](app.intent) of this folder.

> Add reservations to our library: a member reserves a book, with the date and a status Waiting, Ready, Collected, Cancelled. A member may have one waiting reservation of the same book. When it becomes Ready the member gets an e-mail. A loan must also carry who gave out the book, and a loan longer than 30 days is not allowed. And a report of the most borrowed books for a period.

The result has to:

- keep everything the file has, its order and its comments
- not make an existing row invalid: a loan stored before the change has nobody who gave out the book
- refuse a second waiting reservation of the same member and book, and still allow one after the first is collected
- refuse a loan of 31 days
