window.AUREON_SEED = window.WEALTHPATH_SEED = 
{
  "version": "0.9.2-cashflow-reconciliation",
  "source": "TSP_1M_Projection.xlsx + Aureon nextgen command-center seed",
  "profile": {
    "userName": "Adrian Francis",
    "householdName": "Francis Household",
    "asOfDate": "2026-07-01",
    "dateOfBirth": "1979-05-10",
    "plannedRetirementAge": 67,
    "currentAge": 47,
    "notes": "Local-first planning model. Replace all sample household data with actual values before making decisions."
  },
  "tsp": {
    "planName": "TSP $1M Financial Outlook",
    "currentBalance": 270539.44,
    "targetGoal": 1000000,
    "salary": 155000,
    "employeeContributionAnnual": 24500,
    "catchUpAnnual": 8000,
    "agencyMatchPercent": 0.05,
    "projectionEndAge": 67,
    "inflationRate": 0.025,
    "salaryGrowthRate": 0.02,
    "payPeriods": 26,
    "returns": {
      "conservative": 0.06,
      "moderate": 0.08,
      "aggressive": 0.1
    }
  },
  "historicalSnapshots": [
    {
      "date": "2022-05-01",
      "label": "May 2022",
      "balance": 13859.65
    },
    {
      "date": "2022-12-01",
      "label": "Dec 2022 rollover in",
      "balance": 161490.24
    },
    {
      "date": "2024-01-01",
      "label": "Jan 2024",
      "balance": 186669.53
    },
    {
      "date": "2026-01-01",
      "label": "Jan 2026",
      "balance": 248137.51
    },
    {
      "date": "2026-06-30",
      "label": "Jun 2026 current",
      "balance": 270539.44
    }
  ],
  "incomeStreams": [
    {
      "id": "income-primary",
      "name": "Primary Salary",
      "type": "Salary",
      "netMonthly": 8350,
      "grossMonthly": 12917,
      "reliability": 98
    },
    {
      "id": "income-side",
      "name": "Side / Project Income",
      "type": "Side Income",
      "netMonthly": 500,
      "grossMonthly": 650,
      "reliability": 55
    },
    {
      "id": "income-dividends",
      "name": "Interest / Dividends",
      "type": "Dividends",
      "netMonthly": 75,
      "grossMonthly": 85,
      "reliability": 70
    }
  ],
  "budgetCategories": [
    {
      "id": "bud-groceries",
      "name": "Groceries",
      "type": "Essential",
      "limit": 950,
      "spent": 1015
    },
    {
      "id": "bud-dining",
      "name": "Dining Out",
      "type": "Discretionary",
      "limit": 450,
      "spent": 615
    },
    {
      "id": "bud-fuel",
      "name": "Fuel & Transit",
      "type": "Variable",
      "limit": 380,
      "spent": 340
    },
    {
      "id": "bud-shopping",
      "name": "Shopping / Household",
      "type": "Discretionary",
      "limit": 550,
      "spent": 720
    },
    {
      "id": "bud-family",
      "name": "Family / Kids",
      "type": "Family",
      "limit": 400,
      "spent": 365
    },
    {
      "id": "bud-health",
      "name": "Medical / Pharmacy",
      "type": "Essential",
      "limit": 220,
      "spent": 170
    },
    {
      "id": "bud-misc",
      "name": "Miscellaneous",
      "type": "Other",
      "limit": 300,
      "spent": 390
    }
  ],
  "discretionaryFunds": [
    {
      "id": "fund-personal",
      "name": "No-Guilt Personal",
      "allocation": 300,
      "used": 210,
      "purpose": "Controlled discretionary spending"
    },
    {
      "id": "fund-travel",
      "name": "Travel Fund",
      "allocation": 450,
      "used": 100,
      "purpose": "Vacations and family travel"
    },
    {
      "id": "fund-home",
      "name": "Home Projects",
      "allocation": 350,
      "used": 200,
      "purpose": "Repairs and upgrades"
    },
    {
      "id": "fund-car",
      "name": "Car Maintenance",
      "allocation": 225,
      "used": 80,
      "purpose": "Maintenance, tires, unexpected repairs"
    },
    {
      "id": "fund-gifts",
      "name": "Gifts / Holidays",
      "allocation": 175,
      "used": 60,
      "purpose": "Birthdays, holidays, events"
    }
  ],
  "bills": [
    {
      "id": "bill-mortgage",
      "name": "Mortgage",
      "category": "Housing",
      "amount": 2650,
      "dueDay": 1,
      "frequency": "Monthly",
      "essential": true,
      "autopay": true,
      "lastReviewed": "2026-01-15"
    },
    {
      "id": "bill-electric",
      "name": "Electric",
      "category": "Utilities",
      "amount": 210,
      "dueDay": 12,
      "frequency": "Monthly",
      "essential": true,
      "autopay": true,
      "lastReviewed": "2026-05-15"
    },
    {
      "id": "bill-water",
      "name": "Water / Sewer",
      "category": "Utilities",
      "amount": 95,
      "dueDay": 18,
      "frequency": "Monthly",
      "essential": true,
      "autopay": true,
      "lastReviewed": "2026-04-10"
    },
    {
      "id": "bill-internet",
      "name": "Internet",
      "category": "Phone/Internet",
      "amount": 95,
      "dueDay": 20,
      "frequency": "Monthly",
      "essential": true,
      "autopay": true,
      "lastReviewed": "2025-09-10"
    },
    {
      "id": "bill-cell",
      "name": "Cell Phones",
      "category": "Phone/Internet",
      "amount": 185,
      "dueDay": 24,
      "frequency": "Monthly",
      "essential": true,
      "autopay": true,
      "lastReviewed": "2025-10-01"
    },
    {
      "id": "bill-autoins",
      "name": "Auto Insurance",
      "category": "Insurance",
      "amount": 165,
      "dueDay": 5,
      "frequency": "Monthly",
      "essential": true,
      "autopay": true,
      "lastReviewed": "2025-07-01"
    },
    {
      "id": "bill-streaming",
      "name": "Streaming Bundle",
      "category": "Subscription",
      "amount": 68,
      "dueDay": 16,
      "frequency": "Monthly",
      "essential": false,
      "autopay": true,
      "lastReviewed": "2025-06-01"
    },
    {
      "id": "bill-cloud",
      "name": "Cloud / App Subscriptions",
      "category": "Subscription",
      "amount": 42,
      "dueDay": 9,
      "frequency": "Monthly",
      "essential": false,
      "autopay": true,
      "lastReviewed": "2025-06-01"
    }
  ],
  "debts": [
    {
      "id": "debt-mortgage",
      "name": "Mortgage",
      "type": "Mortgage",
      "balance": 355000,
      "apr": 4.25,
      "minimumPayment": 2650,
      "securedByAssetId": "asset-home"
    },
    {
      "id": "debt-auto",
      "name": "Auto Loan",
      "type": "Auto Loan",
      "balance": 19500,
      "apr": 6.2,
      "minimumPayment": 515,
      "securedByAssetId": "asset-car"
    },
    {
      "id": "debt-card",
      "name": "Credit Card",
      "type": "Credit Card",
      "balance": 6200,
      "apr": 18.9,
      "minimumPayment": 190,
      "securedByAssetId": ""
    }
  ],
  "assets": [
    {
      "id": "asset-tsp",
      "name": "TSP Balance",
      "category": "Retirement",
      "value": 270539.44,
      "growthRate": 8,
      "liquid": false,
      "locked": true,
      "syncSource": "tsp"
    },
    {
      "id": "asset-savings",
      "name": "Emergency Savings",
      "category": "Cash",
      "value": 14500,
      "growthRate": 3.5,
      "liquid": true
    },
    {
      "id": "asset-checking",
      "name": "Checking Buffer",
      "category": "Cash",
      "value": 6200,
      "growthRate": 0,
      "liquid": true
    },
    {
      "id": "asset-home",
      "name": "Primary Residence",
      "category": "Real Estate",
      "value": 525000,
      "growthRate": 3,
      "liquid": false
    },
    {
      "id": "asset-car",
      "name": "Vehicle",
      "category": "Vehicle",
      "value": 31000,
      "growthRate": -8,
      "liquid": false
    }
  ],
  "largePurchases": [
    {
      "id": "purchase-car",
      "name": "Vehicle Replacement",
      "cost": 38000,
      "saved": 5500,
      "targetDate": "2028-06-01",
      "priority": "Medium"
    },
    {
      "id": "purchase-hvac",
      "name": "HVAC / Home Repair Reserve",
      "cost": 12000,
      "saved": 2500,
      "targetDate": "2027-08-01",
      "priority": "High"
    },
    {
      "id": "purchase-vacation",
      "name": "Family Vacation",
      "cost": 6500,
      "saved": 1800,
      "targetDate": "2027-04-01",
      "priority": "Low"
    }
  ],
  "allocation": [
    {
      "fund": "G Fund",
      "current": 0,
      "target": 5
    },
    {
      "fund": "F Fund",
      "current": 0,
      "target": 5
    },
    {
      "fund": "C Fund",
      "current": 70,
      "target": 65
    },
    {
      "fund": "S Fund",
      "current": 20,
      "target": 20
    },
    {
      "fund": "I Fund",
      "current": 10,
      "target": 10
    }
  ],
  "appArchitecture": {
    "dashboard": "Read-only executive financial status view",
    "dataEntry": "Editable source of truth for household financial records",
    "topology": "Read-only money-flow and asset-liability relationship map",
    "aiCoach": "Local rule-based recommendation engine with AI-ready provider hooks"
  },
  "transactions": [
    {
      "id": "txn-payroll-20260701",
      "date": "2026-07-01",
      "merchant": "DFAS PAYROLL DIRECT DEP",
      "normalizedMerchant": "Payroll",
      "account": "USAA Checking",
      "category": "Income",
      "type": "Income",
      "amount": 8350,
      "status": "Posted",
      "notes": "Monthly salary source transaction",
      "source": "Seed"
    },
    {
      "id": "txn-side-20260702",
      "date": "2026-07-02",
      "merchant": "CLIENT PROJECT PAYMENT",
      "normalizedMerchant": "Side Income",
      "account": "USAA Checking",
      "category": "Income",
      "type": "Income",
      "amount": 500,
      "status": "Posted",
      "notes": "Side/project income",
      "source": "Seed"
    },
    {
      "id": "txn-walmart-20260702",
      "date": "2026-07-02",
      "merchant": "WAL-MART #1234 SUPERCENTER",
      "normalizedMerchant": "Walmart",
      "account": "USAA Checking",
      "category": "Groceries",
      "type": "Expense",
      "amount": -186.42,
      "status": "Posted",
      "notes": "Groceries / household mix",
      "source": "Seed"
    },
    {
      "id": "txn-kroger-20260704",
      "date": "2026-07-04",
      "merchant": "KROGER STORE 559",
      "normalizedMerchant": "Groceries",
      "account": "USAA Checking",
      "category": "Groceries",
      "type": "Expense",
      "amount": -143.19,
      "status": "Posted",
      "notes": "Grocery run",
      "source": "Seed"
    },
    {
      "id": "txn-shell-20260704",
      "date": "2026-07-04",
      "merchant": "SHELL OIL 5742",
      "normalizedMerchant": "Fuel",
      "account": "USAA Checking",
      "category": "Fuel & Transit",
      "type": "Expense",
      "amount": -61.05,
      "status": "Posted",
      "notes": "Fuel",
      "source": "Seed"
    },
    {
      "id": "txn-netflix-20260705",
      "date": "2026-07-05",
      "merchant": "NETFLIX.COM",
      "normalizedMerchant": "Subscriptions",
      "account": "USAA Credit Card 2481",
      "category": "Subscriptions",
      "type": "Expense",
      "amount": -22.99,
      "status": "Posted",
      "notes": "Streaming subscription",
      "source": "Seed"
    },
    {
      "id": "txn-spotify-20260705",
      "date": "2026-07-05",
      "merchant": "SPOTIFY USA",
      "normalizedMerchant": "Subscriptions",
      "account": "USAA Credit Card 2481",
      "category": "Subscriptions",
      "type": "Expense",
      "amount": -11.99,
      "status": "Posted",
      "notes": "Music subscription",
      "source": "Seed"
    },
    {
      "id": "txn-doordash-20260706",
      "date": "2026-07-06",
      "merchant": "DOORDASH CHICK-FIL-A",
      "normalizedMerchant": "Dining",
      "account": "USAA Credit Card 2481",
      "category": "Dining Out",
      "type": "Expense",
      "amount": -48.37,
      "status": "Posted",
      "notes": "Dining out",
      "source": "Seed"
    },
    {
      "id": "txn-amazon-20260707",
      "date": "2026-07-07",
      "merchant": "AMZN MKTP US*2A34",
      "normalizedMerchant": "Shopping",
      "account": "USAA Credit Card 2481",
      "category": "Shopping / Household",
      "type": "Expense",
      "amount": -129.88,
      "status": "Posted",
      "notes": "Household supplies",
      "source": "Seed"
    },
    {
      "id": "txn-target-20260708",
      "date": "2026-07-08",
      "merchant": "TARGET T-1782",
      "normalizedMerchant": "Shopping",
      "account": "USAA Credit Card 2481",
      "category": "Shopping / Household",
      "type": "Expense",
      "amount": -84.73,
      "status": "Posted",
      "notes": "Household/kids items",
      "source": "Seed"
    },
    {
      "id": "txn-utility-20260710",
      "date": "2026-07-10",
      "merchant": "DOMINION ENERGY",
      "normalizedMerchant": "Dominion Energy",
      "account": "USAA Checking",
      "category": "Utilities",
      "type": "Expense",
      "amount": -218.45,
      "status": "Posted",
      "notes": "Electric bill",
      "source": "Seed"
    },
    {
      "id": "txn-mortgage-20260712",
      "date": "2026-07-12",
      "merchant": "MORTGAGE PAYMENT 1852 SOMERSBY",
      "normalizedMerchant": "Mortgage Payment",
      "account": "USAA Checking",
      "category": "Housing",
      "type": "Expense",
      "amount": -2735.0,
      "status": "Posted",
      "notes": "Primary mortgage payment",
      "source": "Seed"
    },
    {
      "id": "txn-auto-20260714",
      "date": "2026-07-14",
      "merchant": "BMW X5 AUTO LOAN PAYMENT",
      "normalizedMerchant": "Auto Loan Payment",
      "account": "USAA Checking",
      "category": "Debt Payment",
      "type": "Expense",
      "amount": -875.0,
      "status": "Posted",
      "notes": "Auto loan payment",
      "source": "Seed"
    },
    {
      "id": "txn-kids-20260715",
      "date": "2026-07-15",
      "merchant": "SCHOOL ACTIVITIES PAY",
      "normalizedMerchant": "Family / Kids",
      "account": "USAA Checking",
      "category": "Family / Kids",
      "type": "Expense",
      "amount": -120.0,
      "status": "Posted",
      "notes": "Family/kids expense",
      "source": "Seed"
    },
    {
      "id": "txn-medical-20260716",
      "date": "2026-07-16",
      "merchant": "CVS PHARMACY 2145",
      "normalizedMerchant": "CVS Pharmacy",
      "account": "USAA Credit Card 2481",
      "category": "Healthcare",
      "type": "Expense",
      "amount": -39.44,
      "status": "Posted",
      "notes": "Pharmacy",
      "source": "Seed"
    },
    {
      "id": "txn-transfer-20260718",
      "date": "2026-07-18",
      "merchant": "TRANSFER TO FAMILY SAVINGS",
      "normalizedMerchant": "Savings Transfer",
      "account": "USAA Checking",
      "category": "Savings",
      "type": "Transfer",
      "amount": -500.0,
      "status": "Posted",
      "notes": "Emergency fund transfer",
      "source": "Seed"
    }
  ],
  "transactionRules": [
    {
      "id": "rule-walmart",
      "match": "WALMART OR WAL-MART",
      "category": "Groceries",
      "normalizedMerchant": "Walmart"
    },
    {
      "id": "rule-fuel",
      "match": "SHELL OR EXXON OR BP OR WAWA",
      "category": "Fuel & Transit",
      "normalizedMerchant": "Fuel"
    },
    {
      "id": "rule-subscriptions",
      "match": "NETFLIX OR SPOTIFY OR HULU",
      "category": "Subscriptions",
      "normalizedMerchant": "Subscriptions"
    }
  ]
};
