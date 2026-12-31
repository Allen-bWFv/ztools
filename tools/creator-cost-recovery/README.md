# Creator Cost Recovery Planner

Open `index.html` in a modern browser. This self-contained tool calculates one initial advance for one project and currency, then allocates the remaining monthly net to collaborators. Inputs stay in the browser. The tool exports a review CSV and does not send payments.

Enter the initial advance and recipient, the percentage of each positive monthly net reserved for recovery, monthly net amounts after fees and refunds, and collaborator percentages totaling 100%. Recovery is capped at the outstanding balance and rounded down to cents. Remaining amounts use largest-remainder rounding, with input order breaking ties. Only entered months are included.

The synthetic example uses a 120.00 advance and a 50% recovery rate. Monthly net of 100.00, 180.00 and 100.00 produces recoveries of 50.00, 70.00 and 0.00. The remaining 50.00, 110.00 and 100.00 are split among collaborators.

Negative months, new advances, changing percentages, multiple advance recipients and currency conversion require separate review. Verify balances and agreement terms before using the output.

Run `node --test recoup.test.cjs` for the calculation tests. `python package.py <new-zip-path>` builds and verifies the offline archive. Node is only needed for tests.

[Hosted planner](https://easyfunny.fun/creator-royalty-split/recoup.html) · [Historical monthly split tool](https://easyfunny.fun/creator-royalty-split/monthly.html)
