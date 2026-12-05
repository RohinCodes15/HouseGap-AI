# HousingGap AI app facts

## What the app is
HousingGap AI is an entry to the Artificiathon, a Bay Area high school AI hackathon (Advanced division, team Sarthak Aggarwal, Rohin Pidathala and Roshan Challa). It estimates, for an entitled affordable housing project in California, the chance that a building permit gets linked within 730 days. It also shows a Cupertino case study.

## The Predict page
The Predict page has a form (county, unit type, lower-income, moderate and above-moderate home counts, owner or rental, density bonus) and runs a logistic regression in the visitor's browser. It shows a chance range from 100 bootstrap refits and the factors behind it. Results are labelled Modeled.

## The model
The model is a standardized logistic regression with a smoothed county history of permits as one feature. It only uses facts from the year of entitlement, never later reporting years. It predicts "no permit linked within 730 days"; the app shows 1 minus that as the chance a permit is linked.

## What the model is not
It is not a permit decision tool and does not show that any action would change an outcome. Factors are associations in past reports, not causes. A permit is not a completed home.

## Labels in the app
Observed means figures taken from the data. Modeled means model output. Hypothetical means scenario inputs a user types in.
