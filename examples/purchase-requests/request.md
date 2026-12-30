# Purchase requests

> Employees ask for things to be bought. A request has a number, who asks, their department, a reason and lines: what, how many, the expected price, and the category (IT, office, vehicles). Every category has a person responsible for it. When the employee submits the request, every line goes to the person responsible for its category, and they approve or reject that line with a comment. When all lines are decided, the request is Approved if at least one line was approved, otherwise Rejected, and the employee gets an e-mail with the outcome. A line nobody has decided in three days goes to the role PurchasingManager. The total counts the approved lines only. A dashboard tile with the number of requests waiting.

The result has to:

- start the approvals when the request is submitted, after its lines are entered
- give each line a task of its own, for the person responsible for its category
- go on when all lines are decided, and set the status by what was decided
- refuse a change of the lines once the request is submitted
