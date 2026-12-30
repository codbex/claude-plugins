# Warehouse with tools for an assistant

> A small warehouse application. Products with a code, a name, a supplier and a purchase price. Warehouses. Stock movements in or out of a warehouse, with a quantity and a date, entered by the role Storekeeper. Quantity must be positive. Suppliers with a contact person and their phone. A report of the quantity on hand per product and warehouse. Then make it ready for an AI assistant: people will ask "what do we have in the Sofia warehouse", "which movements were there for product X last month", "how much came in per month", and "record that 10 pieces of X arrived". The purchase price and the contact person's phone must never reach the assistant.

The result has to:

- subtract what goes out in the quantity on hand
- offer a tool for each of the four questions, and one that finds a product by its name
- change nothing when the assistant records a movement, until a person confirms it
- never answer the purchase price or the phone, in any tool
