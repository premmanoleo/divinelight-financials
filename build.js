/* Builds every page. Run: node build.js   (no packages needed)
   Details to confirm live in data/details.json. While "confirmed" is false they show on yellow. */
const fs = require("fs"), path = require("path");
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "data/details.json"), "utf8"));
const POSTS = require("./site/articles.js");
const URL_BASE = "https://premmanoleo.github.io/divinelight-financials/";
const NAME = "DivineLight Financials";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const mk = (key, text) => (D[key].confirmed ? esc(text) : `<mark class="todo" title="To confirm: ${esc(D[key].label)}">${esc(text)}</mark>`);
const T = key => mk(key, D[key].value);
const json = o => JSON.stringify(o).replace(/</g, "\\u003c");
const NAV = [["index.html", "Home"], ["about.html", "About Us"], ["services.html", "Services"], ["financial-health.html", "Finance Health"], ["calculators.html", "Calculators"], ["blog.html", "Blog"], ["contact.html", "Contact"]];
const CALCS = [
  ["sip", "SIP Calculator", '<path d="M16 4a12 12 0 1 0 12 12H16z"/><path d="M20 3v9h9a9 9 0 0 0-9-9z"/>'],
  ["lumpsum", "Lumpsum Calculator", '<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v5c0 1.700 3.600 3 8 3M4 13v5c0 1.700 3 3 7 3M4 18v5c0 1.700 3.600 3 8 3"/><circle cx="22" cy="21" r="7"/><path d="M19 18h6M19 21h6M20 18c4 0 4 5 0 5l3 3"/>'],
  ["retirement", "Retirement Corpus Calculator", '<path d="M8 4l3 15h13M11 19l-3 7M22 19l3 7M9 9h4M10 14h12M4 25c7 4 17 4 24 0"/>'],
  ["life-insurance", "Life Insurance Calculator", '<path d="M16 3l10 4v8c0 7-4.500 11-10 14C10.500 26 6 22 6 15V7z"/><path d="M11 15l4 4 7-7"/>'],
  ["tax", "TAX Calculator", '<path d="M6 3h14l6 6v20H6zM20 3v6h6M11 23l10-9"/><circle cx="12" cy="15" r="1.700"/><circle cx="20" cy="22" r="1.700"/>'],
  ["marriage", "Marriage Expense Calculator", '<circle cx="12" cy="19" r="8"/><circle cx="21" cy="19" r="8"/><path d="M9 4h6l2 3-5 4-5-4z"/>'],
  ["education", "Education Cost Calculator", '<path d="M2 12l14-6 14 6-14 6zM8 15v7c4 4 12 4 16 0v-7M30 12v9"/>'],
  ["home-loan", "Home Loan Calculator", '<path d="M3 16L16 5l13 11M7 13v15h18V13M13 28v-9h6v9"/>'],
  ["car", "Car Purchase Calculator", '<path d="M4 22v-6l3-1 3-7h12l3 7 3 1v6zM7 15h18"/><circle cx="10" cy="23" r="3"/><circle cx="22" cy="23" r="3"/>'],
  ["sip-performance", "SIP Performance", '<path d="M4 4v24h24M8 22l6-7 5 4 8-11M22 8h5v5"/>'],
  ["fund-performance", "Fund Performance", '<path d="M4 28h24M7 28v-7h4v7M14 28V15h4v13M21 28V8h4v20"/>']
];
const brand = `<a class="brand" href="index.html"><img src="images/icon.svg" alt="" width="58" height="58"><span>DivineLight<small>Financials</small></span></a>`;
const social = D.social.value.map(([n, u]) => (D.social.confirmed && u ? `<a href="${esc(u)}">${esc(n)}</a>` : mk("social", n))).join(" ");

