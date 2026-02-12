// ==================== COIN DATA ====================
const MEME_COINS = new Set(['DOGE','SHIB','PEPE','FLOKI','BONK','WIF','BRETT','MEME','BABYDOGE','ELON','MOON','SAFEMOON','CUMROCKET','CUMMIES','TURBO','NEIRO','POPCAT','MOG','MYRO','BOME','SLERF','TRUMP','MELANIA']);
const BLUE_CHIPS = new Set(['BTC','ETH','SOL','BNB','XRP','ADA','AVAX','DOT','LINK','MATIC','ATOM','UNI','AAVE','LTC']);
const STABLE = new Set(['USDT','USDC','DAI','BUSD','TUSD','FRAX','LUSD']);

// Rough USD prices for scoring (doesn't need to be accurate for MVP)
const PRICES = {
    BTC:95000, ETH:3200, SOL:190, BNB:650, XRP:2.5, ADA:0.75, AVAX:35, DOT:7, LINK:18, MATIC:0.5,
    ATOM:9, UNI:12, AAVE:280, LTC:120, DOGE:0.25, SHIB:0.000025, PEPE:0.000015, FLOKI:0.0002,
    BONK:0.00003, WIF:1.8, BRETT:0.15, MEME:0.025, BABYDOGE:0.000000003, TRUMP:18, MELANIA:3,
    USDT:1, USDC:1, DAI:1, BUSD:1, ARB:1.2, OP:2.5, SUI:3.5, APT:9, SEI:0.5, TIA:12,
    FIL:5, NEAR:5, ICP:12, FTM:0.7, INJ:25, TRX:0.25, ALGO:0.3, HBAR:0.3, VET:0.04,
    POPCAT:0.8, MOG:0.000002, MYRO:0.15, BOME:0.01, SLERF:0.3, TURBO:0.01, NEIRO:0.002,
    CRO:0.15, SAND:0.5, MANA:0.5, AXS:8, GMT:0.2, APE:1.5, GALA:0.04, ENJ:0.3,
};

// ==================== PAGE NAV ====================
function showPage(id) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    window.scrollTo(0, 0);
}

function loadExample() {
    document.getElementById('portfolio-input').value = '0.01 BTC, 2 ETH, 100000 DOGE, 5000000 SHIB, 50 SOL, 10000 PEPE, 500 TRUMP';
}

// ==================== PARSE ====================
function parsePortfolio(text) {
    const holdings = [];
    // Split by comma, newline, or semicolon
    const parts = text.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    for (const part of parts) {
        const match = part.match(/^([\d,.]+)\s*([A-Za-z]+)$/i) || part.match(/^([A-Za-z]+)\s*([\d,.]+)$/i);
        if (match) {
            let amount, ticker;
            if (/^\d/.test(match[1])) {
                amount = parseFloat(match[1].replace(/,/g, ''));
                ticker = match[2].toUpperCase();
            } else {
                ticker = match[1].toUpperCase();
                amount = parseFloat(match[2].replace(/,/g, ''));
            }
            if (amount > 0 && ticker.length <= 10) {
                holdings.push({ ticker, amount });
            }
        }
    }
    return holdings;
}

// ==================== ANALYSIS ====================
function analyzeHoldings(holdings) {
    let totalUSD = 0, memeUSD = 0, blueUSD = 0, stableUSD = 0;
    const valued = holdings.map(h => {
        const price = PRICES[h.ticker] || 0.01; // unknown = penny stock energy
        const usd = h.amount * price;
        totalUSD += usd;
        if (MEME_COINS.has(h.ticker)) memeUSD += usd;
        if (BLUE_CHIPS.has(h.ticker)) blueUSD += usd;
        if (STABLE.has(h.ticker)) stableUSD += usd;
        return { ...h, usd, isMeme: MEME_COINS.has(h.ticker), isBlue: BLUE_CHIPS.has(h.ticker) };
    });

    const memePct = totalUSD > 0 ? memeUSD / totalUSD : 0;
    const bluePct = totalUSD > 0 ? blueUSD / totalUSD : 0;
    const btcHolding = valued.find(h => h.ticker === 'BTC');
    const btcPct = btcHolding && totalUSD > 0 ? btcHolding.usd / totalUSD : 0;
    const diversity = valued.filter(h => !STABLE.has(h.ticker)).length;
    const topHolding = valued.sort((a, b) => b.usd - a.usd)[0];
    const concentration = topHolding && totalUSD > 0 ? topHolding.usd / totalUSD : 0;
    const memeCoins = valued.filter(h => h.isMeme).map(h => h.ticker);

    return { totalUSD, memePct, bluePct, btcPct, diversity, concentration, topHolding, valued, memeCoins, memeUSD, stableUSD };
}

