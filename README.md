<div align="center">

<a href="https://sidemissionstudio.co.za"><img src="assets/github-preview.png" alt="Side Mission Studio: I automate the boring admin and make videos that sell" width="100%"></a>

# Side Mission Studio

**Smarter systems. Less busywork.**

Admin automation, dashboards, small apps and promo videos for small businesses.<br>
Based in South Africa, working anywhere.

[Website](https://sidemissionstudio.co.za) · [Problems I solve](https://sidemissionstudio.co.za/solutions/money/) · [Clipify](https://sidemissionstudio.co.za/clipify/) · [Email](mailto:dana.automates@gmail.com)

</div>

---

## The website

<a href="https://sidemissionstudio.co.za"><img src="assets/showcase.png" alt="The Side Mission Studio website on a laptop and a phone" width="100%"></a>

Hand-coded HTML, CSS and JavaScript. No framework and no build step.

- A bright sky theme with drifting clouds and hand-drawn doodles
- A short entrance where Table Mountain draws itself
- A glass menu and a phone tab bar with a stretchy highlight
- Problem pages for money, customers, marketing, team and paperwork
- A seven-stop "mission map" that shows how a project runs, from first message to free fixes
- A custom 404 page
- A working enquiry form (Supabase edge function and email alert)
- Strict security headers: a Content Security Policy with no inline scripts

## Working automation examples

| Automation | What goes in | What comes out | Code |
|---|---|---|---|
| **Invoice reminders** | Invoice CSV export | Personalised reminders for overdue accounts | [`invoice_reminders.py`](automations/invoice_reminders.py) |
| **Spreadsheet cleanup** | Messy customer list | One clean list, no duplicates | [`spreadsheet_cleanup.py`](automations/spreadsheet_cleanup.py) |
| **Weekly sales report** | Sales CSV export | Revenue, order count, average value and top category | [`weekly_report.py`](automations/weekly_report.py) |

The examples never send emails on their own. In a client project, the final send step is connected to their email or system and only runs after they approve it.

## Quick start

You need Python 3.11 or newer. No paid API and no extra packages.

```powershell
git clone https://github.com/Dana-GrootSeun/side-mission-studio.git
cd side-mission-studio
python -m unittest discover -s tests -v
```

Run an automation on the sample data:

```powershell
# Preview overdue invoice reminders
python -m automations.invoice_reminders examples/invoices.csv

# Clean and deduplicate a customer list
python -m automations.spreadsheet_cleanup examples/customers.csv output/clean-customers.csv

# Build a weekly sales summary
python -m automations.weekly_report examples/sales.csv
```

## How a project runs

1. **Tell me the task.** I reply within 24 hours.
2. **Map the route.** A quick, free chat about how it's done now.
3. **Fixed quote.** Price and date in writing, before any work.
4. **Deposit.** 50% on approval.
5. **The climb.** I build it, you try it, and I adjust until it's right.
6. **Handover.** The other 50%, then the files and a plain-English guide.
7. **Summit.** Two weeks of free fixes, then an optional support plan.

## Repository map

```text
├── index.html, home.css, home.js, intro.js   # Home page
├── solutions/                                 # Problem pages
├── clipify/                                   # Clipify, the clipping service for streamers
├── 404.html                                   # Custom "Mission not found" page
├── assets/                                    # Images, fonts, clouds, doodles, videos
├── automations/                               # Working Python examples
├── examples/                                  # Fictional sample data
├── tests/                                     # Automated tests
├── worker/                                    # Cloudflare Worker (video range requests)
└── _headers                                   # Security headers
```

## Technology

| Layer | Tools |
|---|---|
| Website | HTML, CSS, vanilla JavaScript |
| Automation | Python standard library, CSV workflows |
| Enquiry form | Supabase edge function with email alerts |
| Testing | Python `unittest` |
| Hosting | Cloudflare Workers static assets |

## Safety and privacy

Every name, email address and business record in this repository is fictional. Client work uses the least access needed, made-up data while building, approval before anything is sent, and credentials kept out of the code.

## Contact

Got a task that should run itself?

**[Visit the website](https://sidemissionstudio.co.za)** · **[Email me](mailto:dana.automates@gmail.com)**

---

<div align="center">

Built by **Dana Theron** in South Africa 🇿🇦

</div>