function page(file, title, desc, body, o = {}) {
  const pending = Object.values(D).some(x => !x.confirmed);
  const html = `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex,nofollow">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${URL_BASE}images/share.jpg"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#17193b"><link rel="icon" href="images/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Marcellus&family=Mulish:wght@400;600;700&display=swap"><link rel="stylesheet" href="styles.css"></head>
<body><a class="skip" href="#main">Skip to content</a>
${pending ? `<p class="preview">Preview website. Anything on yellow is sample information, not a real detail.</p>` : ""}
${o.ticker ? `<div class="ticker"><ul aria-label="Market figures">${D.ticker.value.map(([n, v]) => `<li><b>${esc(n)}</b>${mk("ticker", v)}</li>`).join("")}</ul></div>` : ""}
<header class="top"><div class="wrap">${brand}<button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav class="nav" id="nav" aria-label="Main">${NAV.map(([h, n]) => `<a href="${h}"${h === (o.nav || file) ? ' aria-current="page"' : ""}>${n}</a>`).join("")}<a class="btn" href="login.html">Portfolio Login</a></nav></div></header>
<main id="main">${body}</main>
<footer class="foot"><div class="wrap"><div class="cols3"><div>${brand}<p style="margin-top:16px">${T("regType")}<br>${T("regNo")}</p><p>${social}</p></div>
<div><h2>Pages</h2><ul>${NAV.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join("")}<li><a href="privacy-policy.html">Privacy policy</a></li><li><a href="commission-disclosure.html">Commission disclosure</a></li><li><a href="credits.html">Photo credits</a></li></ul></div>
<div><h2>Contact</h2><ul><li>${T("phone")}</li><li>${T("email")}</li><li>${T("address")}</li><li>${T("hours")}</li></ul></div></div>
<div class="legal"><p>Mutual fund investments are subject to market risks. Read all scheme-related documents carefully. Past performance does not guarantee future returns. The calculators and the Finance Health page give estimates for general information. They are not investment, tax or legal advice.</p><p>© ${new Date().getFullYear()} ${NAME}</p></div></div></footer>
<script src="js/site.js"></script>${o.scripts || ""}</body></html>`;
  fs.writeFileSync(path.join(__dirname, file), html.replace(/^\s+$/gm, ""));
}
const banner = (title, img, parent) => `<section class="banner">${img ? `<img src="images/${img}.webp" alt="">` : ""}<div class="wrap"><h1>${esc(title)}</h1><p class="crumb"><a href="index.html">Home</a> / ${parent ? `<a href="${parent[0]}">${parent[1]}</a> / ` : ""}${esc(title)}</p></div></section>`;
const services = `<div class="services">${D.services.value.map(([n, t]) => `<div><h3>${mk("services", n)}</h3><p>${mk("services", t)}</p></div>`).join("")}</div>`;
const posts = cls => `<div class="posts ${cls || ""}">${POSTS.map(p => `<a href="${p.file}"><img src="images/${p.img}.webp" alt="" width="640" height="400" loading="lazy"><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p></a>`).join("")}</div>`;
const field = (id, label, input) => `<div class="field"><label for="${id}">${label}</label>${input}<span class="err" id="err-${id}"></span></div>`;
const contactForm = `<form class="contact-form" id="contact-form" novalidate data-email="${D.email.confirmed ? esc(D.email.value) : ""}">
${field("name", "Name", '<input id="name" name="name" autocomplete="name" aria-describedby="err-name">')}
${field("mobile", "Mobile", '<input id="mobile" name="mobile" type="tel" autocomplete="tel" aria-describedby="err-mobile">')}
${field("email", "Email", '<input id="email" name="email" type="email" autocomplete="email" aria-describedby="err-email">')}
${field("service", "Service", `<select id="service" name="service" aria-describedby="err-service"><option value="">Select a service</option>${D.services.value.map(s => `<option>${esc(s[0])}</option>`).join("")}<option>Something else</option></select>`)}
${field("message", "Message", '<textarea id="message" name="message" rows="4" aria-describedby="err-message"></textarea>')}
${field("check", "Quick check: what is this sum?", '<span class="sum-check"><b class="sum-q"></b><input id="check" name="check" inputmode="numeric" autocomplete="off" aria-describedby="err-check"><button class="add sum-new" type="button">New sum</button></span>')}
<button class="btn" type="submit">Send message</button><p class="form-status" role="status"></p></form>`;
const contact = `<div class="split"><div><div class="frame"><img src="images/team-table.webp" alt="Colleagues talking around an office table" width="1200" height="960" loading="lazy"></div></div>${contactForm}</div>`;
const overview = `<ul class="details"><li><b>Registration</b>${T("regType")} ${T("regNo")}</li><li><b>Certification</b>${T("certificate")}</li><li><b>Firm</b>${T("legalName")}</li></ul>`;
const FAQ = [
  ["I have never invested before. Where do we begin?", "With your monthly figures, not with a product. Fill in the Finance Health page to see what is left after expenses. That amount, and the goals you care about, decide what comes next."],
  ["I have a lump sum. What should I do with it?", "First check three things: costly loans, emergency money and any payment due in the next few years. What remains can then be matched to longer goals. The Lumpsum Calculator shows how different returns change the result."],
  ["Can you guarantee returns?", "No. Market-linked investments rise and fall, and nobody can honestly promise a return on them. What you can control is how much you save, how long you stay invested and how your money is spread."],
  ["Does the Finance Health page send my figures anywhere?", "No. The figures stay in your browser. They are saved on your device only if you press Save."]
];
const faq = `<div class="faq">${FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`;

