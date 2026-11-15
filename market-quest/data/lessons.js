// All kid-facing copy lives here so it can be edited without touching code.
window.MQ_LESSONS = {
  footer: "Market Quest is a learning game. It is not financial advice. Real investing is for grown-ups.",
  tags: { saving: "🐷 Saving", investing: "🌱 Investing", speculating: "🎲 Speculating" },
  avatars: ["🦊", "🐼", "🦁", "🐸", "🦄", "🐙"],
  reasons: ["The news", "Spreading out", "Good price", "Just a feeling"],

  tutorial: [
    { title: "Hi!", text: "Hi! I’m Penny. Welcome to Market Quest. Here you get $500 in pretend money. Your job: grow it, and learn how the market works." },
    { title: "Your money", hl: ".stat-cash", text: "This is your cash. Right now it’s $500. It’s not real money. It’s practice money. Whatever you win or lose stays with you all season." },
    { title: "Companies", hl: ".tile.co", text: "These are companies. They’re made up, but they act like real ones. You can buy a share. A share is a tiny piece of a company. If the company does well, your piece can be worth more." },
    { title: "Prices move", hl: ".arrow", text: "Green means the price went up. Red means it went down. Prices change because of news, and because of how many people want to buy. Nobody knows for sure what happens next. Not even me!" },
    { title: "Piggy Bank", hl: ".tile.piggy", text: "This is the Piggy Bank. It grows a little every week. It never goes down. Slow and safe. Shares can grow faster. They can also drop." },
    { title: "The Bell", hl: ".bell", text: "When you’re done deciding, ring the bell. One ring = one week in the market. A season is 12 weeks." },
    { title: "See what happened", sample: true, text: "After each week, you’ll see a report. It shows what went up, what went down, and why. Mistakes are OK. That’s how you learn." },
    { title: "Your first move", hl: ".tile.co[data-t=LEMN]", text: "Ready? Let’s make your first choice. Tap Sunny Lemonade. Then buy 5 shares. Remember: this is a learning game, not money advice." }
  ],

  levels: [
    { id: 0, name: "Welcome Tutorial", lesson: "How the screen works, the $500, the bell", unlock: "Home screen", goal: "Finish the tutorial" },
    { id: 1, name: "Piggy Bank vs. Market", lesson: "Saving vs. investing vs. speculating", unlock: "Piggy Bank",
      goal: "Put any amount in the Piggy Bank, then ring the bell",
      cards: [
        { pic: "🐷", text: "Saving = putting money somewhere safe. It grows slowly. You almost never lose it." },
        { pic: "🌱", text: "Investing = owning parts of good companies for a long time. It goes up and down. Over many years, it has grown." },
        { pic: "🎲", text: "Speculating = a fast, risky bet on a short move. You can win big or lose everything you put in." },
        { pic: "🏷️", text: "Every move in this game has a tag: 🐷 Saving, 🌱 Investing, or 🎲 Speculating. Look for it!" },
        { pic: "🎯", text: "Your turn: open the Piggy Bank and put some money in. Then ring the bell and watch it grow." }
      ],
      quiz: [
        { q: "Which one is slow and safe?", a: ["Buying an options ticket", "The Piggy Bank", "Putting it all in one company"], c: 1, why: "Saving grows slowly and almost never loses." },
        { q: "What is speculating?", a: ["A fast, risky bet", "Putting money in the Piggy Bank", "Owning companies for many years"], c: 0, why: "Speculating is a quick bet. You can win big or lose it all." },
        { q: "Investing means…", a: ["Hiding cash under your bed", "A bet that ends this week", "Owning parts of companies for a long time"], c: 2, why: "Investors own pieces of companies and wait." }
      ] },
    { id: 2, name: "What Is a Share?", lesson: "A share = a slice of a company. Price × shares = value", unlock: "Buy/Sell (LEMN, BIKE)",
      goal: "Own shares in a company for 2 weeks",
      cards: [
        { pic: "🍕", text: "A company is like a pizza. A share is one tiny slice. Own a share, and you own a piece of the company." },
        { pic: "✖️", text: "Price × shares = value. 10 shares at $20 each are worth $200." },
        { pic: "📈", text: "If the company does well, more people want a slice. The price can go up. If it does badly, the price can drop." },
        { pic: "🎯", text: "Your turn: buy shares of Sunny Lemonade or GreenLeaf Bikes. Hold them for 2 weeks." }
      ],
      quiz: [
        { q: "A share is…", a: ["A tiny piece of a company", "A loan to a friend", "A coupon"], c: 0, why: "Owning a share means owning a slice of the company." },
        { q: "You own 10 shares at $12 each. What are they worth?", a: ["$22", "$120", "$12"], c: 1, why: "Price × shares = value. 12 × 10 = 120." },
        { q: "The company has a great year. Your shares…", a: ["Disappear", "Always stay the same", "Can be worth more"], c: 2, why: "When a company does well, its price can go up." }
      ] },
    { id: 3, name: "Don’t Put All Your Lemons in One Basket", lesson: "Diversification", unlock: "All 5 companies",
      goal: "Own 3 or more companies at once",
      cards: [
        { pic: "🧺", text: "If all your lemons are in one basket and it tips, you lose them all. Money works the same way." },
        { pic: "🍋🤖🌊", text: "Spreading money across different companies is called diversifying. One bad day can’t wipe you out." },
        { pic: "🌦️", text: "Pick different kinds of business. Rain hurts the water park. It doesn’t hurt robot toys." },
        { pic: "🎯", text: "Your turn: own shares in 3 or more companies at the same time." }
      ],
      quiz: [
        { q: "Diversifying means…", a: ["Buying only your favorite company", "Spreading money across different companies", "Selling everything"], c: 1, why: "Spreading out lowers the chance of one bad day hurting you a lot." },
        { q: "Why spread your money out?", a: ["One bad company can’t wipe you out", "It makes prices go up", "It is against the rules not to"], c: 0, why: "If one drops, the others can hold you up." },
        { q: "Which basket is spread out the best?", a: ["All ByteBots", "ByteBots + CloudKick", "Lemonade + ByteBots + Water Park"], c: 2, why: "Three different kinds of business spread the risk." }
      ] },
    { id: 4, name: "Why Prices Move", lesson: "News, earnings, supply and demand, surprise", unlock: "News cards, $1 trade fee",
      goal: "Guess 2 news reactions right",
      cards: [
        { pic: "📰", text: "News moves prices. Good news can push a price up. Bad news can push it down." },
        { pic: "📊", text: "Earnings are a company’s report card. Better than people expected? The price often jumps." },
        { pic: "⚖️", text: "More buyers than sellers? Price goes up. More sellers than buyers? Price goes down." },
        { pic: "🤷", text: "Surprise! Sometimes the market shrugs. Good news does not always mean the price goes up." },
        { pic: "💵", text: "New rule: each trade now costs a $1 fee. Trading too much costs money." },
        { pic: "🎯", text: "Your turn: read the Morning News each week. Guess if the price goes up or down. Get 2 right." }
      ],
      quiz: [
        { q: "What makes prices move?", a: ["The color of the logo", "News, and how many people want to buy or sell", "Nothing. Prices never move"], c: 1, why: "News and buyers and sellers move prices." },
        { q: "Good news comes out. The price will…", a: ["Usually go up, but not always", "Always go up", "Always go down"], c: 0, why: "Sometimes the market shrugs. Nobody knows for sure." },
        { q: "What does the $1 trade fee teach?", a: ["Fees are fun", "You should trade every minute", "Trading too much costs money"], c: 2, why: "Every trade costs a little. It adds up." }
      ] },
    { id: 5, name: "Calls: Betting Up", lesson: "Call, premium, strike, expiration", unlock: "Options Shop (calls only), Risk Guard on",
      goal: "Buy 1 call. Then sell it back or let it expire",
      cards: [
        { pic: "🎟️", text: "An option is like a ticket. It gives you a choice, not a promise." },
        { pic: "📣", text: "A call is a ticket that wins if the price goes up." },
        { pic: "💸", text: "The premium is what the ticket costs. You pay it now. You don’t get it back." },
        { pic: "🏁", text: "The strike is the price on the ticket. The stock must go past it to win." },
        { pic: "🧊", text: "The ticket has an expiration day. After that, it’s gone. Tickets melt like ice cubes. Many end at $0. Keep them small!" },
        { pic: "🔟", text: "In this game, 1 ticket covers 10 shares. In real life, 1 contract covers 100 shares. Winning tickets pay cash by themselves at the end." },
        { pic: "🧮", title: "Practice", text: "ByteBots is $20. You buy a $22 call for 4 weeks. It costs $24. Two weeks later the price is still $20. Your ticket is now worth $12. Nothing happened, and it still lost half." },
        { pic: "🏆", title: "Practice", text: "If ByteBots ends at $26, the ticket pays $40. You made $16. If it ends at $21, the ticket pays $0. You lost all $24." },
        { pic: "🤔", title: "Practice", text: "$24 could buy 1 share instead. At $26 that share gains $6. At $21 it gains $1. It never goes to $0. The ticket can win more, faster. It can also go to zero, even if the stock barely moves." },
        { pic: "🛡️", text: "Risk Guard is on. Options can be at most 20% of your total value. Your turn: buy 1 call in the Options Shop." }
      ],
      quiz: [
        { q: "A call wins if the price goes…", a: ["Down", "Nowhere", "Up"], c: 2, why: "“I call it! It’s going up!”" },
        { q: "The premium is…", a: ["The price of the ticket. You don’t get it back", "A prize you win", "The name of the company"], c: 0, why: "You pay the premium up front." },
        { q: "You paid $24 for a call. What is the most you can lose?", a: ["$240", "$24", "Everything you own"], c: 1, why: "When you buy a ticket, the most you can lose is what you paid." }
      ] },
    { id: 6, name: "Puts: Betting Down", lesson: "Put, protecting shares you own", unlock: "Puts",
      goal: "Buy 1 put",
      cards: [
        { pic: "📉", text: "A put is a ticket that wins if the price goes down." },
        { pic: "☂️", text: "Grown-ups use puts like an umbrella. It costs a little, but helps if it rains." },
        { pic: "💧", text: "If the price goes up instead, the put can melt to $0. That’s the cost of the umbrella." },
        { pic: "🧮", title: "Practice", text: "You own 10 CloudKick shares at $40. That’s $400. A big game comes out soon. You buy a $38 put for $36." },
        { pic: "🌧️", title: "Practice", text: "The game flops. CloudKick falls to $30. Your shares lose $100. Your put pays $80. You are down $56 instead of $100." },
        { pic: "🌞", title: "Practice", text: "Or the game is a hit. CloudKick rises to $46. Your shares gain $60. The put melts to $0. You are up $24 instead of $60. Insurance costs money. It helps on bad days and costs you a little on good days." },
        { pic: "🎯", text: "Your turn: buy 1 put in the Options Shop." }
      ],
      quiz: [
        { q: "A put wins if the price goes…", a: ["Down", "Up", "Sideways"], c: 0, why: "A put is a bet the price goes down." },
        { q: "Grown-ups use puts like…", a: ["A lottery ticket", "A piggy bank", "An umbrella for shares they own"], c: 2, why: "A put can protect shares if the price drops." },
        { q: "You bought a put. The price went up. Your put…", a: ["Doubles", "Can melt to $0", "Turns into shares"], c: 1, why: "That’s the cost of the umbrella." }
      ] },
    { id: 7, name: "The Melting Ice Cube", lesson: "Time decay, why options lose value fast, why they can hit $0", unlock: "Expiration countdown meter",
      goal: "Play 2 weeks and finish with options at 20% or less of your value",
      cards: [
        { pic: "🧊", text: "Every ticket is a melting ice cube. Each week, a little more melts away. Even if the stock does not move." },
        { pic: "⏰", text: "Less time left = less chance to win. That is why tickets lose value fast near the end." },
        { pic: "0️⃣", text: "If the stock has not passed the strike by the last day, the ticket is worth $0. This happens a lot." },
        { pic: "🤏", text: "Smart players keep tickets small. 20% of your money or less. The rest stays in shares and savings." },
        { pic: "🧑‍🏫", title: "Grown-up Corner", text: "This game keeps options simple. You can only buy tickets here. Adults can also sell options, and that can carry much bigger risk. Real contracts cover 100 shares, have many strikes and dates, and use harder math for prices." },
        { pic: "🎯", text: "Your turn: play 2 weeks. Watch the ice cube meter. Keep options at 20% or less." }
      ],
      quiz: [
        { q: "The stock does not move for 2 weeks. Your ticket…", a: ["Gains value", "Loses value as time melts", "Stays the same"], c: 1, why: "Time melts the ticket, even if nothing happens." },
        { q: "On the last day the stock has not passed the strike. The ticket is worth…", a: ["$0", "What you paid", "Double"], c: 0, why: "Tickets that don’t pass the strike end at $0." },
        { q: "A smart size for options is…", a: ["All your money", "Half your money", "Small. 20% or less"], c: 2, why: "Small tickets mean one bad bet can’t sink you." }
      ] },
    { id: 8, name: "Free Play Season", lesson: "Everything", unlock: "Full 12-week season, trade review",
      goal: "Finish a 12-week season and write 3 journal lines",
      cards: [
        { pic: "🏟️", text: "You know it all now. Time for a full 12-week season. You start fresh with $500." },
        { pic: "⭐", text: "Your score has two parts. Growth Points for growing your money. Smart Stars for good habits. Smart beats lucky." },
        { pic: "📓", text: "Write a reason for your trades in the Journal. Real traders write down every trade." }
      ] }
  ],

  goalHints: {
    done: "✅ Goal done! Ring the bell to finish the level.",
    waiting: "✅ Goal done! Play {n} more week(s) to finish the level."
  },

  glossary: [
    { term: "Share", pic: "🍕", def: "A tiny piece of a company." },
    { term: "Option", pic: "🎟️", def: "A ticket that gives you the choice to buy or sell a stock at a set price before a set day. You don’t have to use it." },
    { term: "Call", pic: "📣", def: "A ticket that wins if the price goes up. “I call it! It’s going up!”" },
    { term: "Put", pic: "☂️", def: "A ticket that wins if the price goes down. Grown-ups use puts like insurance on shares they own." },
    { term: "Premium", pic: "💸", def: "The price of the ticket. You pay it up front. You never get it back." },
    { term: "Strike price", pic: "🏁", def: "The price written on the ticket. The stock has to pass it for the ticket to be worth anything at the end." },
    { term: "Expiration", pic: "⏰", def: "The last day the ticket works. After that, it’s gone." },
    { term: "In the money", pic: "✅", def: "The ticket is worth something right now." },
    { term: "Out of the money", pic: "⏳", def: "The ticket isn’t worth anything yet." },
    { term: "Diversify", pic: "🧺", def: "Spread your money across different companies." },
    { term: "Saving", pic: "🐷", def: "Putting money somewhere safe. Slow and steady." },
    { term: "Investing", pic: "🌱", def: "Owning parts of companies for a long time." },
    { term: "Speculating", pic: "🎲", def: "A fast, risky bet on a short move." }
  ],

  badges: {
    first_share: { pic: "🥇", name: "First Share", desc: "Bought your first share" },
    basket: { pic: "🧺", name: "Basket Builder", desc: "Owned 3 companies at once" },
    patient_piggy: { pic: "🐷", name: "Patient Piggy", desc: "Kept savings for 6 weeks straight" },
    news_hound: { pic: "🐕", name: "News Hound", desc: "3 correct predictions in a row" },
    ticket_taker: { pic: "🎟️", name: "Ticket Taker", desc: "Bought your first call" },
    umbrella: { pic: "☂️", name: "Umbrella", desc: "Used a put to protect shares you owned" },
    ice_survivor: { pic: "🧊", name: "Ice Cube Survivor", desc: "Sold a ticket before it melted to $0" },
    pro_journal: { pic: "📓", name: "Pro Journal", desc: "Finished a trade review" },
    comeback: { pic: "💪", name: "Comeback Kid", desc: "Ended a season higher than your lowest week" }
  },

  habits: {
    div: { label: "Own 3 or more companies", right: "You spread your money across companies.", next: "Try owning 3 or more companies at once." },
    opt: { label: "Options 20% or less of your value", right: "You kept your option tickets small.", next: "Keep option tickets to 20% of your money or less." },
    cash: { label: "Kept 10% in cash or Piggy Bank", right: "You kept a safe cushion of cash or savings.", next: "Keep at least 10% in cash or the Piggy Bank." },
    journal: { label: "Wrote a journal line for a trade", right: "You wrote down why you made your trades.", next: "Write one line about why you make each trade." },
    predict: { label: "Got the weekly prediction right", right: "You read the news and guessed well.", next: "Read the Morning News and make a guess each week." }
  },

  coach: {
    low: "Your value dropped under $100. That stings. Tips: keep tickets small, spread your money out, and use the Piggy Bank. Your money will not be refilled this season. Next season starts fresh at $500.",
    worthless: "That ticket expired worthless. This happens a lot with options. That’s why we keep them small.",
    riskGuard: "Risk Guard stopped this trade. Options can be at most 20% of your total value. This ticket would put you at {pct}%. Try a cheaper ticket, or sell one you have.",
    nothing: "Doing nothing is allowed. Sometimes it’s the smart move.",
    pro: "Real traders write down every trade. Let’s review yours like a pro.",
    proGrownup: "Real traders write down every trade. Let’s practice in a grown-up tool. Go get a grown-up!",
    noBroker: "Grown-up: do not connect a brokerage account or place any real order. This is practice only."
  },

  reflection: [
    { q: "Did your ticket win, lose, or expire at $0?", a: ["It won", "It lost some", "It expired at $0"] },
    { q: "What moved the price most?", a: ["News", "Time running out", "Luck"] },
    { q: "Next time, would you make the ticket…", a: ["Smaller", "The same", "Skip it"] }
  ],

  grownups: {
    note: [
      "Market Quest is a learning game. All money is pretend. All companies are made up.",
      "Nothing is collected. The game saves only a nickname and progress, on this device.",
      "There are no accounts, no ads, no chat, and nothing to buy.",
      "One optional step uses an outside trade journal site. It is locked behind a grown-up check and needs you there."
    ],
    teaches: [
      "What a share is, and why prices move.",
      "Saving vs. investing vs. speculating.",
      "Diversification.",
      "Calls and puts in plain words: premium, strike, expiration.",
      "Why options can drop to $0, and why to keep them small.",
      "Keeping and reviewing a trade journal."
    ]
  }
};