// ==================== SCORING ====================
function computeScore(a) {
    let score = 50; // start neutral

    // Meme coins are bad: up to +35
    score += a.memePct * 45;

    // No BTC: +10
    if (a.btcPct < 0.05) score += 10;
    // Heavy BTC: -15
    if (a.btcPct > 0.4) score -= 15;

    // Low diversity: +10
    if (a.diversity <= 2) score += 8;
    // Good diversity: -10
    if (a.diversity >= 5 && a.diversity <= 12) score -= 10;
    // Over-diversified: +5
    if (a.diversity > 15) score += 5;

    // Concentration risk
    if (a.concentration > 0.8) score += 8;

    // Tiny portfolio
    if (a.totalUSD < 100) score += 12;
    if (a.totalUSD < 10) score += 8;

    // All stables = boring but not cooked
    if (a.stableUSD / Math.max(a.totalUSD, 1) > 0.8) score -= 20;

    // Blue chip heavy = safer
    if (a.bluePct > 0.7) score -= 12;

    // TRUMP coin special
    if (a.memeCoins.includes('TRUMP')) score += 8;

    return Math.max(0, Math.min(100, Math.round(score)));
}

// ==================== ROAST TEMPLATES ====================
function generateRoast(score, a) {
    const roasts = [];
    const advices = [];

    // Score tier roasts
    if (score >= 85) {
        roasts.push("Bro your portfolio looks like it was assembled by a drunk monkey throwing darts at a CoinGecko page 🎯🐒");
        roasts.push("This isn't a portfolio, it's a cry for help.");
    } else if (score >= 70) {
        roasts.push("You're definitely the person who buys coins because someone on Twitter said \"1000x easy\" 📉");
        roasts.push("Your portfolio has more red flags than a communist parade.");
    } else if (score >= 50) {
        roasts.push("Mid portfolio for a mid person. At least you're consistent 🤷");
    } else if (score >= 30) {
        roasts.push("Not terrible. Your portfolio says 'I read one article about diversification' and honestly, respect.");
    } else {
        roasts.push("Disgustingly responsible. Where's the degen energy? This is a roast tool, not a Vanguard consultation 😤");
    }

    // Specific roasts
    if (a.memePct > 0.5) {
        roasts.push(`${Math.round(a.memePct * 100)}% of your portfolio is meme coins. You're not investing, you're gambling at a casino that doesn't even serve free drinks.`);
    }
    if (a.memeCoins.includes('DOGE')) roasts.push("Still holding DOGE? It's not 2021 anymore. Elon moved on and so should you 💔");
    if (a.memeCoins.includes('SHIB')) roasts.push("SHIB holder detected. You saw the word 'killer' in 'DOGE killer' and thought that was financial advice.");
    if (a.memeCoins.includes('TRUMP')) roasts.push("TRUMP coin? Sir this is a financial portfolio, not a political donation 🇺🇸");
    if (a.memeCoins.includes('PEPE')) roasts.push("PEPE holder. Your investment thesis is literally a frog meme. And somehow that's not the worst decision here.");
    if (a.btcPct < 0.05 && a.totalUSD > 100) roasts.push("No BTC? You brought a spork to a sword fight.");
    if (a.btcPct > 0.8) roasts.push("All BTC? You're the crypto equivalent of a boomer. Boring but you'll probably be fine 🥱");
    if (a.diversity <= 2) roasts.push("Only " + a.diversity + " coin(s)? That's not a portfolio, that's a coin flip with extra steps.");
    if (a.diversity > 15) roasts.push(a.diversity + " different coins?? This isn't diversification, this is hoarding. Marie Kondo would be horrified.");
    if (a.totalUSD < 100) roasts.push("Your total portfolio is worth less than a nice dinner. But at least the dinner would bring you joy.");
    if (a.concentration > 0.85 && a.topHolding) roasts.push(`${Math.round(a.concentration * 100)}% in ${a.topHolding.ticker}? That's not conviction, that's delusion with a ticker symbol.`);

    // Advice
    if (a.memePct > 0.3) advices.push("Seriously though — consider moving some meme coin money into BTC or ETH. Memes are fun but they're not retirement plans.");
    if (a.btcPct < 0.1 && a.totalUSD > 50) advices.push("Get some BTC. It's the least exciting and most reliable play in crypto. Like wearing a seatbelt.");
    if (a.diversity < 3) advices.push("Diversify a bit. If your one coin rugs, you want something else to cry into.");
    if (a.diversity > 12) advices.push("You have too many coins. Pick your 5-8 highest conviction plays and consolidate.");
    if (a.totalUSD < 50) advices.push("With this portfolio size, honestly just DCA into BTC weekly and check back in 2 years.");
    if (a.memePct < 0.1 && a.bluePct > 0.5) advices.push("Your portfolio is actually solid. Maybe throw 5% into a meme coin so you have something to talk about at parties.");
    if (advices.length === 0) advices.push("Keep doing what you're doing, but also maybe touch grass occasionally. Not financial advice.");

    // Pick 2-3 roasts
    const selectedRoasts = roasts.slice(0, Math.min(roasts.length, 3));
    return {
        roast: selectedRoasts.join('\n\n'),
        advice: advices.join('\n\n')
    };
}