page("index.html", `${NAME} | Know where your money stands`, "Check your personal finance health, use eleven free calculators and plan for your family's goals.", `
<section class="hero"><img src="images/hero-family.webp" alt="A family standing in a golden field at sunrise" width="1920" height="1080" fetchpriority="high"><div class="wrap"><h1>See your money in a clear light</h1><p>Find out where your income goes, what is left to invest and how close your family is to its goals.</p><div class="btns"><a class="btn light" href="financial-health.html">Check your finance health</a><a class="btn ghost" href="calculators.html">Open the calculators</a></div></div></section>
<div class="wrap"><div class="stats">${D.stats.value.map(([n, t]) => `<div><b>${mk("stats", n)}</b><span>${esc(t)}</span></div>`).join("")}</div></div>
<section class="section"><div class="wrap split"><div class="frame"><img src="images/meeting.webp" alt="Two people talking over papers and coffee" width="1200" height="960" loading="lazy"></div><div><h2>About us</h2><p class="lead">${NAME} is ${T("firmType")}. We help families understand their money first, and invest it second.</p>${overview}<a class="btn outline" href="about.html">More about us</a></div></div></section>
<section class="section tint"><div class="wrap statement"><div><h2>Our vision</h2><p>${T("vision")}</p></div><div><h2>Our mission</h2><p>${T("mission")}</p></div></div></section>
<section class="cta"><img src="images/family-sunset.webp" alt="" loading="lazy"><div class="wrap"><h2>How healthy are your finances today?</h2><p>Enter your income, expenses, loans and savings. You will see your monthly surplus, your spending split and six health checks as you type. Your figures stay on your device.</p><a class="btn light" href="financial-health.html">Start the check</a></div></section>
<section class="section"><div class="wrap"><h2>Useful links</h2><ul class="links">${[["financial-health.html", "Personal Finance Health Status", "Your income, spending, assets and goals on one page"], ["calculators.html#sip", "SIP Calculator", "What a monthly investment could become"], ["calculators.html#retirement", "Retirement Corpus Calculator", "The amount you need, and how to reach it"], ["calculators.html#tax", "TAX Calculator", "Old and new regimes side by side"], ["calculators.html#home-loan", "Home Loan Calculator", "Your EMI and the total interest"], ["calculators.html", "All eleven calculators", "Education, wedding, car, insurance and more"]].map(l => `<li><a href="${l[0]}"><b>${l[1]}</b>${l[2]}</a></li>`).join("")}</ul></div></section>
<section class="section tint"><div class="wrap"><h2>Services</h2>${services}</div></section>
<section class="section"><div class="wrap"><h2>What clients say</h2><div class="quotes">${D.testimonials.value.map(([q, n, r]) => `<figure><blockquote>${mk("testimonials", q)}</blockquote><figcaption>${mk("testimonials", n)}<br>${mk("testimonials", r)}</figcaption></figure>`).join("")}</div></div></section>
<section class="section tint"><div class="wrap"><h2>Questions people ask</h2>${faq}</div></section>
<section class="section"><div class="wrap"><h2>From the blog</h2>${posts()}</div></section>
<section class="section tint" id="contact"><div class="wrap"><h2 class="center">Contact</h2>${contact}</div></section>`, { ticker: true });

