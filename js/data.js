/* FinPulse - static data: categories, keyword dictionary, demo data, SMS presets */
const FP_DATA = {
  CATS: {
    "Food & Dining":    { color: "#e11d5c", icon: "🍽️" },
    "Travel & Commute": { color: "#38bdf8", icon: "🚌" },
    "Groceries":        { color: "#22e6a0", icon: "🛒" },
    "Bills & Utilities":{ color: "#facc15", icon: "⚡" },
    "Shopping":         { color: "#a78bfa", icon: "🛍️" },
    "Entertainment":    { color: "#f472b6", icon: "🎬" },
    "P2P & Transfers":  { color: "#fb923c", icon: "👤" },
    "Self-Transfer":    { color: "#94a3b8", icon: "🔁" },
    "Income":           { color: "#34d399", icon: "💰" }
  },
  // Categories that count towards expense budgets
  BUDGET_CATS: ["Food & Dining","Travel & Commute","Groceries","Bills & Utilities","Shopping","Entertainment","P2P & Transfers"],
  DEFAULT_BUDGETS: {
    "Food & Dining":3500,"Travel & Commute":2200,"Groceries":2000,"Bills & Utilities":2500,
    "Shopping":3200,"Entertainment":1600,"P2P & Transfers":3000
  },
  DEFAULT_ALLOWANCE: 18000,

  // Tier 2: merchant keyword dictionary
  KEYWORDS: {
    "Food & Dining":    ["zomato","swiggy","starbucks","truffles","dominos","mcdonald","kfc","cafe","coffee","restaurant","biryani","pizza","chaayos","burger"],
    "Travel & Commute": ["namma yatri","bmtc","irctc","uber","ola","rapido","redbus","metro","namma metro","indigo","makemytrip"],
    "Groceries":        ["zepto","blinkit","bigbasket","dmart","instamart","reliance fresh","more retail","nature's basket"],
    "Bills & Utilities":["bescom","airtel","jio","vodafone","spotify","tata power","bwssb","act fibernet","electricity","recharge"],
    "Shopping":         ["decathlon","amazon","flipkart","myntra","ajio","nykaa","lifestyle","croma"],
    "Entertainment":    ["bookmyshow","netflix","hotstar","pvr","inox","prime video","youtube premium"]
  },

  SMS_PRESETS: {
    HDFC: "HDFC Bank: Rs.250.00 debited from a/c **1234 on 10-12-26 to VPA zomato@hdfcbank (UPI Ref No 634512345678). If not you, call 18002586161",
    SBI:  "Dear UPI user A/C X1234 debited by Rs 180.00 on date 10Dec26 trf to NAMMA YATRI Refno 634512345679. If not u? call 1800111109. -SBI",
    ICICI:"ICICI Bank Acct XX234 debited for Rs 540.00 on 10-Dec-26; Swiggy credited. UPI:634512345680. Call 18002662 for dispute.",
    "AXIS CR":"INR 5000.00 credited to Axis Bank A/c XX5678 on 10-12-26 by VPA mom@oksbi (UPI Ref 634512345682). Axis Bank"
  },

  // Demo transactions: [dayOfMonth, merchant, utr, amount, type, source]
  DEMO: [
    [1,"SALARY / ALLOWANCE","634100000001",25000,"credit","Bank CSV"],
    [1,"SELF TRANSFER OWN ACCOUNT SBI-HDFC","634100000002",3000,"debit","Bank CSV"],
    [1,"BESCOM ELECTRICITY","634100000003",1020,"debit","Bank CSV"],
    [2,"AIRTEL RECHARGE","634100000004",932,"debit","Bank CSV"],
    [2,"ZOMATO","634100000005",495,"debit","SMS Regex"],
    [2,"SWIGGY","634100000006",540,"debit","SMS Regex"],
    [3,"NAMMA YATRI","634100000007",185,"debit","SMS Regex"],
    [3,"STARBUCKS COFFEE","634100000008",340,"debit","SMS Regex"],
    [3,"DECATHLON SPORTS","634100000009",1899,"debit","Bank CSV"],
    [4,"BLINKIT","634100000010",480,"debit","Bank CSV"],
    [4,"ramesh98@okicici","634100000011",650,"debit","SMS Regex"],
    [5,"IRCTC TICKETS","634100000012",680,"debit","Bank CSV"],
    [5,"SPOTIFY INDIA","634100000013",119,"debit","Bank CSV"],
    [6,"TRUFFLES KORAMANGALA","634100000014",960,"debit","SMS Regex"],
    [6,"UBER INDIA","634100000015",225,"debit","SMS Regex"],
    [6,"ZEPTO","634100000016",310,"debit","SMS Regex"],
    [7,"BOOKMYSHOW","634100000017",820,"debit","Bank CSV"],
    [7,"ramesh98@okicici","634100000018",350,"debit","SMS Regex"],
    [8,"ZEPTO","634100000019",620,"debit","SMS Regex"],
    [8,"BMTC BUS PASS","634100000020",650,"debit","Bank CSV"],
    [9,"ZOMATO","634100000021",385,"debit","SMS Regex"],
    [9,"AMAZON PAY","634100000022",1200,"debit","Bank CSV"]
  ]
};