// ==================== PERCENTILE ====================
function fakePercentile(score) {
    // Bell curve centered around 55
    if (score >= 90) return 97;
    if (score >= 80) return 91;
    if (score >= 70) return 82;
    if (score >= 60) return 68;
    if (score >= 50) return 52;
    if (score >= 40) return 35;
    if (score >= 30) return 20;
    if (score >= 20) return 10;
    return 5;
}

function scoreLabel(score) {
    if (score >= 90) return { text: "FULLY COOKED 💀", color: "bg-red-600" };
    if (score >= 75) return { text: "EXTRA CRISPY 🔥", color: "bg-orange-600" };
    if (score >= 60) return { text: "MEDIUM WELL 🍳", color: "bg-orange-500" };
    if (score >= 45) return { text: "WARMING UP 🌡️", color: "bg-yellow-600" };
    if (score >= 30) return { text: "LUKEWARM 😐", color: "bg-yellow-500 text-black" };
    if (score >= 15) return { text: "RAW 🥩", color: "bg-green-600" };
    return { text: "FROZEN SOLID 🧊", color: "bg-blue-500" };
}

// ==================== MAIN ====================
function analyzePortfolio() {
    const input = document.getElementById('portfolio-input').value.trim();
    if (!input) { alert('Paste your holdings first! 📋'); return; }

    const holdings = parsePortfolio(input);
    if (holdings.length === 0) { alert("Couldn't parse any holdings. Try format: 0.5 BTC, 10 ETH, 50000 DOGE"); return; }

    const analysis = analyzeHoldings(holdings);
    const score = computeScore(analysis);
    const { roast, advice } = generateRoast(score, analysis);
    const percentile = fakePercentile(score);
    const label = scoreLabel(score);

    // Render
    showPage('page-results');

    // Animate score
    const scoreEl = document.getElementById('score-display');
    const gaugeEl = document.getElementById('gauge-fill');
    const angle = (score / 100) * 180;
    
    setTimeout(() => {
        gaugeEl.style.setProperty('--angle', `-${180 - angle}deg`);
        animateNumber(scoreEl, 0, score, 1500);
    }, 200);

    const labelEl = document.getElementById('score-label');
    labelEl.textContent = label.text;
    labelEl.className = `text-lg font-bold px-3 py-1 rounded-full ${label.color}`;

    document.getElementById('percentile-text').textContent = `You're more cooked than ${percentile}% of users 📊`;
    document.getElementById('roast-text').textContent = roast;
    document.getElementById('advice-text').textContent = advice;

    // Holdings tags
    const tagsEl = document.getElementById('holdings-tags');
    tagsEl.innerHTML = analysis.valued.sort((a, b) => b.usd - a.usd).slice(0, 8).map(h => {
        const cls = h.isMeme ? 'bg-red-900/50 text-red-400' : h.isBlue ? 'bg-green-900/50 text-green-400' : 'bg-gray-800 text-gray-400';
        return `<span class="text-xs px-2 py-1 rounded-full ${cls}">${h.ticker} $${h.usd < 1 ? h.usd.toFixed(4) : h.usd.toFixed(0)}</span>`;
    }).join('');

    // Store for sharing
    window._lastScore = score;
    window._lastLabel = label.text;
}

function animateNumber(el, from, to, duration) {
    const start = performance.now();
    function update(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease out cubic
        el.textContent = Math.round(from + (to - from) * eased);
        if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

// ==================== SHARING ====================
function shareTwitter() {
    const score = window._lastScore || 0;
    const label = window._lastLabel || '';
    const text = `I just got roasted by Am I Cooked? 🔥\n\nMy crypto portfolio score: ${score}/100 — ${label}\n\nHow cooked are you? 👀`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank');
}

function copyLink() {
    navigator.clipboard.writeText(window.location.href).then(() => {
        const btn = document.getElementById('copy-btn');
        btn.textContent = '✅ Copied!';
        setTimeout(() => btn.textContent = '📋 Copy Link', 2000);
    });
}

function downloadCard() {
    const card = document.getElementById('share-card');
    html2canvas(card, { backgroundColor: '#0a0a0a', scale: 2 }).then(canvas => {
        const link = document.createElement('a');
        link.download = 'am-i-cooked.png';
        link.href = canvas.toDataURL();
        link.click();
    });
}