page("about.html", `About Us | ${NAME}`, `Who we are and how ${NAME} works with families.`, `${banner("About Us", "diyas")}
<section class="section"><div class="wrap split"><div class="frame"><img src="images/meeting.webp" alt="Two people talking over papers and coffee" width="1200" height="960"></div><div><h2>Clarity before investments</h2><p class="lead">${NAME} is ${T("firmType")}. We help families understand their money first, and invest it second.</p>${overview}</div></div></section>
<section class="section tint"><div class="wrap statement"><div><h2>Our vision</h2><p>${T("vision")}</p></div><div><h2>Our mission</h2><p>${T("mission")}</p></div></div></section>
<section class="section"><div class="wrap split flip"><img src="images/seedling.webp" alt="A bright green seedling growing from a heap of gold coins" width="1600" height="900" loading="lazy" style="border-radius:10px"><div><h2>How we work</h2><ol><li><b>See where you stand.</b> We go through your income, expenses, loans and savings.</li><li><b>Agree on your goals.</b> Each one gets a year and an amount.</li><li><b>Make a plan.</b> You get a monthly figure and a simple mix of investments.</li><li><b>Review it.</b> We look again when your income, family or goals change.</li></ol><a class="btn" href="financial-health.html">Check your finance health</a></div></div></section>
<section class="section tint"><div class="wrap"><h2>Our team</h2><div class="team">${D.team.value.map(([n, r]) => `<div><span class="avatar"><svg width="38" height="38" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4.500"/><path d="M3 21c0-5 4-7.500 9-7.500s9 2.500 9 7.500z"/></svg></span><h3>${mk("team", n)}</h3><p>${mk("team", r)}</p></div>`).join("")}</div></div></section>`);

page("services.html", `Services | ${NAME}`, "Investing, goal planning, budgeting, insurance, tax and loan guidance.", `${banner("Services", "seedling")}
<section class="section"><div class="wrap"><h2>What we can help with</h2>${services}</div></section>
<section class="cta"><img src="images/rupees.webp" alt="" loading="lazy"><div class="wrap"><h2>Begin with your own figures</h2><p>The Finance Health page takes a few minutes and shows which of these would help you most.</p><div class="btns"><a class="btn light" href="financial-health.html">Check your finance health</a><a class="btn ghost" href="contact.html">Contact us</a></div></div></section>`);

page("calculators.html", `Financial Calculators | ${NAME}`, "SIP, lumpsum, retirement, insurance, tax, wedding, education, home loan and car calculators.", `${banner("Financial Calculators", "desk")}
<section class="section"><div class="wrap"><ul class="tiles">${CALCS.map(([id, n, svg]) => `<li><a href="#${id}" data-calc="${id}"><svg viewBox="0 0 32 32" aria-hidden="true">${svg}</svg>${n}</a></li>`).join("")}</ul><div class="calc-panel" id="calc-panel"><p>Please switch on JavaScript to use the calculators.</p></div><p class="note" style="margin-top:32px">Results are estimates based on the rates you enter. Actual returns will differ.</p></div></section>`,
  { scripts: `<script type="application/json" id="fund-data">${json({ confirmed: D.funds.confirmed, funds: D.funds.value })}</script><script src="js/finance.js"></script><script src="js/ui.js"></script><script src="js/calculators.js"></script>` });

page("financial-health.html", `Personal Finance Health Status | ${NAME}`, "Enter your income, expenses, assets and goals to see your monthly surplus and finance health.", `${banner("Personal Finance Health Status", "plant-jar")}
<section class="section" style="padding-top:44px"><div class="wrap"><div class="intro"><p class="lead">Fill in what you know and skip the rest. The results change as you type. Your figures stay in this browser and are never sent to us.</p></div>
<div class="tools"><button class="btn outline" type="button" id="h-sample">Try sample figures</button><button class="btn outline" type="button" id="h-save">Save on this device</button><button class="btn outline" type="button" id="h-print">Print or save as PDF</button><button class="btn outline" type="button" id="h-clear">Clear all</button></div><p class="note" id="health-msg" role="status"></p>
<div class="health"><form id="health-form" onsubmit="return false" autocomplete="off"><p>Please switch on JavaScript to use this page.</p></form><div class="results" id="health-results" tabindex="-1"></div></div><div class="health-bar" id="health-bar"></div></div></section>`,
  { scripts: `<script type="application/json" id="guide-data">${json({ confirmed: D.guide.confirmed, value: D.guide.value })}</script><script src="js/health.js"></script><script src="js/ui.js"></script><script src="js/health-ui.js"></script>` });

page("blog.html", `Blog | ${NAME}`, "Short, plain articles about everyday money.", `${banner("Blog", "rupee-symbol")}<section class="section"><div class="wrap">${posts("two")}</div></section>`);
for (const p of POSTS) page(p.file, `${p.title} | ${NAME}`, p.desc, `${banner(p.title, p.img, ["blog.html", "Blog"])}<article class="section"><div class="wrap"><div class="article"><p class="meta">By ${T("author")} on ${T("blogDate")}</p>${p.body}<p><a href="blog.html">All articles</a></p></div></div></article>`, { nav: "blog.html" });

page("contact.html", `Contact | ${NAME}`, `Contact ${NAME}.`, `${banner("Contact", "rupees")}
<section class="section"><div class="wrap">${contact}</div></section><section class="section tint"><div class="wrap"><h2>Office</h2><ul class="details"><li><b>Phone</b>${T("phone")}</li><li><b>Email</b>${T("email")}</li><li><b>Address</b>${T("address")}</li><li><b>Hours</b>${T("hours")}</li></ul></div></section>`);

page("login.html", `Portfolio Login | ${NAME}`, "Client portfolio login.", `${banner("Portfolio Login", "savings-jar")}
<section class="section"><div class="wrap article"><h2 style="margin-top:0">Your portfolio, in one place</h2>${D.loginUrl.confirmed ? `<p>You will sign in on our portfolio provider's secure page.</p><a class="btn" href="${esc(D.loginUrl.value)}">Go to login</a>` : `<p>Client login is not open yet. It will appear here once the portfolio system is connected.</p><p>${T("loginUrl")}</p><p>Until then, please <a href="contact.html">contact us</a> about your investments.</p>`}</div></section>`, { nav: "login.html" });

page("privacy-policy.html", `Privacy Policy | ${NAME}`, "How this website handles your information.", `${banner("Privacy Policy")}
<section class="section"><div class="wrap article"><p>${T("privacyReview")}</p><h2>Finance Health page and calculators</h2><p>The figures you enter are worked out inside your browser. They are not sent to us. If you press Save on the Finance Health page, a copy is kept in that browser until you press Clear all or clear your browser data. Anyone who uses the same device and browser could see it.</p><h2>Contact form</h2><p>The form opens your own email app with your message filled in. We receive it only if you send that email. We use your details to reply to you.</p><h2>Other services</h2><p>The lettering on this site is loaded from Google Fonts, so Google receives your internet address when a page opens. The site is hosted on GitHub Pages, which keeps technical logs.</p><h2>Cookies</h2><p>This website does not set advertising or tracking cookies.</p><h2>Questions</h2><p>Write to ${T("email")}.</p></div></section>`);

page("commission-disclosure.html", `Commission Disclosure | ${NAME}`, "Commission received from fund companies.", `${banner("Commission Disclosure")}
<section class="section"><div class="wrap article"><p>Mutual fund distributors receive commission from fund companies. The table will show the range received for each type of fund.</p><div class="scroll"><table><thead><tr><th scope="col">Fund type</th><th scope="col">First year</th><th scope="col">Second year onwards</th></tr></thead><tbody>${D.commission.value.map(r => `<tr><th scope="row">${esc(r[0])}</th><td>${mk("commission", r[1])}</td><td>${mk("commission", r[2])}</td></tr>`).join("")}</tbody></table></div></div></section>`);

const CREDITS = [["Family in a golden field", "Luemen Rutkowski", "ZWbBxZ6zTwM"], ["Clay oil lamps", "VD Photography", "WewvFTCjzBI"], ["Two people in conversation", "Vitaly Gariev", "f4TM45jATYU"], ["Office meeting", "Vitaly Gariev", "Cnsh9WwhVCw"], ["Seedling on gold coins", "金 运", "R2qc9qGVFWI"], ["Desk with calculator and notebook", "Cht Gsml", "QfQW294I8sQ"], ["Rupee notes and coins", "rupixen", "KzUiI7ENbws"], ["Savings jar", "Towfiqu barbhuiya", "0ITvgXAU5Oo"], ["Jar of coins with a plant", "Towfiqu barbhuiya", "joqWSI9u_XM"], ["Model house", "Sasun Bughdaryan", "jkO_wMw4168"], ["Rupee symbol", "Zoshua Colah", "7ETLZqHyNpE"], ["Family at sunset", "Tá Focando", "LOuffSFpWQI"]];
page("credits.html", `Photo Credits | ${NAME}`, "Photographers whose work appears on this site.", `${banner("Photo Credits")}
<section class="section"><div class="wrap article"><p>These photos are from Unsplash and used under the <a href="https://unsplash.com/license">Unsplash License</a>. The people shown are not our clients or staff.</p><ul>${CREDITS.map(c => `<li><a href="https://unsplash.com/photos/${c[2]}">${c[0]}</a> by ${c[1]}</li>`).join("")}</ul></div></section>`);

fs.writeFileSync(path.join(__dirname, "robots.txt"), "User-agent: *\nDisallow: /\n");
fs.writeFileSync(path.join(__dirname, ".nojekyll"), "");
const todo = Object.entries(D).filter(([, x]) => !x.confirmed).map(([k, x]) => `| ${x.label} | \`${k}\` |`).join("\n") || "| Nothing. Every detail is confirmed. | |";
const rd = path.join(__dirname, "README.md");
fs.writeFileSync(rd, fs.readFileSync(rd, "utf8").replace(/(<!-- todo:start -->)[\s\S]*(<!-- todo:end -->)/, (_, a, b) => `${a}\n| Detail needed | Name in the file |\n|---|---|\n${todo}\n${b}`));
console.log("Built. Details still on yellow: " + Object.values(D).filter(x => !x.confirmed).length);
