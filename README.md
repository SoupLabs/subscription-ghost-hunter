# 👻 Subscription Ghost Hunter

A responsive, privacy-focused personal finance dashboard that helps users track recurring subscriptions, understand their spending, and identify upcoming renewals. Built entirely with HTML, CSS, and vanilla JavaScript.

## Features

- Add, edit, and delete subscriptions with monthly or yearly billing cycles.
- Track estimated annual and average monthly spending.
- Sort subscriptions by their recorded renewal dates.
- Highlight renewals in the next seven days, with urgent and past-date indicators.
- Generate and edit personalized cancellation emails, with one-click clipboard copying.
- Persist subscription data with LocalStorage, including error handling and validation.
- Responsive dark-themed layout with keyboard navigation and reduced-motion support.

## Getting started

1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` using the Live Server extension, or serve the folder with another local HTTP server.
4. Add a subscription to start tracking expenses.

No package installation, build process, backend, database, or account is required. For clipboard copying, use localhost or HTTPS in a modern browser.

## Project structure

```text
subscription-ghost-hunter/
├── index.html   # Page structure and native dialog
├── style.css    # Responsive interface and visual styling
├── script.js    # Application state, CRUD, calculations and storage
└── README.md    # Documentation
```

## Deploy for free with GitHub Pages

1. Create a public GitHub repository named `subscription-ghost-hunter`.
2. Upload the files above directly to the repository root (not inside another folder).
3. Open **Settings → Pages**.
4. Select **Deploy from a branch**, choose `main` and `/ (root)`, then save.
5. Once the deployment succeeds, open the live URL shown in Pages settings. It normally follows the pattern `https://YOUR-USERNAME.github.io/subscription-ghost-hunter/`.
6. Add your actual live URL to this README and the repository's About section.

Official guide: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Technologies and concepts

HTML5, CSS Grid, Flexbox, vanilla JavaScript, DOM manipulation, CRUD operations, event listeners, JSON, LocalStorage, Clipboard API, native HTML dialogs, calendar calculations, input validation and error handling.

## Manual testing

- Add a monthly subscription at $12 and a yearly subscription at $120. Expect $22.00/month and $264.00/year.
- Edit and delete subscriptions; confirm totals and counts update.
- Cancel an edit or deletion; confirm the stored subscription is unchanged.
- Test renewal dates today, tomorrow, in seven days, in eight days, and yesterday.
- Open the cancellation dialog, customize the message, copy it, and paste it elsewhere.
- Refresh the page after adding, editing and deleting subscriptions.
- Test narrow mobile and desktop layouts and keyboard navigation.

## Privacy and limitations

Subscription information is stored locally in the browser, and this app does not send that information to an external server. LocalStorage is not encrypted by the app; do not enter passwords or other sensitive account information. Data does not sync across browsers, devices or website origins. Clearing site storage can erase it. Renewal dates must be updated manually; a displayed renewal date is not necessarily a cancellation deadline. The application does not actually cancel subscriptions or send emails. Spending totals are projections, not transaction records.

## Future improvements

Category charts, search and filtering, CSV import/export, automatic renewal date advancement and automated tests.
